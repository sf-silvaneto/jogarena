// O que se mexe no cenario: nuvens, borboletas, folhas, chuva, poeira no sol, vaga-lumes. Cada um depende so do relogio, entao nao ha nada a guardar.
// Vem de Rufus Crush, de Brandon Hoult (MIT): game/src/ambient.rs.
import type { Lugar } from '../regras/fases.ts';
import { prender, VOLTA } from './contas.ts';
import { BRANCO, LUZ, NORMAL, type Pincel } from './pincel.ts';

/** Um numero sempre igual, de 0 a 1, para a coisa i. */
function h(i: number, sal: number): number { let x = Math.imul(i, 0x9e3779b1) ^ (Math.imul(sal, 0x85ebca6b) + 0x12345678); x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; x = Math.imul(x, 0x297a2d39); x ^= x >>> 15; return (x >>> 8) / 0x1000000; }
const parte = (x: number) => x - Math.floor(x), borda = (x: number) => prender(Math.min(x / .07, (1 - x) / .07)), sen = Math.sin;

export function pintarAmbiente(p: Pincel, lugar: Lugar, X: number, Y: number, L: number, A: number, t: number, u: number) {
  const { figs } = p, px = (x: number) => X + x * L, py = (y: number) => Y + y * A; p.jeito(NORMAL);
  if (lugar === 'quintal' || lugar === 'parque' || lugar === 'lago') for (let i = 0; i < 3; i++) { const x = parte(h(i, 1) + t * (.004 + .004 * h(i, 2))) * 1.5 - .25, w = (84 + 60 * h(i, 4)) * u; p.fig(figs.cloud!, px(x), py(.05 + .2 * h(i, 3)), w, w / 2, 0, BRANCO, .8 * borda(x)); }
  if (lugar === 'quintal') for (let i = 0; i < 3; i++) { const x = parte(h(i, 11) + t * (.018 + .014 * h(i, 12))) * 1.2 - .1, y = .5 + .16 * h(i, 13) + .07 * sen(t * (.9 + h(i, 14)) + h(i, 15) * VOLTA), s = (17 + 6 * h(i, 17)) * u; p.fig(figs.butterfly!, px(x), py(y), s * (Math.abs(sen(t * 13 + h(i, 16) * VOLTA)) * .85 + .15), s, .25 * sen(t * 2 + i), [0xffd6ec, 0xfff2a0, 0xbfe6ff][i]!, borda(x)); }
  if (lugar === 'quintal' || lugar === 'parque') { const q = lugar === 'quintal', cores = q ? [0xffc4de, 0xffffff, 0xffe08a] : [0x8fd45a, 0xf2b43a, 0xe8763a]; for (let i = 0; i < (q ? 5 : 8); i++) { const y = parte(h(i, 21) + t * (.045 + .04 * h(i, 22))), x = h(i, 23) + .05 * sen(t * (.8 + h(i, 24)) + h(i, 25) * VOLTA) - .08 * y, s = (9 + 7 * h(i, 26)) * u; p.fig(q ? figs.p_petal! : figs.p_leaf!, px(x), py(y * .92), s, s, t * (1 + h(i, 27)) + h(i, 28) * VOLTA, cores[i % 3], .9 * prender(Math.min(y / .1, (.95 - y) / .15)) * borda(x)); } }
  if (lugar === 'lama') for (let i = 0; i < 26; i++) { const y = parte(h(i, 31) + t * (1.3 + .7 * h(i, 32))), x = h(i, 33) * 1.15 - .2 * y; p.fig(figs.p_drop!, px(x), py(y * .94), 3.2 * u, (13 + 8 * h(i, 34)) * u, .21, 0xd6e8ff, .5 * (1 - y) * borda(prender(x))); }
  p.jeito(LUZ);
  if (lugar !== 'lama' && lugar !== 'noite') { const casa = lugar === 'casa', k = casa ? .11 : .15, x = px(casa ? .62 : .86), y = py(-.08), s = A * 2.5; p.fig(figs.rays!, x, y, s, s, .3 + .08 * sen(t * .23), 0xfff3c4, k); p.fig(figs.rays!, x, y, s * .7, s * .7, -.2 - .1 * sen(t * .17), BRANCO, k * .7); }
  if (lugar === 'lago') for (let i = 0; i < 12; i++) { const b = Math.max(0, sen(t * (1.4 + 2.2 * h(i, 41)) + h(i, 42) * VOLTA)) ** 4, s = (9 + 9 * h(i, 45)) * u * (.5 + .5 * b); p.fig(figs.p_spark!, px(.05 + .9 * h(i, 43)), py(.5 + .3 * h(i, 44)), s, s, 0, BRANCO, .9 * b); }
  if (lugar === 'casa') for (let i = 0; i < 12; i++) { const y = parte(h(i, 51) - t * (.012 + .014 * h(i, 52))), x = .42 + .5 * h(i, 53) + .03 * sen(t * .6 + h(i, 54) * VOLTA), s = (4 + 5 * h(i, 57)) * u * 2.2; p.fig(figs.glow!, px(x), py(.1 + .75 * y), s, s, 0, 0xfff0c0, .55 * (.45 + .55 * Math.abs(sen(t * (.8 + h(i, 55)) + h(i, 56) * VOLTA))) * borda(x)); }
  if (lugar === 'noite') {
    for (let i = 0; i < 16; i++) { const b = .35 + .65 * sen(t * (.9 + 1.8 * h(i, 61)) + h(i, 62) * VOLTA) ** 2, s = (6 + 8 * h(i, 65)) * u * b; p.fig(figs.p_spark!, px(h(i, 63)), py(.03 + .42 * h(i, 64)), s, s, 0, 0xeaf2ff, .85 * b); }
    for (let i = 0; i < 7; i++) { const x = h(i, 71) + .09 * sen(t * (.3 + .3 * h(i, 72)) + h(i, 73) * VOLTA), y = .56 + .3 * h(i, 74) + .05 * sen(t * (.5 + .4 * h(i, 75)) + h(i, 76) * VOLTA), f = Math.max(0, sen(t * (1.1 + h(i, 77)) + h(i, 78) * VOLTA)) ** 1.5 * borda(prender(x)); p.fig(figs.glow!, px(x), py(y), 26 * u, 26 * u, 0, 0xd8ff6a, .8 * f); p.fig(figs.p_dot!, px(x), py(y), 4.5 * u, 4.5 * u, 0, 0xf6ffd0, f); }
  }
  p.jeito(NORMAL);
}

/** Manchas de luz grandes, atras do tabuleiro. */
export function pintarManchas(p: Pincel, X: number, Y: number, L: number, A: number, t: number, u: number, cor: number) {
  const { figs } = p, x = X + L / 2, y = Y + A * .42, d = A * 1.9; p.jeito(LUZ); p.fig(figs.rays!, x, y, d, d, t * .05, cor, .2); p.fig(figs.rays!, x, y, d * .7, d * .7, -t * .035, cor, .14);
  for (let i = 0; i < 6; i++) { const s = (230 + 190 * h(i, 87)) * u; p.fig(figs.glow!, X + L * (h(i, 81) + .22 * sen(t * (.07 + .06 * h(i, 82)) + h(i, 83) * VOLTA)), Y + A * (h(i, 84) + .16 * Math.cos(t * (.05 + .05 * h(i, 85)) + h(i, 86) * VOLTA)), s, s, 0, cor, .2 + .1 * h(i, 88)); }
  p.jeito(NORMAL);
}
