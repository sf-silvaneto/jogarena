import type { Agenda } from '../regras/dias.js';

export interface Manobra { name: string; pts: number; sketchy?: boolean; el?: HTMLElement }
export interface Linha { items: Manobra[]; pts: number; mult: number; total: number; best: number; active: boolean; clear(): void }
export interface Comando { push?: boolean; steer?: number; crouch?: boolean; flipX?: number; flipY?: number; brake?: boolean }
export interface Ouvir {
  agenda(): Agenda; sala(): string;
  manobra(m: Manobra, linha: Linha): void; linha(l: { score: number; items: Manobra[] }): void; perdeu(pontos: number, motivo: string): void;
  caiu(): void; voltou(): void; marcou(): void; passou(dt: number): void;
}
export interface Cena {
  line: Linha;
  G: { mode: string };
  stage: { r: import('three').WebGLRenderer; scale(k: number): boolean };
  sk: { state: string; surf: string; speed: number; pos: { x: number; y: number; z: number } };
  level: { name?: string };
  carregar(id: string): Promise<void>;
  frame(dt: number, o: { input?: unknown; roteiro?: (t: number, sk: Cena['sk']) => Comando; desenhar?: boolean }): void;
  zerar(): void; jogar(): void; pausar(x: boolean): void; menu(): void; camera(): void; voltar(): void;
  medir(largura: number, altura: number): void;
}
export declare function criarCena(canvas: HTMLCanvasElement, o: { semImagem?: boolean; toque: boolean; som: import('./audio.js').Sound; ouvir: Ouvir }): Promise<Cena>;
