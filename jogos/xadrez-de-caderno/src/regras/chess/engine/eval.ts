/**
 * Static evaluation of the chess engine (hand-written for Paper Generals):
 * material + piece-square tables (built from simple formulas below,
 * tapered between middlegame and endgame), pawn structure (passed /
 * doubled / isolated), rooks on open files, the bishop pair, a pawn shield
 * for the king, and "mop-up" terms that teach it to mate a bare king.
 * Scores are centipawns from the side to move's point of view.
 */
import type { ChessEnginePosition } from "./board.ts";
import {
  BISHOP,
  BLACK,
  KING,
  KNIGHT,
  PAWN,
  QUEEN,
  ROOK,
  SQUARES,
  sqOf,
  WHITE,
} from "./constants.ts";

/** Material by type (index = type), middlegame / endgame. */
export const VALUE_MG = [0, 90, 320, 335, 480, 960, 0] as const;
export const VALUE_EG = [0, 115, 300, 320, 530, 980, 0] as const;
/** Phase weight by type (24 = all pieces on the board). */
export const PIECE_PHASE = [0, 0, 1, 1, 2, 4, 0] as const;
export const MAX_PHASE = 24;

/** -3 in a corner … +3 in the centre. */
const centre = (f: number, r: number) =>
  3.5 - Math.abs(f - 3.5) + (3.5 - Math.abs(r - 3.5)) - 4;

const PAWN_ADV_MG = [0, 0, 3, 6, 10, 18, 30, 0];
const PAWN_CENTRE_MG = [0, -6, 4, 18, 14, 5, 0, 0];
const PAWN_ADV_EG = [0, 0, 5, 12, 22, 38, 60, 0];
const KING_HOME_MG = [10, 25, 15, -10, 0, -10, 30, 15];
const KING_SECOND_MG = [0, 5, -10, -25, -25, -10, 5, 0];

/** White's table for a type: [mg, eg] at file f, rank r. */
function pst(type: number, f: number, r: number): [number, number] {
  const c = centre(f, r);
  switch (type) {
    case PAWN: {
      const mid = f === 3 || f === 4 ? 1 : f === 2 || f === 5 ? 0.5 : 0;
      return [
        PAWN_ADV_MG[r]! + Math.round(PAWN_CENTRE_MG[r]! * mid),
        PAWN_ADV_EG[r]!,
      ];
    }
    case KNIGHT:
      return [Math.round(8 * c) - (r === 0 ? 10 : 0), Math.round(6 * c)];
    case BISHOP:
      return [
        Math.round(4 * c) -
          (r === 0 ? 10 : 0) +
          (f === r || f + r === 7 ? 8 : 0),
        Math.round(3 * c),
      ];
    case ROOK:
      return [
        (r === 6 ? 20 : 0) + (f === 3 || f === 4 ? 6 : 0),
        r === 6 ? 12 : 0,
      ];
    case QUEEN:
      return [Math.round(2 * c) - (r === 0 ? 3 : 0), Math.round(5 * c)];
    case KING:
      return [
        r === 0
          ? KING_HOME_MG[f]!
          : r === 1
            ? KING_SECOND_MG[f]!
            : -30 - 10 * (r - 2),
        Math.round(12 * c),
      ];
    default:
      return [0, 0];
  }
}

/** Piece-square values incl. material, index (piece << 7) | sq, White's view. */
export const PST_MG = new Int32Array(16 * 128);
export const PST_EG = new Int32Array(16 * 128);
for (let type = PAWN; type <= KING; type++)
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      const [mg, eg] = pst(type, f, r);
      const w = (WHITE | type) << 7;
      const b = (BLACK | type) << 7;
      PST_MG[w | sqOf(f, r)] = VALUE_MG[type]! + mg;
      PST_EG[w | sqOf(f, r)] = VALUE_EG[type]! + eg;
      // Black: the same table seen from the other side, negative.
      PST_MG[b | sqOf(f, 7 - r)] = -(VALUE_MG[type]! + mg);
      PST_EG[b | sqOf(f, 7 - r)] = -(VALUE_EG[type]! + eg);
    }

const PASSED_MG = [0, 5, 8, 12, 20, 35, 55, 0];
const PASSED_EG = [0, 10, 15, 25, 45, 75, 115, 0];

const wMin = new Int8Array(8);
const bMax = new Int8Array(8);
const wCount = new Int8Array(8);
const bCount = new Int8Array(8);

const centreDistance = (sq: number) => {
  const f = sq & 7;
  const r = sq >> 4;
  return Math.max(3 - f, f - 4) + Math.max(3 - r, r - 4);
};

/** Non-pawn material of a side (middlegame values). */
function pieceMaterial(counts: Int8Array, c: number) {
  return (
    counts[c | KNIGHT]! * VALUE_MG[KNIGHT] +
    counts[c | BISHOP]! * VALUE_MG[BISHOP] +
    counts[c | ROOK]! * VALUE_MG[ROOK] +
    counts[c | QUEEN]! * VALUE_MG[QUEEN]
  );
}

