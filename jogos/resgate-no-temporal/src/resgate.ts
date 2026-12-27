// As regras do Resgate no Temporal, sem desenho: onde estao os botes, quem entrou no barco e o tempo da partida.
import { randomStream } from './nucleo/simulation/math.ts';

export const LUGARES = 4, DURACAO = 150, ALCANCE = 15, CHEGADA = 62, ILHA = 40;
/** Dali para fora comecam os morros: o barco nao passa. Os botes aparecem ate 350 m. */
export const BORDA = 440;
const BOTES = 4, TETO_EXTRA = 30;
export interface Bote { id: number; x: number; z: number; gente: number; resta: number; idade: number }
export type Aviso = { tipo: 'subiu'; n: number } | { tipo: 'cheio' } | { tipo: 'entregou'; n: number; extra: number } | { tipo: 'foi'; x: number; z: number };

export class Resgate {
  readonly botes: Bote[] = [];
  resta = DURACAO; passou = 0; aBordo = 0; salvos = 0; viagem = 0; extra = 0;
  /** Para as conquistas: entregas com o barco cheio e entregas nos ultimos 10 segundos. */
  cheias = 0; noFim = 0; viagens = 0; /** E botes alcancados nos ultimos segundos de espera ou bem longe do farol. */ triz = 0; longe = 0;
  private sorte: () => number; private proximo = 1; private avisouCheio = 0;
  constructor(semente: number) { this.sorte = randomStream(semente); while (this.botes.length < BOTES) this.novo(0, 0); }
  get acabou() { return this.resta <= 0; }

  /** Bote novo longe do barco e dos outros botes. Os primeiros ficam perto do farol. */
  private novo(bx: number, bz: number) {
    const r = this.sorte, longe = Math.min(1, this.passou / 100);
    let x = 0, z = 0;
    for (let i = 0; i < 30; i++) {
      const a = r() * Math.PI * 2, d = 125 + r() * (95 + 130 * longe); x = Math.sin(a) * d; z = -Math.cos(a) * d;
      if (Math.hypot(x - bx, z - bz) > 90 && this.botes.every(b => Math.hypot(b.x - x, b.z - z) > 75)) break;
    }
    this.botes.push({ id: this.proximo++, x, z, gente: r() < .35 ? 2 : 1, resta: 55 + r() * 25, idade: 0 });
  }

  passo(dt: number, x: number, z: number): Aviso[] {
    const avisos: Aviso[] = []; if (this.acabou) return avisos;
    this.resta = Math.max(0, this.resta - dt); this.passou += dt; this.avisouCheio -= dt;
    for (let i = this.botes.length - 1; i >= 0; i--) {
      const b = this.botes[i]; b.resta -= dt; b.idade += dt;
      if (Math.hypot(b.x - x, b.z - z) < ALCANCE) {
        const n = Math.min(b.gente, LUGARES - this.aBordo);
        if (n) { if (b.resta < 8) this.triz++; if (Math.hypot(b.x, b.z) > 280) this.longe++; this.aBordo += n; b.gente -= n; avisos.push({ tipo: 'subiu', n }); }
        else if (this.avisouCheio <= 0) { this.avisouCheio = 5; avisos.push({ tipo: 'cheio' }); }
      }
      // Ninguem se machuca: quem espera demais e buscado por outro barco e so nao conta.
      if (b.gente < 1) this.botes.splice(i, 1);
      else if (b.resta <= 0) { this.botes.splice(i, 1); avisos.push({ tipo: 'foi', x: b.x, z: b.z }); }
    }
    if (this.aBordo && Math.hypot(x, z) < CHEGADA) {
      const n = this.aBordo, extra = Math.min((n - 1) * 4, TETO_EXTRA - this.extra);
      this.viagens++; if (n === LUGARES) this.cheias++; if (this.resta < 10) this.noFim++;
      this.aBordo = 0; this.salvos += n; this.viagem = Math.max(this.viagem, n); this.extra += extra; this.resta += extra;
      avisos.push({ tipo: 'entregou', n, extra });
    }
    while (this.botes.length < BOTES) this.novo(x, z);
    return avisos;
  }
}
