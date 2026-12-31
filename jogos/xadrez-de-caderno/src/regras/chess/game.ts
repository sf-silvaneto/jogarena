/**
 * 国际象棋: the `chess` VariantGame. The rules are chess.js (BSD-2): it
 * validates every move, writes SAN and detects the end of the game; this
 * class keeps the project's `board[y][x]` (with stable piece ids) next to it.
 */
import {
  Chess,
  type Move as ChessJsMove,
  type Square as ChessJsSquare,
} from "chess.js";
import {
  at,
  type Board,
  cloneBoard,
  emptyBoardOf,
  type Move,
  other,
  PROMOTION_PIECE_TYPES,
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
  sideOfColor,
  squareName,
  squareOf,
  symbolOfPromotion,
  typeOfSymbol,
} from "./squares.ts";

/** The initial position (FEN). */
export const CHESS_START_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const onBoard = ([x, y]: Square) =>
  Number.isInteger(x) &&
  Number.isInteger(y) &&
  x >= 0 &&
  x < 8 &&
  y >= 0 &&
  y < 8;

/**
 * The board of a chess.js position, ids numbered rank by rank from a1
 * (the initial position: White 0–15, Black 16–31).
 */
function boardOf(chess: Chess): Board {
  const board = emptyBoardOf(8, 8);
  let id = 0;
  // chess.js rows run from rank 8 down to rank 1.
  const rows = chess.board();
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const p = rows[7 - y]![x];
      if (p)
        board[y]![x] = {
          side: sideOfColor(p.color),
          type: typeOfSymbol(p.type),
          id: id++,
        };
    }
  return board;
}

/**
 * `board` after a chess.js move, keeping ids: the mover keeps its id (a
 * promoted pawn too, with its new type), a castling rook keeps its id, and
 * a pawn taken en passant leaves the board.
 */
function boardAfter(board: Board, m: ChessJsMove): Board {
  const next = cloneBoard(board);
  const [fx, fy] = squareOf(m.from);
  const [tx, ty] = squareOf(m.to);
  const piece = next[fy]![fx]!;
  next[fy]![fx] = null;
  if (m.isEnPassant()) next[fy]![tx] = null;
  if (m.isKingsideCastle()) {
    next[fy]![5] = next[fy]![7]!;
    next[fy]![7] = null;
  } else if (m.isQueensideCastle()) {
    next[fy]![3] = next[fy]![0]!;
    next[fy]![0] = null;
  }
  next[ty]![tx] = m.promotion
    ? { ...piece, type: typeOfSymbol(m.promotion) }
    : piece;
  return next;
}

/**
 * Authoritative chess game state. Used by the room server (Durable Object)
 * and by clients to replay a move list (`createGame("chess")`).
 *
 * Ends: checkmate; stalemate, insufficient material, threefold repetition
 * and the fifty-move rule are draws (applied automatically, as online
 * servers do); running out of time against a bare king is a draw too.
 */
export class ChessGame implements VariantGame {
  readonly variant = "chess" as const;
  board: Board;
  turn: Side;
  moves: MoveRecord[] = [];
  result: GameResult | null = null;
  reason: EndReason | null = null;
  private chess: Chess;

  /** A game from the initial position, or from a FEN (tests, puzzles). */
  constructor(fen: string = CHESS_START_FEN) {
    this.chess = new Chess(fen);
    this.board = boardOf(this.chess);
    this.turn = sideOfColor(this.chess.turn());
    this.evaluateEnd();
  }

  static fromMoves(moves: readonly Move[], fen?: string): ChessGame {
    const game = new ChessGame(fen);
    for (const m of moves) {
      const res = game.play(m, game.turn);
      if (!res.ok)
        throw new Error(`Invalid move list at ply ${game.moves.length}`);
    }
    return game;
  }

  /** The current position as FEN. */
  get fen(): string {
    return this.chess.fen();
  }

  get over() {
    return this.result !== null;
  }

  get inCheck() {
    return this.chess.inCheck();
  }

