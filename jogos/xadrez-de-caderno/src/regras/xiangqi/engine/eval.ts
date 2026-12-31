/**
 * Static evaluation: tapered material + piece-square tables (kept
 * incrementally by the board), plus mobility, king safety and a few xiangqi
 * patterns computed on the fly. Scores are centipawn-like (兵 = 100).
 *
 * The tables below were written for this project from common xiangqi
 * principles (central cannon, horses heading for 卧槽/挂角, rooks on open
 * ribs, pawns gaining value after crossing the river).
 */
import {
  ADVISOR,
  BISHOP,
  BLACK,
  CANNON,
  EMPTY,
  KING,
  KN_DELTA,
  KN_LEG,
  KNIGHT,
  OFF,
  ORTHO,
  PAWN,
  RED,
  ROOK,
  SQUARES,
  sqOf,
} from "./constants.ts";

/** What evaluate() needs from a position (avoids a circular import). */
export interface EvalPosition {
  board: Int8Array;
  side: number;
  kings: Int32Array;
  mg: number;
  eg: number;
  phase: number;
  counts: Int8Array;
}

// Index: piece type (1..7).          -  K  A    B    N    R    C    P
export const VALUE_MG = [0, 0, 200, 200, 400, 900, 450, 100];
export const VALUE_EG = [0, 0, 190, 180, 450, 950, 420, 140];
export const PIECE_PHASE = [0, 0, 0, 0, 2, 4, 2, 0];
const MAX_PHASE = 32;

/* Piece-square bonuses from Red's point of view. Rows are written from the
 * top of the board (y = 9, Black's back rank) down to y = 0. */
