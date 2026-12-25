// Regras do ranking do desafio do dia. Os endereços ficam em functions/api/.
import { conferirNome, sortearApelidos } from './apelidos.ts';
import { preparar, type Banco } from './banco.ts';
import { desafioDe, type Jogo } from '../jogos/album.ts';
import { limparAvatar } from '../jogos/avatar.ts';

export interface Contexto {
  request: Request;
  /**
   * Criados no painel da Cloudflare. BANCO é a ligação com o D1 e basta para contar os mais jogados.
   * O ranking do desafio só abre se, além dele, RANKING for "ligado"; o login, se CONTAS for "ligado" e houver as chaves do Google.
   */
  env: { BANCO?: Banco; RANKING?: string; CONTAS?: string; GOOGLE_ID?: string; GOOGLE_SEGREDO?: string };
}
/** "pontos" é a onda no Brasa, os pontos nas corridas e os pescadores no Mar Bravo; no geral, a soma dos jogos. "jogos" diz em quantos. */
export interface Linha { posicao: number; apelido: string; pontos: number; avatar: string; jogos: number }
export interface Tabela { total: number; lista: Linha[] }
export interface RespostaRanking { ligado: boolean; dia: number; geral: Tabela; jogos: Record<Jogo, Tabela> }

const JOGOS_DO_RANKING: Jogo[] = ['brasa', 'poeira', 'cerejeira', 'mar-bravo'];
const DIAS_GUARDADOS = 7;
/** Conta sem uso por um ano é apagada. */
const DIAS_DE_CONTA = 365;
const TAMANHO_DA_LISTA = 50;
const PARTIDA_MAIS_LONGA = 6 * 3_600_000;
/** Por hora e por conexão. É alto porque uma escola ou operadora inteira pode sair pela mesma. */
const LIMITES = { partidas: 600, pontos: 300, apagar: 60, jogadas: 600, entrar: 300, salvar: 1200, criarCodigo: 120, abrirCodigo: 60, nomes: 100 };
/** Os que contam por dia, e não por hora. "nomes" são pessoas novas no ranking: cabe uma escola, mas não uma lista inventada. */
const POR_DIA = new Set<keyof typeof LIMITES>(['nomes']);

/** A mesma conta existe em site/src/desafio.ts e em jogos/brasa/src/63-partida.js. */
export const diaDeHoje = (agora: number) => Math.floor((agora - 3 * 3_600_000) / 86_400_000);
/**
 * Menor tempo real, em segundos, para alcançar a onda. Um robô invencível com o jogo a 3x levou
 * cerca de 24 s até a onda 5, 86 s até a 10 e 240 s até a 20; aqui vale por volta de 60% disso.
 */
export const tempoMinimo = (onda: number) => (onda <= 3 ? 0 : 1.6 * onda + 0.28 * onda * onda);
/**
 * Rápido ou alto demais para ser verdade: fica escondido até uma pessoa conferir.
 * O piloto automático faz cerca de 60 pontos por segundo nas corridas e resgata 17 pescadores em três minutos; a folga é grande.
 */
export function suspeita(jogo: Jogo, pontos: number, segundos: number): boolean {
  if (jogo === 'brasa') return pontos > 60 || segundos < tempoMinimo(pontos);
  if (jogo === 'mar-bravo') return pontos > 40 || segundos < pontos * 4;
  return pontos > 60_000 || pontos > segundos * 350;
}
/** No geral, bater a meta do dia vale 100 e o dobro dela vale 200, o máximo por jogo: assim nenhum jogo pesa mais que o outro. */
export const valorNoGeral = (jogo: Jogo, dia: number, pontos: number) => Math.min(200, Math.floor((pontos * 100) / desafioDe(jogo, dia).meta));

export class Falha extends Error {
  status: number;
  codigo: string;
  constructor(status: number, codigo: string, mensagem: string) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
  }
}
export const responder = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

/** Trata o que é igual em todos: banco desligado, erro previsto e erro inesperado. */
export function atender(desligado: unknown, fazer: (c: Contexto, banco: Banco) => Promise<Response>, { chave }: { chave?: 'RANKING' | 'CONTAS' } = {}) {
  return async (c: Contexto): Promise<Response> => {
    const banco = c.env.BANCO;
    if (!banco || (chave && c.env[chave] !== 'ligado') || (chave === 'CONTAS' && !(c.env.GOOGLE_ID && c.env.GOOGLE_SEGREDO))) return responder(desligado);
    try {
      await preparar(banco);
      return await fazer(c, banco);
    } catch (e) {
      if (e instanceof Falha) return responder({ erro: { codigo: e.codigo, mensagem: e.message } }, e.status);
      console.error('servidor:', e instanceof Error ? e.message : e); // sem dados da pessoa
      return responder({ erro: { codigo: 'interno', mensagem: 'Algo falhou aqui. Tente de novo daqui a pouco.' } }, 500);
    }
  };
}

