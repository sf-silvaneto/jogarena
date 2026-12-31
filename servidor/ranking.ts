// Regras do ranking do desafio do dia. Os endereços ficam em functions/api/.
import { conferirNome, sortearApelidos } from '../jogos/comum/apelidos.ts';
import { lerAjustes } from './ajustes.ts';
import { preparar, type Banco } from './banco.ts';
import { desafioDe, type Jogo } from '../jogos/comum/album.ts';
import { IDS } from '../jogos/cadastro.ts';
import { limparAvatar } from '../jogos/comum/avatar.ts';
import { chaves, type Periodo } from './periodos.ts';

export interface Contexto {
  request: Request;
  /**
   * Criados no painel da Cloudflare. BANCO é a ligação com o D1 e basta para contar os mais jogados.
   * O ranking do desafio só abre se, além dele, RANKING for "ligado"; o login, se CONTAS for "ligado" e houver as chaves do Google.
   * DONO_EMAIL é o endereço da conta Google que abre o painel. Sem ele, o painel não abre para ninguém.
   */
  env: { BANCO?: Banco; RANKING?: string; CONTAS?: string; GOOGLE_ID?: string; GOOGLE_SEGREDO?: string; DONO_EMAIL?: string };
}
/** "pontos" é a onda no Defenda o Fogo, os pontos nas corridas e os pescadores no Resgate no Temporal; no geral, a soma dos dias e dos jogos. "jogos" diz em quantos jogos. */
export interface Linha { posicao: number; apelido: string; pontos: number; avatar: string; jogos: number }
/** Os do pedido do dono: sem o ano, que os mais jogados têm. */
export const PERIODOS_DO_RANKING = ['hoje', 'semana', 'mes', 'tudo'] as const satisfies readonly Periodo[];
export type PeriodoDoRanking = (typeof PERIODOS_DO_RANKING)[number];
/** "mais" diz que há gente além dos que aparecem. "eu" só vem para quem está no ranking e fora da lista; "faltam" é quanto precisa para passar a pessoa da frente. */
export interface RespostaRanking { ligado: boolean; mais: boolean; lista: Linha[]; eu?: Linha & { faltam: number } }

/** Conta sem uso e pessoa do ranking sem enviar pontos por um ano são apagadas. */
const DIAS_DE_CONTA = 365;
const TAMANHO_DA_LISTA = 50;
/** No geral, a partir daqui o resultado é alto: uma vez e meia a meta do dia. */
const VALOR_ALTO = 150;
const PARTIDA_MAIS_LONGA = 6 * 3_600_000;
/** Por hora e por conexão. É alto porque uma escola ou operadora inteira pode sair pela mesma. */
const LIMITES = { partidas: 600, pontos: 300, apagar: 60, entrar: 300, salvar: 1200, mundos: 1200, criarCodigo: 120, abrirCodigo: 60, nomes: 40, trocas: 5, altas: 15, jogadas: 60, denuncias: 20, denunciaIgual: 1, visitas: 300, fins: 60, erros: 30, presentes: 60 };
/** Os que contam por dia, e não por hora. "nomes" são pessoas novas no ranking: cabe uma turma, mas não a lista inteira.
 * "altas" são pessoas com resultado alto: as que passarem disso esperam uma pessoa conferir. "jogadas" e "fins" são quanto uma conexão soma em cada jogo; o resto não conta.
 * "trocas" é de cada pessoa, e não da conexão: quantas vezes o nome muda no ranking em um dia. Os Termos citam o número. */
const POR_DIA = new Set<keyof typeof LIMITES>(['nomes', 'trocas', 'altas', 'jogadas', 'denuncias', 'denunciaIgual', 'fins', 'erros', 'presentes']);
const CHEIO: Partial<Record<keyof typeof LIMITES, string>> = {
  nomes: 'Muita gente já entrou hoje no ranking por esta conexão. Tente amanhã ou por outra internet.',
  trocas: 'Você já trocou de nome 5 vezes hoje no ranking. Use o nome que está na lista ou tente amanhã.',
  denuncias: 'Já recebemos muitas denúncias desta conexão hoje. Se for urgente, escreva para nós.',
};

