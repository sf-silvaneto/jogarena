import type { Mesa } from './nucleo.js'
export type Pano = 'verde' | 'azul' | 'vinho'
/** O que so a tela sabe. */
export interface Vista {
  /** vivo: ha partida. bolas: as bolas aparecem. */
  vivo: boolean; bolas: boolean; aim: number; gap: number; cueA: number; time: number; inHandRing: number
  stroke: unknown; aiBusy: boolean; carry: number; appear: number | null; glow: number; glowAt: number; fino: boolean
  /** Guia de mira so ate a primeira bola. */
  curta: boolean
  drops: { n: number; p: number; x: number; y: number; t: number }[]; flash: { p: number; t: number }[]
  orient: number[][]; last: [number, number][]; sprite: unknown[]; dirty: boolean[]
}
export interface Retangulo { x: number; y: number; w: number; h: number }
export const PANO: Record<Pano, [number, number, number]>
export function criarCena(o: { cv: HTMLCanvasElement; fx: HTMLCanvasElement; mesa: () => Mesa; pessoa: () => boolean; cor: () => Pano; V: Vista }): {
  medir(l: number, a: number, nitidez: number, area: Retangulo): Retangulo; desenhar(): void; girar(dt: number): void; zerar(): void
  naMesa(x: number, y: number): [number, number]; naTela(x: number, y: number): [number, number]; buraco(i: number): { x: number; y: number; r: number }
  retrato(n: number, lado: number): HTMLCanvasElement; letraPronta(): void
  readonly escala: number; readonly deitada: boolean; readonly eixos: { a: number; b: number; c: number; d: number }
}
