/**
 * Xiangqi (Chinese chess) rules — the `xiangqi` variant.
 *
 * Coordinates: x = 0..8 (files, left → right from Red's view),
 *              y = 0..9 (ranks, Red's back rank is y = 0).
 * Shared board types (Side, Piece, Board, Move…) live in ../board.ts.
 */
import {
  at,
  type Board,
  cloneBoard,
  emptyBoardOf,
  type Move,
  other,
  type Piece,
  type PieceType,
  sameSquare,
  type Side,
  type Square,
  type XiangqiPieceType,
} from "../board.ts";

/** A xiangqi piece letter (pieces on a xiangqi board never hold another). */
const xq = (type: PieceType) => type as XiangqiPieceType;

/** The 7 xiangqi piece types (also the 7 slots of the workshop). */
export const PIECE_TYPES: readonly XiangqiPieceType[] = [
  "K",
  "A",
  "B",
  "N",
  "R",
  "C",
  "P",
];

export const PIECE_NAMES: Record<Side, Record<XiangqiPieceType, string>> = {
  r: { K: "帅", A: "仕", B: "相", N: "马", R: "车", C: "炮", P: "兵" },
  b: { K: "将", A: "士", B: "象", N: "马", R: "车", C: "炮", P: "卒" },
};

export const PIECE_TYPE_LABELS: Record<XiangqiPieceType, string> = {
  K: "帅/将",
  A: "仕/士",
  B: "相/象",
  N: "马",
  R: "车",
  C: "炮",
  P: "兵/卒",
};

const inBoard = (x: number, y: number) => x >= 0 && x <= 8 && y >= 0 && y <= 9;
const inPalace = (side: Side, x: number, y: number) =>
  x >= 3 && x <= 5 && (side === "r" ? y >= 0 && y <= 2 : y >= 7 && y <= 9);
const ownHalf = (side: Side, y: number) => (side === "r" ? y <= 4 : y >= 5);

export function emptyBoard(): Board {
  return emptyBoardOf(9, 10);
}

export function initialBoard(): Board {
  const board = emptyBoard();
  let id = 0;
  const put = (x: number, y: number, side: Side, type: XiangqiPieceType) => {
    board[y]![x] = { side, type, id: id++ };
  };
  const back: XiangqiPieceType[] = [
    "R",
    "N",
    "B",
    "A",
    "K",
    "A",
    "B",
    "N",
    "R",
  ];
  for (const [side, y0, yC, yP] of [
    ["r", 0, 2, 3],
    ["b", 9, 7, 6],
  ] as const) {
    back.forEach((t, x) => put(x, y0, side, t));
    put(1, yC, side, "C");
    put(7, yC, side, "C");
    for (let x = 0; x <= 8; x += 2) put(x, yP, side, "P");
  }
  return board;
}

/** Moves that obey piece movement but may leave the own king in check. */
export function pseudoMoves(board: Board, x: number, y: number): Square[] {
  const piece = board[y]?.[x];
  if (!piece) return [];
  const { side, type } = piece;
  const out: Square[] = [];
  const tryAdd = (nx: number, ny: number) => {
    if (!inBoard(nx, ny)) return;
    const target = board[ny]![nx];
    if (!target || target.side !== side) out.push([nx, ny]);
  };
  const forward = side === "r" ? 1 : -1;

  switch (type) {
    case "K":
      for (const [dx, dy] of ORTHO)
        if (inPalace(side, x + dx, y + dy)) tryAdd(x + dx, y + dy);
      break;
    case "A":
      for (const [dx, dy] of DIAG)
        if (inPalace(side, x + dx, y + dy)) tryAdd(x + dx, y + dy);
      break;
    case "B":
      for (const [dx, dy] of DIAG) {
        const nx = x + dx * 2;
        const ny = y + dy * 2;
        if (inBoard(nx, ny) && ownHalf(side, ny) && !board[y + dy]![x + dx])
          tryAdd(nx, ny);
      }
      break;
    case "N":
      for (const [dx, dy] of KNIGHT) {
        const legX = Math.abs(dx) === 2 ? x + dx / 2 : x;
        const legY = Math.abs(dy) === 2 ? y + dy / 2 : y;
        if (inBoard(x + dx, y + dy) && !board[legY]![legX])
          tryAdd(x + dx, y + dy);
      }
      break;
    case "R":
    case "C":
      for (const [dx, dy] of ORTHO) {
        let nx = x + dx;
        let ny = y + dy;
        let screen = false;
        while (inBoard(nx, ny)) {
          const target = board[ny]![nx];
          if (type === "R") {
            if (!target) out.push([nx, ny]);
            else {
              if (target.side !== side) out.push([nx, ny]);
              break;
            }
          } else if (!screen) {
            if (!target) out.push([nx, ny]);
            else screen = true;
          } else if (target) {
            if (target.side !== side) out.push([nx, ny]);
            break;
          }
          nx += dx;
          ny += dy;
        }
      }
      break;
    case "P":
      tryAdd(x, y + forward);
      if (!ownHalf(side, y)) {
        tryAdd(x + 1, y);
        tryAdd(x - 1, y);
      }
      break;
  }
  return out;
}

