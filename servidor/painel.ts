// O painel do dono, em /painel/. Só responde a quem entrou com a conta Google do endereço em DONO_EMAIL (ver conta.ts); para os outros, diz só que não entrou.
import { IDS, REGRAS, type Jogo } from '../jogos/cadastro.ts';
import { BICHOS, CONQUISTAS } from '../jogos/comum/album.ts';
import { sortearApelidos } from '../jogos/comum/apelidos.ts';
import { esquecerAjustes, FAZERES, lerAjustes, mudarSite, sobraJogo, type Agendado, type Ajustes } from './ajustes.ts';
import type { Banco, Consulta } from './banco.ts';
import { ehDono, fecharPainel, podeAbrirPelaConta } from './conta.ts';
import { contagemCheia, type TipoDeErro } from './contagem.ts';
import { contarNumeros, fazerPlanilha, PERIODOS_DO_PAINEL, type RespostaNumeros } from './numeros.ts';
import { aceitarConferidas, apagarPessoa, atender, chaveDoNome, codigoNovo, diaDeHoje, Falha, lerCorpo, refazer, responder } from './ranking.ts';
import { DIAS_DE_PRESENTE, MOTIVOS, type Motivo } from './site.ts';

export interface Pessoa { quem: string; apelido: string; avatar: string; visto: number; removida: number; dias: number }
export interface Resultado { quem: string; apelido: string; dia: number; jogo: string; pontos: number; segundos: number; situacao: 'valida' | 'suspeita' | 'aceita' | 'removida' }
export interface Denuncia { quem: string; apelido: string; /** O de hoje, se a pessoa trocou. */ agora: string; motivo: Motivo; vezes: number; desde: number; removida: number }
/** "quando" no futuro é presente agendado. "receberam" conta aparelhos. */
export interface PresenteDado { id: string; para: string | null; carta: string; recado: string; quando: number; receberam: number }
export interface Erro { pagina: string; tipo: TipoDeErro; detalhe: string; aparelhos: string; vezes: number; hoje: number; ultima: number }
export interface Feito { id: number; quando: number; frase: string; desfeito: number; /** Se dá para voltar atrás. */ volta: number }
export interface RespostaPainel {
  ligado: boolean; entrou: boolean; /** Só para quem está fora: a conta conectada no site é a do dono e abre sem ir ao Google. */ pelaConta?: boolean;
  ajustes?: Ajustes; denuncias?: Denuncia[]; suspeitas?: Resultado[]; presentes?: PresenteDado[]; erros?: Erro[]; historico?: Feito[];
  numeros?: { pessoas: number; contas: number; barrados: number }; /** A contagem de hoje parou por passar do plano gratuito. */ cheia?: boolean;
}
export interface RespostaPessoas { ligado: boolean; pessoas?: Pessoa[]; resultados?: Resultado[] }
/** "atingidos" são os que já estão no ranking com uma palavra barrada depois de entrarem. */
export interface RespostaNomes { ligado: boolean; palavras?: string[]; nomes?: string[]; atingidos?: { quem: string; apelido: string; removida: number }[] }
const fechado = { ligado: false, entrou: false } satisfies RespostaPainel;
const DIAS_DE_ERROS = 30;

