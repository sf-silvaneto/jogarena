// As regras da Jogarena em cima do motor do original: o percurso do dia, os pontos, os mundos visitados e o fim da partida.
import PERCURSOS from './percursos.json' with { type: 'json' };
import { Piloto } from './motor/piloto.js';
import { Run, tick } from './motor/race.js';
import { cycle, regionAt } from './motor/route.js';

/** A partida acaba ao chegar aqui, mesmo sem bater. */
export const MAXIMO = 9999;
export const POR_CRISTAL = 2, POR_BICHO = 10;
/** Os 14 mundos, na ordem da pista, com o nome que o original usa por dentro. */
export const MUNDOS: Record<string, string> = {
  'Pigment Peaks': 'Picos de Pigmento', 'Brushwood Forest': 'Floresta de Pincéis', 'Floating Cascades': 'Cascatas Flutuantes', 'The Vortex': 'O Redemoinho', 'Spiral Coast': 'Costa Espiral',
  'Bloom Basin': 'Vale das Flores', 'Gilded Caldera': 'Caldeira Dourada', 'Prism Hollows': 'Grutas de Cristal', 'Coral Canopy': 'Bosque de Coral', 'Sky Loom': 'Tear do Céu', 'Lantern Sea': 'Mar de Lanternas',
  'Vermilion Surf': 'Ondas Vermelhas', 'Solar Orrery': 'Relógio dos Planetas', 'Ink Falls': 'Quedas de Tinta',
};
export type Aviso = 'cristal' | 'bicho' | 'salto' | 'tinta' | 'mundo' | 'bateu' | 'chegou';
export interface Comando { passo: number; pulo: boolean; tinta: boolean }

export class Partida {
  readonly run: any; mundo = ''; mundos = new Set<string>(); acabou = false; chegou = false; resto = 0;
  private bichos = 0; piloto: any;
  /** Para as conquistas: planadores pintados e a maior fila de tiros certos, sem errar nenhum. */ planadores = 0; certos = 0; private fila = 0; private voando = false;
  /** percurso: qualquer numero inteiro, e o mesmo numero da sempre os mesmos obstaculos. Ou a semente e o metro da pista, nas fotos. */
  constructor(percurso: number | [number, number]) {
    const [semente, inicio] = typeof percurso !== 'number' ? percurso : PERCURSOS[percurso % PERCURSOS.length] as [number, number];
    this.run = new (Run as any)(semente, inicio); this.piloto = new Piloto(this.run); this.trocouDeMundo();
  }
  get metros() { return Math.floor(this.run.s - this.run.base); }
  get cristais(): number { return this.run.crystals; }
  get acertos(): number { return this.run.blasts; }
  get pontos() { return Math.min(MAXIMO, this.metros + this.cristais * POR_CRISTAL + this.acertos * POR_BICHO); }
  get segundos(): number { return this.run.seconds; }
  /** O que acabou com a partida: a dobra, a mao ou um dos tres bichos. */
  get motivo(): string { return this.run.impact?.species ?? this.run.impact?.kind ?? ''; }
  private trocouDeMundo() { const m = MUNDOS[regionAt(this.run.s % cycle)]!; if (m === this.mundo) return false; this.mundo = m; this.mundos.add(m); return true; }
  /** Um tiro novo com o anterior ainda sem acertar: a fila recomeca. */
  private atirou() { if (this.voando) this.fila = 0; this.voando = true; }
  /** Anda dt segundos. Sem comando, o piloto joga. */
  passo(dt: number, c: Comando | null, aoPegar?: (item: any) => void): Aviso[] {
    const l: Aviso[] = [], r = this.run; if (this.acabou) return l;
    if (c) { if (c.passo) r.steer(c.passo); if (c.tinta && r.fire()) { l.push('tinta'); this.atirou(); } if (c.pulo && r.jump()) l.push('salto'); }
    this.resto += dt;
    while (this.resto >= tick && !this.acabou) {
      this.resto -= tick; if (!c) { const v = r.jumpTime, t = r.shot; this.piloto.passo(); if (r.jumpTime > v) l.push('salto'); if (r.shot !== t && r.shot) { l.push('tinta'); this.atirou(); } }
      r.advance(tick, (item: any) => { l.push('cristal'); aoPegar?.(item); });
      if (r.blasts > this.bichos) { this.bichos = r.blasts; l.push('bicho'); this.voando = false; this.certos = Math.max(this.certos, ++this.fila); if (r.shot?.hit?.species === 'glider') this.planadores++; }
      if (r.impact) { this.acabou = true; l.push('bateu'); } else if (this.pontos >= MAXIMO) { this.acabou = this.chegou = true; l.push('chegou'); }
    }
    if (!this.acabou && this.trocouDeMundo()) l.push('mundo');
    return l;
  }
}
