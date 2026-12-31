/**
 * Built-in chess engine (Apache-2.0, written for Paper Generals — no Stockfish or
 * other GPL code). Same design and levels as the xiangqi engine; its own
 * 0x88 move generator (board.ts), evaluation (eval.ts), search (search.ts)
 * and a small opening book (book.ts).
 *
 *   const pos = ChessEnginePosition.fromMoves(game.moves);
 *   const { move, score, depth } = chessSearchBestMove(pos, { level: "normal" });
 */
import type { Move } from "../../board.ts";
import { createBestMove } from "../../engine/best-move.ts";
import type {
  EngineSearchOptions,
  EngineSearchResult,
} from "../../engine/levels.ts";
import { ChessEnginePosition, toRulesMove } from "./board.ts";
import { chessBookMove } from "./book.ts";
import { Searcher } from "./search.ts";

export {
  chessPerft,
  ChessEnginePosition,
  parseUci,
  toRulesMove as chessToRulesMove,
  uciOf,
} from "./board.ts";
export { CHESS_BOOK_LINES, chessOpeningBook } from "./book.ts";
export { evaluatePosition as chessEvaluate } from "./eval.ts";
export { Searcher as ChessSearcher } from "./search.ts";

export const chessSearchBestMove = /* @__PURE__ */ createBestMove<
  ChessEnginePosition,
  Searcher
>(Searcher, chessBookMove, toRulesMove);

/**
 * Best move for the side to move after `moves` (from the initial position,
 * so repetitions see the history). Throws for an illegal move list.
 */
export function chessEngineSearch(
  moves: readonly Move[],
  options: EngineSearchOptions = {},
  fen?: string
): EngineSearchResult {
  return chessSearchBestMove(
    ChessEnginePosition.fromMoves(moves, fen),
    options
  );
}