// prettier-ignore
const PST: Record<number, number[][]> = {
  [KING]: [
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, -18, -14, -18, 0, 0, 0],
    [0, 0, 0, -9, -6, -9, 0, 0, 0],
    [0, 0, 0, -2, 4, -2, 0, 0, 0],
  ],
  [ADVISOR]: [
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, -2, 0, -2, 0, 0, 0],
    [0, 0, 0, 0, 4, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  [BISHOP]: [
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, -2, 0, 0, 0, -2, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [-3, 0, 0, 0, 4, 0, 0, 0, -3],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  [KNIGHT]: [
    [2, 6, 12, 10, 2, 10, 12, 6, 2],
    [4, 12, 28, 16, 6, 16, 28, 12, 4],
    [10, 16, 20, 24, 22, 24, 20, 16, 10],
    [8, 22, 20, 26, 22, 26, 20, 22, 8],
    [6, 16, 16, 20, 18, 20, 16, 16, 6],
    [4, 10, 14, 14, 14, 14, 14, 10, 4],
    [2, 6, 8, 8, 10, 8, 8, 6, 2],
    [2, 2, 6, 6, 2, 6, 6, 2, 2],
    [-2, 0, 2, 2, -6, 2, 2, 0, -2],
    [-4, -6, 0, -2, -4, -2, 0, -6, -4],
  ],
  [ROOK]: [
    [8, 10, 8, 14, 12, 14, 8, 10, 8],
    [8, 14, 10, 18, 22, 18, 10, 14, 8],
    [6, 10, 8, 16, 18, 16, 8, 10, 6],
    [8, 14, 12, 18, 20, 18, 12, 14, 8],
    [10, 16, 14, 18, 20, 18, 14, 16, 10],
    [8, 14, 14, 16, 18, 16, 14, 14, 8],
    [2, 10, 6, 12, 14, 12, 6, 10, 2],
    [-2, 8, 4, 12, 12, 12, 4, 8, -2],
    [2, 8, 6, 12, 0, 12, 6, 8, 2],
    [-8, 4, 2, 10, 0, 10, 2, 4, -8],
  ],
  [CANNON]: [
    [6, 4, 0, -8, -10, -8, 0, 4, 6],
    [2, 2, 0, -4, -12, -4, 0, 2, 2],
    [2, 2, 0, -8, -6, -8, 0, 2, 2],
    [0, 2, 0, 4, 10, 4, 0, 2, 0],
    [0, 0, 0, 2, 10, 2, 0, 0, 0],
    [-2, 0, 4, 2, 8, 2, 4, 0, -2],
    [0, 0, 0, 2, 6, 2, 0, 0, 0],
    [4, 0, 8, 6, 12, 6, 8, 0, 4],
    [0, 2, 4, 6, 6, 6, 4, 2, 0],
    [0, 0, 2, 6, 6, 6, 2, 0, 0],
  ],
  [PAWN]: [
    [10, 20, 30, 50, 60, 50, 30, 20, 10],
    [60, 80, 100, 120, 130, 120, 100, 80, 60],
    [60, 80, 100, 125, 135, 125, 100, 80, 60],
    [60, 75, 90, 110, 120, 110, 90, 75, 60],
    [50, 60, 75, 90, 100, 90, 75, 60, 50],
    [0, 0, 8, 0, 16, 0, 8, 0, 0],
    [0, 0, -4, 0, 8, 0, -4, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
};

/** Endgame tweaks: king may step up, pawns that crossed are worth more. */
const egPst = (type: number, x: number, y: number) => {
  const v = PST[type]![9 - y]![x]!;
  if (type === KING) return Math.round(v / 3);
  if (type === PAWN && y >= 5) return Math.round(v * 1.15);
  return v;
};

/** value + square bonus per (piece << 8 | sq); black entries are negative. */
export const PST_MG = new Int16Array(16 * 256);
export const PST_EG = new Int16Array(16 * 256);
for (let type = KING; type <= PAWN; type++)
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 9; x++) {
      const mg = VALUE_MG[type]! + PST[type]![9 - y]![x]!;
      const eg = VALUE_EG[type]! + egPst(type, x, y);
      // Red piece on (x, y); Black's mirror image sits on (8 - x, 9 - y).
      PST_MG[((RED | type) << 8) | sqOf(x, y)] = mg;
      PST_EG[((RED | type) << 8) | sqOf(x, y)] = eg;
      PST_MG[((BLACK | type) << 8) | sqOf(8 - x, 9 - y)] = -mg;
      PST_EG[((BLACK | type) << 8) | sqOf(8 - x, 9 - y)] = -eg;
    }

const KNIGHT_MOBILITY = [-36, -16, -6, 0, 6, 10, 13, 15, 16];
const ROOK_MOBILITY = 3;
const EMPTY_CANNON = 55; // 空头炮: cannon facing the king on an open file
const TEMPO = 10;

/** Evaluate from the side to move's point of view. */
export function evaluatePosition(pos: EvalPosition): number {
  const b = pos.board;
  const c = pos.counts;
  const phase = Math.min(pos.phase, MAX_PHASE);
  let score = ((pos.mg * phase + pos.eg * (MAX_PHASE - phase)) / MAX_PHASE) | 0;

  let mob = 0;
  const rk = pos.kings[0]!;
  const bk = pos.kings[1]!;
  for (let i = 0; i < 90; i++) {
    const s = SQUARES[i]!;
    const p = b[s]!;
    if (p === EMPTY) continue;
    const type = p & 7;
    const me = p & 8;
    const sign = me ? -1 : 1;
    if (type === KNIGHT) {
      let n = 0;
      for (let j = 0; j < 8; j++) {
        if (b[s + KN_LEG[j]!] !== EMPTY) continue;
        const q = b[s + KN_DELTA[j]!]!;
        if (q === EMPTY || (q !== OFF && (q & 8) !== me)) n++;
      }
      mob += sign * KNIGHT_MOBILITY[n]!;
    } else if (type === ROOK) {
      let n = 0;
      for (let j = 0; j < 4; j++) {
        const d = ORTHO[j]!;
        let t = s + d;
        while (b[t] === EMPTY) {
          n++;
          t += d;
        }
        if (b[t] !== OFF && (b[t]! & 8) !== me) n++;
      }
      mob += sign * ROOK_MOBILITY * (n - 6);
    } else if (type === CANNON) {
      // Cannon on the enemy king's file with nothing in between.
      const k = me ? rk : bk;
      if ((k & 15) === (s & 15)) {
        const d = k > s ? 16 : -16;
        let t = s + d;
        while (b[t] === EMPTY) t += d;
        if (t === k) mob += (sign * EMPTY_CANNON * phase) / MAX_PHASE;
      }
    }
  }
  score += mob | 0;

  // King safety: missing advisors / elephants hurt more against more attackers.
  const redAttack =
    2 * c[RED | ROOK]! +
    c[RED | KNIGHT]! +
    c[RED | CANNON]! +
    (c[RED | PAWN]! >> 1);
  const blackAttack =
    2 * c[BLACK | ROOK]! +
    c[BLACK | KNIGHT]! +
    c[BLACK | CANNON]! +
    (c[BLACK | PAWN]! >> 1);
  const redHoles = (2 - c[RED | ADVISOR]!) * 26 + (2 - c[RED | BISHOP]!) * 16;
  const blackHoles =
    (2 - c[BLACK | ADVISOR]!) * 26 + (2 - c[BLACK | BISHOP]!) * 16;
  score += ((blackHoles * redAttack - redHoles * blackAttack) / 6) | 0;

  // A side without any attacking material can't win: damp its advantage.
  if (score > 0 && !canAttack(pos, RED)) score >>= 3;
  else if (score < 0 && !canAttack(pos, BLACK)) score = -(-score >> 3);

  return (pos.side ? -score : score) + TEMPO;
}

function canAttack(pos: EvalPosition, side: number): boolean {
  const c = pos.counts;
  return (
    c[side | ROOK]! + c[side | KNIGHT]! + c[side | CANNON]! + c[side | PAWN]! >
    0
  );
}
