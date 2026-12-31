// Os sons e a musica, feitos em conta: osciladores e envelopes, sem nenhum arquivo de audio. Vem de Rufus Crush, de Brandon Hoult (MIT): game/src/synth.rs.
export const TAXA = 22050;
const { PI } = Math, TAU = PI * 2, sen = Math.sin;
type Onda = 'seno' | 'triangulo' | 'serra' | 'quadrada' | 'corda';
type Curva = (t: number) => number;

function onda(o: Onda, fase: number): number {
  const p = fase - Math.floor(fase);
  return o === 'seno' ? sen(p * TAU) : o === 'triangulo' ? 1 - 4 * Math.abs(p - .5) : o === 'serra' ? 2 * p - 1 : o === 'quadrada' ? p < .5 ? .7 : -.7 : .72 * sen(p * TAU) + .24 * sen(p * 2 * TAU) + .1 * sen(p * 3 * TAU);
}
const prender = (v: number) => Math.min(1, Math.max(0, v));
/** Entra rapido e vai sumindo. */
const some = (t: number, dura: number, entra: number) => Math.min(1, t / entra) * Math.exp(-t * 5 / dura) * prender((dura - t) / .006);
/** Entra, segura e solta. */
const segura = (t: number, dura: number, entra: number, solta: number) => Math.min(1, t / entra) * prender((dura - t) / solta);
const nota = (n: number) => 440 * 2 ** ((n - 69) / 12);

class Fita {
  s: Float32Array<ArrayBuffer>; volta = false;
  constructor(seg: number) { this.s = new Float32Array(Math.floor(seg * TAXA)); }
  private somar(i: number, v: number) { const n = this.s.length; if (i < n) this.s[i]! += v; else if (this.volta) this.s[i % n]! += v; }
  tom(em: number, dura: number, o: Onda, freq: Curva, forca: Curva) { const de = Math.floor(em * TAXA), n = Math.floor(dura * TAXA); let fase = 0; for (let k = 0; k < n; k++) { const t = k / TAXA; fase += freq(t) / TAXA; this.somar(de + k, onda(o, fase) * forca(t)); } }
  chiado(em: number, dura: number, semente: number, forca: Curva) { const de = Math.floor(em * TAXA), n = Math.floor(dura * TAXA); let x = Math.imul(semente, 2654435761) >>> 0 || 1; for (let k = 0; k < n; k++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; this.somar(de + k, ((x >>> 8) / 0x800000 - 1) * forca(k / TAXA)); } }
  graves(corte: number) { const a = 1 - Math.exp(-TAU * corte / TAXA); let y = 0; for (let i = 0; i < this.s.length; i++) this.s[i] = y += a * (this.s[i]! - y); }
  agudos(corte: number) { const a = 1 - Math.exp(-TAU * corte / TAXA); let y = 0; for (let i = 0; i < this.s.length; i++) { y += a * (this.s[i]! - y); this.s[i]! -= y; } }
  apertar(g: number) { for (let i = 0; i < this.s.length; i++) this.s[i] = Math.tanh(this.s[i]! * g); }
  juntar(o: Fita, em: number, g: number) { const de = Math.floor(em * TAXA); for (let k = 0; k < o.s.length; k++) this.somar(de + k, o.s[k]! * g); }
  /** Deixa no volume certo, com as pontas macias para nao estalar. */
  fechar(pico: number) { let m = 1e-6; for (const v of this.s) m = Math.max(m, Math.abs(v)); const k = pico / m, n = this.s.length, f = this.volta ? 0 : Math.min(Math.floor(.004 * TAXA), n >> 1); for (let i = 0; i < n; i++) this.s[i]! *= k * (i < f ? i / f : i >= n - f ? (n - 1 - i) / f : 1); return this.s; }
}

