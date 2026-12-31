/**
 * A small opening book so the first moves look like real chess (and vary
 * between games): main lines of common openings in UCI coordinates.
 */
import { ChessEnginePosition, parseUci } from "./board.ts";

export const CHESS_BOOK_LINES: readonly string[] = [
  // Ruy Lopez
  "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7",
  "e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4 d2d4",
  // Italian
  "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6",
  "e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7 e1g1 e8g8",
  // Scotch
  "e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6",
  // Petrov
  "e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5",
  // Sicilian
  "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6",
  "e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 e7e5",
  "e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 a7a6 f1d3",
  "e2e4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7",
  // French
  "e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7",
  "e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3",
  // Caro-Kann
  "e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6",
  "e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6",
  // Scandinavian
  "e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6",
  // Queen's Gambit Declined / Slav / Accepted
  "d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8",
  "d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4",
  "d2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5",
  // London
  "d2d4 d7d5 c1f4 g8f6 e2e3 c7c5 c2c3 b8c6 g1f3",
  // King's Indian / Nimzo-Indian / Queen's Indian
  "d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8",
  "d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5",
  "d2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8b7 f1g2 f8e7",
  // English / Réti
  "c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5",
  "c2c4 g8f6 b1c3 e7e6 e2e4 d7d5 e4e5",
  "g1f3 d7d5 g2g3 g8f6 f1g2 c7c6 e1g1 c8g4",
];

let book: Map<string, number[]> | null = null;

/** FEN (without counters) → book moves, duplicates acting as weights. */
export function chessOpeningBook(): Map<string, number[]> {
  if (book) return book;
  book = new Map();
  for (const line of CHESS_BOOK_LINES) {
    const pos = ChessEnginePosition.initial();
    for (const uci of line.split(" ")) {
      const m = parseUci(pos, uci);
      if (!m) throw new Error(`Bad book move ${uci} in "${line}"`);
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
export function chessBookMove(
  pos: ChessEnginePosition,
  rand: () => number
): number {
  const moves = chessOpeningBook().get(pos.toFen());
  if (!moves?.length) return 0;
  return moves[Math.floor(rand() * moves.length)]!;
}
