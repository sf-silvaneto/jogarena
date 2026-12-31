/** Chess engine: attacks and pseudo-legal moves on the 0x88 board. */
import {
  BISHOP,
  BK,
  BLACK,
  BQ,
  DIAG,
  EMPTY,
  KING,
  KING_STEPS,
  KNIGHT,
  KNIGHT_STEPS,
  moveOf,
  ORTHO,
  PAWN,
  QUEEN,
  rankOf,
  ROOK,
  SPECIAL_CASTLE,
  SPECIAL_DOUBLE,
  SPECIAL_EP,
  WHITE,
  WK,
  WQ,
} from "./constants.ts";

/** Is `sq` attacked by side `by` (0 White / 1 Black)? */
export function attacked(b: Int8Array, sq: number, by: number): boolean {
  const c = by ? BLACK : WHITE;
  // Pawns: a White pawn on s attacks s + 15 and s + 17.
  const pawn = c | PAWN;
  if (by === 0) {
    if (
      (((sq - 15) & 0x88) === 0 && b[sq - 15] === pawn) ||
      (((sq - 17) & 0x88) === 0 && b[sq - 17] === pawn)
    )
      return true;
  } else if (
    (((sq + 15) & 0x88) === 0 && b[sq + 15] === pawn) ||
    (((sq + 17) & 0x88) === 0 && b[sq + 17] === pawn)
  )
    return true;
  const knight = c | KNIGHT;
  for (let i = 0; i < 8; i++) {
    const t = sq + KNIGHT_STEPS[i]!;
    if ((t & 0x88) === 0 && b[t] === knight) return true;
  }
  const king = c | KING;
  const queen = c | QUEEN;
  // Only the first occupied square along each ray can attack. This also
  // tests adjacent kings without walking the same eight directions twice.
  for (let i = 0; i < 8; i++) {
    const d = KING_STEPS[i]!;
    let t = sq + d;
    while ((t & 0x88) === 0) {
      const p = b[t]!;
      if (p) {
        const slider = c | (i < 4 ? ROOK : BISHOP);
        if (p === slider || p === queen || (p === king && t === sq + d))
          return true;
        break;
      }
      t += d;
    }
  }
  return false;
}

interface Position {
  board: Int8Array;
  ep: number;
  side: number;
  castling: number;
  attacked(sq: number, by: number): boolean;
}

function promotions(
  out: Int32Array,
  n: number,
  from: number,
  to: number,
  capturesOnly: boolean
) {
  out[n++] = moveOf(from, to, QUEEN);
  if (!capturesOnly) {
    out[n++] = moveOf(from, to, ROOK);
    out[n++] = moveOf(from, to, BISHOP);
    out[n++] = moveOf(from, to, KNIGHT);
  }
  return n;
}

export function generateMoves(
  pos: Position,
  out: Int32Array,
  start: number,
  capturesOnly: boolean
): number {
  const b = pos.board;
  const me = pos.side ? BLACK : WHITE;
  let n = start;
  for (let s = 0; s < 120; s++) {
    if (s & 0x88) {
      s += 7;
      continue;
    }
    const p = b[s]!;
    if (p === EMPTY || (p & 8) !== me) continue;
    const type = p & 7;
    if (type === PAWN) {
      const dir = me ? -16 : 16;
      const promoRank = me ? 0 : 7;
      const t = s + dir;
      if (b[t] === EMPTY) {
        if (rankOf(t) === promoRank) {
          n = promotions(out, n, s, t, capturesOnly);
        } else if (!capturesOnly) {
          out[n++] = moveOf(s, t);
          const t2 = t + dir;
          if (rankOf(s) === (me ? 6 : 1) && b[t2] === EMPTY)
            out[n++] = moveOf(s, t2, 0, SPECIAL_DOUBLE);
        }
      }
      for (let side = -1; side <= 1; side += 2) {
        const c = t + side;
        if (c & 0x88) continue;
        const q = b[c]!;
        if (q !== EMPTY && (q & 8) !== me) {
          if (rankOf(c) === promoRank) {
            n = promotions(out, n, s, c, capturesOnly);
          } else out[n++] = moveOf(s, c);
        } else if (c === pos.ep) out[n++] = moveOf(s, c, 0, SPECIAL_EP);
      }
      continue;
    }
    if (type === KNIGHT || type === KING) {
      const steps = type === KNIGHT ? KNIGHT_STEPS : KING_STEPS;
      for (let i = 0; i < 8; i++) {
        const t = s + steps[i]!;
        if (t & 0x88) continue;
        const q = b[t]!;
        if (q === EMPTY) {
          if (!capturesOnly) out[n++] = moveOf(s, t);
        } else if ((q & 8) !== me) out[n++] = moveOf(s, t);
      }
      if (type === KING && !capturesOnly) n = castles(pos, out, n, s);
      continue;
    }
    // Sliders.
    const dirs = type === BISHOP ? DIAG : type === ROOK ? ORTHO : KING_STEPS;
    for (let i = 0; i < dirs.length; i++) {
      const d = dirs[i]!;
      let t = s + d;
      while ((t & 0x88) === 0) {
        const q = b[t]!;
        if (q === EMPTY) {
          if (!capturesOnly) out[n++] = moveOf(s, t);
        } else {
          if ((q & 8) !== me) out[n++] = moveOf(s, t);
          break;
        }
        t += d;
      }
    }
  }
  return n - start;
}

/** Castling moves of the king on `s` (the king's target is checked by make()). */
function castles(pos: Position, out: Int32Array, n: number, s: number): number {
  const b = pos.board;
  const white = pos.side === 0;
  const rights = pos.castling & (white ? WK | WQ : BK | BQ);
  if (!rights) return n;
  const home = white ? 4 : 116;
  if (s !== home) return n;
  const them = pos.side ^ 1;
  if (pos.attacked(s, them)) return n;
  const rook = (white ? WHITE : BLACK) | ROOK;
  if (
    rights & (white ? WK : BK) &&
    b[s + 1] === EMPTY &&
    b[s + 2] === EMPTY &&
    b[s + 3] === rook &&
    !pos.attacked(s + 1, them)
  )
    out[n++] = moveOf(s, s + 2, 0, SPECIAL_CASTLE);
  if (
    rights & (white ? WQ : BQ) &&
    b[s - 1] === EMPTY &&
    b[s - 2] === EMPTY &&
    b[s - 3] === EMPTY &&
    b[s - 4] === rook &&
    !pos.attacked(s - 1, them)
  )
    out[n++] = moveOf(s, s - 2, 0, SPECIAL_CASTLE);
  return n;
}