const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16];
function sino(b: Fita, em: number, f: number, dura: number, forca: number) { b.tom(em, dura, 'seno', () => f, t => forca * some(t, dura, .002)); b.tom(em, dura * .6, 'seno', () => f * 2.76, t => forca * .28 * some(t, dura * .6, .002)); b.tom(em, dura * .35, 'seno', () => f * 5.4, t => forca * .12 * some(t, dura * .35, .001)); }
function latido(tom: number): Fita {
  const b = new Fita(.26), f = (t: number) => tom * (225 + 300 * Math.exp(-t * 20)), e = (t: number) => Math.min(1, t / .008) * (t < .07 ? 1 : Math.exp(-(t - .07) * 21)) * (1 - .28 * (.5 + .5 * sen(t * TAU * 68)));
  b.tom(0, .25, 'serra', f, t => .6 * e(t)); b.tom(0, .25, 'quadrada', t => f(t) * .5, t => .2 * e(t)); b.chiado(0, .07, 7, t => .5 * (1 - t / .07)); b.graves(2100); b.graves(3200); b.apertar(1.7); return b;
}
const pop = (i: number) => () => { const f = 523.25 * 2 ** (ESCALA[i]! / 12), b = new Fita(.2); b.tom(0, .19, 'corda', () => f, t => some(t, .19, .003)); b.tom(0, .05, 'seno', () => f * 3, t => .3 * some(t, .05, .001)); return b.fechar(.8); };
const pata = (i: number) => () => { const f = 1046.5 * [1, 1.26, 1.5][i]!, b = new Fita(.7); sino(b, 0, f, .6, 1); sino(b, .05, f * 2, .5, .4); return b.fechar(.55); };

