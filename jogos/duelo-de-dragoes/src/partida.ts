// A batalha de tres minutos. A sala do original (batalha/shared/room.js) decide vida, quedas e pontos; aqui ela roda na propria
// pagina, no relogio do jogo, para a pausa parar tudo. O desafio do dia fixa o dragao e o sorteio dos rivais.
import { Room } from './batalha/shared/room.js';
import { ABILITIES, BREED_IDS, BREEDS, SHRINE, WORLD } from './batalha/shared/constants.js';
import { MSG_SNAPSHOT, decodeSnapshot } from './batalha/shared/protocol.js';

export const DRAGOES = BREED_IDS.map((id: string) => { const b = (BREEDS as any)[id]; return { id, nome: b.name as string, jeito: `${b.blurb[0].toUpperCase()}${b.blurb.slice(1)}. ${(ABILITIES as any)[id].name}: ${(ABILITIES as any)[id].blurb}.` }; });
export const MODOS = [{ id: 'ffa', nome: 'Todos contra todos', jeito: 'Cinco rivais, cada um por si' }, { id: 'tdm', nome: 'Em times', jeito: 'Três contra três' }] as const;
export interface Plano { dragao: number; modo: number; semente: number }
/** Igual para todo mundo no mesmo dia. O passo 3 passa pelos quatro dragoes, sem repetir dois dias seguidos. */
export const planoDoDia = (dia: number): Plano => ({ dragao: dia * 3 % DRAGOES.length, modo: 0, semente: Math.imul(dia, 2654435761) >>> 0 });

type Mensagem = { t: string } & Record<string, any>;
/** Quem mostra a batalha: a classe Game do original, ou nada, na simulacao dos testes. */
export interface Tela { onMessage(m: Mensagem): void; onSnapshot(s: unknown): void }

export class Partida {
  sala: any; eu: any; boasVindas!: Mensagem; tela: Tela | null = null;
  readonly local = true; readonly rtt = 0;
  sopros = 0; teleguiados = 0; poderes = 0; santuarios = 0; longe = 0; vingancas = 0;
  private fila: any[] = [];
  readonly plano: Plano;
  constructor(plano: Plano) {
    this.plano = plano;
    this.sala = new Room({ seed: plano.semente, mode: MODOS[plano.modo]!.id, isPublic: true });
    this.eu = this.sala.join({ send: (d: string | ArrayBuffer) => this.fila.push(typeof d === 'string' ? JSON.parse(d) : d) }, { name: 'Você', breed: DRAGOES[plano.dragao]!.id });
    this.boasVindas = this.fila.shift() as Mensagem;
  }
  /** O que a pessoa fez chega a sala na hora; a resposta espera o proximo quadro, como em uma rede. */
  send(m: unknown) { this.sala.message(this.eu, m instanceof ArrayBuffer ? new Uint8Array(m) : typeof m === 'string' || m instanceof Uint8Array ? m : JSON.stringify(m)); }
  serverNow() { return this.sala.ms; }
  falta() { return this.acabou ? 0 : Math.max(0, (this.sala.phaseEnds - this.sala.ms) / 1000); }
  get acabou() { return this.sala.phase !== 'battle'; }
  get segundos() { return Math.min(this.sala.phaseEnds, this.sala.ms) / 1000; }
  passo(dt: number) { if (!this.acabou) this.sala.update(dt); this.entregar(); }
  entregar() {
    for (const m of this.fila.splice(0)) {
      if (m instanceof ArrayBuffer || ArrayBuffer.isView(m)) {
        const b = m instanceof ArrayBuffer ? m : new Uint8Array(m.buffer as ArrayBuffer, m.byteOffset, m.byteLength).slice().buffer; if (new Uint8Array(b)[0] !== MSG_SNAPSHOT) continue;
        const s = decodeSnapshot(b); if (s) this.tela?.onSnapshot(s); continue;
      }
      this.contar(m); this.tela?.onMessage(m);
    }
  }
  private contar(m: Mensagem) {
    if (m.t === 'shrine' && m.by === this.eu.id) this.santuarios++;
    if (m.t !== 'kill' || m.a !== this.eu.id) return;
    if (m.k === 'br') this.sopros++; else if (m.k === 'sk') this.teleguiados++; else if (m.k !== 'fb') this.poderes++;
    if (m.med.includes('sniper')) this.longe++; if (m.med.includes('revenge')) this.vingancas++;
  }
  /** Os pontos do original (100 por queda, 50 por ajuda e os extras), dez vezes maiores, mais o dano que a pessoa causou. */
  get pontos() { return Math.floor((this.eu.score * 10 + this.eu.dmgDealt * 2) / 10) * 10; }
  /** Em que lugar a pessoa esta, contando quedas e depois pontos. */
  get lugar() { return 1 + [...this.sala.ents.values()].filter((e: any) => e !== this.eu && (e.kills > this.eu.kills || e.kills === this.eu.kills && e.score > this.eu.score)).length; }
  get times(): [number, number] { return [this.sala.teamKills[this.eu.team] ?? 0, this.sala.teamKills[1 - this.eu.team] ?? 0]; }
  get venceu() { return this.plano.modo ? this.times[0] > this.times[1] : this.lugar === 1 && this.eu.kills > 0; }
}
export const CURA = SHRINE.heal, ARENA = WORLD.radius;
