/** Os tipos de nucleo.js. Medidas em milimetros; angulos em radianos. */
export type Grupo = 'solids' | 'stripes'
export type Nivel = 'barfly' | 'regular' | 'shark'
export type Zona = 'kitchen' | 'anywhere'
export interface Bola { n: number; x: number; y: number; vx: number; vy: number; wx: number; wy: number; wz: number; on: boolean; pocket: number }
/** a: para onde; p: forca, de 0 a 1; sx e sy: o efeito, de -1 a 1 (direita e alto). */
export interface Tacada { a: number; p: number; sx: number; sy: number }
export type Batida = { k: 'ball'; a: number; b: number; v: number; t: number } | { k: 'rail'; n: number; v: number; t: number } | { k: 'pot'; n: number; p: number; t: number }
export interface Registro { first: number; rail: boolean; pots: number[]; cueOff: boolean; t: number; log: Batida[] }
export type Falta = '' | 'scratch' | 'miss' | 'wrong' | 'rail'
export type Fim = '' | 'eight' | 'eight-foul' | 'eight-early'
export interface Mesa {
  seed: number; rng: number; turn: 0 | 1; groups: [Grupo | null, Grupo | null]; phase: 'aim' | 'rolling' | 'settle' | 'over'; inHand: Zona | null; broken: boolean
  winner: -1 | 0 | 1; reason: Fim; shots: number; foul: Falta; stats: { pots: number; fouls: number; shots: number }[]; balls: Bola[]; ev: Registro | null
}
export interface Juiz { player: 0 | 1; foul: Falta; pots: number[]; first: number; assigned: Grupo | null; win: number; reason: Fim; keep: boolean; wasBreak: boolean; respot?: boolean }
export interface Cacapa { kind: 'corner' | 'side'; x: number; y: number; cx: number; cy: number; sx: number; sy: number; mx: number; my: number }
export interface Mira { kind: 'ball' | 'rail' | 'pocket' | 'none'; n: number; x: number; y: number; t: number; ox: number; oy: number; onx: number; ony: number; ctx: number; cty: number; transfer: number }
export const Core: {
  L: number; W: number; R: number; D: number; HEAD: number; FOOT: number; DT: number; CORNER_M: number; SIDE_S: number
  segs: { ax: number; ay: number; bx: number; by: number }[]; pockets: Cacapa[]; noses: [[number, number], [number, number]][]
  newGame(o: { seed: number }): Mesa; clone(s: Mesa): Mesa; step(s: Mesa, dt?: number): boolean; runOut(s: Mesa, max?: number): Registro; judge(s: Mesa): Juiz; shoot(s: Mesa, t: Tacada): boolean
  trace(s: Mesa, x: number, y: number, a: number, skip?: number): Mira; candidates(s: Mesa): { n: number; pocket: number; a: number }[]
  plan(s: Mesa, nivel: Nivel, limite?: number): { shot: Tacada; intent: { kind: string; n?: number; pocket?: number } }; planPlacement(s: Mesa, nivel: Nivel): [number, number]
  legalTargets(s: Mesa, p: number): number[]; groupOf(n: number): string; groupCleared(s: Mesa, p: number): boolean
  canPlace(s: Mesa, x: number, y: number): boolean; nearestFree(s: Mesa, x: number, y: number): [number, number]; place(s: Mesa, x: number, y: number): boolean
  save(s: Mesa): string; load(t: string): Mesa | null; rng(s: { rng: number }): number
}