  play(move: Move, side: Side): PlayResult {
    if (this.over) return { ok: false, error: "game_over" };
    if (side !== this.turn) return { ok: false, error: "not_your_turn" };
    if (
      !move.from ||
      move.drop !== undefined ||
      move.promote !== undefined ||
      !onBoard(move.from) ||
      !onBoard(move.to)
    )
      return { ok: false, error: "illegal" };
    const piece = at(this.board, move.from);
    if (!piece || piece.side !== side) return { ok: false, error: "illegal" };
    // A pawn reaching the last rank needs its piece (the page asks first);
    // other moves must not carry one.
    const promotes =
      piece.type === "P" && (move.to[1] === 0 || move.to[1] === 7);
    if (
      promotes
        ? !move.promotion || !PROMOTION_PIECE_TYPES.includes(move.promotion)
        : move.promotion !== undefined
    )
      return { ok: false, error: "illegal" };

    // chess.js checks the rest (throws on an illegal move).
    let played: ChessJsMove;
    try {
      played = this.chess.move({
        from: squareName(move.from),
        to: squareName(move.to),
        promotion: move.promotion && symbolOfPromotion(move.promotion),
      });
    } catch {
      return { ok: false, error: "illegal" };
    }
    this.board = boardAfter(this.board, played);
    this.turn = other(side);
    const record: MoveRecord = {
      from: [move.from[0], move.from[1]],
      to: [move.to[0], move.to[1]],
      notation: played.san,
      captured: played.captured ? typeOfSymbol(played.captured) : null,
      check: this.chess.inCheck(),
    };
    if (move.promotion) record.promotion = move.promotion;
    this.moves.push(record);
    this.evaluateEnd();
    return { ok: true, record };
  }

  /** Does this move need a promotion piece (a pawn reaching the last rank)? */
  needsPromotion(from: Square, to: Square): boolean {
    if (!onBoard(from) || !onBoard(to)) return false;
    const piece = at(this.board, from);
    if (piece?.type !== "P" || piece.side !== this.turn) return false;
    if (to[1] !== 0 && to[1] !== 7) return false;
    return this.legalTargets(from).some(
      (t) => t[0] === to[0] && t[1] === to[1]
    );
  }

  resign(side: Side) {
    if (!this.over) this.finish(other(side), "resign");
  }

  /** Out of time loses, unless the opponent has only its king left (draw). */
  timeout(side: Side) {
    if (this.over) return;
    const winner = other(side);
    const bare = this.board.every((row) =>
      row.every((p) => !p || p.side !== winner || p.type === "K")
    );
    this.finish(bare ? "draw" : winner, "timeout");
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
    const c = this.chess;
    // Mate first: a mate on the hundredth quiet ply still wins.
    if (c.isCheckmate()) this.finish(other(this.turn), "checkmate");
    else if (c.isStalemate()) this.finish("draw", "stalemate");
    else if (c.isInsufficientMaterial())
      this.finish("draw", "insufficient_material");
    else if (c.isThreefoldRepetition()) this.finish("draw", "repetition");
    else if (c.isDrawByFiftyMoves()) this.finish("draw", "fifty_moves");
  }

  legalTargets(from: Square): Square[] {
    const piece = onBoard(from) ? at(this.board, from) : null;
    if (!piece) return [];
    let chess = this.chess;
    if (piece.side !== this.turn) {
      // The other side's piece (e.g. looked at while waiting): its moves
      // as if it were its turn (no en passant).
      const parts = this.chess.fen().split(" ");
      parts[1] = parts[1] === "w" ? "b" : "w";
      parts[3] = "-";
      try {
        chess = new Chess(parts.join(" "), { skipValidation: true });
      } catch {
        return [];
      }
    }
    const seen = new Set<string>();
    const out: Square[] = [];
    for (const m of chess.moves({
      square: squareName(from) as ChessJsSquare,
      verbose: true,
    })) {
      if (seen.has(m.to) || m.captured === "k") continue;
      seen.add(m.to);
      out.push(squareOf(m.to));
    }
    return out;
  }

  /** Who moves a piece on this square (helper for UIs). */
  ownerAt(x: number, y: number): Side | null {
    return at(this.board, [x, y])?.side ?? null;
  }
}
