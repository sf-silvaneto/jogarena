// O painel do dono, em /painel/. Só responde a quem entrou com a conta Google do endereço em DONO_EMAIL (ver conta.ts); para os outros, diz só que não entrou.
import { IDS, REGRAS } from '../jogos/cadastro.ts';
import { BICHOS, CONQUISTAS } from '../jogos/comum/album.ts';
import { sortearApelidos } from '../jogos/comum/apelidos.ts';
import { esquecerAjustes, lerAjustes, type Ajustes } from './ajustes.ts';
import type { Banco } from './banco.ts';
import { ehDono, fecharPainel } from './conta.ts';
import { chaves } from './periodos.ts';
import { aceitarConferidas, apagarPessoa, atender, chaveDoNome, codigoNovo, diaDeHoje, Falha, lerCorpo, refazer, responder } from './ranking.ts';
import { DIAS_DE_PRESENTE, type Motivo } from './site.ts';

export interface Pessoa { quem: string; apelido: string; avatar: string; visto: number; removida: number; dias: number }
export interface Resultado { quem: string; apelido: string; dia: number; jogo: string; pontos: number; segundos: number; situacao: 'valida' | 'suspeita' | 'aceita' | 'removida' }
export interface Denuncia { quem: string; apelido: string; /** O de hoje, se a pessoa trocou. */ agora: string; motivo: Motivo; vezes: number; desde: number; removida: number }
export interface PresenteDado { id: string; para: string | null; carta: string; recado: string; quando: number }
export interface RespostaPainel {
  ligado: boolean; entrou: boolean; ajustes?: Ajustes; denuncias?: Denuncia[]; suspeitas?: Resultado[]; presentes?: PresenteDado[];
  numeros?: { pessoas: number; contas: number; barrados: number; jogadas: { jogo: string; hoje: number; semana: number; tudo: number }[] };
}
export interface RespostaPessoas { ligado: boolean; pessoas?: Pessoa[]; resultados?: Resultado[] }
const fechado = { ligado: false, entrou: false } satisfies RespostaPainel;

async function resumir(banco: Banco): Promise<RespostaPainel> {
  const c = chaves(diaDeHoje(Date.now())), { fora, manutencao, recado, aviso } = await lerAjustes(banco);
  const todos = async <T>(sql: string, ...v: (string | number)[]) => (await banco.prepare(sql).bind(...v).all<T>()).results;
  const [denuncias, suspeitas, presentes, jogadas, conta] = await Promise.all([
    todos<Denuncia>('SELECT d.jogador AS quem, d.apelido, p.apelido AS agora, motivo, vezes, desde, removida FROM denuncias d JOIN perfis p USING (jogador) ORDER BY desde LIMIT 100'),
    todos<Resultado>("SELECT jogador AS quem, apelido, dia, jogo, pontos, segundos, situacao FROM resultados JOIN perfis USING (jogador) WHERE situacao = 'suspeita' AND removida = 0 ORDER BY dia DESC, quando DESC LIMIT 100"),
    todos<PresenteDado>('SELECT id, apelido AS para, carta, recado, quando FROM presentes LEFT JOIN perfis USING (jogador) ORDER BY quando DESC LIMIT 30'),
    todos<{ periodo: string; jogo: string; vezes: number }>('SELECT periodo, jogo, vezes FROM jogadas WHERE periodo IN (?, ?, ?)', c.hoje, c.semana, c.tudo),
    todos<{ pessoas: number; contas: number; barrados: number }>('SELECT (SELECT COUNT(*) FROM perfis) AS pessoas, (SELECT COUNT(*) FROM contas) AS contas, (SELECT COUNT(*) FROM barrados) AS barrados'),
  ]);
  const vezes = (jogo: string, periodo: string) => jogadas.find(j => j.jogo === jogo && j.periodo === periodo)?.vezes ?? 0;
  return { ligado: true, entrou: true, ajustes: { fora, manutencao, recado, aviso }, denuncias, suspeitas, presentes,
    numeros: { ...conta[0]!, jogadas: IDS.map(jogo => ({ jogo, hoje: vezes(jogo, c.hoje), semana: vezes(jogo, c.semana), tudo: vezes(jogo, c.tudo) })).sort((a, b) => b.tudo - a.tudo) } };
}
export const verPainel = atender(fechado, async (c, banco) => responder(await ehDono(c, banco) ? await resumir(banco) : { ligado: true, entrou: false } satisfies RespostaPainel), { chave: 'CONTAS' });