/** Pawn shield in front of a king on its first two ranks (middlegame). */
function shield(pos: ChessEnginePosition, s: number): number {
  const k = pos.kings[s]!;
  const kf = k & 7;
  const kr = s ? 7 - (k >> 4) : k >> 4;
  if (kr > 1) return -20;
  const pawn = (s ? BLACK : WHITE) | PAWN;
  const fwd = s ? -16 : 16;
  let score = 0;
  for (let f = Math.max(0, kf - 1); f <= Math.min(7, kf + 1); f++) {
    const sq = (k & 0x70) + f;
    if (pos.board[sq + fwd] === pawn) score += 12;
    else if (pos.board[sq + 2 * fwd] === pawn) score += 6;
    else score -= 12;
  }
  return score;
}

export function evaluatePosition(pos: ChessEnginePosition): number {
  const b = pos.board;
  const counts = pos.counts;
  if (pos.insufficientMaterial()) return 0;

  let mg = pos.mg;
  let eg = pos.eg;

  // Pawn files.
  wMin.fill(8);
  bMax.fill(-1);
  wCount.fill(0);
  bCount.fill(0);
  for (const s of SQUARES) {
    const p = b[s]!;
    if (p === (WHITE | PAWN)) {
      const f = s & 7;
      wCount[f]!++;
      if (s >> 4 < wMin[f]!) wMin[f] = s >> 4;
    } else if (p === (BLACK | PAWN)) {
      const f = s & 7;
      bCount[f]!++;
      if (s >> 4 > bMax[f]!) bMax[f] = s >> 4;
    }
  }

  for (const s of SQUARES) {
    const p = b[s]!;
    if (!p) continue;
    const f = s & 7;
    const r = s >> 4;
    const type = p & 7;
    if (type === PAWN) {
      const white = p === (WHITE | PAWN);
      const sign = white ? 1 : -1;
      const own = white ? wCount : bCount;
      const left = f > 0 ? own[f - 1]! : 0;
      const right = f < 7 ? own[f + 1]! : 0;
      if (!left && !right) {
        mg -= 10 * sign;
        eg -= 12 * sign;
      }
      let passed = true;
      for (let g = Math.max(0, f - 1); g <= Math.min(7, f + 1); g++)
        if (white ? bMax[g]! > r : wMin[g]! < r) {
          passed = false;
          break;
        }
      if (passed) {
        const rr = white ? r : 7 - r;
        mg += PASSED_MG[rr]! * sign;
        eg += PASSED_EG[rr]! * sign;
      }
    } else if (type === ROOK) {
      const sign = p & 8 ? -1 : 1;
      const own = p & 8 ? bCount[f]! : wCount[f]!;
      const theirs = p & 8 ? wCount[f]! : bCount[f]!;
      if (!own) {
        mg += (theirs ? 12 : 25) * sign;
        eg += (theirs ? 5 : 10) * sign;
      }
    }
  }
  for (let f = 0; f < 8; f++) {
    if (wCount[f]! > 1) {
      mg -= 10 * (wCount[f]! - 1);
      eg -= 18 * (wCount[f]! - 1);
    }
    if (bCount[f]! > 1) {
      mg += 10 * (bCount[f]! - 1);
      eg += 18 * (bCount[f]! - 1);
    }
  }

  if (counts[WHITE | BISHOP]! >= 2) {
    mg += 30;
    eg += 45;
  }
  if (counts[BLACK | BISHOP]! >= 2) {
    mg -= 30;
    eg -= 45;
  }

  // King shelter matters while the enemy queen is on the board.
  if (counts[BLACK | QUEEN]) mg += shield(pos, 0);
  if (counts[WHITE | QUEEN]) mg -= shield(pos, 1);

  // Mop-up: with a winning material edge against no pawns, drive the
  // enemy king to the edge and bring ours close.
  const wPieces = pieceMaterial(counts, WHITE);
  const bPieces = pieceMaterial(counts, BLACK);
  const wPawns = counts[WHITE | PAWN]!;
  const bPawns = counts[BLACK | PAWN]!;
  const diff = wPieces - bPieces;
  if (Math.abs(diff) >= 400 && (diff > 0 ? !bPawns : !wPawns)) {
    const strong = diff > 0 ? 0 : 1;
    const wk = pos.kings[strong]!;
    const lk = pos.kings[strong ^ 1]!;
    const dist =
      Math.abs((wk & 7) - (lk & 7)) + Math.abs((wk >> 4) - (lk >> 4));
    const bonus = 12 * centreDistance(lk) + 5 * (14 - dist);
    eg += strong ? -bonus : bonus;
  }

  const phase = Math.min(pos.phase, MAX_PHASE);
  let score = Math.round((mg * phase + eg * (MAX_PHASE - phase)) / MAX_PHASE);

  // Without pawns, a small edge in pieces rarely wins (R v B, N v nothing).
  if (score > 0 ? !wPawns : !bPawns) {
    const edge = score > 0 ? wPieces - bPieces : bPieces - wPieces;
    if (edge < 400) score = Math.round(score / 4);
  }

  return (pos.side ? -score : score) + 10;
}
