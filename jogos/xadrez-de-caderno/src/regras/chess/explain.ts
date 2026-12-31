/**
 * Why a chess move is not allowed, in words a beginner understands
 * (新手教程: 「象只能斜着走」「兵不能后退」「易位时王不能经过被攻击的格子」…).
 * The lesson pages turn the reason into a sentence (and its recorded voice
 * line). Works on the FEN (castling rights and the en passant square are
 * part of the rules); unit tests check it agrees with chess.js on legality.
 */
import type { Move, PieceType, Side, Square } from "../board.ts";
import { squareOf } from "./squares.ts";

export type ChessIllegalReason =
  /** Nothing on the start square. */
  | "no_piece"
  /** The piece belongs to the other side. */
  | "not_your_piece"
  /** The piece stays where it is. */
  | "same_square"
  /** The target holds one of your own pieces. */
  | "own_piece"
  /** King: one square in any direction. */
  | "king_step"
  /** Castling: the king or that rook has already moved (or the rook is gone). */
  | "castle_moved"
  /** Castling: a piece stands between the king and the rook. */
  | "castle_blocked"
  /** Castling while in check. */
  | "castle_in_check"
  /** Castling: the square the king passes is attacked. */
  | "castle_through_check"
  /** Castling: the king would land on an attacked square. */
  | "castle_into_check"
  /** Rook: straight lines only. */
  | "rook_line"
  /** Rook: a piece stands in the way. */
  | "rook_blocked"
  /** Bishop: diagonals only. */
  | "bishop_diagonal"
  /** Bishop: a piece stands in the way. */
  | "bishop_blocked"
  /** Queen: straight or diagonal lines only. */
  | "queen_line"
  /** Queen: a piece stands in the way. */
  | "queen_blocked"
  /** Knight: an L (two and one). */
  | "knight_shape"
  /** Pawns never go backwards. */
  | "pawn_back"
  /** Pawns never move sideways. */
  | "pawn_sideways"
  /** Pawn: one square forward (two on its first move), one diagonal to capture. */
  | "pawn_step"
  /** Two squares forward only on the pawn's first move. */
  | "pawn_double"
  /** A pawn can't capture straight ahead: something is in front of it. */
  | "pawn_blocked"
  /** Diagonally only to capture. */
  | "pawn_diagonal"
  /** En passant only right after the other pawn's two-square move. */
  | "en_passant_late"
  /** The king would step onto an attacked square. */
  | "king_into_check"
  /** You are in check and this move does not get out of it. */
  | "in_check"
  /** The move leaves your own king in check (a pinned piece). */
  | "self_check";

interface P {
  side: Side;
  type: PieceType;
}
type Grid = (P | null)[][];

interface Position {
  grid: Grid;
  turn: Side;
  castling: string;
  ep: Square | null;
}

/** The parts of a FEN the explainer needs. */
function parseFen(fen: string): Position {
  const [placement = "", turn = "w", castling = "-", ep = "-"] = fen
    .trim()
    .split(/\s+/);
  const grid: Grid = Array.from({ length: 8 }, () =>
    Array<P | null>(8).fill(null)
  );
  placement.split("/").forEach((row, i) => {
    const y = 7 - i;
    let x = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) x += Number(ch);
      else {
        if (y >= 0 && x < 8)
          grid[y]![x] = {
            side: ch === ch.toUpperCase() ? "r" : "b",
            type: ch.toUpperCase() as PieceType,
          };
        x++;
      }
    }
  });
  return {
    grid,
    turn: turn === "b" ? "b" : "r",
    castling,
    ep: ep !== "-" && /^[a-h][36]$/.test(ep) ? squareOf(ep) : null,
  };
}

const inside = (x: number, y: number) => x >= 0 && x < 8 && y >= 0 && y < 8;
const get = (g: Grid, x: number, y: number) =>
  inside(x, y) ? g[y]![x]! : null;

/** Is [x, y] attacked by a piece of `by`? */
function chessSquareAttacked(grid: Grid, [x, y]: Square, by: Side): boolean {
  const is = (px: number, py: number, ...types: PieceType[]) => {
    const p = get(grid, px, py);
    return !!p && p.side === by && types.includes(p.type);
  };
  // Pawns attack diagonally forward (White up, Black down).
  const back = by === "r" ? -1 : 1;
  if (is(x - 1, y + back, "P") || is(x + 1, y + back, "P")) return true;
  for (const [dx, dy] of [
    [1, 2],
    [2, 1],
    [-1, 2],
    [-2, 1],
    [1, -2],
    [2, -1],
    [-1, -2],
    [-2, -1],
  ] as const)
    if (is(x + dx, y + dy, "N")) return true;
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++)
      if ((dx || dy) && is(x + dx, y + dy, "K")) return true;
  const ray = (dx: number, dy: number, types: PieceType[]) => {
    for (let px = x + dx, py = y + dy; inside(px, py); px += dx, py += dy) {
      const p = grid[py]![px];
      if (p) return p.side === by && types.includes(p.type);
    }
    return false;
  };
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const)
    if (ray(dx, dy, ["R", "Q"])) return true;
  for (const [dx, dy] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ] as const)
    if (ray(dx, dy, ["B", "Q"])) return true;
  return false;
}

function kingOf(grid: Grid, side: Side): Square | null {
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const p = grid[y]![x];
      if (p && p.side === side && p.type === "K") return [x, y];
    }
  return null;
}

/** Pieces strictly between two squares on one line. */
function between(grid: Grid, [fx, fy]: Square, [tx, ty]: Square) {
  let n = 0;
  const dx = Math.sign(tx - fx);
  const dy = Math.sign(ty - fy);
  for (let x = fx + dx, y = fy + dy; x !== tx || y !== ty; x += dx, y += dy)
    if (grid[y]![x]) n++;
  return n;
}