async function resumir(banco: Banco): Promise<RespostaPainel> {
  esquecerAjustes(banco); // o dono vê o que está no banco, e não o que este servidor lembra
  const agora = Date.now(), hoje = diaDeHoje(agora), { presenteEm: _, ...ajustes } = await lerAjustes(banco);
  const todos = async <T>(sql: string, ...v: (string | number)[]) => (await banco.prepare(sql).bind(...v).all<T>()).results;
  const [denuncias, suspeitas, presentes, erros, historico, conta, cheia] = await Promise.all([
    todos<Denuncia>('SELECT d.jogador AS quem, d.apelido, p.apelido AS agora, motivo, vezes, desde, removida FROM denuncias d JOIN perfis p USING (jogador) ORDER BY desde LIMIT 100'),
    todos<Resultado>("SELECT jogador AS quem, apelido, dia, jogo, pontos, segundos, situacao FROM resultados JOIN perfis USING (jogador) WHERE situacao = 'suspeita' AND removida = 0 ORDER BY dia DESC, quando DESC LIMIT 100"),
    todos<PresenteDado>("SELECT id, apelido AS para, carta, recado, p.quando, COALESCE(c.vezes, 0) AS receberam FROM presentes p LEFT JOIN perfis USING (jogador) LEFT JOIN contagens c ON c.tipo = 'presente' AND c.quando = 0 AND c.item = p.id ORDER BY p.quando DESC LIMIT 50"),
    todos<Erro>(`SELECT pagina, tipo, detalhe, group_concat(DISTINCT aparelho) AS aparelhos, SUM(vezes) AS vezes, SUM(CASE dia WHEN ? THEN vezes ELSE 0 END) AS hoje, MAX(ultima) AS ultima
      FROM erros WHERE dia > ? GROUP BY pagina, tipo, detalhe ORDER BY hoje DESC, vezes DESC LIMIT 100`, hoje, hoje - DIAS_DE_ERROS),
    todos<Feito>('SELECT id, quando, frase, desfeito, desfazer IS NOT NULL AS volta FROM historico ORDER BY id DESC LIMIT 100'),
    todos<{ pessoas: number; contas: number; barrados: number }>('SELECT (SELECT COUNT(*) FROM perfis) AS pessoas, (SELECT COUNT(*) FROM contas) AS contas, (SELECT COUNT(*) FROM barrados) AS barrados'),
    contagemCheia(banco, agora),
  ]);
  return { ligado: true, entrou: true, ajustes, denuncias, suspeitas, presentes, erros, historico, numeros: conta[0]!, cheia };
}
export const verPainel = atender(fechado, async (c, banco) => {
  if (await ehDono(c, banco)) return responder(await resumir(banco));
  return responder({ ligado: true, entrou: false, ...(await podeAbrirPelaConta(c, banco) ? { pelaConta: true } : {}) } satisfies RespostaPainel);
}, { chave: 'PAINEL' });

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
}, { chave: 'PAINEL' });

