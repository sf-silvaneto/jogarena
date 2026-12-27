// As regras do Voo na Costa. Uma etapa sao 12 aros seguidos: o desafio do dia e uma etapa, e o percurso inteiro sao cinco.
// Vale a melhor etapa, para o recorde e o ranking compararem sempre a mesma coisa.
import { aircraft, distance, Flight, gates, regionAt, step, total } from './motor/flight.js';

export const AROS = 12, POR_ARO = 100, NO_CENTRO = 50, RAPIDEZ = 1000, /** Metros do chao ou da agua que contam como voo baixo. */ BAIXO = 25;
/** O maximo de uma etapa: todos os aros no centro e no menor tempo que conta. */
export const TETO = AROS * (POR_ARO + NO_CENTRO) + RAPIDEZ;
export type Ceu = 'clear' | 'gold' | 'dusk' | 'haze';
export const CEUS: Record<Ceu, string> = { clear: 'céu limpo', gold: 'fim de tarde', dusk: 'anoitecer', haze: 'neblina' };
export interface Aviao { id: string; nome: string; sobre: string }
export const AVIOES: Aviao[] = [
  { id: 'kestrel', nome: 'Esportivo', sobre: 'Ágil e fácil de nivelar' },
  { id: 'moth', nome: 'Biplano', sobre: 'Faz curva fechada' },
  { id: 'finch', nome: 'Ultraleve', sobre: 'Devagar, dá tempo de mirar' },
  { id: 'marlin', nome: 'Hidroavião', sobre: 'Pesado e firme' },
  { id: 'vector', nome: 'Jato', sobre: 'Muito rápido, para quem já treinou' },
];
export interface Plano { inicio: number; etapas: number; aviao: string; ceu: Ceu }
/** O trecho, o aviao e o ceu de um dia: os mesmos para todo mundo. */
export function planoDoDia(dia: number): Plano {
  // Embaralha o dia, para o trecho nao andar um aro por vez.
  let x = (dia * 2654435761) >>> 0; x = (x ^ (x >>> 15)) >>> 0; x = Math.imul(x, 2246822519) >>> 0; x = (x ^ (x >>> 13)) >>> 0;
  // O jato fica fora do desafio: quem nunca voou perderia varios aros com ele.
  return { inicio: x % (total - AROS + 1), etapas: 1, aviao: AVIOES[dia % 4]!.id, ceu: (['clear', 'gold', 'clear', 'haze', 'clear', 'dusk'] as const)[(x >>> 8) % 6]! };
}
export const planoLivre = (aviao: string, ceu: Ceu): Plano => ({ inicio: 0, etapas: total / AROS, aviao, ceu });

export type Comando = { bank: number; pitch: number; yaw: number; thrust: number };
export type Aviso =
  | { tipo: 'aro'; centro: boolean } | { tipo: 'perdeu' } | { tipo: 'bateu'; em: string } | { tipo: 'voltou' }
  | { tipo: 'etapa'; numero: number; pontos: number } | { tipo: 'lugar'; nome: string };

export class Partida {
  readonly voo: any; readonly plano: Plano;
  /** Pontos das etapas prontas. */ readonly feitas: number[] = [];
  passou = 0; centros = 0; seguidos = 0; maiorSeguidos = 0; batidas = 0; perdidos = 0; private inicioDaEtapa = 0; private resto = 0; private avisos: Aviso[] = [];
  /** Os feitos da melhor etapa, para as conquistas. */ melhorEtapa = { centros: 0, limpa: false };
  /** Mais segundos seguidos voando baixo, e aros da melhor etapa com o jato. */ baixo = 0; jato = 0; private rente = 0;
  private batidasNaEtapa = 0; private perdidosNaEtapa = 0; acabou = false;
  constructor(plano: Plano, chao: (x: number, z: number) => number, obstaculos: unknown, arvores: unknown) {
    this.plano = plano;
    const voo = this.voo = new (Flight as any)(chao, (tipo: string, dado: any) => this.ouvir(tipo, dado));
    voo.collision = obstaculos; voo.trees = arvores; voo.plane = aircraft.find((a: { id: string }) => a.id === plano.aviao); voo.reset(plano.inicio, plano.inicio + plano.etapas * AROS);
  }
  private ouvir(tipo: string, dado: any) {
    const v = this.voo;
    if (tipo === 'hit') { this.batidas++; this.batidasNaEtapa++; this.seguidos = 0; this.avisos.push({ tipo: 'bateu', em: dado }); return; }
    if (tipo === 'back') { this.avisos.push({ tipo: 'voltou' }); return; }
    if (tipo !== 'gate') return;
    if (dado.through) { v.through = true; this.passou++; this.seguidos++; this.maiorSeguidos = Math.max(this.maiorSeguidos, this.seguidos); if (dado.centred) this.centros++; this.avisos.push({ tipo: 'aro', centro: dado.centred }); }
    else { this.perdidos++; this.perdidosNaEtapa++; this.seguidos = 0; this.avisos.push({ tipo: 'perdeu' }); }
    if ((v.index - this.plano.inicio) % AROS === 0) this.fecharEtapa();
    else if (regionAt(v.index) !== regionAt(v.index - 1)) this.avisos.push({ tipo: 'lugar', nome: String(regionAt(v.index)) });
  }
  private fecharEtapa() {
    if (this.plano.aviao === 'vector') this.jato = Math.max(this.jato, this.passou);
    const p = this.agora + this.rapidez(); if (!this.feitas.length || p > Math.max(...this.feitas)) this.melhorEtapa = { centros: this.centros, limpa: !this.batidasNaEtapa && !this.perdidosNaEtapa };
    this.feitas.push(p); this.avisos.push({ tipo: 'etapa', numero: this.feitas.length, pontos: p });
    if (this.voo.finished) { this.acabou = true; return; }
    this.passou = this.centros = this.batidasNaEtapa = this.perdidosNaEtapa = 0; this.inicioDaEtapa = this.voo.elapsed;
  }
  /** De 0 a 1000. Voar no ritmo de cruzeiro vale 350; quem acelera ganha mais. */
  private rapidez() {
    const a = this.voo.index - AROS; let d = 0; for (let i = a; i < a + AROS; i++) d += distance(gates[i], gates[i + 1]);
    // So vale para os aros que a pessoa passou, senao compensaria sair voando reto.
    const ritmo = this.tempo / (d / this.voo.plane.cruise), f = Math.min(1, Math.max(0, (1.23 - ritmo) / .65));
    return Math.round(f * RAPIDEZ * this.passou / AROS / 10) * 10;
  }
  /** Os pontos da etapa que esta sendo voada, sem a rapidez, que so entra no fim. */
  get agora() { return this.passou * POR_ARO + this.centros * NO_CENTRO; }
  /** O que vale para o recorde, a meta e o ranking. */
  get pontos() { return Math.max(this.acabou ? 0 : this.agora, ...this.feitas, 0); }
  get tempo() { return this.voo.elapsed - this.inicioDaEtapa; }
  /** De 1 a 12. */
  get aro() { return (this.voo.index - this.plano.inicio) % AROS + 1; }
  get etapa() { return Math.min(this.plano.etapas, this.feitas.length + 1); }
  passo(dt: number, c: Comando): Aviso[] {
    this.resto += dt; while (this.resto >= step && !this.acabou) {
      this.voo.advance(step, c); this.resto -= step;
      this.rente = this.voo.recovery > 0 || this.voo.clearance > BAIXO ? 0 : this.rente + step; this.baixo = Math.max(this.baixo, this.rente);
    }
    const l = this.avisos; this.avisos = []; return l;
  }
}
