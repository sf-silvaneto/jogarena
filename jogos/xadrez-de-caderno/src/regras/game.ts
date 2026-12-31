/**
 * What every variant's game looks like from the outside: the room server
 * (GameRoom Durable Object), 人机 and the pages only use `VariantGame`,
 * created with `createGame(variant)` / `gameFromMoves(variant, moves)`
 * (variant-rules.ts).
 */
import type {
  Board,
  Move,
  PieceType,
  ShogiHandPieceType,
  Side,
  Square,
} from "./board.ts";
import type { Variant } from "./variant.ts";

export type GameResult = Side | "draw";

export type ShogiHand = Record<ShogiHandPieceType, number>;
export type ShogiHands = Record<Side, ShogiHand>;

export type EndReason =
  | "checkmate"
  | "stalemate"
  | "resign"
  | "timeout"
  | "repetition"
  | "perpetual_check"
  | "move_limit"
  /** Chess: fifty moves by each side without a capture or a pawn move. */
  | "fifty_moves"
  /** Chess: neither side can mate any more (e.g. king against king and knight). */
  | "insufficient_material"
  /** Shogi: impasse / 持将棋 (reserved for Phase 2+ declaration). */
  | "impasse"
  | "agreement"
  | "abandon"
  /**
   * 作废 (since G1 phase 3, docs/方案-离开与结束对局.md §3.B): ended before
   * both had moved (「取消对局」, a player left, time ran out) — not counted.
   * Stored with result "draw".
   */
  | "aborted"
  /** 作废: both players left the game (result "draw", not counted). */
  | "both_left"
  /**
   * Untimed game: the side to move stayed 10 minutes without moving and the
   * other ended the game (「对手不走棋」; since G1 phase 3).
   */
  | "stalled";

export interface MoveRecord extends Move {
  /**
   * The variant's own notation: Chinese for xiangqi (炮二平五, shown on
   * Chinese pages), SAN for chess (Nf3, exd8=Q+, O-O). Pages show `moveText(variant, record, locale)`.
   */
  notation: string;
  /**
   * Xiangqi only: WXF notation (C2.5), shown on English pages. Clients show
   * the records of their own replay of the move list (`replay()`), so
   * records received from an older server without it are never displayed.
   */
  wxf?: string;
  captured: PieceType | null;
  check: boolean;
}

export type MoveError = "game_over" | "not_your_turn" | "illegal";

export type PlayResult =
  | { ok: true; record: MoveRecord }
  | { ok: false; error: MoveError };

/**
 * Authoritative game state of one variant. Used by the room server and by
 * clients to replay a move list.
 */
export interface VariantGame {
  readonly variant: Variant;
  /** `board[y][x]` (see board.ts); replaced, never mutated, by `play`. */
  board: Board;
  turn: Side;
  moves: MoveRecord[];
  result: GameResult | null;
  reason: EndReason | null;
  readonly over: boolean;
  /** The side to move is in check. */
  readonly inCheck: boolean;
  play(move: Move, side: Side): PlayResult;
  resign(side: Side): void;
  timeout(side: Side): void;
  abandon(side: Side): void;
  agreeDraw(): void;
  /** Legal destinations of the piece on `from` (whoever's turn it is). */
  legalTargets(from: Square): Square[];
  /**
   * The move from → to is a pawn promotion, so it needs `promotion` (the
   * page asks which piece first). Always false in xiangqi; in shogi true
   * when promotion is optional.
   */
  needsPromotion(from: Square, to: Square): boolean;
  /** Who moves a piece on this square (helper for UIs). */
  ownerAt(x: number, y: number): Side | null;
  /** Shogi: captured pieces held in hand by each side; undefined in chess/xiangqi. */
  readonly hands?: Record<Side, Readonly<Record<ShogiHandPieceType, number>>>;
  /** Shogi: legal squares where `piece` from hand may be dropped. */
  legalDropTargets?(piece: ShogiHandPieceType): Square[];
  /** Shogi: whether moving from → to cannot promote, may promote, or must promote. */
  promotionModeAt?(from: Square, to: Square): "none" | "optional" | "forced";
}

export { NO_CAPTURE_PLY_LIMIT, XiangqiGame } from "./xiangqi/game.ts";