export async function resumo(texto: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export const codigoNovo = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const codigoValido = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v);

export async function lerCorpo(request: Request, tamanho = 1000): Promise<Record<string, unknown>> {
  // Só o próprio site envia: outro site não consegue mandar JSON sem permissão do navegador.
  const origem = request.headers.get('origin');
  if (origem && origem !== new URL(request.url).origin) throw new Falha(403, 'origem', 'Envio recusado.');
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new Falha(415, 'formato', 'Envio em formato errado.');
  if (Number(request.headers.get('content-length')) > tamanho) throw new Falha(413, 'tamanho', 'Envio grande demais.');
  const texto = await request.text();
  if (texto.length > tamanho) throw new Falha(413, 'tamanho', 'Envio grande demais.');
  try {
    const corpo: unknown = JSON.parse(texto);
    if (corpo && typeof corpo === 'object' && !Array.isArray(corpo)) return corpo as Record<string, unknown>;
  } catch {
    // cai na falha abaixo
  }
  throw new Falha(400, 'formato', 'Envio em formato errado.');
}

/** Em IPv6, uma casa recebe milhões de endereços; os quatro primeiros grupos dizem de que conexão se trata. */
export function rede(ip: string): string {
  if (!ip.includes(':')) return ip;
  const [antes = '', depois] = ip.toLowerCase().split('::'), a = antes.split(':').filter(Boolean), d = depois?.split(':').filter(Boolean) ?? [];
  const grupos = depois === undefined ? a : [...a, ...Array<string>(Math.max(0, 8 - a.length - d.length)).fill('0'), ...d];
  return grupos.slice(0, 4).map(g => g.replace(/^0+(?=.)/, '')).join(':');
}