const ORTHO = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const DIAG = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
const KNIGHT = [
  [1, 2],
  [-1, 2],
  [1, -2],
  [-1, -2],
  [2, 1],
  [2, -1],
  [-2, 1],
  [-2, -1],
] as const;

export function findKing(board: Board, side: Side): Square | null {
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 9; x++) {
      const p = board[y]![x];
      if (p && p.side === side && p.type === "K") return [x, y];
    }
  return null;
}

export function inCheck(board: Board, side: Side): boolean {
  const king = findKing(board, side);
  if (!king) return true;
  const [kx, ky] = king;
  // Flying general: kings may not face each other on an open file.
  const enemyKing = findKing(board, other(side));
  if (enemyKing && enemyKing[0] === kx) {
    let blocked = false;
    const lo = Math.min(ky, enemyKing[1]);
    const hi = Math.max(ky, enemyKing[1]);
    for (let y = lo + 1; y < hi; y++)
      if (board[y]![kx]) {
        blocked = true;
        break;
      }
    if (!blocked) return true;
  }
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 9; x++) {
      const p = board[y]![x];
      if (p && p.side !== side && p.type !== "K")
        for (const [mx, my] of pseudoMoves(board, x, y))
          if (mx === kx && my === ky) return true;
    }
  return false;
}

export function applyMove(
  board: Board,
  { from, to }: Move
): { board: Board; captured: Piece | null } {
  if (!from) throw new Error("Xiangqi does not support drop moves");
  const next = cloneBoard(board);
  const captured = next[to[1]]![to[0]] ?? null;
  next[to[1]]![to[0]] = next[from[1]]![from[0]] ?? null;
  next[from[1]]![from[0]] = null;
  return { board: next, captured };
}

export function legalMoves(board: Board, x: number, y: number): Square[] {
  const piece = board[y]?.[x];
  if (!piece) return [];
  return pseudoMoves(board, x, y).filter(
    (to) => !inCheck(applyMove(board, { from: [x, y], to }).board, piece.side)
  );
}

export function allLegalMoves(board: Board, side: Side): Move[] {
  const moves: Move[] = [];
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 9; x++) {
      const p = board[y]![x];
      if (p && p.side === side)
        for (const to of legalMoves(board, x, y))
          moves.push({ from: [x, y], to });
    }
  return moves;
}

export function hasAnyLegalMove(board: Board, side: Side): boolean {
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 9; x++) {
      const p = board[y]![x];
      if (p && p.side === side && legalMoves(board, x, y).length) return true;
    }
  return false;
}

export function isLegalMove(board: Board, side: Side, move: Move): boolean {
  if (!move.from) return false;
  const piece = at(board, move.from);
  if (!piece || piece.side !== side) return false;
  return legalMoves(board, move.from[0], move.from[1]).some((to) =>
    sameSquare(to, move.to)
  );
}

// ---------------------------------------------------------------- FEN
// Standard Xiangqi FEN (ranks from Black's back rank to Red's), e.g.
// rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w
const FEN_LETTER: Record<XiangqiPieceType, string> = {
  K: "k",
  A: "a",
  B: "b",
  N: "n",
  R: "r",
  C: "c",
  P: "p",
};

export function positionKey(board: Board, turn: Side): string {
  const ranks: string[] = [];
  for (let y = 9; y >= 0; y--) {
    let row = "";
    let empty = 0;
    for (let x = 0; x < 9; x++) {
      const p = board[y]![x];
      if (!p) {
        empty++;
        continue;
      }
      if (empty) row += empty;
      empty = 0;
      const ch = FEN_LETTER[xq(p.type)];
      row += p.side === "r" ? ch.toUpperCase() : ch;
    }
    if (empty) row += empty;
    ranks.push(row);
  }
  return `${ranks.join("/")} ${turn === "r" ? "w" : "b"}`;
}

