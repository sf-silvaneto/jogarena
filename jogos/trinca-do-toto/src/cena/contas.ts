// Contas pequenas que a cena inteira usa. As curvas sao as de Rufus Crush.
export const prender = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const entre = (a: number, b: number, t: number) => a + (b - a) * t;
export const sair = (t: number) => 1 - (1 - prender(t)) ** 3;
export const entrar = (t: number) => prender(t) ** 3;
export const suave = (t: number) => { const k = prender(t); return k * k * (3 - 2 * k); };
/** Passa um pouco do ponto e volta. */
export const saltar = (t: number) => { const k = prender(t) - 1, s = 1.9; return k * k * ((s + 1) * k + s) + 1; };
/** Um tremor que vai sumindo. */
export const tremer = (t: number, ritmo: number, some: number) => Math.exp(-t * some) * Math.cos(t * ritmo);
export const sorte = (a: number, b: number) => a + Math.random() * (b - a);
export const umDe = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
export const VOLTA = Math.PI * 2;
export interface Ponto { x: number; y: number }
