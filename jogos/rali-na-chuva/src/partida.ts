// As regras do rali. A estrada e a fisica do carro vem do Rainline (pasta estrada/); os pontos, a ajuda nas curvas, a volta para a pista e o limite de tempo sao daqui.
import { autopilot, createCar, velocidadeSegura } from './estrada/car.js';
import { clamp } from './estrada/math.js';
import { buildTrack, LUGARES } from './estrada/track.js';

export { LUGARES };
export const CAMINHO = 2000, CURVAS = 3000, RITMO = 3000, LIMITE = 240, PENA = 3, COMPRIMENTO = 2300, CONTAGEM = 3.6;
export interface Comando { lado: number; frente: number; mao: boolean; voltar: boolean; firme: boolean }
export interface Nota { s: number; end: number; dir: number; sev: number; long?: boolean; crest?: boolean }
export type Aviso = 'conta' | 'largou' | 'curva' | 'saiu' | 'bateu' | 'voltou' | 'salto' | 'metade' | 'chegou' | 'tempo' | 'contramao' | 'preso';
export interface Plano { lugar: number; semente: number }
/** O desafio de um dia: lugar e estrada iguais para todos. */
export const planoDoDia = (dia: number): Plano => ({ lugar: dia % LUGARES.length, semente: dia });
export const estradaDe = (p: Plano): any => buildTrack({ ...LUGARES[p.lugar]!, seed: 1 + Math.imul(p.semente, 7919) % 1e6, len: COMPRIMENTO });
/** O tempo de referencia da estrada: quem anda no limite da aderencia, do comeco ao fim. */
export function tempoDeReferencia(w: any) { let t = 3, u = 5; for (let s = w.start; s < w.finish; s += 4) { u = Math.min(Math.sqrt(u * u + 2 * 4.2 * 4), velocidadeSegura({ s }, w, 1), 44); t += 4 / u; } return t; }
const PESO = [0, 0, 5, 4, 3, 2, 1.5], PISTA = 3.3, PUXA = .25;

