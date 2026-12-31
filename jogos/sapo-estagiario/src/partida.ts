// As regras, sem desenho, som nem comando: a pontuação que vai para o ranking, o cargo do cartão e a sorte do dia.

/** Cada metro vale 10. Quem chega ao topo ganha mais 1.000 e um bônus que diminui 1 por segundo, até meia hora. */
export const METRO = 10, TOPO = 1000, PRAZO = 1800;
export const pontuar = (metros: number, chegou: boolean, segundos: number) => Math.max(0, Math.round(metros)) * METRO + (chegou ? TOPO + Math.max(0, Math.round(PRAZO - segundos)) : 0);

const CARGOS: [number, string][] = [[0, 'Estagiário sem bolsa'], [10, 'Lambedor júnior'], [22, 'Visitante da sala dos servidores'], [47, 'Lambedor de placar'], [76, 'Limitado por uso'], [102, 'Vice-presidente de se segurar'], [115, 'Sapo-presidente']];
export const cargoDe = (metros: number) => CARGOS.filter(c => metros >= c[0]).pop()![1];

export const tempoDe = (segundos: number) => { const s = Math.round(segundos); return `${Math.floor(s / 60)}min ${s % 60}s`; };

/** Números iguais para todos a partir de um número (mulberry32). */
export function sorteDe(semente: number) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
