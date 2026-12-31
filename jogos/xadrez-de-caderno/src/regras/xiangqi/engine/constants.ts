/** Shared constants of the engine board (see board.ts for the layout). */
import type { XiangqiPieceType } from "../../board.ts";

export const EMPTY = 0;
export const OFF = 0x40;

export const KING = 1;
export const ADVISOR = 2;
export const BISHOP = 3;
export const KNIGHT = 4;
export const ROOK = 5;
export const CANNON = 6;
export const PAWN = 7;

export const RED = 0;
export const BLACK = 8;

export const TYPE_OF: Record<XiangqiPieceType, number> = {
  K: KING,
  A: ADVISOR,
  B: BISHOP,
  N: KNIGHT,
  R: ROOK,
  C: CANNON,
  P: PAWN,
};
export const TYPE_LETTER = ["", "K", "A", "B", "N", "R", "C", "P"] as const;

export const sqOf = (x: number, y: number) => ((y + 3) << 4) | (x + 3);
export const fileOf = (sq: number) => (sq & 15) - 3;
export const rankOf = (sq: number) => (sq >> 4) - 3;
export const moveOf = (from: number, to: number) => from | (to << 8);
export const moveFrom = (m: number) => m & 255;
export const moveTo = (m: number) => m >> 8;

// ---------------------------------------------------------------- tables
export const IN_BOARD = new Uint8Array(256);
/** 1 = red palace, 2 = black palace. */
export const PALACE = new Uint8Array(256);
/** 0 = red half (y <= 4), 1 = black half. */
export const HALF = new Uint8Array(256);
/** The 90 playable squares, red's back rank first. */
export const SQUARES: number[] = [];

for (let y = 0; y < 10; y++)
  for (let x = 0; x < 9; x++) {
    const s = sqOf(x, y);
    IN_BOARD[s] = 1;
    SQUARES.push(s);
    HALF[s] = y <= 4 ? 0 : 1;
    if (x >= 3 && x <= 5) {
      if (y <= 2) PALACE[s] = 1;
      if (y >= 7) PALACE[s] = 2;
    }
  }

export const ORTHO = [1, -1, 16, -16];
export const DIAG = [15, 17, -15, -17];
/** Horse moves and the matching "leg" square (relative to the horse). */
export const KN_DELTA: number[] = [];
export const KN_LEG: number[] = [];
for (const [dx, dy] of [
  [1, 2],
  [-1, 2],
  [1, -2],
  [-1, -2],
  [2, 1],
  [2, -1],
  [-2, 1],
  [-2, -1],
] as const) {
  KN_DELTA.push(dx + dy * 16);
  KN_LEG.push(Math.abs(dx) === 2 ? dx / 2 : (dy / 2) * 16);
}