const soDono = async (...[c, banco]: Parameters<typeof ehDono>) => { if (!(await ehDono(c, banco))) throw new Falha(401, 'saiu', 'Entre de novo no painel.'); };
/** GET /api/painel/pessoas?busca=tatu, ou ?quem=<id> para os últimos resultados de uma pessoa. */
export const verPessoas = atender({ ligado: false } satisfies RespostaPessoas, async (c, banco) => {
  await soDono(c, banco);
  const q = new URL(c.request.url).searchParams, quem = q.get('quem');
  if (quem !== null) {
    const { results } = await banco.prepare('SELECT jogador AS quem, apelido, dia, jogo, pontos, segundos, situacao FROM resultados JOIN perfis USING (jogador) WHERE jogador = ? ORDER BY dia DESC, jogo LIMIT 100').bind(quem).all<Resultado>();
    return responder({ ligado: true, resultados: results } satisfies RespostaPessoas);
  }
  const busca = (q.get('busca') ?? '').trim().slice(0, 24).replace(/[\\%_]/g, x => `\\${x}`);
  const { results } = await banco.prepare(`SELECT jogador AS quem, apelido, avatar, visto, removida, (SELECT COUNT(DISTINCT dia) FROM resultados r WHERE r.jogador = perfis.jogador) AS dias
    FROM perfis WHERE apelido LIKE ? ESCAPE '\\' ORDER BY visto DESC, apelido LIMIT 50`).bind(`%${busca}%`).all<Pessoa>();
  return responder({ ligado: true, pessoas: results } satisfies RespostaPessoas);
}, { chave: 'CONTAS' });

const texto = (v: unknown, maximo: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, maximo) : '');
const recusar = (mensagem: string) => new Falha(400, 'dados', mensagem);

