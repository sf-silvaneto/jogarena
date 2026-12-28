// As regras da pescaria do dia, sem desenho nem som: 4 minutos no mesmo lugar, na mesma hora e com o mesmo equipamento para todos.
// O mar, o anzol e a briga com o peixe ficam em mar/game/, que avisa aqui cada peixe que chega na mão.
import { FISH, fishValue } from './mar/game/FishTable.js';

export const DURACAO = 240;
export type Especie = keyof typeof FISH;
export type Mar = 'calmo' | 'brisa' | 'mexido';
export interface Roteiro { nome: string; dobro: Especie; jeito: string; hora: number; mar: Mar; nuvens: number; onde: 'pier' | 'barco'; x: number; z: number; rumo: number }
/** Onde e quando é a pescaria. Segue a ordem das metas em jogos/cadastro.ts: mudou uma, mude a outra. */
export const ROTEIROS: readonly Roteiro[] = [
  { nome: 'Manhã no píer', dobro: 'jack', jeito: 'Hoje, xaréu vale o dobro.', hora: 7.2, mar: 'calmo', nuvens: .4, onde: 'pier', x: 55, z: 37, rumo: Math.PI },
  { nome: 'Barco no recife', dobro: 'yellowtail', jeito: 'Hoje, guaiúba vale o dobro.', hora: 10.5, mar: 'brisa', nuvens: .35, onde: 'barco', x: -48, z: 82, rumo: 2.4 },
  { nome: 'Alto-mar no fim da tarde', dobro: 'tuna', jeito: 'Hoje, albacorinha vale o dobro.', hora: 17.6, mar: 'brisa', nuvens: .5, onde: 'barco', x: 690, z: 165, rumo: 0 },
  { nome: 'Noite no píer', dobro: 'tarpon', jeito: 'Hoje, camurupim vale o dobro.', hora: 20.4, mar: 'calmo', nuvens: .25, onde: 'pier', x: 55, z: 37, rumo: Math.PI },
];
/** O equipamento da pescaria do dia, igual para todos: linha, carretilha e vara do meio da loja. */
export const EQUIPAMENTO = { line: 2, reel: 1, rod: 1, hold: 2, fuel: 1, engine: 1, fishFinder: 1, lights: 1 } as const;

/** Sorteio com semente. Nunca use Math.random() no que muda o resultado. */
export function sortear(semente: number) {
  let s = semente >>> 0;
  return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/** Um peixe grande para a espécie: está no terço de cima do peso que ela alcança. */
export const grande = (especie: Especie, kg: number) => { const [a, b] = FISH[especie]!.kg as [number, number]; return kg >= a + (b - a) * .66; };
/** Pontos de um peixe, antes do dobro e dos bônus. Cresce com o valor na banca, mas o peixe pequeno também conta. */
export const pontosDe = (especie: Especie, kg: number) => 20 + Math.round(6 * Math.sqrt(fishValue(especie, kg)));

export class Partida {
  pontos = 0; resta = DURACAO; acabou = false; ultimo = 0;
  peixes = 0; especies = 0; grandes = 0; maior = 0; seguidos = 0; melhorSeguidos = 0; camurupim = 0;
  private vistas = new Set<Especie>();
  readonly roteiro: number;
  constructor(roteiro: number) { this.roteiro = roteiro; }
  /** Um peixe na mão. Devolve os pontos ganhos e o que valeu a mais. */
  pegar(especie: Especie, kg: number): { pontos: number; dobro: boolean; nova: boolean; grande: boolean } {
    const dobro = ROTEIROS[this.roteiro]!.dobro === especie, nova = !this.vistas.has(especie), g = grande(especie, kg);
    if (this.acabou) return { pontos: 0, dobro, nova: false, grande: g };
    let n = pontosDe(especie, kg) * (dobro ? 2 : 1); if (nova) { n += 15; this.vistas.add(especie); this.especies++; } if (g) { n += 25; this.grandes++; }
    this.peixes++; this.seguidos++; this.melhorSeguidos = Math.max(this.melhorSeguidos, this.seguidos); this.maior = Math.max(this.maior, kg); if (especie === 'tarpon') this.camurupim = Math.max(this.camurupim, kg);
    this.pontos += n; return { pontos: this.ultimo = n, dobro, nova, grande: g };
  }
  /** A linha arrebentou, o peixe escapou ou levou a isca. */
  perder() { this.seguidos = 0; }
  passo(dt: number) { if (this.acabou) return; this.resta = Math.max(0, this.resta - dt); if (!this.resta) this.acabou = true; }
}