export const SONS = {
  pop0: pop(0), pop1: pop(1), pop2: pop(2), pop3: pop(3), pop4: pop(4), pop5: pop(5), pop6: pop(6), pop7: pop(7), pata0: pata(0), pata1: pata(1), pata2: pata(2),
  troca() { const b = new Fita(.12); b.tom(0, .11, 'seno', t => 360 + 4200 * t, t => some(t, .11, .01)); b.chiado(0, .1, 3, t => .25 * some(t, .1, .02)); b.agudos(300); return b.fechar(.4); },
  naoVai() { const b = new Fita(.26); b.tom(0, .11, 'triangulo', () => 196, t => some(t, .11, .004)); b.tom(.1, .15, 'triangulo', () => 139, t => some(t, .15, .004)); return b.fechar(.6); },
  pousa() { const b = new Fita(.08); b.tom(0, .075, 'seno', t => 150 - 900 * t, t => some(t, .075, .002)); return b.fechar(.5); },
  latido: () => latido(1).fechar(.85),
  latidos() { const b = new Fita(.5); b.juntar(latido(1.04), 0, 1); b.juntar(latido(.93), .21, 1); return b.fechar(.85); },
  apito() { const b = new Fita(.3); for (const [em, dura, base, curva, forca] of [[0, .13, 1500, 1100, 1], [.15, .12, 1250, 750, .75]] as const) { const f = (t: number) => base + curva * sen(PI * t / dura); b.tom(em, dura, 'seno', f, t => forca * segura(t, dura, .008, .03)); b.tom(em, dura, 'seno', t => f(t) * 2, t => forca * .22 * segura(t, dura, .008, .03)); } return b.fechar(.5); },
  corre() { const b = new Fita(.5); b.chiado(0, .45, 11, t => .5 * sen(PI * t / .45) ** 2); b.agudos(900); b.tom(0, .42, 'seno', t => 420 * (1 + 2.6 * t / .42), t => .35 * segura(t, .42, .03, .12)); for (let k = 0; k * .043 < .4; k++) b.tom(k * .043, .012, 'triangulo', () => 1900, t => .32 * (1 - t / .012)); return b.fechar(.55); },
  bum() { const b = new Fita(.55); b.chiado(0, .25, 5, t => .6 * some(t, .25, .002)); b.graves(900); b.tom(0, .5, 'seno', t => 45 + 85 * Math.exp(-t * 9), t => some(t, .5, .003)); return b.fechar(.9); },
  sinos() { const b = new Fita(.75); sino(b, 0, 1318.5, .45, 1); sino(b, .07, 1568, .45, .9); sino(b, .14, 2093, .6, .9); return b.fechar(.5); },
  brilho() { const b = new Fita(.3); sino(b, 0, 1760, .2, 1); sino(b, .05, 2637, .24, .8); return b.fechar(.38); },
  venceu() { const b = new Fita(2.2); [72, 76, 79, 84].forEach((n, i) => b.tom(i * .115, .3, 'corda', () => nota(n), t => some(t, .3, .004))); for (const [n, f] of [[72, .6], [76, .55], [79, .55], [84, .7], [88, .35]] as const) { b.tom(.52, 1.6, 'corda', () => nota(n), t => f * some(t, 1.6, .006)); b.tom(.52, 1.6, 'triangulo', t => nota(n) * (1 + .004 * sen(t * 36)), t => f * .3 * segura(t, 1.6, .05, 1.1)); } sino(b, .56, 2093, .9, .3); sino(b, .74, 2637, .9, .25); return b.fechar(.6); },
  perdeu() { const b = new Fita(2.3); for (const [em, dura, n] of [[0, .36, 58], [.4, .36, 57], [.8, .36, 56], [1.2, 1, 55]] as const) { const l = dura > .5, f = (t: number) => nota(n) * (l ? (1 + .012 * sen(t * TAU * 5.5) * (t / dura)) * (1 - .07 * (t / dura) ** 3) : 1), e = (t: number) => segura(t, dura, .05, l ? .5 : .08); b.tom(em, dura, 'serra', f, t => .7 * e(t)); b.tom(em, dura, 'quadrada', f, t => .25 * e(t)); } b.graves(1100); return b.fechar(.5); },
  clique() { const b = new Fita(.05); b.tom(0, .045, 'seno', t => 1150 - 6000 * t, t => some(t, .045, .001)); return b.fechar(.35); },
  choro() { const b = new Fita(.7), f = (t: number) => (980 - 420 * t) * (1 + .02 * sen(t * TAU * 7)); b.tom(0, .65, 'seno', f, t => segura(t, .65, .12, .3)); b.tom(0, .65, 'triangulo', t => f(t) * 2, t => .18 * segura(t, .65, .12, .3)); return b.fechar(.35); },
  rasga() { const b = new Fita(.18); b.chiado(0, .17, 23, t => some(t, .17, .004) * (.55 + .45 * Math.sign(sen(t * TAU * 95)))); b.agudos(1400); return b.fechar(.5); },
  lama() { const b = new Fita(.22); b.chiado(0, .2, 31, t => some(t, .2, .004)); b.graves(650); b.tom(0, .16, 'seno', t => 300 - 1100 * t, t => .7 * some(t, .16, .003)); return b.fechar(.6); },
  agua() { const b = new Fita(.5); b.chiado(0, .07, 41, t => some(t, .07, .002)); b.chiado(.03, .42, 43, t => .6 * segura(t, .42, .03, .34)); b.graves(2100); b.tom(0, .2, 'seno', t => 240 - 700 * t, t => .5 * some(t, .2, .004)); for (const [em, f] of [[.2, 1250], [.27, 1650], [.33, 1400]] as const) b.tom(em, .05, 'seno', t => f + 5200 * t, t => .16 * some(t, .05, .002)); return b.fechar(.5); },
  uivo() { const b = new Fita(1.6), f = (t: number) => (t < .3 ? 330 + 290 * (t / .3) : 620 - 140 * ((t - .3) / 1.2)) * (1 + .016 * sen(t * TAU * 5.5) * (t / 1.5)); b.tom(0, 1.5, 'triangulo', f, t => segura(t, 1.5, .12, .5)); b.tom(0, 1.5, 'seno', t => f(t) * 2, t => .3 * segura(t, 1.5, .12, .5)); b.graves(2600); return b.fechar(.45); },
  tique() { const b = new Fita(.05); b.tom(0, .04, 'seno', () => 1568, t => some(t, .04, .001)); return b.fechar(.3); },
  ganido() { const b = new Fita(.22); for (const em of [0, .11]) { b.tom(em, .08, 'seno', t => 700 + 6500 * t, t => segura(t, .08, .006, .03)); b.tom(em, .08, 'serra', t => 700 + 6500 * t, t => .25 * segura(t, .08, .006, .03)); } b.graves(3200); return b.fechar(.4); },
  osso() { const b = new Fita(.5); b.tom(0, .2, 'corda', () => nota(79), t => some(t, .2, .003)); b.tom(.1, .38, 'corda', () => nota(84), t => some(t, .38, .003)); return b.fechar(.5); },
};
export type Som = keyof typeof SONS;

