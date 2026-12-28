// As regras da corrida. A estrada, a fisica das motos e os rivais vem do Blind Crest (pasta estrada/); os trechos, os pontos, a queda e o desafio do dia sao daqui.
import { events } from './estrada/events.js';
import { pace } from './estrada/course/line.js';
import { GRID_TIME, gridTo, idleGrid, levantar, referenceInput, rollOut, seguirSemEla, standingStart, STEP, step } from './estrada/race.js';

/** 0 a 11: um trecho. 12: a volta inteira. */
export interface Plano { percurso: number; rivais: number }
export const VOLTA = 12;
const km = (i: number) => { const e = events[i]!; return ((e.to - e.from) / 1000).toFixed(1).replace('.', ',') + ' km'; };
export const PERCURSOS: { nome: string; jeito: string }[] = ([
  ['Ladeira da Largada', 'descida forte entre as casas'], ['Baixada dos Muros', 'rápido, com muro dos dois lados'], ['Curvas do Vale', 'uma curva atrás da outra'],
  ['Alto da Capela', 'subida e descida no campo'], ['Rua da Vila Velha', 'apertado, entre casas e muros'], ['Ponte do Salto', 'a moto sai do chão na ponte'],
  ['Retão do Bosque', 'o lugar mais rápido'], ['Praça do Porto', 'freadas fortes na cidade'], ['Subida da Serra', 'curvas fechadas morro acima'],
  ['Alto da Montanha', 'aberto, com o mar lá embaixo'], ['Mirante do Vento', 'curvas longas e rápidas'], ['Descida da Chegada', 'da serra até a largada'],
] as [string, string][]).map(([nome, jeito], i) => ({ nome, jeito: `${jeito}, ${km(i)}` })).concat({ nome: 'Volta inteira', jeito: `${km(VOLTA)}, uns 17 minutos` });
export const RIVAIS = [{ nome: 'Rivais calmos', jeito: 'para aprender a estrada', forca: .81 }, { nome: 'Rivais firmes', jeito: 'erram pouco', forca: .9 }, { nome: 'Rivais velozes', jeito: 'os do jogo original', forca: 1 }] as const;
/** O desafio de um dia: trecho e rivais iguais para todos. */
export const planoDoDia = (dia: number): Plano => ({ percurso: (dia * 5) % 12, rivais: (dia + Math.floor(dia / 3)) % 3 });

export const CAMINHO = 2000, POR_RIVAL = 1000, RITMO = 2000, LIMPEZA = 1000, POR_QUEDA = 250, CAIDA = 3.2, /** Quem cai volta antes da curva, para tentar de novo. Caiu de novo ali, volta depois dela. */ RECUO = 170;
export interface Comando { gas: number; brake: number; steer: number }
export type Aviso = 'luz' | 'largou' | 'passou' | 'perdeu' | 'caiu' | 'levantou' | 'chegou' | 'encostou' | 'salto';
const guardadas = new Map<number, number>();
/** O tempo de quem anda no ritmo dos melhores, da largada parada ate a chegada. */
export function tempoDeReferencia(percurso: number) {
  const pronto = guardadas.get(percurso); if (pronto) return pronto;
  const { from, to } = events[percurso]!; let t = 0, v = 4; for (let s = from; s < to; s += 5) { v = Math.min(pace(s) * .94, Math.sqrt(v * v + 2 * 5 * Math.max(.6, 8.2 - v * .1))); t += 5 / v; }
  guardadas.set(percurso, t); return t;
}