const enemy: (s: Side) => Side = (s) => (s === "r" ? "b" : "r");

/** Castling (king two squares along its home rank): why not, or null. */
function castleReason(
  pos: Position,
  side: Side,
  move: Move & { from: Square }
): ChessIllegalReason | null {
  const { grid } = pos;
  const y = move.from[1];
  const kingside = move.to[0] === 6;
  const right = kingside ? "K" : "Q";
  const letter = side === "r" ? right : right.toLowerCase();
  const rookX = kingside ? 7 : 0;
  const rook = get(grid, rookX, y);
  if (
    !pos.castling.includes(letter) ||
    !rook ||
    rook.side !== side ||
    rook.type !== "R"
  )
    return "castle_moved";
  if (between(grid, move.from, [rookX, y])) return "castle_blocked";
  const them = enemy(side);
  if (chessSquareAttacked(grid, move.from, them)) return "castle_in_check";
  const pass: Square = [kingside ? 5 : 3, y];
  if (chessSquareAttacked(grid, pass, them)) return "castle_through_check";
  const after = grid.map((r) => r.slice());
  after[y]![move.from[0]] = null;
  after[y]![move.to[0]] = { side, type: "K" };
  if (chessSquareAttacked(after, move.to, them)) return "castle_into_check";
  return null;
}

/** Why the piece can't move like this at all (ignoring checks). */
function shapeReason(
  pos: Position,
  side: Side,
  move: Move & { from: Square }
): ChessIllegalReason | "castle" | null {
  const { grid } = pos;
  const piece = get(grid, move.from[0], move.from[1])!;
  const [fx, fy] = move.from;
  const [tx, ty] = move.to;
  const dx = tx - fx;
  const dy = ty - fy;
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);
  const target = get(grid, tx, ty);
  const line = !adx || !ady;
  const diagonal = adx === ady;
  switch (piece.type) {
    case "K": {
      const home = side === "r" ? 0 : 7;
      if (adx === 2 && !dy && fx === 4 && fy === home) return "castle";
      return adx <= 1 && ady <= 1 ? null : "king_step";
    }
    case "R":
      if (!line) return "rook_line";
      return between(grid, move.from, move.to) ? "rook_blocked" : null;
    case "B":
      if (!diagonal) return "bishop_diagonal";
      return between(grid, move.from, move.to) ? "bishop_blocked" : null;
    case "Q":
      if (!line && !diagonal) return "queen_line";
      return between(grid, move.from, move.to) ? "queen_blocked" : null;
    case "N":
      return (adx === 1 && ady === 2) || (adx === 2 && ady === 1)
        ? null
        : "knight_shape";
    case "P": {
      const fwd = side === "r" ? 1 : -1;
      const ahead = dy * fwd;
      if (ahead < 0) return "pawn_back";
      if (ahead === 0) return "pawn_sideways";
      if (!dx) {
        if (ahead === 1) return target ? "pawn_blocked" : null;
        if (ahead === 2) {
          if (fy !== (side === "r" ? 1 : 6)) return "pawn_double";
          return grid[fy + fwd]![fx] || target ? "pawn_blocked" : null;
        }
        return "pawn_step";
      }
      if (adx === 1 && ahead === 1) {
        if (target) return null; // an enemy piece: a capture
        if (pos.ep && pos.ep[0] === tx && pos.ep[1] === ty) return null;
        const beside = get(grid, tx, fy);
        const epRank = side === "r" ? 4 : 3;
        if (
          fy === epRank &&
          beside &&
          beside.side !== side &&
          beside.type === "P"
        )
          return "en_passant_late";
        return "pawn_diagonal";
      }
      return "pawn_step";
    }
    default:
      return "knight_shape";
  }
}

/**
 * Why the side to move may not play `move` in the position `fen`, or null
 * when it is legal (a promotion's piece is not checked: the page asks for
 * it). The shape of the piece's move comes first (象只能斜走, 兵不能后退,
 * castling's conditions…), then what the move does to your own king.
 */
export function whyIllegalChess(
  fen: string,
  move: Move
): ChessIllegalReason | null {
  if (!move.from) return "no_piece";
  const from = move.from;
  const boardMove = { ...move, from };
  const pos = parseFen(fen);
  const { grid, turn: side } = pos;
  const piece = get(grid, from[0], from[1]);
  if (!piece || !inside(move.to[0], move.to[1])) return "no_piece";
  if (piece.side !== side) return "not_your_piece";
  if (from[0] === move.to[0] && from[1] === move.to[1]) return "same_square";
  const target = get(grid, move.to[0], move.to[1]);
  if (target && target.side === side) return "own_piece";
  const shape = shapeReason(pos, side, boardMove);
  if (shape === "castle") return castleReason(pos, side, boardMove);
  if (shape) return shape;
  // The board after the move (en passant takes the pawn beside).
  const after = grid.map((r) => r.slice());
  after[from[1]]![from[0]] = null;
  after[move.to[1]]![move.to[0]] = piece;
  if (piece.type === "P" && from[0] !== move.to[0] && !target)
    after[from[1]]![move.to[0]] = null;
  const them = enemy(side);
  const king = piece.type === "K" ? move.to : kingOf(after, side);
  if (!king || !chessSquareAttacked(after, king, them)) return null;
  if (piece.type === "K") return "king_into_check";
  const now = kingOf(grid, side);
  return now && chessSquareAttacked(grid, now, them)
    ? "in_check"
    : "self_check";
}
