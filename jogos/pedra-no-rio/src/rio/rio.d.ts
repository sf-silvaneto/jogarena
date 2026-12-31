// De Skip It, de Alisina-ai (MIT). So o que o jogo usa de fora.
import type { Pedra } from '../partida.ts';
export declare class GameRiver {
  constructor(mundo: HTMLCanvasElement, efeitos: HTMLCanvasElement);
  w: number; h: number; unit: number; teto?: number; reduced: boolean;
  setStone(p: Pedra): void; clearRun(): void; resize(): void; splash(x: number, hit: number, afunda?: boolean): void; celebrate(): void;
  isWaterPoint(x: number, y: number): boolean; update(dt: number, t: number, cena: Record<string, unknown>): void;
}