/** Oito compassos que se repetem: baixo que pula, acordes de cavaquinho e uma melodia assobiada. Vem em pedacos, para nao travar o jogo enquanto e feita. */
export function* musica(): Generator<undefined, Float32Array<ArrayBuffer>> {
  const batida = .56, compasso = batida * 4, b = new Fita(compasso * 8); b.volta = true;
  const C = [48, [60, 64, 67]] as const, G = [43, [59, 62, 67]] as const, A = [45, [57, 60, 64]] as const, F = [41, [57, 60, 65]] as const, METADES = [C, C, G, G, A, A, F, F, C, C, G, G, F, G, C, C];
  for (const [h, [baixo, tres]] of METADES.entries()) {
    const t0 = h * batida * 2; b.tom(t0, batida * .9, 'triangulo', () => nota(baixo), t => .5 * some(t, batida * .9, .006)); b.tom(t0 + batida * 1.5, batida * .45, 'triangulo', () => nota(baixo + 7), t => .34 * some(t, batida * .45, .006)); b.tom(t0, .11, 'seno', t => 50 + 70 * Math.exp(-t * 40), t => .5 * some(t, .11, .002));
    tres.forEach((n, k) => b.tom(t0 + batida + k * .012, .3, 'corda', () => nota(n + 12), t => .15 * some(t, .3, .003)));
    for (let e = 0; e < 4; e++) { const n = tres[(e + h) % 3]! + 12, forte = e % 2 ? .075 : .04; b.tom(t0 + e * batida * .5 + .004, .2, 'corda', () => nota(n), t => .06 * some(t, .2, .003)); b.chiado(t0 + e * batida * .5, .03, 40 + h * 4 + e, t => forte * (1 - t / .03)); }
    yield;
  }
  // compasso, colcheia em que entra, quantas dura e a nota
  const MELODIA = [0, 0, 2, 76, 0, 2, 2, 79, 0, 5, 1, 76, 0, 6, 2, 72, 1, 0, 2, 74, 1, 2, 2, 71, 1, 4, 1, 74, 1, 5, 1, 79, 1, 6, 2, 74, 2, 0, 2, 72, 2, 2, 2, 76, 2, 5, 1, 72, 2, 6, 2, 69, 3, 0, 3, 69, 3, 3, 1, 72, 3, 4, 2, 77, 3, 6, 2, 72, 4, 0, 1, 76, 4, 1, 1, 79, 4, 2, 2, 84, 4, 4, 2, 79, 4, 6, 2, 76, 5, 0, 1, 74, 5, 1, 1, 79, 5, 2, 2, 83, 5, 4, 2, 79, 5, 6, 2, 74, 6, 0, 2, 81, 6, 2, 2, 77, 6, 4, 2, 79, 6, 6, 2, 74, 7, 0, 2, 76, 7, 2, 2, 72, 7, 4, 3, 67, 7, 7, 1, 72];
  for (let i = 0; i < MELODIA.length; i += 4) {
    const [c, e, l, n] = MELODIA.slice(i, i + 4) as [number, number, number, number], em = c * compasso + e * batida * .5, dura = l * batida * .5 * .92, f = (t: number) => nota(n) * (1 + .005 * sen(t * TAU * 5.5) * Math.min(1, t / dura)), v = (t: number) => segura(t, dura, .025, .07) * (.75 + .25 * Math.exp(-t * 6));
    b.tom(em, dura, 'seno', f, t => .26 * v(t)); b.tom(em, dura, 'seno', t => f(t) * 2, t => .045 * v(t)); b.tom(em, dura, 'triangulo', f, t => .05 * v(t)); if (i % 16 === 0) yield;
  }
  return b.fechar(.75);
}