export class Partida {
  readonly plano: Plano; readonly corrida: any; readonly referencia: number; readonly de: number; readonly ate: number;
  /** Para as conquistas, as estrelas e as missoes. */
  quedas = 0; passadas = 0; rapido = 0; voo = 0; inclinou = 0; lugar = 4; acabou = false; caida = 0; tempo = 0;
  private sobra = 0; private avisos: Aviso[] = []; private onde = 0; private ultima = 0; private luz = 4; private noAr = 0; private colado = false;
  /** Chamado antes do ultimo passo de cada quadro, para a imagem ficar entre dois passos. */
  antes: (() => void) | null = null;
  constructor(plano: Plano) {
    this.plano = plano; const e = events[plano.percurso]!; this.de = e.from; this.ate = e.to;
    this.corrida = standingStart(e); this.corrida.forca = RIVAIS[plano.rivais]!.forca; this.referencia = tempoDeReferencia(plano.percurso);
  }
  get largou() { return this.corrida.time >= 0; }
  /** Segundos que faltam para a largada. */
  get falta() { return Math.max(0, -this.corrida.time); }
  /** A fracao de um passo que ainda nao andou, para desenhar entre dois passos. */
  get fracao() { return Math.min(1, this.sobra / STEP); }
  get caminho() { return this.acabou ? 1 : Math.max(0, Math.min(1, (this.corrida.player.s - this.de) / (this.ate - this.de))); }
  get atras() { return 4 - this.lugar; }
  /** Os pontos por posicao, ritmo e direcao limpa so entram na chegada: quem para no meio fica com os do caminho. */
  get partes() {
    const f = this.acabou; return { caminho: Math.round(CAMINHO * this.caminho), rivais: f ? POR_RIVAL * this.atras : 0, ritmo: f ? Math.round(RITMO * Math.max(0, Math.min(1, (1.5 - this.tempo / this.referencia) / .45))) : 0, limpeza: f ? Math.max(0, LIMPEZA - POR_QUEDA * this.quedas) : 0 };
  }
  get pontos() { const p = this.partes; return p.caminho + p.rivais + p.ritmo + p.limpeza; }
  /** Parado na largada, com os rivais aquecendo o motor. Para a abertura. */
  esperar(dt: number) { this.sobra += Math.min(dt, .1); while (this.sobra >= STEP) { idleGrid(this.corrida); this.sobra -= STEP; } }
  /** Pula a espera e deixa so as luzes. */
  adiantar(resta = 3) { const r = this.corrida; if (r.time < -resta) gridTo(r, -resta, 0); }
  /** Avanca em passos fixos de 1/180 de segundo, como no original. Sem comando, dirige o piloto. */
  passo(dt: number, c: Comando | null, habil = .94): Aviso[] {
    this.avisos = []; this.sobra += Math.min(dt, .1);
    while (this.sobra >= STEP - 1e-9) { if (this.sobra < 2 * STEP) this.antes?.(); this.sobra -= STEP; this.tique(c, habil); }
    return this.avisos;
  }
  private tique(c: Comando | null, habil: number) {
    const r = this.corrida, p = r.player;
    if (this.acabou) { rollOut(r); return; }
    if (this.caida > 0) { seguirSemEla(r); this.tempo = r.time; this.caida -= STEP; if (this.caida <= 0) { this.caida = 0; levantar(r, this.onde); this.colado = false; this.avisos.push('levantou'); } this.classificar(); return; }
    const parada = r.time < 0; step(r, c ?? referenceInput(r, habil));
    if (r.time < 0) { const n = Math.ceil(-r.time - 1e-6); if (n < this.luz && n <= 3) { this.luz = n; this.avisos.push('luz'); } return; }
    if (parada) this.avisos.push('largou');
    this.tempo = r.time; this.rapido = Math.max(this.rapido, p.v * 3.6); this.inclinou = Math.max(this.inclinou, Math.abs(p.lean) * 57.3);
    if (p.air > 0) this.noAr += STEP; else { if (this.noAr > .22) this.avisos.push('salto'); this.noAr = 0; } this.voo = Math.max(this.voo, this.noAr);
    const colado = r.bump > .1; if (colado && !this.colado && !r.result) this.avisos.push('encostou'); this.colado = colado;
    if (p.finish) { this.acabou = true; this.tempo = p.finish; this.lugar = p.position; this.avisos.push('chegou'); return; }
    if (r.result) { this.quedas++; this.caida = CAIDA; this.onde = p.s - this.ultima < RECUO && this.ultima ? p.s + 12 : Math.max(this.de + 1, p.s - RECUO); this.ultima = p.s; this.avisos.push('caiu'); }
    this.classificar();
  }
  private classificar() { const n = this.corrida.player.position as number; if (this.corrida.time > 4 && n !== this.lugar) { if (n < this.lugar) { this.passadas += this.lugar - n; if (!this.caida) this.avisos.push('passou'); } else this.avisos.push('perdeu'); } this.lugar = n; }
}
export { GRID_TIME, STEP };
