// Particulas, aneis, letreiros que sobem e o tremor da tela. Vem de Rufus Crush, de Brandon Hoult (MIT): game/src/fx.rs.
import { entre, sair, saltar, sorte, umDe, VOLTA, type Ponto } from './contas.ts';
import { BRANCO, LUZ, misturar, NORMAL, type Fig, type Pincel } from './pincel.ts';

interface Particula { f: Fig; x: number; y: number; vx: number; vy: number; peso: number; freio: number; giro: number; roda: number; lado: number; cresce: number; t: number; vida: number; cor: number; luz: boolean }
export interface Letreiro { texto: string; x: number; y: number; sobe: number; t: number; vida: number; lado: number; cor: number; borda: number; giro: number }
interface Anel { x: number; y: number; de: number; ate: number; t: number; vida: number; cor: number }
const FESTA = [0xff5a7a, 0xffd23a, 0x5fd6cb, 0x8fb2ee, 0xc8ea24, 0xee86fb];

/** calmo: "Menos movimento e luzes" ligado. Nada treme, nada pisca e voam menos pedacos. */
export function criarEfeitos(p: Pincel, calmo: () => boolean) {
  const { figs } = p; let soltas: Particula[] = [], letreiros: Letreiro[] = [], aneis: Anel[] = [], tremor = 0, relogio = 0, clarao = 0;
  const por = (f: Fig, x: number, y: number, o: Partial<Particula>) => { soltas.push({ f, x, y, vx: 0, vy: 0, peso: 0, freio: 1, giro: 0, roda: 0, lado: 10, cresce: 1, t: 0, vida: .5, cor: BRANCO, luz: false, ...o }); };
  const some = (t: number) => t > .6 ? 1 - (t - .6) / .4 : 1, vezes = (n: number) => calmo() ? Math.ceil(n / 3) : n;
  return {
    get letreiros() { return letreiros; },
    get clarao() { return clarao; },
    get tremida(): Ponto { const t = relogio * 47; return { x: Math.sin(t) * tremor, y: Math.cos(t * 1.31 + 1) * tremor }; },
    limpar() { soltas = []; letreiros = []; aneis = []; tremor = clarao = 0; },
    por,
    quadro(dt: number) {
      for (const q of soltas) { q.t += dt; if (q.t < 0) continue; q.vy += q.peso * dt; const k = Math.exp(-q.freio * dt); q.vx *= k; q.vy *= k; q.x += q.vx * dt; q.y += q.vy * dt; q.giro += q.roda * dt; }
      soltas = soltas.filter(q => q.t < q.vida); if (soltas.length > 700) soltas.splice(0, soltas.length - 700);
      for (const l of letreiros) { l.t += dt; if (l.t >= 0) { l.y += l.sobe * dt; l.sobe *= Math.exp(-2.5 * dt); } } letreiros = letreiros.filter(l => l.t < l.vida);
      for (const a of aneis) a.t += dt; aneis = aneis.filter(a => a.t < a.vida);
      tremor = Math.max(0, tremor - dt * 26 * (.3 + tremor * .12)); relogio += dt; clarao = Math.max(0, clarao - dt * 2.4);
    },
    pintar() {
      const anel = (a: Anel, forca: number) => { const t = a.t / a.vida, d = entre(a.de, a.ate, sair(t)) * 2 / .84; p.fig(figs.ring!, a.x, a.y, d, d, 0, a.cor, forca * (1 - t * t)); };
      p.jeito(NORMAL); for (const a of aneis) if (a.t >= 0) anel(a, 1);
      for (const q of soltas) { if (q.t < 0) continue; const t = q.t / q.vida, k = q.lado * entre(1, q.cresce, t) / Math.max(q.f.l, q.f.a); p.fig(q.f, q.x, q.y, q.f.l * k, q.f.a * k, q.giro, q.cor, some(t)); }
      p.jeito(LUZ); for (const q of soltas) { if (q.t < 0 || !q.luz) continue; const t = q.t / q.vida, d = q.lado * entre(1, q.cresce, t) * 2.6; p.fig(figs.glow!, q.x, q.y, d, d, 0, q.cor, .45 * some(t)); }
      for (const a of aneis) if (a.t >= 0) anel(a, .5); p.jeito(NORMAL);
    },
    treme(n: number) { if (!calmo()) tremor = Math.max(tremor, n); },
    clareia(n: number) { if (!calmo()) clarao = Math.max(clarao, n); },
    /** Pedacinhos voando para todo lado. */
    estoura(x: number, y: number, cor: number, n: number, forca: number, lado: number) {
      for (let i = 0; i < vezes(n); i++) { const a = sorte(0, VOLTA), v = forca * sorte(.45, 1), estrela = Math.random() < .35; por(estrela ? figs.p_star! : figs.p_dot!, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - forca * .25, peso: forca * 2.6, freio: 2.2, giro: sorte(0, 6), roda: sorte(-8, 8), lado: lado * sorte(.6, 1) * (estrela ? 1.5 : 1), cresce: .25, vida: sorte(.35, .6), cor: estrela ? misturar(cor, BRANCO, .55) : cor, luz: estrela }); }
    },
    faisca(x: number, y: number, perto: number, n: number, lado: number, cor: number) {
      for (let i = 0; i < n; i++) por(figs.p_spark!, x + sorte(-perto, perto), y + sorte(-perto, perto), { vy: -perto * .4, giro: sorte(0, 3), roda: sorte(-3, 3), lado: lado * sorte(.5, 1), cresce: 0, t: -sorte(0, .25), vida: sorte(.3, .6), cor, luz: true });
    },
    /** Agua: de quem nada, ou de quem se sacode. */
    respinga(x: number, y: number, n: number, forca: number, lado: number) {
      for (let i = 0; i < vezes(n); i++) { const a = sorte(-Math.PI, 0), v = sorte(.35, 1) * forca, vx = Math.cos(a) * v * 1.3, vy = Math.sin(a) * v; por(figs.p_drop!, x + sorte(-lado, lado), y + sorte(-lado, lado) * .5, { vx, vy, peso: forca * 2.6, freio: .6, giro: Math.atan2(vx, -vy), lado: lado * sorte(.5, 1.1), cresce: .7, vida: sorte(.45, .9), cor: Math.random() < .3 ? BRANCO : 0x9fdcff }); }
    },
    poeira(x: number, y: number, lado: number, vx: number, vy: number, cor: number) { por(figs.p_puff!, x, y, { vx: vx + sorte(-lado, lado) * .6, vy: vy + sorte(-lado, 0), peso: -lado * .8, freio: 2.5, giro: sorte(0, 6), roda: sorte(-1.5, 1.5), lado: lado * sorte(.7, 1.1), cresce: 1.7, vida: sorte(.35, .6), cor }); },
    /** Pedacos de papelao ou de lama. */
    pedacos(f: Fig, x: number, y: number, cor: number, n: number, forca: number, lado: number, peso: number) {
      for (let i = 0; i < vezes(n); i++) { const a = sorte(0, VOLTA), v = forca * sorte(.4, 1); por(f, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - forca * .5, peso, freio: 1.2, giro: sorte(0, 6), roda: sorte(-10, 10), lado: lado * sorte(.6, 1.1), cresce: .6, vida: sorte(.45, .8), cor }); }
    },
    festa(x0: number, x1: number, y: number, n: number, u: number) {
      for (let i = 0; i < vezes(n); i++) { const f = umDe([figs.p_bit!, figs.p_star!, figs.p_paw!, figs.p_heart!]); por(f, sorte(x0, x1), y - sorte(0, 60 * u), { vx: sorte(-60, 60) * u, vy: sorte(40, 200) * u, peso: 240 * u, freio: 1.6, giro: sorte(0, 6), roda: sorte(-7, 7), lado: sorte(9, 17) * u, cresce: .8, t: -sorte(0, .9), vida: sorte(1.6, 2.8), cor: f === figs.p_heart ? BRANCO : umDe(FESTA) }); }
    },
    coracoes(o: Ponto, n: number, u: number) { for (let i = 0; i < n; i++) por(figs.p_heart!, o.x + sorte(-18, 18) * u, o.y + sorte(-8, 8) * u, { vx: sorte(-20, 20) * u, vy: -sorte(40, 70) * u, peso: -20 * u, freio: .8, giro: sorte(-.3, .3), lado: sorte(12, 20) * u, cresce: 1.3, t: -i * .12, vida: 1.2 }); },
    anel(x: number, y: number, de: number, ate: number, vida: number, cor: number, espera = 0) { aneis.push({ x, y, de, ate, t: -espera, vida, cor }); },
    /** Letreiro que aparece, sobe e some. */
    letreiro(texto: string, x: number, y: number, lado: number, cor: number, borda: number, vida: number): Letreiro { const l: Letreiro = { texto, x, y, sobe: -lado * 1.1, t: 0, vida, lado, cor, borda, giro: 0 }; letreiros.push(l); return l; },
  };
}
export const pulo = (l: Letreiro) => ({ lado: l.lado * saltar(l.t / .22), forca: l.t / l.vida > .7 ? 1 - (l.t / l.vida - .7) / .3 : 1 });
export type Efeitos = ReturnType<typeof criarEfeitos>;
