// As regras da partida, sem desenho, som nem teclado: cinco arremessos, somando os quiques. A conta de cada arremesso e a do original (rio/fisica.js).
import { inGreen, simulateThrow, spinFor, STONES, throwReason } from './rio/fisica.js';

export const ARREMESSOS = 5;
export type Pedra = (typeof STONES)[number];
export interface Arremesso { skips: number; path: { x0: number; x1: number; y0: number; height: number; start: number; end: number; hit: number }[]; inputs: { stoneId: string; power: number; angleDeg: number; spin: number; seed: number } }

/** As pedras raras sao liberadas pelo melhor arremesso que a pessoa ja fez neste aparelho. */
export const liberada = (p: Pedra, melhor: number) => !('unlock' in p) || melhor >= (p.unlock as number);
export const perfeito = (forca: number) => inGreen(forca);
export const motivo = (a: Arremesso): string => throwReason(a.inputs, a.skips);

export class Partida {
  /** Os quiques de cada arremesso ja terminado. */
  feitos: number[] = [];
  perfeitos = 0;
  readonly semente: number;
  constructor(semente: number) { this.semente = semente >>> 0; }

  get pontos() { return this.feitos.reduce((a, b) => a + b, 0); }
  get melhor() { return Math.max(0, ...this.feitos); }
  /** O menor arremesso, so depois de todos: um feito das conquistas. */
  get menor() { return this.acabou ? Math.min(...this.feitos) : 0; }
  get acabou() { return this.feitos.length >= ARREMESSOS; }

  /** Calcula o voo sem contar ainda: os quiques entram quando a pedra afunda. O mesmo dia e o mesmo arremesso dao o mesmo vento de sorte para todos. */
  lancar(pedra: string, forca: number, angulo: number): Arremesso {
    const power = Math.round(Math.min(1, Math.max(0, forca)) * 10000) / 10000;
    const seed = (this.semente ^ Math.imul(this.feitos.length + 1, 0x9e3779b1)) >>> 0;
    const inputs = { stoneId: pedra, power, angleDeg: angulo, spin: spinFor(power), seed };
    return { ...simulateThrow(inputs), inputs };
  }
  contar(a: Arremesso) { if (this.acabou) return; this.feitos.push(a.skips); if (inGreen(a.inputs.power)) this.perfeitos++; }
}
