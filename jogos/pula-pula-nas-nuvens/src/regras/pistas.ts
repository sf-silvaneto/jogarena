// As tres pistas do original (Bounce Buds). A distancia cresce ao longo do percurso; o que se mexe usa o mesmo relogio das colisoes.
export type Piso = '' | 'start' | 'flag' | 'finish' | 'boost' | 'slide' | 'spin' | 'lane' | 'step';
export interface Placa { x: number; base: number; a: number; b: number; w: number; y: number; kind: Piso; amp: number; i: number }
/** tipo 0: barra que gira no meio da placa. tipo 1: bola que vai e volta. */
export interface Perigo { p: Placa; type: 0 | 1; v: number; reach: number; off: number; a: number; x: number; s: number }
export interface Pista { n: number; placas: Placa[]; perigos: Perigo[]; bandeiras: Placa[]; chegada: number; fase: number }

export const PISTAS = ['Passarela de Sorvete', 'Rebuliço da Manga', 'Vielas de Neon'];
const { sin } = Math;

/** fase: quanto os obstaculos ja andaram quando a corrida comeca. Muda a cada dia, sem mudar a pista. */
export function montarPista(n: number, fase = 0): Pista {
  const placas: Placa[] = [], perigos: Perigo[] = [], bandeiras: Placa[] = [], k = n === 1 ? -1 : 1;
  let s = -5;
  function placa(x: number, len: number, w: number, y = 0, gap = 2.3, kind: Piso = '', amp = 0): Placa {
    const a = s + gap, b = a + len, p = { x, base: x, a, b, w, y, kind, amp, i: placas.length };
    placas.push(p); s = b; if (kind === 'flag' || kind === 'start') bandeiras.push(p);
    return p;
  }
  const perigo = (p: Placa, type: 0 | 1, v: number, reach: number, off = 0) => { perigos.push({ p, type, v, reach, off, a: 0, x: p.x, s: p.a }); };
  const giro = (x: number, len: number, y: number, v: number) => { const p = placa(x, len, len, y, 2, 'spin'); perigo(p, 0, v, p.w * .48); };
  const bola = (p: Placa, off: number, v: number) => perigo(p, 1, v, 1.04, off);
  placa(0, 14, 12, 0, 0, 'start');
  placa(-2 * k, 6, 8, .35); placa(1 * k, 7, 8, .8);
  giro(0, 13, .4, 1.48 + n * .27);
  placa(0, 8, 11, 0, 2, 'flag');
  if (n === 1) giro(2, 12, .2, -1.98);
  placa(2 * k, 6, 7, .25, 2, 'slide', 2.45);
  placa(-1 * k, 7, 7, .6, 2.5, 'slide', -2.45);
  placa(0, 7, 9, .2, 2, 'boost');
  const q = placa(0, 19, 12, 0, 3.8, 'lane');
  bola(q, 4, 1.68); bola(q, 10, 2.05); bola(q, 16, -1.82);
  placa(0, 8, 10, 0, 1.6, 'flag');
  for (let i = 0; i < 3 + n; i++) placa(k * (i % 2 ? -1.65 : 1.65), 5.5, n === 2 ? 5.8 : 7, .6 * (i + 1), 2, 'step', n === 2 ? 1 : 0);
  giro(0, 13, 1.8, -1.94); giro(-2 * k, 12, 1.25, 2.16);
  placa(0, 8, 11, .6, 2, 'flag');
  if (n === 2) { const p = placa(0, 14, 8, .5, 2, 'lane'); bola(p, 4, 2.4); bola(p, 10, -2.4); }
  placa(0, 8, 9, .6, 2, 'boost');
  placa(0, 8, 8, 1, 4.2, 'slide', 2.6);
  giro(0, 14, .5, 2.3);
  const chegada = placa(0, 16, 14, 0, 2.5, 'finish').a + 7;
  const pista = { n, placas, perigos, bandeiras, chegada, fase };
  animar(pista, 0); return pista;
}
export function animar(pista: Pista, t: number) {
  for (const p of pista.placas) p.x = p.base + p.amp * sin(t * 1.42 + p.i * .42);
  for (const h of pista.perigos) {
    h.a = (t + pista.fase) * h.v;
    h.x = h.p.x + (h.type ? sin(h.a) * h.p.w * .39 : 0); h.s = h.type ? h.p.a + h.off : (h.p.a + h.p.b) / 2;
  }
}
export const sobre = (p: Placa, x: number, s: number) => Math.abs(x - p.x) < p.w / 2 + .11 && s > p.a - .11 && s < p.b + .11;
