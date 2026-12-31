/**
 * Constants of the chess engine's 0x88 board.
 *
 * Square index `sq = rank * 16 + file` (file 0–7 = a–h, rank 0 = White's
 * back rank, the project's `[x, y]`); `sq & 0x88` is non-zero off the board,
 * also for the negative and too-large indexes a step from the edge gives.
 *
 * Pieces: colour bit (0 = White, 8 = Black) | type (1–6).
 *
 * Moves (positive int): from | to << 7 | promotion type << 14 | special << 17
 * (special: 1 = en passant, 2 = castling, 3 = double pawn push).
 */
export const EMPTY = 0;
export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;

export const WHITE = 0;
export const BLACK = 8;

export const SPECIAL_EP = 1;
export const SPECIAL_CASTLE = 2;
export const SPECIAL_DOUBLE = 3;

/** Castling rights bits. */
export const WK = 1;
export const WQ = 2;
export const BK = 4;
export const BQ = 8;

export const KNIGHT_STEPS = [33, 31, 18, 14, -14, -18, -31, -33] as const;
export const KING_STEPS = [1, -1, 16, -16, 15, 17, -15, -17] as const;
export const DIAG = [15, 17, -15, -17] as const;
export const ORTHO = [1, -1, 16, -16] as const;

export const sqOf = (file: number, rank: number) => rank * 16 + file;
export const fileOf = (sq: number) => sq & 7;
export const rankOf = (sq: number) => sq >> 4;
export const onBoard = (sq: number) => (sq & 0x88) === 0;

/** The 64 board squares, a1 … h8. */
export const SQUARES: readonly number[] = Array.from({ length: 64 }, (_, i) =>
  sqOf(i & 7, i >> 3)
);

export const moveOf = (
  from: number,
  to: number,
  promo = 0,
  special = 0
): number => from | (to << 7) | (promo << 14) | (special << 17);
export const fromOf = (m: number) => m & 127;
export const toOf = (m: number) => (m >> 7) & 127;
export const promoOf = (m: number) => (m >> 14) & 7;
export const specialOf = (m: number) => m >> 17;

/** Type letters (index = type). */
export const TYPE_LETTER = ["", "P", "N", "B", "R", "Q", "K"] as const;

/**
 * Castling rights kept when a move touches a square (a king or a rook
 * leaving / a rook being captured on its corner).
 */
export const CASTLE_MASK = new Uint8Array(128).fill(15);
CASTLE_MASK[sqOf(4, 0)] = 15 & ~(WK | WQ);
CASTLE_MASK[sqOf(7, 0)] = 15 & ~WK;
CASTLE_MASK[sqOf(0, 0)] = 15 & ~WQ;
CASTLE_MASK[sqOf(4, 7)] = 15 & ~(BK | BQ);
CASTLE_MASK[sqOf(7, 7)] = 15 & ~BK;
CASTLE_MASK[sqOf(0, 7)] = 15 & ~BQ;