/** POST /api/painel com { acao, ... }. Devolve o painel atualizado. */
export const agirNoPainel = atender(fechado, async (c, banco) => {
  const corpo = await lerCorpo(c.request, 4000), { acao, quem, dia, jogo } = corpo, agora = Date.now(), hoje = diaDeHoje(agora);
  await soDono(c, banco);
  if (acao === 'sair') return fecharPainel(c, banco);
  const pessoa = async () => {
    const p = typeof quem === 'string' ? await banco.prepare('SELECT jogador, apelido FROM perfis WHERE jogador = ?').bind(quem).first<{ jogador: string; apelido: string }>() : null;
    if (!p) throw new Falha(404, 'pessoa', 'Esta pessoa não está mais no ranking.');
    return p;
  };
  const semDenuncia = (j: string) => banco.prepare('DELETE FROM denuncias WHERE jogador = ?').bind(j);
  const resultado = () => { if (typeof quem !== 'string' || typeof dia !== 'number' || typeof jogo !== 'string') throw recusar('Resultado em formato errado.'); return [quem, dia, jogo] as const; };

  if (acao === 'ajustes') {
    const fora = IDS.filter(j => Array.isArray(corpo.fora) && corpo.fora.includes(j));
    // O site precisa de um jogo para mostrar em qualquer aparelho. Para fechar tudo, existe a manutenção.
    if (!IDS.some(j => !fora.includes(j) && REGRAS[j].onde.celular)) throw recusar('Deixe no ar pelo menos um jogo que abra no celular. Para fechar tudo, use a manutenção.');
    const valor = { fora, manutencao: corpo.manutencao === true, recado: texto(corpo.recado, 200), aviso: texto(corpo.aviso, 200) } satisfies Ajustes;
    await banco.prepare("INSERT INTO ajustes (chave, valor) VALUES ('site', ?) ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor").bind(JSON.stringify(valor)).run();
  } else if (acao === 'esconder' || acao === 'mostrar') {
    const p = await pessoa();
    await banco.batch([banco.prepare('UPDATE perfis SET removida = ? WHERE jogador = ?').bind(acao === 'esconder' ? 1 : 0, p.jogador), semDenuncia(p.jogador)]);
  } else if (acao === 'trocar-nome') {
    // O nome antigo fica barrado: sem isso, voltaria no próximo envio, porque ele mora no aparelho da pessoa.
    const p = await pessoa(), { results } = await banco.prepare('SELECT apelido FROM perfis').all<{ apelido: string }>(), usados = new Set(results.map(r => chaveDoNome(r.apelido)));
    const novo = sortearApelidos(50).find(a => !usados.has(chaveDoNome(a)));
    if (!novo) throw new Error('sem apelido livre');
    await banco.batch([
      banco.prepare('INSERT INTO barrados (nome) VALUES (?) ON CONFLICT DO NOTHING').bind(chaveDoNome(p.apelido)),
      banco.prepare('UPDATE perfis SET apelido = ? WHERE jogador = ?').bind(novo, p.jogador), semDenuncia(p.jogador),
    ]);
  } else if (acao === 'apagar') {
    await banco.batch(apagarPessoa(banco, (await pessoa()).jogador));
  } else if (acao === 'resolver') {
    await semDenuncia((await pessoa()).jogador).run();
  } else if (acao === 'aceitar') {
    await banco.prepare("UPDATE resultados SET situacao = 'aceita' WHERE jogador = ? AND dia = ? AND jogo = ? AND situacao IN ('suspeita', 'removida')").bind(...resultado()).run();
    await aceitarConferidas(banco);
  } else if (acao === 'tirar') {
    const r = resultado();
    // As listas prontas só crescem com refazer: tira as linhas da pessoa e põe de novo sem este resultado.
    await banco.batch([
      banco.prepare("UPDATE resultados SET situacao = 'removida' WHERE jogador = ? AND dia = ? AND jogo = ?").bind(...r),
      banco.prepare('DELETE FROM recordes WHERE jogador = ?').bind(r[0]), ...refazer(banco, r[0], hoje),
    ]);
  } else if (acao === 'presentear') {
    const carta = [...BICHOS, ...CONQUISTAS].find(x => x.id === corpo.carta);
    if (!carta) throw recusar('Escolha uma carta.');
    let para = '';
    if (corpo.para !== undefined) {
      const p = typeof corpo.para === 'string' ? await banco.prepare('SELECT jogador FROM perfis WHERE apelido = ?').bind(corpo.para.trim()).first<{ jogador: string }>() : null;
      if (!p) throw new Falha(404, 'pessoa', 'Não achei esse apelido no ranking. Confira a escrita.');
      para = p.jogador;
    }
    await banco.batch([
      banco.prepare('DELETE FROM presentes WHERE quando < ?').bind(agora - DIAS_DE_PRESENTE * 86_400_000),
      // Dois presentes no mesmo milésimo teriam a mesma hora, e o segundo não seria visto.
      banco.prepare('INSERT INTO presentes (id, jogador, carta, recado, quando) VALUES (?, ?, ?, ?, MAX(?, (SELECT COALESCE(MAX(quando), 0) + 1 FROM presentes)))').bind(codigoNovo(), para, carta.id, texto(corpo.recado, 140), agora),
    ]);
  } else if (acao === 'tirar-presente' && typeof corpo.id === 'string') {
    await banco.prepare('DELETE FROM presentes WHERE id = ?').bind(corpo.id).run();
  } else throw recusar('Ação desconhecida.');
  esquecerAjustes(banco);
  return responder(await resumir(banco));
}, { chave: 'CONTAS' });
