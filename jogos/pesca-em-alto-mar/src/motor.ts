// O contrato entre as telas da Jogarena (jogo.ts) e o motor do mar (mar/App.js, em JavaScript).
import type { Especie, Mar } from './partida.ts';
export interface Pescado { species: Especie; kg: number; cm: number; value: number; kept: boolean; newSpecies: boolean; pontos?: number; nova?: boolean; nota?: string }
export interface Estado { money: number; inventory: unknown[]; log: Record<string, { count: number; bestKg: number }>; upgrades: Record<string, number>; load(): boolean; save(): void }
export interface Ponto { x: number; y: number; z: number; set(x: number, y: number, z: number): void }
export interface Camera { position: Ponto; lookAt(x: number, y: number, z: number): void }
export interface Jogo3D {
  state: Estado; diaria: boolean; fight: { tension: number; band: [number, number]; stamina: number; distance: number } | null; bite: { phase: string; t: number } | null; landing: unknown;
  ao(que: 'pegou', info: Pescado): void; ao(que: 'perdeu' | 'vendeu' | 'comprou', info: unknown): void;
  acaso: { mordida(): () => number; briga(): () => number };
  rod: { state: string; equipped: boolean; equip(sim: boolean): void; bobber: Ponto };
  hud: { catchOpen: boolean; invOpen: boolean; standOpen: boolean; toggleInventory(sim?: boolean): void; closeStand(): void } | null;
  usar(e: Estado): void; cancelLine(quieto?: boolean): void; endLanding(): void; update(dt: number): void;
}
export interface Motor {
  init(aviso: (parte: number, texto: string, ate?: number) => void): Promise<void>;
  frame(dt: number): void; tempo(o: { mar?: Mar; hora?: number; nuvens?: number }): void; colocar(o?: { onde?: 'inicio' | 'pier' | 'barco'; x?: number; z?: number; rumo?: number }): void; setRenderScale(v: number): void;
  settings: { timeOfDay: number; timeSpeed: number }; freeCam: boolean; passeio: ((dt: number, c: Camera) => void) | null; camera: Camera;
  input: { enabled: boolean; giro: number; locked: boolean; mouseDown: boolean; rightDown: boolean; look: { x: number; y: number }; keys: Set<string>; apertar(c: string): void; soltar(): void; requestLock(): void };
  player: { mode: string; position: Ponto; yaw: number; pitch: number; prompt: { key: string; text: string } | null };
  audio: { ctx: AudioContext | null; resume(): Promise<boolean>; setMasterVolume(v: number): void } | null;
  whale: { pos: Ponto[] } | null; game: Jogo3D; engine?: { domElement: HTMLCanvasElement; frame: number };
  ui: { ui: { root: HTMLElement; hud: HTMLElement; toast(texto: string, ms?: number): void; dica(texto: string): void } } | null;
}
