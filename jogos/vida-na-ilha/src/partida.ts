// As regras da gincana, sem desenho nem som: 3 minutos em uma ilha igual para todos no mesmo dia.
// O mundo, os bichos e as ferramentas ficam em ilha/ilha.js, que avisa aqui cada coisa que a pessoa pega.
export const DURACAO = 180;
/** O que vale em dobro. Segue a ordem das metas em jogos/cadastro.ts: mudou uma, mude a outra. */
export const TEMAS = [
  { nome: 'Gincana livre', dobro: '', jeito: 'Tudo vale ponto: peixe, inseto, fóssil, concha e fruta.' },
  { nome: 'Dia de pesca', dobro: 'peixe', jeito: 'Hoje, peixe vale o dobro.' },
  { nome: 'Dia dos insetos', dobro: 'inseto', jeito: 'Hoje, inseto vale o dobro.' },
  { nome: 'Caça ao tesouro', dobro: 'tesouro', jeito: 'Hoje, fóssil, concha e vôngole valem o dobro.' },
] as const;
export type Tipo = 'peixe' | 'inseto' | 'fossil' | 'praia' | 'fruta' | 'item';
export interface Achado { p?: number; sz?: number; n?: string }

/** Sorteio com semente. Nunca use Math.random() no que muda o resultado. */
export function sortear(semente: number) {
  let s = semente >>> 0;
  return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/** Dia e hora da ilha na gincana: longe das festas, e com luz ou bichos bons. */
export function quandoE(semente: number): number {
  const r = sortear(semente ^ 0x51a), de = (n: number) => Math.floor(r() * n);
  return new Date(2026, [0, 1, 2, 3, 4, 7, 8, 9, 10][de(9)]!, 2 + de(5), [8, 9, 10, 11, 14, 15, 16, 17, 20][de(9)]!, 0).getTime();
}
/** Pontos de cada achado, antes do dobro e do bonus. */
export function vale(tipo: Tipo, a: Achado = {}): number {
  const p = a.p ?? 0;
  switch (tipo) {
    case 'peixe': return 60 + (p >= 3000 ? 40 : p >= 1000 ? 20 : 0);
    case 'inseto': return p >= 3000 ? 50 : p >= 1000 ? 30 : 20;
    case 'fossil': return 30;
    case 'praia': return 10;
    default: return 5;
  }
}
export class Partida {
  pontos = 0; resta = DURACAO; acabou = false; ultimo = 0;
  peixes = 0; insetos = 0; fosseis = 0; praia = 0; frutas = 0; gigantes = 0; especies = 0;
  readonly tema: number;
  constructor(tema: number) { this.tema = tema; }
  /** Devolve os pontos ganhos. novo: primeira vez desta especie na partida. */
  pegar(tipo: Tipo, a?: Achado, gigante = false, novo = false): number {
    if (this.acabou) return 0;
    const dobro = TEMAS[this.tema]!.dobro, vezes = dobro === tipo || dobro === 'tesouro' && (tipo === 'fossil' || tipo === 'praia') ? 2 : 1;
    let n = vale(tipo, a) * vezes;
    if (novo) { n += 15; this.especies++; }
    if (gigante) { n += 25; this.gigantes++; }
    if (tipo === 'peixe') this.peixes++; else if (tipo === 'inseto') this.insetos++; else if (tipo === 'fossil') this.fosseis++; else if (tipo === 'praia') this.praia++; else if (tipo === 'fruta') this.frutas++;
    this.pontos += n; return this.ultimo = n;
  }
  passo(dt: number) { if (this.acabou) return; this.resta = Math.max(0, this.resta - dt); if (!this.resta) this.acabou = true; }
}
