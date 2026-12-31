// Sorteio com semente: a mesma semente da o mesmo tabuleiro. Nada aqui usa Math.random.
export class Acaso {
  private s: number;
  constructor(semente: number) { this.s = (semente ^ 0x9e3779b9) >>> 0; this.proximo(); }
  proximo(): number { let t = this.s = (this.s + 0x6d2b79f5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return (t ^ t >>> 14) >>> 0; }
  /** De 0 a 1, sem chegar a 1. */
  um(): number { return this.proximo() / 4294967296; }
  entre(a: number, b: number): number { return a + (b - a) * this.um(); }
  ate(n: number): number { return Math.floor(this.um() * n); }
  chance(p: number): boolean { return this.um() < p; }
  escolher<T>(l: readonly T[]): T { return l[this.ate(l.length)]!; }
  embaralhar<T>(l: T[]): void { for (let i = l.length - 1; i > 0; i--) { const j = this.ate(i + 1); [l[i], l[j]] = [l[j]!, l[i]!]; } }
  copia(): Acaso { const c = new Acaso(0); c.s = this.s; return c; }
}
