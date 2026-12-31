import {
  at,
  type Board,
  type Move,
  other,
  type Side,
  type Square,
} from "../board.ts";
import type {
  EndReason,
  GameResult,
  MoveRecord,
  PlayResult,
  VariantGame,
} from "../game.ts";
import {
  applyMove,
  boardFromFen,
  hasAnyLegalMove,
  inCheck,
  initialBoard,
  isLegalMove,
  legalMoves,
  notation,
  positionKey,
  wxfNotation,
  xiangqiPositionProblems,
} from "./rules.ts";

/** Plies without a capture before the game is drawn (60 moves each). */
export const NO_CAPTURE_PLY_LIMIT = 120;

/**
 * Authoritative xiangqi game state (the `xiangqi` VariantGame). Used by the
 * room server (Durable Object) and by clients to replay a move list.
 */
export class XiangqiGame implements VariantGame {
  readonly variant = "xiangqi" as const;
  board: Board;
  turn: Side;
  moves: MoveRecord[] = [];
  result: GameResult | null = null;
  reason: EndReason | null = null;
  /** The FEN the game started from (null = the initial position). */
  readonly startFen: string | null;
  private keys: string[];
  private pliesSinceCapture = 0;
  /** Who played the first move (red, unless a FEN says black is to move). */
  private firstSide: Side;

  /**
   * A game from the initial position, or from any legal position given as
   * FEN (lessons, puzzles; see boardFromFen). Throws when the position could
   * never come up in a game (xiangqiPositionProblems). A position where the
   * side to move has no legal move is already over.
   */
  constructor(fen?: string) {
    if (fen === undefined) {
      this.board = initialBoard();
      this.turn = "r";
      this.startFen = null;
    } else {
      const { board, turn } = boardFromFen(fen);
      const problems = xiangqiPositionProblems(board, turn);
      if (problems.length)
        throw new Error(
          `Impossible xiangqi position (${problems.join(", ")}): ${fen}`
        );
      this.board = board;
      this.turn = turn;
      this.startFen = positionKey(board, turn);
    }
    this.firstSide = this.turn;
    this.keys = [positionKey(this.board, this.turn)];
    if (fen !== undefined) this.evaluateEnd();
  }

  static fromMoves(moves: readonly Move[], fen?: string): XiangqiGame {
    const game = new XiangqiGame(fen);
    for (const m of moves) {
      const res = game.play(m, game.turn);
      if (!res.ok)
        throw new Error(`Invalid move list at ply ${game.moves.length}`);
    }
    return game;
  }

  get over() {
    return this.result !== null;
  }

  get inCheck() {
    return inCheck(this.board, this.turn);
  }

  play(move: Move, side: Side): PlayResult {
    if (this.over) return { ok: false, error: "game_over" };
    if (side !== this.turn) return { ok: false, error: "not_your_turn" };
    // Nothing promotes or drops in xiangqi.
    if (
      !move.from ||
      move.promotion !== undefined ||
      move.promote !== undefined ||
      move.drop !== undefined ||
      !isLegalMove(this.board, side, move)
    )
      return { ok: false, error: "illegal" };

    const text = notation(this.board, move);
    const wxf = wxfNotation(this.board, move);
    const { board, captured } = applyMove(this.board, move);
    this.board = board;
    this.turn = other(side);
    const check = inCheck(board, this.turn);
    const record: MoveRecord = {
      from: [move.from[0], move.from[1]],
      to: [move.to[0], move.to[1]],
      notation: text,
      wxf,
      captured: captured?.type ?? null,
      check,
    };
    this.moves.push(record);
    this.keys.push(positionKey(board, this.turn));
    this.pliesSinceCapture = captured ? 0 : this.pliesSinceCapture + 1;
    this.evaluateEnd();
    return { ok: true, record };
  }

  resign(side: Side) {
    if (!this.over) this.finish(other(side), "resign");
  }

  timeout(side: Side) {
    if (!this.over) this.finish(other(side), "timeout");
  }

  abandon(side: Side) {
    if (!this.over) this.finish(other(side), "abandon");
  }

  agreeDraw() {
    if (!this.over) this.finish("draw", "agreement");
  }

  private finish(result: GameResult, reason: EndReason) {
    this.result = result;
    this.reason = reason;
  }

  private evaluateEnd() {
    // No legal move = loss in xiangqi (both checkmate and stalemate).
    if (!hasAnyLegalMove(this.board, this.turn)) {
      this.finish(other(this.turn), this.inCheck ? "checkmate" : "stalemate");
      return;
    }
    // Threefold repetition. Simplified Asian rule: if only one side gave
    // check with every move inside the repeating cycle, that side loses.
    const key = this.keys[this.keys.length - 1]!;
    const seen: number[] = [];
    this.keys.forEach((k, i) => k === key && seen.push(i));
    if (seen.length >= 3) {
      const start = seen[seen.length - 3]!;
      const cycle = this.moves.slice(start); // moves[i] leads to keys[i + 1]
      const perpetual = (s: Side) => {
        // ply i (0-based) was played by the first mover when i is even.
        const own = cycle.filter(
          (_, j) =>
            ((start + j) % 2 === 0 ? this.firstSide : other(this.firstSide)) ===
            s
        );
        return own.length > 0 && own.every((m) => m.check);
      };
      const r = perpetual("r");
      const b = perpetual("b");
      if (r !== b) this.finish(r ? "b" : "r", "perpetual_check");
      else this.finish("draw", "repetition");
      return;
    }
    if (this.pliesSinceCapture >= NO_CAPTURE_PLY_LIMIT)
      this.finish("draw", "move_limit");
  }

  legalTargets(from: Square): Square[] {
    return legalMoves(this.board, from[0], from[1]);
  }

  /** Nothing promotes in xiangqi. */
  needsPromotion(_from: Square, _to: Square): boolean {
    return false;
  }

  /** Who moves a piece on this square (helper for UIs). */
  ownerAt(x: number, y: number): Side | null {
    return at(this.board, [x, y])?.side ?? null;
  }
}