/** A mesma conta existe em site/src/desafio.ts e em jogos/defenda-o-fogo/src/63-partida.js. */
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
  if (jogo === 'defenda-o-fogo') return pontos > 60 || segundos < tempoMinimo(pontos);
  if (jogo === 'resgate-no-temporal') return pontos > 40 || segundos < pontos * 4;
  // Uma volta leva mais de 30 segundos, e a corrida mais curta, de duas voltas, mais de um minuto. O máximo, 10 mil, é difícil mas honesto: sete rivais e uma volta no ritmo cheio.
  if (jogo === 'desenhe-e-corra') return pontos > 10_000 || segundos < (pontos > 3000 ? 60 : 28);
  // Maos perfeitas tocam o sino em uns 115 segundos e somam 141; cada bambu leva pelo menos 0,8 segundo.
  if (jogo === 'samurai-saltador') return pontos > 150 || segundos < Math.min(pontos, 106) * 0.8;
  // O piloto automatico, a toda, leva mais de um minuto nos 12 aros e chega perto do maximo, 2800.
  if (jogo === 'voo-na-costa') return pontos > 2800 || segundos < pontos / 60;
  // O piloto perfeito soma uns 38 pontos por segundo na velocidade maxima, e a partida acaba em 9999.
  if (jogo === 'axolote-na-tinta') return pontos > 9999 || segundos < pontos / 45;
  // Cem estrelas, nove saltos, o caminho e a rapidez somam 6.350. Quem joga muito bem faz uns 70 pontos por segundo.
  if (jogo === 'bike-na-ladeira') return pontos > 6500 || segundos < pontos / 90;
  // Quarenta aros, um giro a cada 8 segundos, o voo inteiro rente ao chao e sem encostar. Quem joga muito bem faz uns 32 pontos por segundo.
  if (jogo === 'rasante-na-montanha') return pontos > 7000 || segundos < pontos / 50;
  // Sessenta baloes, descida limpa e rapida e uma manobra a cada pulo. Quem joga muito bem faz uns 77 pontos por segundo.
  if (jogo === 'manobras-na-neve') return pontos > 8000 || segundos < pontos / 110;
  // Caminho, sete rivais e um turbo a cada curva. Quem dirige muito bem leva uns 90 segundos e faz uns 60 pontos por segundo.
  if (jogo === 'kart-dos-bichos') return pontos > 9000 || segundos < pontos / 90;
  // Caminho, curvas e tempo somam 8.000. Quem dirige muito bem leva uns 88 segundos e faz uns 85 pontos por segundo.
  if (jogo === 'rali-na-chuva') return pontos > 8000 || segundos < pontos / 120;
  // Quem joga muito bem soma uns 70 pontos por segundo nos primeiros andares e mais nos fundos; a descida inteira leva mais de 20 minutos.
  if (jogo === 'robos-no-subsolo') return pontos > 300_000 || segundos < pontos / 200;
  // Correr muito bem um trecho leva uns 110 segundos e vale perto de 10.000; quem para no meio leva so o caminho andado.
  if (jogo === 'do-lago-ao-farol') return pontos > 10_000 || segundos < pontos / 120;
  // Uma descida perfeita leva uns 78 segundos e vale perto de 10.000; quem para no meio leva so a nota do que ja fez.
  if (jogo === 'saltos-no-canion') return pontos > 10_000 || segundos < pontos / 160;
  // Um voo perfeito passa de 25.000 em tres minutos. Os pontos vem em saltos, por isso a folga no comeco.
  if (jogo === 'duelo-de-dragoes') return pontos > 40_000 || pontos > 4_000 + segundos * 200;
  // O robo dos testes, que quase nao erra, passa pouco de 2.000 em tres minutos.
  if (jogo === 'vida-na-ilha') return pontos > 6_000 || pontos > 600 + segundos * 30;
  // O robo dos testes, que nunca erra, chega perto de 900 em quatro minutos. O melhor peixe do dia passa de 200.
  if (jogo === 'pesca-em-alto-mar') return pontos > 5_000 || pontos > 500 + segundos * 14;
  // O trecho mais curto leva 67 segundos com o piloto dos testes.
  if (jogo === 'moto-a-mil') return pontos > 8_000 || pontos > 1_000 + segundos * 130;
  // O piloto automatico come a cidade e pega o hamburguer em uns 14 s, com uns 4 mil pontos; quem e muito bom faz uns 5 mil em 45 s.
  if (jogo === 'monstro-guloso') return pontos > 8_000 || pontos > 1_000 + segundos * 300;
  // O piloto Craque dos testes passa pouco de 3.000, e cada tacada leva uns segundos entre mirar e a mesa parar.
  if (jogo === 'sinuca-do-caramelo') return pontos > 5_000 || pontos > 1_200 + segundos * 50;
  // Cada arremesso leva 2,4 segundos entre sair da mao e a bola voltar: cabem 26 em um minuto, de 6 pontos no maximo.
  if (jogo === 'basquete-no-terraco') return pontos > 140 || pontos > 6 + segundos * 2.5;
  if (jogo === 'golfe-das-capivaras') return pontos > 1200 || pontos > 200 + segundos * 6;
  // Vinte jogadas: em 2.400 partidas do robo, a melhor fez 30.700. Reacao longa rende mais, e tambem demora mais.
  if (jogo === 'trinca-do-toto') return pontos > 45_000 || pontos > 4_000 + segundos * 400;
  // Noventa segundos: o caminho vale 1.000, e quem chega em uns 28 s na frente de todos faz perto de 3.600.
  if (jogo === 'pula-pula-nas-nuvens') return pontos > 3_700 || pontos > 600 + segundos * 120;
  // Dois minutos: uma linha longa multiplica bastante, e o piloto dos testes faz uns 13 mil.
  if (jogo === 'skate-no-expediente') return pontos > 80_000 || pontos > 10_000 + segundos * 500;
  // Cinco arremessos de no máximo 40: acima de 190 só com a pedra mais rara e sorte em todos.
  if (jogo === 'pedra-no-rio') return pontos > 190 || pontos > 40 + segundos * 8;
  // Um set tem pelo menos 11 pontos jogados um a um: muitos pontos em poucos segundos não saem de uma partida.
  if (jogo === 'pingue-pongue-relampago') return pontos > segundos * 300 || pontos > 7400 + segundos * 110;
  // Cada metro vale 10 pontos e é subido língua a língua: ninguém chega alto em poucos segundos.
  if (jogo === 'sapo-estagiario') return pontos > 300 + segundos * 80;
  // Cada item vale dezenas de pontos, e a esteira entrega poucos por segundo.
  if (jogo === 'cata-certo') return pontos > 500 + segundos * 150;
  // Cada problema vale no máximo 400 pontos, e ninguém resolve um por segundo.
  if (jogo === 'xadrez-de-caderno') return pontos > 800 + segundos * 120;
  // Cada desafio vale no máximo 400 pontos, e ninguém resolve um por segundo.
  if (jogo === 'rei-cansado') return pontos > 800 + segundos * 120;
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
export function atender(desligado: unknown, fazer: (c: Contexto, banco: Banco) => Promise<Response>, { chave }: { chave?: 'RANKING' | 'CONTAS' | 'PAINEL' } = {}) {
  // O painel usa as mesmas chaves do login, mas continua aberto quando o dono desliga o login ou o ranking por ele.
  const variavel = chave === 'PAINEL' ? 'CONTAS' : chave;
  return async (c: Contexto): Promise<Response> => {
    const banco = c.env.BANCO;
    if (!banco || (variavel && c.env[variavel] !== 'ligado') || (variavel === 'CONTAS' && !(c.env.GOOGLE_ID && c.env.GOOGLE_SEGREDO))) return responder(desligado);
    try {
      await preparar(banco);
      if (chave === 'RANKING' && (await lerAjustes(banco)).semRanking || chave === 'CONTAS' && (await lerAjustes(banco)).semLogin) return responder(desligado);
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
export const codigoValido = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v);

/** O nome sem acento, espaço nem maiúscula: "Zé do Rio" e "ze-do-rio" são o mesmo nome barrado. */
export const chaveDoNome = (nome: string) => nome.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
/** Tudo o que há de uma pessoa do ranking. */
export const apagarPessoa = (banco: Banco, quem: string) => ['perfis', 'resultados', 'recordes', 'denuncias', 'presentes', 'historico'].map(t => banco.prepare(`DELETE FROM ${t} WHERE jogador = ? AND jogador <> ''`).bind(quem));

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

/** De quem é a conta, sem guardar o IP: só um resumo que perde o sentido quando o sal do dia some. */
async function chaveDoLimite(banco: Banco, request: Request, tipo: keyof typeof LIMITES, agora: number, quem?: string, detalhe = ''): Promise<string> {
  const dia = diaDeHoje(agora);
  let sal = await banco.prepare('SELECT sal FROM sais WHERE dia = ?').bind(dia).first<{ sal: string }>();
  if (!sal) {
    // Primeiro uso do dia: cria o sal e apaga o que venceu.
    await banco.batch([
      banco.prepare('INSERT INTO sais (dia, sal) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(dia, codigoNovo()),
      banco.prepare('DELETE FROM sais WHERE dia < ?').bind(dia),
      banco.prepare('DELETE FROM limites WHERE dia < ?').bind(dia),
      banco.prepare('DELETE FROM rodadas WHERE dia < ?').bind(dia - 1),
      ...['resultados', 'recordes', 'denuncias', 'presentes', 'historico'].map(t => banco.prepare(`DELETE FROM ${t} WHERE jogador IN (SELECT jogador FROM perfis WHERE visto < ?)`).bind(dia - DIAS_DE_CONTA)),
      banco.prepare('DELETE FROM perfis WHERE visto < ?').bind(dia - DIAS_DE_CONTA),
      // As listas dos períodos que já passaram.
      banco.prepare('DELETE FROM recordes WHERE periodo NOT IN (?, ?, ?, ?)').bind(...periodosDe(dia).map(p => p.chave)),
      banco.prepare('DELETE FROM contas WHERE vista < ?').bind(dia - DIAS_DE_CONTA),
      banco.prepare('DELETE FROM mundos WHERE conta NOT IN (SELECT id FROM contas)'),
      banco.prepare('DELETE FROM sessoes WHERE validade < ?').bind(agora),
      banco.prepare('DELETE FROM codigos WHERE ate < ?').bind(agora),
      banco.prepare('DELETE FROM sessoes_do_painel WHERE validade < ?').bind(agora),
      banco.prepare('DELETE FROM erros WHERE dia < ?').bind(dia - 90),
      banco.prepare('DELETE FROM historico WHERE quando < ?').bind(agora - 90 * 86_400_000),
      banco.prepare("DELETE FROM contagens WHERE tipo = 'presente' AND item NOT IN (SELECT id FROM presentes)"),
      banco.prepare('DELETE FROM codigos_mundos WHERE codigo NOT IN (SELECT codigo FROM codigos)'),
    ]);
    sal = await banco.prepare('SELECT sal FROM sais WHERE dia = ?').bind(dia).first<{ sal: string }>();
  }
  const hora = POR_DIA.has(tipo) ? 0 : Math.floor(agora / 3_600_000), ip = quem ?? rede(request.headers.get('cf-connecting-ip') ?? 'local');
  return (await resumo(`${sal?.sal}|${ip}|${tipo}|${hora}|${detalhe}`)).slice(0, 32);
}
/** Conta mais um, se ainda couber. Cheio, não grava nada: insistir não gasta o que o banco aceita gravar por dia. */
async function contar(banco: Banco, chave: string, tipo: keyof typeof LIMITES, agora: number): Promise<boolean> {
  return !!(await banco.prepare(`INSERT INTO limites (dia, chave, vezes) VALUES (?, ?, 1) ON CONFLICT (dia, chave) DO UPDATE SET vezes = vezes + 1 WHERE vezes < ${LIMITES[tipo]} RETURNING vezes`).bind(diaDeHoje(agora), chave).first());
}
/** Falso quando a conexão já chegou ao teto. `detalhe` separa as contas, como uma por jogo. */
export const cabe = async (banco: Banco, request: Request, tipo: keyof typeof LIMITES, agora: number, detalhe?: string): Promise<boolean> =>
  contar(banco, await chaveDoLimite(banco, request, tipo, agora, undefined, detalhe), tipo, agora);
/** Se este resultado alto entra direto. Conta pessoas, e não envios: quem já entrou hoje continua melhorando. */
async function altaEntra(banco: Banco, request: Request, agora: number, quem: string): Promise<boolean> {
  const minha = await chaveDoLimite(banco, request, 'altas', agora, undefined, quem);
  if (await banco.prepare('SELECT 1 AS ja FROM limites WHERE dia = ? AND chave = ?').bind(diaDeHoje(agora), minha).first()) return true;
  return (await cabe(banco, request, 'altas', agora)) && contar(banco, minha, 'altas', agora);
}
export async function limitar(banco: Banco, request: Request, tipo: keyof typeof LIMITES, agora: number, quem?: string): Promise<void> {
  if (!(await contar(banco, await chaveDoLimite(banco, request, tipo, agora, quem), tipo, agora))) throw new Falha(429, 'limite', CHEIO[tipo] ?? 'Muitos envios desta conexão. Tente de novo daqui a uma hora.');
}

/** Os períodos do ranking em que o dia cai, com o primeiro e o último dia de cada um. */
function periodosDe(dia: number) {
  const c = chaves(dia), data = new Date(dia * 86_400_000), semana = Number(c.semana.slice(1)), mes = dia - data.getUTCDate() + 1;
  const fimDoMes = Date.UTC(data.getUTCFullYear(), data.getUTCMonth() + 1, 0) / 86_400_000;
  return [{ chave: c.hoje, de: dia, ate: dia }, { chave: c.semana, de: semana, ate: semana + 6 }, { chave: c.mes, de: mes, ate: fimDoMes }, { chave: c.tudo, de: 0, ate: 999_999 }];
}
/**
 * Refaz as linhas da pessoa nas listas prontas a partir dos resultados dela. Nos jogos vale o melhor do período; no geral, a soma dos dias.
 * No empate, fica na frente quem chegou primeiro. Só grava o que mudou, para caber no plano gratuito.
 */
export const refazer = (banco: Banco, quem: string, dia: number) => periodosDe(dia).map(({ chave, de, ate }) => banco.prepare(`INSERT INTO recordes (periodo, lista, jogador, pontos, jogos, quando)
  SELECT * FROM (
    SELECT ?1, jogo, jogador, pontos, 1, quando FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY jogo ORDER BY pontos DESC, quando) AS n FROM resultados WHERE jogador = ?2 AND dia BETWEEN ?3 AND ?4 AND situacao = 'valida') WHERE n = 1
    UNION ALL
    SELECT ?1, 'geral', jogador, SUM(valor), COUNT(DISTINCT jogo), MAX(quando) FROM resultados WHERE jogador = ?2 AND dia BETWEEN ?3 AND ?4 AND situacao = 'valida' GROUP BY jogador
  ) WHERE true
  ON CONFLICT (periodo, lista, jogador) DO UPDATE SET pontos = excluded.pontos, jogos = excluded.jogos, quando = excluded.quando
  WHERE excluded.pontos <> recordes.pontos OR excluded.jogos <> recordes.jogos OR excluded.quando <> recordes.quando`).bind(chave, quem, de, ate));

/** Põe nas listas o que uma pessoa conferiu e aceitou no painel. Quase sempre não há nada, e a consulta não lê nenhuma linha. */
export async function aceitarConferidas(banco: Banco): Promise<void> {
  const { results } = await banco.prepare(`SELECT DISTINCT jogador, dia FROM resultados WHERE situacao = 'aceita' LIMIT 50`).all<{ jogador: string; dia: number }>();
  if (!results.length) return;
  const hoje = diaDeHoje(Date.now()), pessoas = [...new Set(results.map(l => l.jogador))];
  await banco.batch(pessoas.flatMap(j => [banco.prepare(`UPDATE resultados SET situacao = 'valida' WHERE jogador = ? AND situacao = 'aceita'`).bind(j), ...refazer(banco, j, hoje)]));
}

/** Começo da partida: o servidor marca a hora, para conferir a duração no fim. */
export const comecarPartida = atender({ ligado: false }, async ({ request }, banco) => {
  const agora = Date.now(), dia = diaDeHoje(agora), corpo = await lerCorpo(request);
  const jogo = IDS.find(j => j === (corpo.jogo ?? 'defenda-o-fogo'));
  if (!jogo) throw new Falha(400, 'dados', 'Este jogo não tem ranking.');
  if (corpo.semente !== dia) throw new Falha(409, 'dia', 'Este não é o desafio de hoje.');
  const site = await lerAjustes(banco);
  if (site.manutencao || site.fora.includes(jogo)) throw new Falha(409, 'fora', 'Este jogo está fora do ar agora.');
  await limitar(banco, request, 'partidas', agora);
  const id = codigoNovo();
  await banco.prepare('INSERT INTO rodadas (id, dia, jogo, inicio) VALUES (?, ?, ?, ?)').bind(id, dia, jogo, agora).run();
  return responder({ ligado: true, partida: id, apelidos: sortearApelidos(8) }, 201);
}, { chave: 'RANKING' });

export const enviarPontos = atender({ ligado: false }, async ({ request }, banco) => {
  const agora = Date.now(), corpo = await lerCorpo(request);
  // "onda" era o nome do campo quando só o Defenda o Fogo tinha ranking; pode haver partida aberta com ele.
  const { partida, jogador } = corpo, pontos = corpo.pontos ?? corpo.onda, conferido = conferirNome(corpo.apelido);
  if (!codigoValido(partida) || !codigoValido(jogador) || typeof pontos !== 'number' || !Number.isInteger(pontos) || pontos < 1 || pontos > 999_999) throw new Falha(400, 'dados', 'Pontuação em formato errado.');
  if ('motivo' in conferido) throw new Falha(422, 'apelido', conferido.motivo);
  const apelido = conferido.nome;
  await limitar(banco, request, 'pontos', agora);

  const p = await banco.prepare('SELECT dia, jogo, inicio, usada FROM rodadas WHERE id = ?').bind(partida).first<{ dia: number; jogo: Jogo; inicio: number; usada: number }>();
  if (!p || p.usada || agora - p.inicio > PARTIDA_MAIS_LONGA) throw new Falha(409, 'partida', 'Esta partida não vale mais para o ranking. Jogue de novo.');
  const quem = await resumo(`jogarena|${jogador}`), segundos = Math.round((agora - p.inicio) / 1000);
  if (await banco.prepare('SELECT 1 AS ja FROM barrados WHERE nome = ?1 UNION ALL SELECT 1 FROM palavras WHERE instr(?1, palavra) LIMIT 1').bind(chaveDoNome(apelido)).first()) throw new Falha(422, 'apelido', 'Este apelido não pode ser usado. Escolha outro.');
  const dono = await banco.prepare('SELECT 1 AS ja FROM perfis WHERE apelido = ? AND jogador <> ?').bind(apelido, quem).first();
  const nomeOcupado = () => new Falha(409, 'apelido-ocupado', 'Esse nome já é de alguém no ranking. Escolha outro.');
  if (dono) throw nomeOcupado();
  const antes = await banco.prepare('SELECT apelido FROM perfis WHERE jogador = ?').bind(quem).first<{ apelido: string }>();
  if (!antes) await limitar(banco, request, 'nomes', agora);
  else if (antes.apelido !== apelido) await limitar(banco, request, 'trocas', agora, quem);

  await aceitarConferidas(banco);
  const valor = valorNoGeral(p.jogo, p.dia, pontos);
  const situacao = suspeita(p.jogo, pontos, segundos) || (valor >= VALOR_ALTO && !(await altaEntra(banco, request, agora, quem))) ? 'suspeita' : 'valida';
  let marcada: { results: unknown[] } | undefined;
  try {
    // Junto: gravar os pontos e gastar a partida. Fica o melhor resultado do dia em cada jogo; o que a moderação removeu não volta.
    [, , marcada] = await banco.batch([
      // Nome e avatar trocam em todos os jogos, mesmo sem melhorar a marca.
      banco.prepare(`INSERT INTO perfis (jogador, apelido, avatar, visto) SELECT ?, ?, ?, dia FROM rodadas WHERE id = ? AND usada = 0
        ON CONFLICT (jogador) DO UPDATE SET apelido = excluded.apelido, avatar = excluded.avatar, visto = excluded.visto`).bind(quem, apelido, limparAvatar(corpo.avatar), partida),
      banco.prepare(`INSERT INTO resultados (dia, jogo, jogador, pontos, valor, segundos, quando, situacao)
        SELECT dia, jogo, ?, ?, ?, ?, ?, ? FROM rodadas WHERE id = ? AND usada = 0
        ON CONFLICT (jogador, dia, jogo) DO UPDATE SET pontos = excluded.pontos, valor = excluded.valor, segundos = excluded.segundos, quando = excluded.quando, situacao = excluded.situacao
        WHERE (excluded.situacao = 'valida' AND resultados.situacao = 'suspeita') OR (excluded.situacao = resultados.situacao AND excluded.pontos > resultados.pontos)`)
        .bind(quem, pontos, valor, segundos, agora, situacao, partida),
      banco.prepare('UPDATE rodadas SET usada = 1 WHERE id = ? AND usada = 0 RETURNING id').bind(partida),
      ...refazer(banco, quem, p.dia),
    ]);
  } catch (e) {
    if (e instanceof Error && /UNIQUE/i.test(e.message)) throw nomeOcupado();
    throw e;
  }
  if (!marcada?.results.length) throw new Falha(409, 'partida', 'Esta partida não vale mais para o ranking. Jogue de novo.');

  // O lugar de hoje no jogo e no geral. Quem está escondido ou foi retirado não aparece.
  const lugar = (lista: string) => banco.prepare(`SELECT eu.pontos, COUNT(*) AS total, SUM(r.pontos > eu.pontos OR (r.pontos = eu.pontos AND r.quando < eu.quando)) + 1 AS posicao
    FROM recordes eu JOIN perfis m ON m.jogador = eu.jogador AND m.removida = 0 JOIN recordes r ON r.periodo = eu.periodo AND r.lista = eu.lista JOIN perfis p ON p.jogador = r.jogador AND p.removida = 0
    WHERE eu.periodo = ? AND eu.lista = ? AND eu.jogador = ? GROUP BY eu.jogador`).bind(`d${p.dia}`, lista, quem);
  const [noJogo, noGeral] = (await banco.batch<{ pontos: number; total: number; posicao: number }>([lugar(p.jogo), lugar('geral')])).map(x => x.results[0]);
  if (!noJogo || !noGeral) return responder({ ligado: true, conferindo: true, dia: p.dia }, 201);
  return responder({ ligado: true, conferindo: false, dia: p.dia, apelido, ...noJogo, geral: noGeral }, 201);
}, { chave: 'RANKING' });

/** A linha de quem ficou fora dos primeiros. Só lê do lugar da pessoa para cima, para caber no plano gratuito. */
async function minhaLinha(banco: Banco, periodo: string, lista: string, quem: string): Promise<RespostaRanking['eu']> {
  const eu = await banco.prepare(`SELECT apelido, r.pontos, avatar, r.jogos, r.quando FROM recordes r JOIN perfis USING (jogador)
    WHERE r.periodo = ? AND r.lista = ? AND r.jogador = ? AND removida = 0`).bind(periodo, lista, quem).first<Omit<Linha, 'posicao'> & { quando: number }>();
  if (!eu) return undefined;
  const { quando, ...linha } = eu;
  // No empate, fica na frente quem chegou primeiro: para passar, é preciso um a mais.
  const frente = await banco.prepare(`SELECT COUNT(*) AS gente, MIN(r.pontos) AS pontos FROM recordes r JOIN perfis USING (jogador)
    WHERE r.periodo = ?1 AND r.lista = ?2 AND r.pontos >= ?3 AND (r.pontos > ?3 OR r.quando < ?4) AND removida = 0`).bind(periodo, lista, eu.pontos, quando).first<{ gente: number; pontos: number | null }>();
  return { ...linha, avatar: limparAvatar(eu.avatar), posicao: (frente?.gente ?? 0) + 1, faltam: (frente?.pontos ?? eu.pontos) - eu.pontos + 1 };
}

/** GET /api/ranking?lista=drift-na-serra&periodo=semana&primeiros=10. Sem nada, os 50 primeiros de hoje no geral. O código do aparelho vem no cabeçalho x-jogador, nunca no endereço. */
export const verRanking = atender({ ligado: false, mais: false, lista: [] } satisfies RespostaRanking, async ({ request }, banco) => {
  const q = new URL(request.url).searchParams, periodo = PERIODOS_DO_RANKING.find(p => p === (q.get('periodo') ?? 'hoje')), qual = ['geral', ...IDS].find(l => l === (q.get('lista') ?? 'geral'));
  if (!periodo || !qual) throw new Falha(400, 'dados', 'Esta lista não existe.');
  const quantos = [5, 10].find(n => String(n) === q.get('primeiros')) ?? TAMANHO_DA_LISTA;
  await aceitarConferidas(banco);
  // O código embaralhado de cada pessoa não sai do servidor.
  const chave = chaves(diaDeHoje(Date.now()))[periodo], codigo = request.headers.get('x-jogador'), quem = codigoValido(codigo) ? await resumo(`jogarena|${codigo}`) : '';
  const { results } = await banco.prepare(`SELECT jogador, apelido, r.pontos, avatar, r.jogos FROM recordes r JOIN perfis USING (jogador)
    WHERE r.periodo = ? AND r.lista = ? AND removida = 0 ORDER BY r.pontos DESC, r.quando LIMIT ${quantos + 1}`).bind(chave, qual).all<Omit<Linha, 'posicao'> & { jogador: string }>();
  const primeiros = results.slice(0, quantos), lista = primeiros.map(({ jogador: _, ...x }, i) => ({ ...x, avatar: limparAvatar(x.avatar), posicao: i + 1 }));
  const eu = quem && results.length > quantos && !primeiros.some(x => x.jogador === quem) ? await minhaLinha(banco, chave, qual, quem) : undefined;
  return responder({ ligado: true, mais: results.length > quantos, lista, eu } satisfies RespostaRanking);
}, { chave: 'RANKING' });

/** Só quem tem o código, que está no aparelho, apaga os próprios pontos. Funciona também com o ranking fechado. */
export const apagarJogador = atender({ ligado: false }, async ({ request }, banco) => {
  const corpo = await lerCorpo(request);
  if (!codigoValido(corpo.jogador)) throw new Falha(400, 'dados', 'Código em formato errado.');
  await limitar(banco, request, 'apagar', Date.now());
  const quem = await resumo(`jogarena|${corpo.jogador}`);
  await banco.batch(apagarPessoa(banco, quem));
  return responder({ ligado: true });
});
