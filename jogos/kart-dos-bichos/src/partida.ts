// As regras da corrida. A fisica dos carros, os rivais e os objetos vem do Turbo Kart Rally (pasta pista/); os pontos, o acaso com semente e o limite de tempo sao daqui.
import { CHARACTERS, DIFFICULTY, NOMES, RACE } from './pista/config.js';
import { bus } from './pista/events.js';
import { semear, acaso } from './pista/acaso.js';
import { AIDriver } from './pista/ai.js';
import { ItemSystem } from './pista/items.js';
import { Kart, resolveKartCollisions } from './pista/kart.js';
import { createKartModel } from './pista/models.js';
import { RaceManager } from './pista/race.js';
import { TRACADOS } from './pista/tracados.js';

export const BICHOS: readonly { id: string; name: string; stats: { speed: number; accel: number; handling: number; weight: number } }[] = CHARACTERS;
export const PERCURSOS: readonly { nome: string; jeito: string }[] = TRACADOS;
export const CEUS = [{ id: 'dia', nome: 'de dia' }, { id: 'tarde', nome: 'no fim da tarde' }] as const;
export const VOLTAS = RACE.laps, RIVAIS = RACE.racers - 1, OBJETOS = NOMES as Record<string, string>;
export const POR_RIVAL = 500, CAMINHO = 1000, POR_TURBO = [0, 40, 80, 130], POR_ACERTO = 60, LIMITE = 200;
export interface Comando { lado: number; frente: number; derrapa: boolean; usa: boolean; atras: boolean }
export type Aviso = 'conta' | 'largou' | 'turbo' | 'largada' | 'caixa' | 'objeto' | 'acertou' | 'levou' | 'passou' | 'perdeu' | 'volta' | 'chegou' | 'tempo' | 'contramao';
export interface Plano { percurso: number; ceu: number; bicho: number; semente: number }
/** O desafio de um dia: percurso, ceu, bicho e rivais, iguais para todos. */
export const planoDoDia = (dia: number): Plano => ({ percurso: dia % PERCURSOS.length, ceu: Math.floor(dia / 2) % 2, bicho: (dia * 3) % BICHOS.length, semente: dia });