/** Conta os envios da conexão sem guardar o IP: só um resumo que perde o sentido quando o sal do dia some. */
export async function limitar(banco: Banco, request: Request, tipo: keyof typeof LIMITES, agora: number): Promise<void> {
  const dia = diaDeHoje(agora);
  let sal = await banco.prepare('SELECT sal FROM sais WHERE dia = ?').bind(dia).first<{ sal: string }>();
  if (!sal) {
    // Primeiro uso do dia: cria o sal e apaga o que venceu.
    await banco.batch([
      banco.prepare('INSERT INTO sais (dia, sal) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(dia, codigoNovo()),
      banco.prepare('DELETE FROM sais WHERE dia < ?').bind(dia),
      banco.prepare('DELETE FROM limites WHERE dia < ?').bind(dia),
      banco.prepare('DELETE FROM rodadas WHERE dia < ?').bind(dia - 1),
      banco.prepare('DELETE FROM placar WHERE dia < ?').bind(dia - DIAS_GUARDADOS),
      banco.prepare('DELETE FROM pessoas WHERE dia < ?').bind(dia - DIAS_GUARDADOS),
      banco.prepare('DELETE FROM contas WHERE vista < ?').bind(dia - DIAS_DE_CONTA),
      banco.prepare('DELETE FROM sessoes WHERE validade < ?').bind(agora),
      banco.prepare('DELETE FROM codigos WHERE ate < ?').bind(agora),
    ]);
    sal = await banco.prepare('SELECT sal FROM sais WHERE dia = ?').bind(dia).first<{ sal: string }>();
  }
  const hora = POR_DIA.has(tipo) ? 0 : Math.floor(agora / 3_600_000), ip = rede(request.headers.get('cf-connecting-ip') ?? 'local');
  const chave = (await resumo(`${sal?.sal}|${ip}|${tipo}|${hora}`)).slice(0, 32);
  const r = await banco.prepare('INSERT INTO limites (dia, chave, vezes) VALUES (?, ?, 1) ON CONFLICT (dia, chave) DO UPDATE SET vezes = vezes + 1 RETURNING vezes').bind(dia, chave).first<{ vezes: number }>();
  if ((r?.vezes ?? 0) > LIMITES[tipo]) throw new Falha(429, 'limite', POR_DIA.has(tipo) ? 'Muita gente já entrou hoje no ranking por esta conexão. Tente amanhã ou por outra internet.' : 'Muitos envios desta conexão. Tente de novo daqui a uma hora.');
}

/** Lê o dia uma vez e monta a lista de cada jogo e a geral. Quem está escondido ou foi retirado não entra. */
async function montar(banco: Banco, dia: number): Promise<{ geral: (Linha & { jogador: string })[]; jogos: Record<Jogo, (Linha & { jogador: string })[]> }> {
  const { results } = await banco.prepare(`SELECT jogo, jogador, apelido, avatar, pontos, quando FROM placar JOIN pessoas USING (dia, jogador)
    WHERE dia = ? AND situacao = 'valida' AND removida = 0 ORDER BY pontos DESC, quando`).bind(dia).all<{ jogo: Jogo; jogador: string; apelido: string; avatar: string; pontos: number; quando: number }>();
  const jogos = { brasa: [], poeira: [], cerejeira: [], 'mar-bravo': [] } as Record<Jogo, (Linha & { jogador: string })[]>;
  const somas = new Map<string, Linha & { jogador: string; quando: number }>();
  for (const { jogo, quando, ...l } of results) {
    const lista = jogos[jogo], avatar = limparAvatar(l.avatar), valor = valorNoGeral(jogo, dia, l.pontos), s = somas.get(l.jogador);
    lista.push({ ...l, avatar, jogos: 1, posicao: lista.length + 1 });
    if (s) { s.pontos += valor; s.jogos++; s.quando = Math.max(s.quando, quando); } else somas.set(l.jogador, { ...l, avatar, jogos: 1, pontos: valor, quando, posicao: 0 });
  }
  // No empate, fica na frente quem chegou primeiro àquela soma.
  const geral = [...somas.values()].sort((a, b) => b.pontos - a.pontos || a.quando - b.quando).map(({ quando: _, ...l }, i) => ({ ...l, posicao: i + 1 }));
  return { geral, jogos };
}

/** Começo da partida: o servidor marca a hora, para conferir a duração no fim. */
export const comecarPartida = atender({ ligado: false }, async ({ request }, banco) => {
  const agora = Date.now(), dia = diaDeHoje(agora), corpo = await lerCorpo(request);
  const jogo = JOGOS_DO_RANKING.find(j => j === (corpo.jogo ?? 'brasa'));
  if (!jogo) throw new Falha(400, 'dados', 'Este jogo não tem ranking.');
  if (corpo.semente !== dia) throw new Falha(409, 'dia', 'Este não é o desafio de hoje.');
  await limitar(banco, request, 'partidas', agora);
  const id = codigoNovo();
  await banco.prepare('INSERT INTO rodadas (id, dia, jogo, inicio) VALUES (?, ?, ?, ?)').bind(id, dia, jogo, agora).run();
  return responder({ ligado: true, partida: id, apelidos: sortearApelidos(8) }, 201);
}, { chave: 'RANKING' });

export const enviarPontos = atender({ ligado: false }, async ({ request }, banco) => {
  const agora = Date.now(), corpo = await lerCorpo(request);
  // "onda" era o nome do campo quando só o Brasa tinha ranking; pode haver partida aberta com ele.
  const { partida, jogador } = corpo, pontos = corpo.pontos ?? corpo.onda, conferido = conferirNome(corpo.apelido);
  if (!codigoValido(partida) || !codigoValido(jogador) || typeof pontos !== 'number' || !Number.isInteger(pontos) || pontos < 1 || pontos > 999_999) throw new Falha(400, 'dados', 'Pontuação em formato errado.');
  if ('motivo' in conferido) throw new Falha(422, 'apelido', conferido.motivo);
  const apelido = conferido.nome;
  await limitar(banco, request, 'pontos', agora);

  const p = await banco.prepare('SELECT dia, jogo, inicio, usada FROM rodadas WHERE id = ?').bind(partida).first<{ dia: number; jogo: Jogo; inicio: number; usada: number }>();
  if (!p || p.usada || agora - p.inicio > PARTIDA_MAIS_LONGA) throw new Falha(409, 'partida', 'Esta partida não vale mais para o ranking. Jogue de novo.');
  const quem = await resumo(`jogarena|${jogador}`), segundos = Math.round((agora - p.inicio) / 1000);
  const dono = await banco.prepare('SELECT 1 AS ja FROM pessoas WHERE dia = ? AND apelido = ? AND jogador <> ?').bind(p.dia, apelido, quem).first();
  const nomeOcupado = () => new Falha(409, 'apelido-ocupado', 'Alguém já entrou hoje com esse nome. Escolha outro.');
  if (dono) throw nomeOcupado();
  if (!(await banco.prepare('SELECT 1 AS ja FROM pessoas WHERE dia = ? AND jogador = ?').bind(p.dia, quem).first())) await limitar(banco, request, 'nomes', agora);

  const situacao = suspeita(p.jogo, pontos, segundos) ? 'suspeita' : 'valida';
  let marcada: { results: unknown[] } | undefined;
  try {
    // Junto: gravar os pontos e gastar a partida. Fica o melhor resultado do dia em cada jogo; o que a moderação removeu não volta.
    [, , marcada] = await banco.batch([
      // Nome e avatar trocam em todos os jogos, mesmo sem melhorar a marca.
      banco.prepare(`INSERT INTO pessoas (dia, jogador, apelido, avatar) SELECT dia, ?, ?, ? FROM rodadas WHERE id = ? AND usada = 0
        ON CONFLICT (dia, jogador) DO UPDATE SET apelido = excluded.apelido, avatar = excluded.avatar`).bind(quem, apelido, limparAvatar(corpo.avatar), partida),
      banco.prepare(`INSERT INTO placar (dia, jogo, jogador, pontos, segundos, quando, situacao)
        SELECT dia, jogo, ?, ?, ?, ?, ? FROM rodadas WHERE id = ? AND usada = 0
        ON CONFLICT (dia, jogo, jogador) DO UPDATE SET pontos = excluded.pontos, segundos = excluded.segundos, quando = excluded.quando, situacao = excluded.situacao
        WHERE (excluded.situacao = 'valida' AND placar.situacao = 'suspeita') OR (excluded.situacao = placar.situacao AND excluded.pontos > placar.pontos)`)
        .bind(quem, pontos, segundos, agora, situacao, partida),
      banco.prepare('UPDATE rodadas SET usada = 1 WHERE id = ? AND usada = 0 RETURNING id').bind(partida),
    ]);
  } catch (e) {
    if (e instanceof Error && /UNIQUE/i.test(e.message)) throw nomeOcupado();
    throw e;
  }
  if (!marcada?.results.length) throw new Falha(409, 'partida', 'Esta partida não vale mais para o ranking. Jogue de novo.');

  const { geral, jogos } = await montar(banco, p.dia), eu = jogos[p.jogo].find(l => l.jogador === quem), noGeral = geral.find(l => l.jogador === quem);
  if (!eu || !noGeral) return responder({ ligado: true, conferindo: true, dia: p.dia }, 201);
  return responder({
    ligado: true, conferindo: false, dia: p.dia, apelido: eu.apelido, pontos: eu.pontos, posicao: eu.posicao, total: jogos[p.jogo].length,
    geral: { posicao: noGeral.posicao, pontos: noGeral.pontos, total: geral.length },
  }, 201);
}, { chave: 'RANKING' });

const vazia: Tabela = { total: 0, lista: [] };
export const verRanking = atender({ ligado: false, dia: 0, geral: vazia, jogos: { brasa: vazia, poeira: vazia, cerejeira: vazia, 'mar-bravo': vazia } } satisfies RespostaRanking, async (_, banco) => {
  const dia = diaDeHoje(Date.now()), { geral, jogos } = await montar(banco, dia);
  // O código embaralhado de cada pessoa não sai do servidor.
  const cortar = (l: (Linha & { jogador: string })[]): Tabela => ({ total: l.length, lista: l.slice(0, TAMANHO_DA_LISTA).map(({ posicao, apelido, pontos, avatar, jogos: n }) => ({ posicao, apelido, pontos, avatar, jogos: n })) });
  return responder({ ligado: true, dia, geral: cortar(geral), jogos: { brasa: cortar(jogos.brasa), poeira: cortar(jogos.poeira), cerejeira: cortar(jogos.cerejeira), 'mar-bravo': cortar(jogos['mar-bravo']) } } satisfies RespostaRanking);
}, { chave: 'RANKING' });

/** Só quem tem o código, que está no aparelho, apaga os próprios pontos. Funciona também com o ranking fechado. */
export const apagarJogador = atender({ ligado: false }, async ({ request }, banco) => {
  const corpo = await lerCorpo(request);
  if (!codigoValido(corpo.jogador)) throw new Falha(400, 'dados', 'Código em formato errado.');
  await limitar(banco, request, 'apagar', Date.now());
  const quem = await resumo(`jogarena|${corpo.jogador}`);
  await banco.batch([banco.prepare('DELETE FROM placar WHERE jogador = ?').bind(quem), banco.prepare('DELETE FROM pessoas WHERE jogador = ?').bind(quem)]);
  return responder({ ligado: true });
});