export class Partida {
  readonly plano: Plano; readonly estrada: any; readonly carro: any; readonly notas: Nota[]; readonly referencia: number;
  tempo = 0; falta = CONTAGEM; largou = false; acabou = false; chegou = false;
  /** Para as conquistas, as estrelas e as missoes. */
  limpas = 0; seguidas = 0; melhor = 0; batidas = 0; saidas = 0; voltas = 0; saltos = 0; rapido = 0; fora = 0;
  estilo = 0; ultimo = 0; proxima = 0;
  /** A ajuda freia por quem entra rapido demais na curva e puxa o volante so um pouco: sozinho, o carro sai da estrada. */
  ajuda = true;
  /** Troncos perto do carro: quem monta o cenario informa. */
  troncos: (s: number) => any = () => null;
  private sobra = 0; private avisos: Aviso[] = []; private longe = 0; private suja = false; private feita = -1; private parado = 0; private inverso = 0; private maximo = 0; private estava = false; private meio = false; private descanso = 0; private readonly curvas: { s: number; end: number; vale: number }[];
  constructor(plano: Plano, estrada: any = estradaDe(plano)) {
    this.plano = plano; this.estrada = estrada; this.carro = createCar(estrada); this.carro.place(estrada.start); this.maximo = estrada.start;
    this.notas = estrada.notes.filter((n: Nota) => n.s < estrada.finish - 20); this.referencia = tempoDeReferencia(estrada);
    const c = this.notas.filter(n => n.sev && n.end < estrada.finish), soma = c.reduce((a, n) => a + PESO[n.sev]!, 0); let resta = CURVAS;
    this.curvas = c.map((n, i) => { const vale = i === c.length - 1 ? resta : Math.round(CURVAS * PESO[n.sev]! / soma / 5) * 5; resta -= vale; return { s: n.s, end: n.end, vale }; });
  }
  get andando() { return this.largou && !this.acabou; }
  get totalDeCurvas() { return this.curvas.length; }
  /** Quanto do caminho ja foi feito, de 0 a 1. */
  get caminho() { return this.chegou ? 1 : clamp((this.maximo - this.estrada.start) / (this.estrada.finish - this.estrada.start)); }
  /** O bonus de tempo, que so vale para quem chega. */
  get bonus() { return this.chegou ? Math.round(RITMO * clamp((1.5 - this.tempo / this.referencia) / .6)) : 0; }
  get pontos() { return Math.round(CAMINHO * this.caminho) + this.estilo + this.bonus; }
  get kmh() { return Math.max(0, Math.round(Math.abs(this.carro.u) * 3.6)); }
  /** Avanca em passos fixos de 1/120 de segundo. Sem comando, dirige o piloto automatico, com a habilidade dada. */
  passo(dt: number, c: Comando | null, habil = .9): Aviso[] {
    this.avisos = []; this.sobra += Math.min(dt, .1); const h = 1 / 120; let bate = 0, cai = 0; while (this.sobra >= h - 1e-9) { this.sobra -= h; this.carro.land = 0; this.tique(h, c, habil); bate = Math.max(bate, this.carro.hit); cai = Math.max(cai, this.carro.land); } this.carro.hit = bate; this.carro.land = cai; return this.avisos;
  }
  /** Volta para o meio da estrada, um pouco atras, e perde tempo. */
  voltar() { if (!this.andando || this.descanso > 0) return; this.carro.place(clamp(this.carro.s - 4, this.estrada.start, this.estrada.finish - 10)); this.tempo += PENA; this.voltas++; this.suja = true; this.longe = this.parado = this.inverso = 0; this.descanso = 2; this.avisos.push('voltou'); }
  private tique(dt: number, c: Comando | null, habil: number) {
    const k = this.carro, w = this.estrada, piloto = () => autopilot(k, w, this.acabou ? .6 : habil);
    if (!this.largou) {
      const a = Math.ceil(this.falta); this.falta -= dt; const b = Math.ceil(this.falta); if (b !== a && b > 0 && b <= 3) this.avisos.push('conta'); if (this.falta <= 0) { this.largou = true; this.avisos.push('largou'); }
      k.step(dt, { steer: 0, gas: c ? Math.max(0, c.frente) : 0, brake: 0, hand: 0, hold: true }, null); return;
    }
    if (this.acabou) { k.step(dt, { steer: piloto().steer, gas: 0, brake: k.u > 2 ? .55 : 0, hand: 0, hold: k.u < 1, analog: true }, this.troncos(k.s)); return; }
    let inp: any; if (!c) inp = piloto(); else {
      if (c.voltar) this.voltar(); inp = { steer: -c.lado, gas: Math.max(0, c.frente), brake: Math.max(0, -c.frente), hand: c.mao ? 1 : 0, analog: c.firme };
      if (this.ajuda && k.u > 8) { const passa = k.u - velocidadeSegura(k, w, .88); if (passa > 0) { inp.gas = Math.min(inp.gas, clamp(1 - passa * .5)); inp.brake = Math.max(inp.brake, clamp(passa * .16, 0, .75)); } if (c.lado) inp.steer = clamp(inp.steer + piloto().steer * PUXA, -1, 1); }
    }
    k.step(dt, inp, this.troncos(k.s)); this.tempo += dt; this.descanso -= dt; const lado = Math.abs(k.d);
    if (!Number.isFinite(k.x + k.z + k.u)) { k.place(this.maximo); }
    if (k.hit > 2.5) { if (this.descanso <= 0) { this.batidas++; this.avisos.push('bateu'); this.descanso = .8; } this.suja = true; }
    if (k.land > 1 && k.u > 12 && lado < PISTA) { this.saltos++; this.avisos.push('salto'); }
    this.rapido = Math.max(this.rapido, k.u * 3.6);
    if (lado > PISTA) { this.fora += dt; this.suja = true; if (!this.estava && lado > PISTA + .8) { this.estava = true; this.saidas++; this.avisos.push('saiu'); } } else if (lado < PISTA - .5) this.estava = false;
    // Curva limpa: do comeco ao fim sem sair da estrada, sem bater e sem voltar.
    const q = this.curvas[this.proxima]; if (q) { if (k.s < q.s - 6 && this.feita < this.proxima) this.suja = lado > PISTA; if (k.s > q.end + 4) { this.feita = this.proxima++; if (!this.suja) { this.limpas++; this.seguidas++; this.melhor = Math.max(this.melhor, this.seguidas); this.estilo += q.vale; this.ultimo = q.vale; this.avisos.push('curva'); } else this.seguidas = 0; this.suja = lado > PISTA; } }
    this.maximo = Math.max(this.maximo, Math.min(k.s, w.finish));
    if (!this.meio && this.caminho >= .5) { this.meio = true; this.avisos.push('metade'); }
    this.longe = lado > 13 ? this.longe + dt : 0; this.parado = lado > PISTA && k.speed < 2.5 ? this.parado + dt : 0; if (this.parado > 1.2 && this.parado - dt <= 1.2) this.avisos.push('preso'); if (this.longe > 1.2 || this.parado > 3.2) this.voltar();
    const volta = Math.cos(k.psi - w.at(k.s).psi) < -.3 && k.u > 4; this.inverso = volta ? this.inverso + dt : 0; if (this.inverso > .8 && this.inverso - dt <= .8) this.avisos.push('contramao'); if (this.inverso > 4) this.voltar();
    if (k.s >= w.finish) { this.chegou = this.acabou = true; this.avisos.push('chegou'); } else if (this.tempo >= LIMITE) { this.acabou = true; this.avisos.push('tempo'); }
  }
}
