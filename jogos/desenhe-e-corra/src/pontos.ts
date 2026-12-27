// A pontuacao: 1.000 por rival que chegou atras e ate 3.000 pelo ritmo da melhor volta. No maximo, 10.000.
import type { CarRace, Track } from './motor/contracts';

export const POR_RIVAL = 1000, DO_RITMO = 3000;
/** O tempo da volta sem erro nenhum, pela linha ideal da pista. Serve de regua para comparar pistas diferentes. */
export function voltaDeReferencia(t: Track): number { const { v } = t.lines[0]; let s = 0; for (let i = 0; i < t.n; i++) s += t.ds / Math.max(5, v[i]!); return s; }
/** Quanto do ritmo a volta fez: zero em uma volta LENTA vezes mais longa que a de referencia, tudo em uma CHEIA vezes. */
const LENTA = 1.8, CHEIA = 1.05;
export function pontosDoRitmo(volta: number, referencia: number): number {
  return volta > 0 && referencia > 0 ? Math.round(DO_RITMO * Math.min(1, Math.max(0, (LENTA - volta / referencia) / (LENTA - CHEIA)))) : 0;
}
/** A volta em que o carro saiu da pista rende metade, para quem esta aprendendo tambem sair com pontos. */
const ritmoDe = (eu: CarRace, ref: number) => Math.max(pontosDoRitmo(eu.bestLap, ref), Math.round(pontosDoRitmo(eu.voltaSuja, ref) / 2));
interface Corrida { track: Track; state: readonly CarRace[] }
/** Antes da bandeirada so conta o ritmo: a posicao ainda pode mudar, e quem para no meio nao chegou na frente de ninguem. */
export function pontosDaCorrida(r: Corrida, referencia = voltaDeReferencia(r.track)): { rivais: number; ritmo: number; total: number } {
  const eu = r.state[0]!, rivais = eu.finished ? r.state.length - eu.pos : 0, ritmo = ritmoDe(eu, referencia);
  return { rivais, ritmo, total: rivais * POR_RIVAL + ritmo };
}
/** O que o placar mostra durante a corrida: os pontos de quem cruzasse a linha agora, neste lugar. */
export function pontosAgora(r: Corrida, referencia: number): number { const eu = r.state[0]!; return (r.state.length - eu.pos) * POR_RIVAL + ritmoDe(eu, referencia); }
