// Regras do ranking do desafio do dia. Os endereços ficam em functions/api/.
import { conferirNome, sortearApelidos } from './apelidos.ts';
import { preparar, type Banco } from './banco.ts';
import { limparAvatar } from '../jogos/avatar.ts';

export interface Contexto {
  request: Request;
  /**
   * Criados no painel da Cloudflare. BANCO é a ligação com o D1 e basta para contar os mais jogados.
   * O ranking do desafio só abre se, além dele, RANKING for "ligado"; o login, se CONTAS for "ligado" e houver as chaves do Google.
   */
  env: { BANCO?: Banco; RANKING?: string; CONTAS?: string; GOOGLE_ID?: string; GOOGLE_SEGREDO?: string };
}
export interface Linha { posicao: number; apelido: string; onda: number; avatar: string }
export interface RespostaRanking { ligado: boolean; dia: number; total: number; lista: Linha[] }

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
const ONDA_INCOMUM = 60;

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
      banco.prepare('DELETE FROM partidas WHERE dia < ?').bind(dia - 1),
      banco.prepare('DELETE FROM pontos WHERE dia < ?').bind(dia - DIAS_GUARDADOS),
      banco.prepare('DELETE FROM aparencias WHERE dia < ?').bind(dia - DIAS_GUARDADOS),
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

/** Começo da partida: o servidor marca a hora, para conferir a duração no fim. */
export const comecarPartida = atender({ ligado: false }, async ({ request }, banco) => {
  const agora = Date.now(), dia = diaDeHoje(agora), corpo = await lerCorpo(request);
  if (corpo.semente !== dia) throw new Falha(409, 'dia', 'Este mapa não é o desafio de hoje.');
  await limitar(banco, request, 'partidas', agora);
  const id = codigoNovo();
  await banco.prepare('INSERT INTO partidas (id, dia, inicio) VALUES (?, ?, ?)').bind(id, dia, agora).run();
  return responder({ ligado: true, partida: id, apelidos: sortearApelidos(8) }, 201);
}, { chave: 'RANKING' });