export class Partida {
  karts: any[] = []; eu: any; corrida: any; itens: any; readonly plano: Plano;
  tempo = 0; estilo = 0; acabou = false; chegou = false; lugar = RACE.racers; conta = 0;
  /** Para as conquistas, as estrelas e as missoes. */
  turbos = 0; roxos = 0; acertos = 0; batidas = 0; caixas = 0; usados = 0; passou = 0; largada = false;
  /** Quantos segundos o segundo colocado ainda levaria ate a chegada. */
  folga = 0;
  ultimo = ''; private avisos: Aviso[] = []; private rivais: any[] = []; private piloto: any; private sair: (() => void)[] = []; private antes = RACE.racers; private relogio = 0;
  /** Ate onde ja houve turbo com pontos: rodar no mesmo lugar nao rende. */
  private marco = 0;
  /** A chuva pega todos de uma vez, mas vale um acerto so. */
  private choveu = -9;
  constructor(cena: any, pista: any, plano: Plano, nivel: keyof typeof DIFFICULTY = 'normal') {
    this.plano = plano; semear(plano.semente * 2654435761 + 17);
    const outros = BICHOS.map((_, i) => i).filter(i => i !== plano.bicho); for (let i = outros.length - 1; i > 0; i--) { const j = Math.floor(acaso() * (i + 1)); [outros[i], outros[j]] = [outros[j]!, outros[i]!]; }
    for (const [i, n] of [plano.bicho, ...outros].entries()) this.karts.push(new Kart({ scene: cena, track: pista, character: CHARACTERS[n], isPlayer: i === 0, index: i, model: createKartModel(CHARACTERS[n]) } as any));
    this.eu = this.karts[0]; this.corrida = new RaceManager({ track: pista, karts: this.karts, player: this.eu, laps: VOLTAS } as any);
    // A pessoa larga em ultimo: a graca e passar os outros.
    this.corrida.placeOnGrid([...this.karts.slice(1), this.eu]); this.antes = this.eu.place;
    this.itens = new ItemSystem({ scene: cena, track: pista, karts: this.karts });
    // Do mais rapido ao mais lento, para quem esta aprendendo tambem ter quem passar.
    this.rivais = this.karts.slice(1).map((k, i) => new AIDriver(k, pista, { difficulty: nivel, personality: { ritmo: .07 - i * .035 } } as any)); this.piloto = new AIDriver(this.eu, pista, { difficulty: 'valente', personality: { ritmo: 0 } } as any);
    const meu = (k: any) => k === this.eu && !this.acabou, on = (nome: string, f: (d: any) => void) => this.sair.push(bus.on(nome, f));
    on('race:countdown', d => { this.conta = d.n; this.avisos.push('conta'); }); on('race:go', () => { this.conta = 0; this.avisos.push('largou'); });
    on('kart:miniTurbo', d => { if (!meu(d.kart)) return; const n = Math.min(3, d.level || 1); this.turbos++; if (n === 3) this.roxos++; if (this.eu.raceProgress >= this.marco) { this.marco = this.eu.raceProgress + .05; this.estilo += POR_TURBO[n]!; } this.avisos.push('turbo'); });
    on('kart:boost', d => { if (meu(d.kart) && d.source === 'start') { this.largada = true; this.avisos.push('largada'); } });
    on('item:pickup', d => { if (meu(d.kart)) { this.caixas++; this.avisos.push('caixa'); } }); on('item:got', d => { if (meu(d.kart)) { this.ultimo = OBJETOS[d.item]!; this.avisos.push('objeto'); } }); on('item:use', d => { if (meu(d.kart)) this.usados++; });
    on('item:hit', d => { if (this.acabou) return; if (d.kart === this.eu) { if (d.by !== this.eu) this.batidas++; this.avisos.push('levou'); } else if (d.by === this.eu) { if (d.item !== 'chuva' || this.relogio - this.choveu > 1) { this.acertos++; this.estilo += POR_ACERTO; } if (d.item === 'chuva') this.choveu = this.relogio; this.ultimo = d.kart.character.name; this.avisos.push('acertou'); } });
    on('race:lap', d => { if (meu(d.kart)) this.avisos.push('volta'); }); on('race:wrongWay', d => { if (d.active) this.avisos.push('contramao'); });
    on('race:finish', d => { if (d.kart !== this.eu) return; if (d.place === 1) this.folga = Math.max(0, VOLTAS + 1 - Math.max(...this.karts.slice(1).map(k => k.raceProgress))) * pista.length / 32; this.chegou = this.acabou = true; this.lugar = d.place; this.avisos.push('chegou'); });
  }
  get andando() { return this.corrida.phase === 'racing'; }
  get colocacao(): number { return this.acabou ? this.lugar : this.eu.place; }
  get volta() { return Math.max(1, Math.min(VOLTAS, this.eu.lap)); }
  /** Quanto do caminho ja foi feito, de 0 a 1. */
  get caminho() { return this.chegou ? 1 : Math.max(0, Math.min(1, (this.eu.raceProgress - 1) / VOLTAS)); }
  /** Rivais que ficaram para tras. So conta na chegada. */
  get vencidos() { return this.chegou ? RACE.racers - this.lugar : 0; }
  get pontos() { return Math.round(CAMINHO * this.caminho) + this.estilo + this.vencidos * POR_RIVAL; }
  /** Objeto na mao, ou o que esta passando no sorteio. */
  get objeto(): { id: string | null; girando: boolean; quantos: number } { const r = this.itens.rouletteState(this.eu); return { id: r.displayItem, girando: r.spinning, quantos: r.count }; }
  largar() { this.corrida.startCountdown(); }
  /** Para a abertura: todos ja correndo, com o piloto no carro da pessoa. */
  soltarTodos() { this.corrida.startImmediately(); }
  /** Avanca em passos de no maximo 1/60 de segundo. Sem comando, dirige o piloto. */
  passo(dt: number, c: Comando | null): Aviso[] {
    this.avisos = []; const n = Math.max(1, Math.ceil(Math.min(dt, .1) * 60 - .05)), h = Math.min(dt, .1) / n; for (let i = 0; i < n; i++) this.tique(h, c); return this.avisos;
  }
  private tique(dt: number, c: Comando | null) {
    this.relogio += dt; const ctx = { karts: this.karts, player: this.eu, itemSystem: this.itens, time: this.relogio }, k = this.eu;
    if (this.acabou || !c) this.piloto.update(dt, ctx); else k.input = { throttle: Math.max(0, c.frente), brake: Math.max(0, -c.frente), steer: c.lado, drift: c.derrapa, item: c.usa && !k.controlsLocked, lookBack: c.atras };
    for (const r of this.rivais) r.update(dt, ctx); for (const q of this.karts) q.update(dt);
    resolveKartCollisions(this.karts); this.itens.update(dt, this.relogio); this.corrida.update(dt);
    if (!this.andando || this.acabou) return;
    this.tempo += dt; const p = k.place; if (p < this.antes) { this.passou += this.antes - p; this.avisos.push('passou'); } else if (p > this.antes) this.avisos.push('perdeu'); this.antes = p;
    if (this.tempo >= LIMITE) { this.acabou = true; this.lugar = p; this.avisos.push('tempo'); }
  }
  desmontar() { for (const f of this.sair) f(); this.itens.dispose(); for (const r of [...this.rivais, this.piloto]) r.dispose(); for (const k of this.karts) k.dispose(); this.corrida.dispose(); }
}