// ---------------------------------------------------------------- notation
const CN_NUM = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];

/**
 * Rows (y) of the pieces of the same side and type as the one on `from`
 * standing on its file, frontmost first (from that side's point of view).
 */
function tandemRows(board: Board, from: Square, piece: Piece): number[] {
  const rows: number[] = [];
  for (let y = 0; y < 10; y++) {
    const q = board[y]![from[0]];
    if (q && q.side === piece.side && q.type === piece.type) rows.push(y);
  }
  return piece.side === "r"
    ? rows.sort((a, b) => b - a)
    : rows.sort((a, b) => a - b);
}

/** Pieces that move along a line: their vertical moves count steps, not files. */
const STRAIGHT: ReadonlySet<PieceType> = new Set<PieceType>([
  "K",
  "R",
  "C",
  "P",
]);

/**
 * Chinese move notation, e.g. 炮二平五 / 马8进7 / 前车进一. Red writes
 * numbers in Chinese, Black in digits; files count from each player's right.
 * Two alike pieces on a file are 前 / 后; three soldiers 前 / 中 / 后, four
 * or five 前 / 二 / 三 / 四 / 五.
 */
export function notation(board: Board, { from, to }: Move): string {
  if (!from) return "?";
  const piece = at(board, from);
  if (!piece) return "?";
  const red = piece.side === "r";
  const fileNo = (x: number) => (red ? 9 - x : x + 1);
  const num = (n: number) => (red ? CN_NUM[n - 1]! : String(n));
  const name = PIECE_NAMES[piece.side][xq(piece.type)];
  const rows = tandemRows(board, from, piece);
  const index = rows.indexOf(from[1]);
  let head = name + num(fileNo(from[0]));
  if (rows.length === 2) head = (index === 0 ? "前" : "后") + name;
  else if (rows.length === 3) head = ["前", "中", "后"][index]! + name;
  else if (rows.length > 3) head = (index === 0 ? "前" : CN_NUM[index]!) + name;
  const dy = (to[1] - from[1]) * (red ? 1 : -1);
  if (dy === 0) return `${head}平${num(fileNo(to[0]))}`;
  const action = dy > 0 ? "进" : "退";
  return (
    head +
    action +
    (STRAIGHT.has(piece.type) ? num(Math.abs(dy)) : num(fileNo(to[0])))
  );
}

/** WXF piece letters: King, Advisor, Elephant, Horse, Rook (chariot), Cannon, Pawn. */
export const WXF_LETTERS: Record<XiangqiPieceType, string> = {
  K: "K",
  A: "A",
  B: "E",
  N: "H",
  R: "R",
  C: "C",
  P: "P",
};

/**
 * WXF (World Xiangqi Federation) notation, used on English pages:
 * [piece][file][+ forward | - backward | . sideways][file or steps],
 * e.g. C2.5 (炮二平五), H8+7 (马8进7), R9+1 (车九进一).
 * Files count 1–9 from each player's right, like the Chinese notation.
 * Two alike pieces on one file: + (front) / - (rear) instead of the file
 * (R+.5 = 前车平五, H-+7 = 后马进七). Three to five soldiers on one file are
 * numbered from the front and the number replaces the letter (25.4 = 中兵五平四).
 */
export function wxfNotation(board: Board, { from, to }: Move): string {
  if (!from) return "?";
  const piece = at(board, from);
  if (!piece) return "?";
  const red = piece.side === "r";
  const fileNo = (x: number) => (red ? 9 - x : x + 1);
  const letter = WXF_LETTERS[xq(piece.type)];
  const rows = tandemRows(board, from, piece);
  const index = rows.indexOf(from[1]);
  let head = `${letter}${fileNo(from[0])}`;
  if (rows.length === 2) head = letter + (index === 0 ? "+" : "-");
  else if (rows.length > 2) head = `${index + 1}${fileNo(from[0])}`;
  const dy = (to[1] - from[1]) * (red ? 1 : -1);
  if (dy === 0) return `${head}.${fileNo(to[0])}`;
  const op = dy > 0 ? "+" : "-";
  return head + op + (STRAIGHT.has(piece.type) ? Math.abs(dy) : fileNo(to[0]));
}

// ---------------------------------------------------------------- positions
// Games may start from any legal position (lessons, puzzles): a FEN as
// written by positionKey ("4k4/9/9/9/9/9/9/9/4R4/4K4 w").