export const enviarPontos = atender({ ligado: false }, async ({ request }, banco) => {
  const agora = Date.now(), corpo = await lerCorpo(request);
  const { partida, jogador, onda } = corpo, conferido = conferirNome(corpo.apelido);
  if (!codigoValido(partida) || !codigoValido(jogador) || typeof onda !== 'number' || !Number.isInteger(onda) || onda < 1 || onda > 999) throw new Falha(400, 'dados', 'Pontuação em formato errado.');
  if ('motivo' in conferido) throw new Falha(422, 'apelido', conferido.motivo);
  const apelido = conferido.nome;
  await limitar(banco, request, 'pontos', agora);

  const p = await banco.prepare('SELECT dia, inicio, usada FROM partidas WHERE id = ?').bind(partida).first<{ dia: number; inicio: number; usada: number }>();
  if (!p || p.usada || agora - p.inicio > PARTIDA_MAIS_LONGA) throw new Falha(409, 'partida', 'Esta partida não vale mais para o ranking. Jogue de novo.');
  const quem = await resumo(`jogarena|${jogador}`), segundos = Math.round((agora - p.inicio) / 1000);
  const dono = await banco.prepare('SELECT jogador FROM pontos WHERE dia = ? AND apelido = ? COLLATE NOCASE AND jogador <> ?').bind(p.dia, apelido, quem).first<{ jogador: string }>();
  const nomeOcupado = () => new Falha(409, 'apelido-ocupado', 'Alguém já entrou hoje com esse nome. Escolha outro.');
  if (dono) throw nomeOcupado();
  if (!(await banco.prepare('SELECT 1 AS ja FROM pontos WHERE dia = ? AND jogador = ?').bind(p.dia, quem).first())) await limitar(banco, request, 'nomes', agora);

  const situacao = segundos < tempoMinimo(onda) || onda > ONDA_INCOMUM ? 'suspeita' : 'valida';
  let marcada: { results: unknown[] } | undefined;
  try {
    // Junto: gravar os pontos e gastar a partida. Fica a melhor onda do dia; o que a moderação removeu não volta.
    [, marcada] = await banco.batch([
      banco.prepare(`INSERT INTO pontos (dia, jogador, apelido, onda, segundos, quando, situacao)
        SELECT dia, ?, ?, ?, ?, ?, ? FROM partidas WHERE id = ? AND usada = 0
        ON CONFLICT (dia, jogador) DO UPDATE SET apelido = excluded.apelido, onda = excluded.onda, segundos = excluded.segundos, quando = excluded.quando, situacao = excluded.situacao
        WHERE (excluded.situacao = 'valida' AND pontos.situacao = 'suspeita') OR (excluded.situacao = pontos.situacao AND excluded.onda > pontos.onda)`)
        .bind(quem, apelido, onda, segundos, agora, situacao, partida),
      banco.prepare('UPDATE partidas SET usada = 1 WHERE id = ? AND usada = 0 RETURNING id').bind(partida),
      // Nome e avatar trocam mesmo sem melhorar a onda; o que a moderação removeu fica como está.
      banco.prepare(`UPDATE pontos SET apelido = ? WHERE dia = ? AND jogador = ? AND situacao <> 'removida'`).bind(apelido, p.dia, quem),
      banco.prepare('INSERT INTO aparencias (dia, jogador, avatar) VALUES (?, ?, ?) ON CONFLICT (dia, jogador) DO UPDATE SET avatar = excluded.avatar').bind(p.dia, quem, limparAvatar(corpo.avatar)),
    ]);
  } catch (e) {
    if (e instanceof Error && /UNIQUE/i.test(e.message)) throw nomeOcupado();
    throw e;
  }
  if (!marcada?.results.length) throw new Falha(409, 'partida', 'Esta partida não vale mais para o ranking. Jogue de novo.');

  const meu = await banco.prepare('SELECT apelido, onda, quando, situacao FROM pontos WHERE dia = ? AND jogador = ?').bind(p.dia, quem).first<{ apelido: string; onda: number; quando: number; situacao: string }>();
  if (!meu || meu.situacao !== 'valida') return responder({ ligado: true, conferindo: true, dia: p.dia }, 201);
  const n = await banco.prepare(`SELECT COUNT(*) AS total, SUM(onda > ?1 OR (onda = ?1 AND quando < ?2)) AS antes FROM pontos WHERE dia = ?3 AND situacao = 'valida'`).bind(meu.onda, meu.quando, p.dia).first<{ total: number; antes: number }>();
  return responder({ ligado: true, conferindo: false, dia: p.dia, apelido: meu.apelido, onda: meu.onda, posicao: (n?.antes ?? 0) + 1, total: n?.total ?? 1 }, 201);
}, { chave: 'RANKING' });

export const verRanking = atender({ ligado: false, dia: 0, total: 0, lista: [] } satisfies RespostaRanking, async (_, banco) => {
  const dia = diaDeHoje(Date.now());
  const [linhas, total] = await banco.batch<{ apelido: string; onda: number; avatar: string | null; total: number }>([
    banco.prepare(`SELECT apelido, onda, avatar FROM pontos LEFT JOIN aparencias USING (dia, jogador) WHERE dia = ? AND situacao = 'valida' ORDER BY onda DESC, quando LIMIT ${TAMANHO_DA_LISTA}`).bind(dia),
    banco.prepare(`SELECT COUNT(*) AS total FROM pontos WHERE dia = ? AND situacao = 'valida'`).bind(dia),
  ]);
  const lista = (linhas?.results ?? []).map((l, i) => ({ posicao: i + 1, apelido: l.apelido, onda: l.onda, avatar: limparAvatar(l.avatar) }));
  return responder({ ligado: true, dia, total: total?.results[0]?.total ?? 0, lista } satisfies RespostaRanking);
}, { chave: 'RANKING' });

/** Só quem tem o código, que está no aparelho, apaga os próprios pontos. Funciona também com o ranking fechado. */
export const apagarJogador = atender({ ligado: false }, async ({ request }, banco) => {
  const corpo = await lerCorpo(request);
  if (!codigoValido(corpo.jogador)) throw new Falha(400, 'dados', 'Código em formato errado.');
  await limitar(banco, request, 'apagar', Date.now());
  const quem = await resumo(`jogarena|${corpo.jogador}`);
  await banco.batch([banco.prepare('DELETE FROM pontos WHERE jogador = ?').bind(quem), banco.prepare('DELETE FROM aparencias WHERE jogador = ?').bind(quem)]);
  return responder({ ligado: true });
});
