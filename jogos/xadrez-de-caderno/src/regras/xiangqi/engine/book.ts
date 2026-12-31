/**
 * A tiny opening book so the first few moves look like real xiangqi
 * (and vary between games). Lines are in ICCS coordinates: files a–i from
 * Red's left, ranks 0–9 from Red's side, e.g. h2e2 = 炮二平五.
 */
import { EnginePosition } from "./board.ts";
import { moveOf, sqOf } from "./constants.ts";

export const BOOK_LINES: readonly string[] = [
  // 中炮对屏风马
  "h2e2 h9g7 h0g2 i9h9 i0h0 b9c7",
  "h2e2 h9g7 h0g2 g6g5 i0h0 i9h9",
  "h2e2 h9g7 h0g2 b9c7 i0h0 a9b9",
  "h2e2 b9c7 h0g2 a9b9 i0h0 h9g7",
  // 顺炮 / 列炮
  "h2e2 h7e7 h0g2 h9g7 i0h0 i9h9",
  "h2e2 b7e7 h0g2 b9c7 i0h0 a9b9",
  "b2e2 b9c7 b0c2 a9b9 a0b0 h9g7",
  // 仙人指路
  "c3c4 g6g5 b0c2 h9g7 h0g2 b9c7",
  "c3c4 b7c7 h2e2 c9e7 h0g2 b9a7",
  // 飞相局
  "g0e2 h7d7 h0g2 h9g7 i0h0 i9h9",
  "g0e2 c6c5 h0g2 b9c7 i0h0 a9b9",
  // 起马局
  "h0g2 g6g5 c3c4 h9g7 b0c2 b9c7",
  "b0c2 c6c5 g3g4 b9c7 h0g2 h9g7",
];

const parseSquare = (s: string) =>
  sqOf(s.charCodeAt(0) - 97, s.charCodeAt(1) - 48);

/** ICCS move ("h2e2") → engine move code. */
export function parseIccs(m: string): number {
  return moveOf(parseSquare(m.slice(0, 2)), parseSquare(m.slice(2, 4)));
}

let book: Map<string, number[]> | null = null;

/** FEN (with side to move) → book moves, duplicates acting as weights. */
export function openingBook(): Map<string, number[]> {
  if (book) return book;
  book = new Map();
  for (const line of BOOK_LINES) {
    const pos = EnginePosition.initial();
    for (const iccs of line.split(" ")) {
      const m = parseIccs(iccs);
      if (!pos.isLegal(m)) break;
      const fen = pos.toFen();
      const list = book.get(fen) ?? [];
      list.push(m);
      book.set(fen, list);
      pos.make(m);
    }
  }
  return book;
}

/** A book move for this position (or 0). `rand` returns [0, 1). */
export function bookMove(pos: EnginePosition, rand: () => number): number {
  const moves = openingBook().get(pos.toFen());
  if (!moves?.length) return 0;
  return moves[Math.floor(rand() * moves.length)]!;
}