/** GET /api/painel/numeros?periodo=7dias. */
export const verNumeros = atender({ ligado: false } satisfies RespostaNumeros, async (c, banco) => {
  await soDono(c, banco);
  const periodo = PERIODOS_DO_PAINEL.find(p => p === new URL(c.request.url).searchParams.get('periodo'));
  if (!periodo) throw recusar('Período desconhecido.');
  return responder(await contarNumeros(banco, periodo, Date.now()));
}, { chave: 'PAINEL' });
/** GET /api/painel/planilha?qual=ranking. */
export const baixarPlanilha = atender({ ligado: false }, async (c, banco) => {
  await soDono(c, banco);
  const qual = new URL(c.request.url).searchParams.get('qual') ?? '', texto = await fazerPlanilha(banco, qual);
  if (texto === null) throw recusar('Planilha desconhecida.');
  return new Response(texto, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="jogarena-${qual}.csv"`, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
}, { chave: 'PAINEL' });
/** GET /api/painel/nomes: o que não pode aparecer em apelido, e quem já está no ranking com isso. */
export const verNomes = atender({ ligado: false } satisfies RespostaNomes, async (c, banco) => {
  await soDono(c, banco);
  const [palavras, nomes] = await Promise.all([banco.prepare('SELECT palavra FROM palavras ORDER BY palavra').all<{ palavra: string }>(), banco.prepare('SELECT nome FROM barrados ORDER BY nome LIMIT 500').all<{ nome: string }>()]);
  const lista = palavras.results.map(p => p.palavra), pessoas = lista.length ? (await banco.prepare('SELECT jogador AS quem, apelido, removida FROM perfis ORDER BY visto DESC LIMIT 5000').all<{ quem: string; apelido: string; removida: number }>()).results : [];
  return responder({ ligado: true, palavras: lista, nomes: nomes.results.map(n => n.nome), atingidos: pessoas.filter(p => { const n = chaveDoNome(p.apelido); return lista.some(x => n.includes(x)); }).slice(0, 100) } satisfies RespostaNomes);
}, { chave: 'PAINEL' });

const texto = (v: unknown, maximo: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, maximo) : '');
const recusar = (mensagem: string) => new Falha(400, 'dados', mensagem);

type Corpo = Record<string, unknown>;
/** O que uma ação fez: a frase do histórico, as ações que voltam atrás e, se for sobre uma pessoa, quem. */
interface Efeito { frase: string; desfazer?: Corpo[]; jogador?: string }
const nomeDoJogo = (j: string) => (IDS.some(i => i === j) ? REGRAS[j as Jogo].nome : j);
const cartaDe = (id: unknown) => [...BICHOS, ...CONQUISTAS].find(x => x.id === id);
const UM_ANO = 366 * 86_400_000, MAIOR_AGENDA = 40;

/** Um item da agenda, conferido. */
function lerAgendado(v: unknown, agora: number): Agendado {
  const x = (v && typeof v === 'object' ? v : {}) as Corpo, faz = FAZERES.find(f => f === x.faz), jogo = IDS.find(j => j === x.jogo), t = texto(x.texto, 200);
  if (!faz || typeof x.quando !== 'number' || !Number.isInteger(x.quando)) throw recusar('Escolha o que fazer e quando.');
  if (x.quando <= agora || x.quando > agora + UM_ANO) throw recusar('Escolha uma hora que ainda não passou, em até um ano.');
  if (faz === 'aviso' && !t) throw recusar('Escreva o aviso.');
  if ((faz === 'tirar' || faz === 'por' || faz === 'destaque') && !jogo) throw recusar('Escolha o jogo.');
  return { id: codigoNovo(), quando: x.quando, faz, ...(t && (faz === 'aviso' || faz === 'fechar') ? { texto: t } : {}), ...(jogo ? { jogo } : {}) };
}
const mudar = async (banco: Banco, f: (a: Ajustes) => Ajustes | null) => { if (!(await mudarSite(banco, f))) throw new Falha(409, 'junto', 'Outra mudança entrou ao mesmo tempo. Tente de novo.'); };
/** Muda só o que veio em `corpo` e devolve o que mudou, com o caminho de volta. Jogos podem vir na lista inteira ("fora") ou só os que mudam ("tirar" e "por"). */
async function mudarAjustes(banco: Banco, corpo: Corpo): Promise<Efeito> {
  let efeito: Efeito = { frase: '' };
  await mudar(banco, antes => {
    const novo: Ajustes = { ...antes }, frases: string[] = [], lista = (v: unknown) => (Array.isArray(v) ? IDS.filter(j => v.includes(j)) : []);
    // "se" vem do Desfazer: só volta atrás se ninguém mudou a mesma coisa depois.
    const se = (corpo.se && typeof corpo.se === 'object' ? corpo.se : {}) as Corpo;
    if (Object.keys(se).some(k => antes[k as keyof Ajustes] !== se[k])) throw new Falha(409, 'mudou', 'Isto já mudou de novo depois. Mude direto em Ajustes.');
    const tirar = lista(corpo.tirar), por = lista(corpo.por), fora = Array.isArray(corpo.fora) ? lista(corpo.fora) : antes.fora;
    novo.fora = IDS.filter(j => (fora.includes(j) || tirar.includes(j)) && !por.includes(j));
    const saiu = IDS.filter(j => novo.fora.includes(j) && !antes.fora.includes(j)), voltou = IDS.filter(j => !novo.fora.includes(j) && antes.fora.includes(j));
    if (saiu.length && !sobraJogo(novo.fora)) throw recusar('Deixe no ar pelo menos um jogo que abra no celular. Para fechar tudo, use a manutenção.');
    for (const j of saiu) frases.push(`Tirou do ar: ${REGRAS[j].nome}`);
    for (const j of voltou) frases.push(`Pôs no ar: ${REGRAS[j].nome}`);
    if (typeof corpo.manutencao === 'boolean') { novo.manutencao = corpo.manutencao; if (novo.manutencao !== antes.manutencao) frases.push(novo.manutencao ? 'Fechou o site para manutenção' : 'Abriu o site'); }
    if (typeof corpo.recado === 'string') { novo.recado = texto(corpo.recado, 200); if (novo.recado !== antes.recado) frases.push('Mudou o texto da manutenção'); }
    if (typeof corpo.aviso === 'string') { novo.aviso = texto(corpo.aviso, 200); if (novo.aviso !== antes.aviso) frases.push(novo.aviso ? `Pôs o aviso “${novo.aviso}”` : 'Tirou o aviso'); }
    if (typeof corpo.destaque === 'string') { novo.destaque = IDS.find(j => j === corpo.destaque) ?? ''; if (novo.destaque !== antes.destaque) frases.push(novo.destaque ? `Pôs em destaque: ${REGRAS[novo.destaque].nome}` : 'Tirou o destaque'); }
    if (typeof corpo.semRanking === 'boolean') { novo.semRanking = corpo.semRanking; if (novo.semRanking !== antes.semRanking) frases.push(novo.semRanking ? 'Desligou o ranking' : 'Ligou o ranking'); }
    if (typeof corpo.semLogin === 'boolean') { novo.semLogin = corpo.semLogin; if (novo.semLogin !== antes.semLogin) frases.push(novo.semLogin ? 'Desligou a entrada com Google' : 'Ligou a entrada com Google'); }
    if (!frases.length) { efeito = { frase: '' }; return null; }
    const outros = (['manutencao', 'recado', 'aviso', 'destaque', 'semRanking', 'semLogin'] as const).filter(k => novo[k] !== antes[k]), de = (a: Ajustes) => Object.fromEntries(outros.map(k => [k, a[k]]));
    efeito = { frase: frases.join('. '), desfazer: [{ acao: 'ajustes', ...(saiu.length ? { por: saiu } : {}), ...(voltou.length ? { tirar: voltou } : {}), ...de(antes), se: de(novo) }] };
    return novo;
  });
  return efeito;
}
const mudarAgenda = (banco: Banco, f: (a: Agendado[]) => Agendado[]) => mudar(banco, antes => {
  const agenda = f(antes.agenda).sort((a, b) => a.quando - b.quando);
  if (agenda.length > MAIOR_AGENDA) throw recusar(`A agenda aceita até ${MAIOR_AGENDA} mudanças.`);
  return { ...antes, agenda };
});
const DIZER: Record<Agendado['faz'], (x: Agendado) => string> = {
  aviso: x => `mostrar o aviso “${x.texto ?? ''}”`, 'sem-aviso': () => 'tirar o aviso', fechar: () => 'fechar para manutenção', abrir: () => 'abrir o site',
  tirar: x => `tirar do ar ${nomeDoJogo(x.jogo ?? '')}`, por: x => `pôr no ar ${nomeDoJogo(x.jogo ?? '')}`, destaque: x => `destacar ${nomeDoJogo(x.jogo ?? '')}`, 'sem-destaque': () => 'tirar o destaque',
};

async function fazer(banco: Banco, corpo: Corpo, agora: number): Promise<Efeito> {
  const { acao, quem, dia, jogo } = corpo, hoje = diaDeHoje(agora);
  const pessoa = async () => {
    const p = typeof quem === 'string' ? await banco.prepare('SELECT jogador, apelido, removida FROM perfis WHERE jogador = ?').bind(quem).first<{ jogador: string; apelido: string; removida: number }>() : null;
    if (!p) throw new Falha(404, 'pessoa', 'Esta pessoa não está mais no ranking.');
    return p;
  };
  const semDenuncia = (j: string) => banco.prepare('DELETE FROM denuncias WHERE jogador = ?').bind(j);
  /** As denúncias da pessoa, para voltarem se a ação for desfeita. */
  const denunciasDe = async (j: string): Promise<Corpo[]> => {
    const { results } = await banco.prepare('SELECT jogador AS quem, motivo, apelido, vezes, desde FROM denuncias WHERE jogador = ?').bind(j).all<Corpo>();
    return results.map(d => ({ acao: 'repor-denuncia', ...d }));
  };
  const resultado = async () => {
    if (typeof quem !== 'string' || typeof dia !== 'number' || typeof jogo !== 'string') throw recusar('Resultado em formato errado.');
    const r = await banco.prepare('SELECT apelido, pontos, situacao FROM resultados JOIN perfis USING (jogador) WHERE jogador = ? AND dia = ? AND jogo = ?').bind(quem, dia, jogo).first<{ apelido: string; pontos: number; situacao: Resultado['situacao'] }>();
    if (!r) throw new Falha(404, 'resultado', 'Este resultado não está mais no ranking.');
    return { chave: [quem, dia, jogo] as const, diz: `${r.pontos} em ${nomeDoJogo(jogo)}, de ${r.apelido}`, quem, situacao: r.situacao, volta: [{ acao: 'repor-resultado', quem, dia, jogo, situacao: r.situacao }] };
  };

  if (acao === 'ajustes') return mudarAjustes(banco, corpo);
  if (acao === 'agendar') {
    if (!Array.isArray(corpo.itens) || !corpo.itens.length || corpo.itens.length > 2) throw recusar('Escolha o que fazer e quando.');
    const itens = corpo.itens.map(x => lerAgendado(x, agora));
    if (itens[1] && itens[1].quando <= itens[0]!.quando) throw recusar('O fim precisa vir depois do começo.');
    await mudarAgenda(banco, a => [...a, ...itens]);
    return { frase: `Agendou: ${itens.map(x => DIZER[x.faz](x)).join(' e depois ')}`, desfazer: [{ acao: 'desagendar', ids: itens.map(x => x.id) }] };
  }
  if (acao === 'desagendar') {
    const ids = corpo.ids;
    if (!Array.isArray(ids)) throw recusar('Escolha o que tirar da agenda.');
    let saiu: Agendado[] = [];
    await mudarAgenda(banco, a => {
      saiu = a.filter(x => ids.includes(x.id));
      if (!saiu.length) throw new Falha(404, 'agenda', 'Isto não está mais na agenda.');
      return a.filter(x => !ids.includes(x.id));
    });
    return { frase: `Tirou da agenda: ${saiu.map(x => DIZER[x.faz](x)).join(' e depois ')}`, desfazer: [{ acao: 'agendar', itens: saiu }] };
  }
  if (acao === 'esconder' || acao === 'mostrar') {
    const p = await pessoa(), some = acao === 'esconder', voltam = await denunciasDe(p.jogador);
    await banco.batch([banco.prepare('UPDATE perfis SET removida = ? WHERE jogador = ?').bind(some ? 1 : 0, p.jogador), semDenuncia(p.jogador)]);
    return { frase: some ? `Tirou ${p.apelido} do ranking` : `Pôs ${p.apelido} de volta no ranking`, desfazer: [...(!!p.removida === some ? [] : [{ acao: some ? 'mostrar' : 'esconder', quem: p.jogador }]), ...voltam], jogador: p.jogador };
  }
  if (acao === 'trocar-nome') {
    // O nome antigo fica barrado: sem isso, voltaria no próximo envio, porque ele mora no aparelho da pessoa.
    const p = await pessoa(), voltam = await denunciasDe(p.jogador), { results } = await banco.prepare('SELECT apelido FROM perfis').all<{ apelido: string }>(), usados = new Set(results.map(r => chaveDoNome(r.apelido)));
    const novo = sortearApelidos(50).find(a => !usados.has(chaveDoNome(a)));
    if (!novo) throw new Error('sem apelido livre');
    await banco.batch([
      banco.prepare('INSERT INTO barrados (nome) VALUES (?) ON CONFLICT DO NOTHING').bind(chaveDoNome(p.apelido)),
      banco.prepare('UPDATE perfis SET apelido = ? WHERE jogador = ?').bind(novo, p.jogador), semDenuncia(p.jogador),
    ]);
    return { frase: `Trocou o nome ${p.apelido} por ${novo}`, desfazer: [{ acao: 'devolver-nome', quem: p.jogador, nome: p.apelido }, ...voltam], jogador: p.jogador };
  }
  if (acao === 'devolver-nome') {
    const p = await pessoa(), nome = texto(corpo.nome, 24);
    if (!nome || await banco.prepare('SELECT 1 AS ja FROM perfis WHERE apelido = ? AND jogador <> ?').bind(nome, p.jogador).first()) throw new Falha(409, 'apelido', 'Outra pessoa já usa este nome.');
    await banco.batch([banco.prepare('DELETE FROM barrados WHERE nome = ?').bind(chaveDoNome(nome)), banco.prepare('UPDATE perfis SET apelido = ? WHERE jogador = ?').bind(nome, p.jogador)]);
    return { frase: `Devolveu o nome ${nome}`, jogador: p.jogador };
  }
  if (acao === 'repor-denuncia') {
    const p = await pessoa(), { motivo, apelido, vezes, desde } = corpo;
    if (!MOTIVOS.some(m => m === motivo) || typeof apelido !== 'string' || typeof vezes !== 'number' || typeof desde !== 'number') throw recusar('Denúncia em formato errado.');
    await banco.prepare('INSERT INTO denuncias (jogador, motivo, apelido, vezes, desde) VALUES (?, ?, ?, ?, ?) ON CONFLICT (jogador, motivo) DO UPDATE SET vezes = vezes + excluded.vezes, desde = MIN(desde, excluded.desde)').bind(p.jogador, motivo as string, apelido, vezes, desde).run();
    return { frase: `Reabriu a denúncia de ${p.apelido}`, jogador: p.jogador };
  }
  if (acao === 'apagar') {
    // Sem o apelido no histórico: quem foi apagado não pode continuar aqui.
    await banco.batch(apagarPessoa(banco, (await pessoa()).jogador));
    return { frase: 'Apagou uma pessoa do ranking, com os resultados dela' };
  }
  if (acao === 'resolver') {
    const p = await pessoa(), voltam = await denunciasDe(p.jogador);
    await semDenuncia(p.jogador).run();
    return { frase: `Arquivou a denúncia de ${p.apelido}`, desfazer: voltam, jogador: p.jogador };
  }
  if (acao === 'aceitar') {
    const r = await resultado();
    if (r.situacao !== 'suspeita' && r.situacao !== 'removida') return { frase: '' };
    await banco.prepare("UPDATE resultados SET situacao = 'aceita' WHERE jogador = ? AND dia = ? AND jogo = ? AND situacao IN ('suspeita', 'removida')").bind(...r.chave).run();
    await aceitarConferidas(banco);
    return { frase: `Aceitou o resultado ${r.diz}`, desfazer: r.volta, jogador: r.quem };
  }
  if (acao === 'tirar' || acao === 'repor-resultado') {
    const r = await resultado(), nova = acao === 'tirar' ? 'removida' : (['valida', 'suspeita', 'aceita', 'removida'] as const).find(s => s === corpo.situacao);
    if (!nova) throw recusar('Resultado em formato errado.');
    if (r.situacao === nova) return { frase: '' };
    // As listas prontas só crescem com refazer: tira as linhas da pessoa e põe de novo com o que vale agora.
    await banco.batch([
      banco.prepare('UPDATE resultados SET situacao = ? WHERE jogador = ? AND dia = ? AND jogo = ?').bind(nova === 'aceita' ? 'valida' : nova, ...r.chave),
      banco.prepare('DELETE FROM recordes WHERE jogador = ?').bind(r.quem), ...refazer(banco, r.quem, hoje),
    ]);
    return { frase: `Tirou o resultado ${r.diz}`, desfazer: r.volta, jogador: r.quem };
  }
  if (acao === 'barrar-palavra' || acao === 'barrar-nome') {
    const nome = acao === 'barrar-nome', chave = chaveDoNome(texto(corpo.texto, 24)), diz = nome ? 'o apelido' : 'a palavra';
    // Com uma ou duas letras, quase todo apelido seria recusado.
    if (chave.length < 3) throw recusar('Escreva pelo menos três letras ou números.');
    const nova = await banco.prepare(nome ? 'INSERT INTO barrados (nome) VALUES (?) ON CONFLICT DO NOTHING RETURNING 1 AS sim' : 'INSERT INTO palavras (palavra) VALUES (?) ON CONFLICT DO NOTHING RETURNING 1 AS sim').bind(chave).first();
    return nova ? { frase: `Barrou ${diz} “${chave}”`, desfazer: [{ acao: nome ? 'liberar-nome' : 'liberar-palavra', texto: chave }] } : { frase: '' };
  }
  if (acao === 'liberar-palavra' || acao === 'liberar-nome') {
    const nome = acao === 'liberar-nome', chave = chaveDoNome(texto(corpo.texto, 24));
    await banco.prepare(nome ? 'DELETE FROM barrados WHERE nome = ?' : 'DELETE FROM palavras WHERE palavra = ?').bind(chave).run();
    return { frase: `Liberou ${nome ? 'o apelido' : 'a palavra'} “${chave}”`, desfazer: [{ acao: nome ? 'barrar-nome' : 'barrar-palavra', texto: chave }] };
  }
  if (acao === 'presentear') {
    const carta = cartaDe(corpo.carta), marcada = corpo.quando;
    if (!carta) throw recusar('Escolha uma carta.');
    if (marcada !== undefined && (typeof marcada !== 'number' || !Number.isInteger(marcada) || marcada <= agora || marcada > agora + UM_ANO)) throw recusar('Escolha uma hora que ainda não passou, em até um ano.');
    let para = '', nome = 'todo mundo';
    if (corpo.para !== undefined) {
      const p = typeof corpo.para === 'string' ? await banco.prepare('SELECT jogador, apelido FROM perfis WHERE apelido = ?').bind(corpo.para.trim()).first<{ jogador: string; apelido: string }>() : null;
      if (!p) throw new Falha(404, 'pessoa', 'Não achei esse apelido no ranking. Confira a escrita.');
      para = p.jogador; nome = p.apelido;
    }
    const id = codigoNovo(), quando = typeof marcada === 'number' ? marcada : agora;
    // Dois presentes no mesmo milésimo teriam a mesma hora, e o segundo não seria visto: fica no primeiro milésimo livre.
    const livre: Consulta = banco.prepare(`WITH RECURSIVE t(q) AS (SELECT ?5 UNION ALL SELECT q + 1 FROM t WHERE EXISTS (SELECT 1 FROM presentes WHERE quando = q))
      INSERT INTO presentes (id, jogador, carta, recado, quando) SELECT ?1, ?2, ?3, ?4, MAX(q) FROM t`).bind(id, para, carta.id, texto(corpo.recado, 140), quando);
    await banco.batch([banco.prepare('DELETE FROM presentes WHERE quando < ?').bind(agora - DIAS_DE_PRESENTE * 86_400_000), livre]);
    return { frase: `${quando > agora ? 'Agendou' : 'Deu'} a carta ${carta.nome} para ${nome}`, desfazer: [{ acao: 'tirar-presente', id }], jogador: para };
  }
  if (acao === 'tirar-presente' && typeof corpo.id === 'string') {
    const p = await banco.prepare('DELETE FROM presentes WHERE id = ? RETURNING carta, jogador').bind(corpo.id).first<{ carta: string; jogador: string }>();
    if (!p) throw new Falha(404, 'presente', 'Este presente já saiu da lista.');
    return { frase: `Cancelou o presente ${cartaDe(p.carta)?.nome ?? p.carta}`, jogador: p.jogador };
  }
  if (acao === 'resolver-erro' && typeof corpo.pagina === 'string' && typeof corpo.tipo === 'string' && typeof corpo.detalhe === 'string') {
    await banco.prepare('DELETE FROM erros WHERE pagina = ? AND tipo = ? AND detalhe = ?').bind(corpo.pagina, corpo.tipo, corpo.detalhe).run();
    return { frase: 'Marcou um erro como resolvido' };
  }
  throw recusar('Ação desconhecida.');
}

/** Volta atrás uma linha do histórico. Marca antes de fazer, para dois toques não desfazerem duas vezes; se falhar, a linha volta a valer. */
async function desfazer(banco: Banco, id: unknown, agora: number): Promise<void> {
  const l = typeof id === 'number' ? await banco.prepare('UPDATE historico SET desfeito = 1 WHERE id = ? AND desfeito = 0 AND desfazer IS NOT NULL RETURNING desfazer').bind(id).first<{ desfazer: string }>() : null;
  if (!l) throw new Falha(409, 'desfazer', 'Isto já foi desfeito ou não tem volta.');
  try { for (const corpo of JSON.parse(l.desfazer) as Corpo[]) await fazer(banco, corpo, agora); }
  catch (e) { await banco.prepare('UPDATE historico SET desfeito = 0 WHERE id = ?').bind(id as number).run(); throw e; }
}

/** POST /api/painel com { acao, ... }. Devolve o painel atualizado. */
export const agirNoPainel = atender(fechado, async (c, banco) => {
  const corpo = await lerCorpo(c.request, 4000), agora = Date.now();
  await soDono(c, banco);
  if (corpo.acao === 'sair') return fecharPainel(c, banco);
  if (corpo.acao === 'desfazer') await desfazer(banco, corpo.id, agora);
  else {
    const { frase, desfazer: volta, jogador = '' } = await fazer(banco, corpo, agora);
    if (frase) await banco.prepare('INSERT INTO historico (quando, frase, desfazer, jogador) VALUES (?, ?, ?, ?)').bind(agora, frase, volta?.length ? JSON.stringify(volta) : null, jogador).run();
  }
  esquecerAjustes(banco);
  return responder(await resumir(banco));
}, { chave: 'PAINEL' });