const TYPE_OF_LETTER: Record<string, XiangqiPieceType> = {
  k: "K",
  a: "A",
  b: "B",
  e: "B",
  n: "N",
  h: "N",
  r: "R",
  c: "C",
  p: "P",
};

/**
 * The board and side to move of a xiangqi FEN (`w` / `r` = red, `b` =
 * black; red when missing). Pieces get ids rank by rank from red's back
 * rank, file by file. Throws on a malformed FEN; whether the position can
 * happen is `xiangqiPositionProblems`.
 */
export function boardFromFen(fen: string): { board: Board; turn: Side } {
  const [placement = "", turn = "w"] = fen.trim().split(/\s+/);
  const rows = placement.split("/");
  if (rows.length !== 10) throw new Error(`Bad xiangqi FEN: ${fen}`);
  const board = emptyBoard();
  rows.forEach((row, i) => {
    const y = 9 - i;
    let x = 0;
    for (const ch of row) {
      if (ch >= "1" && ch <= "9") {
        x += Number(ch);
        continue;
      }
      const type = TYPE_OF_LETTER[ch.toLowerCase()];
      if (!type || x > 8) throw new Error(`Bad xiangqi FEN: ${fen}`);
      board[y]![x] = { side: ch === ch.toUpperCase() ? "r" : "b", type, id: 0 };
      x++;
    }
    if (x !== 9) throw new Error(`Bad xiangqi FEN: ${fen}`);
  });
  if (!["w", "r", "b"].includes(turn))
    throw new Error(`Bad xiangqi FEN: ${fen}`);
  let id = 0;
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 9; x++) {
      const p = board[y]![x];
      if (p) board[y]![x] = { ...p, id: id++ };
    }
  return { board, turn: turn === "b" ? "b" : "r" };
}

/** Why a position could never come up in a game. */
export type XiangqiPositionProblem =
  | "king_count"
  | "too_many_pieces"
  | "king_outside_palace"
  | "advisor_square"
  | "elephant_square"
  | "soldier_square"
  | "kings_facing"
  | "waiting_side_in_check";

const MAX_PIECES: Record<XiangqiPieceType, number> = {
  K: 1,
  A: 2,
  B: 2,
  N: 2,
  R: 2,
  C: 2,
  P: 5,
};

/**
 * Everything wrong with a position (empty = it can come up in a game):
 * one king each, no more pieces than a side starts with, kings and
 * advisors in the palace, advisors / elephants on their own points,
 * soldiers never behind their start rank (nor between the start files
 * before crossing), the kings not facing each other, and the side that
 * just moved not left in check.
 */
export function xiangqiPositionProblems(
  board: Board,
  turn: Side
): XiangqiPositionProblem[] {
  const problems = new Set<XiangqiPositionProblem>();
  const counts: Record<Side, Record<string, number>> = { r: {}, b: {} };
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 9; x++) {
      const p = board[y]?.[x];
      if (!p) continue;
      const t = xq(p.type);
      counts[p.side][t] = (counts[p.side][t] ?? 0) + 1;
      // Rank counted from the piece's own back rank.
      const rank = p.side === "r" ? y : 9 - y;
      switch (t) {
        case "K":
          if (!inPalace(p.side, x, y)) problems.add("king_outside_palace");
          break;
        case "A":
          if (!(rank % 2 === 0 ? x === 3 || x === 5 : x === 4) || rank > 2)
            problems.add("advisor_square");
          break;
        case "B":
          if (
            !(
              (rank === 0 || rank === 4 ? x === 2 || x === 6 : false) ||
              (rank === 2 && (x === 0 || x === 4 || x === 8))
            )
          )
            problems.add("elephant_square");
          break;
        case "P":
          if (rank < 3 || (rank <= 4 && x % 2 === 1))
            problems.add("soldier_square");
          break;
      }
    }
  for (const side of ["r", "b"] as const) {
    if (counts[side].K !== 1) problems.add("king_count");
    for (const t of PIECE_TYPES)
      if ((counts[side][t] ?? 0) > MAX_PIECES[t])
        problems.add("too_many_pieces");
  }
  if (!problems.has("king_count")) {
    const r = findKing(board, "r")!;
    const b = findKing(board, "b")!;
    if (r[0] === b[0]) {
      let open = true;
      for (let y = r[1] + 1; y < b[1]; y++) if (board[y]![r[0]]) open = false;
      if (open) problems.add("kings_facing");
    }
    if (!problems.has("kings_facing") && inCheck(board, other(turn)))
      problems.add("waiting_side_in_check");
  }
  return [...problems];
}
