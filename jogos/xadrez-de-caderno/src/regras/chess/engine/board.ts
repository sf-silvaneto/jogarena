/**
 * Fast chess board for the built-in engine (Apache-2.0, written for Paper
 * Generals). It generates its own moves on a 0x88 board — chess.js (the
 * rules in ../game.ts) is far too slow for a search — and is cross-checked
 * against chess.js and the standard perft numbers in the tests.
 *
 * Layout and move codes: see constants.ts. Moves are generated
 * pseudo-legal; `make()` refuses (and undoes) one that leaves the mover's
 * king in check.
 */
import { prng32 } from "../../engine/random.ts";
import type { Move, PromotionPieceType, Side } from "../../board.ts";
import {
  BISHOP,
  BK,
  BLACK,
  BQ,
  CASTLE_MASK,
  EMPTY,
  fileOf,
  fromOf,
  KING,
  KNIGHT,
  PAWN,
  promoOf,
  QUEEN,
  rankOf,
  ROOK,
  SPECIAL_CASTLE,
  SPECIAL_DOUBLE,
  SPECIAL_EP,
  specialOf,
  SQUARES,
  sqOf,
  toOf,
  TYPE_LETTER,
  WHITE,
  WK,
  WQ,
} from "./constants.ts";
import { evaluatePosition, PIECE_PHASE, PST_EG, PST_MG } from "./eval.ts";
import { attacked, generateMoves } from "./moves.ts";

// ---------------------------------------------------------------- zobrist
const ZOB_LO = new Int32Array(16 * 128);
const ZOB_HI = new Int32Array(16 * 128);
const ZOB_CASTLE_LO = new Int32Array(16);
const ZOB_CASTLE_HI = new Int32Array(16);
const ZOB_EP_LO = new Int32Array(8);
const ZOB_EP_HI = new Int32Array(8);
let ZOB_SIDE_LO = 0;
let ZOB_SIDE_HI = 0;
{
  const rnd = prng32(0xc4e55eed);
  for (let i = 0; i < ZOB_LO.length; i++) {
    ZOB_LO[i] = rnd();
    ZOB_HI[i] = rnd();
  }
  // Castling keys: one random per right, combined by XOR.
  const bitLo = [rnd(), rnd(), rnd(), rnd()];
  const bitHi = [rnd(), rnd(), rnd(), rnd()];
  for (let c = 0; c < 16; c++)
    for (let b = 0; b < 4; b++)
      if (c & (1 << b)) {
        ZOB_CASTLE_LO[c]! ^= bitLo[b]!;
        ZOB_CASTLE_HI[c]! ^= bitHi[b]!;
      }
  for (let f = 0; f < 8; f++) {
    ZOB_EP_LO[f] = rnd();
    ZOB_EP_HI[f] = rnd();
  }
  ZOB_SIDE_LO = rnd();
  ZOB_SIDE_HI = rnd();
}

const FEN_TYPES: Record<string, number> = {
  p: PAWN,
  n: KNIGHT,
  b: BISHOP,
  r: ROOK,
  q: QUEEN,
  k: KING,
};

/** Enough for any real game plus search depth. */
const HISTORY = 4096 + 256;

/** More than the most moves any chess position has (218). */
export const MAX_MOVES = 256;

const PROMO_TYPES: Record<PromotionPieceType, number> = {
  Q: QUEEN,
  R: ROOK,
  B: BISHOP,
  N: KNIGHT,
};

export const START_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/**
 * Engine position with incremental make/unmake, Zobrist keys and
 * incremental material + piece-square sums (White's point of view).
 */
export class ChessEnginePosition {
  board = new Int8Array(128);
  /** 0 = White to move, 1 = Black. */
  side = 0;
  /** Castling rights (WK | WQ | BK | BQ). */
  castling = 0;
  /** En passant target square (the square passed over), -1 if none. */
  ep = -1;
  kings = new Int32Array(2);
  keyLo = 0;
  keyHi = 0;
  mg = 0;
  eg = 0;
  /** Material phase (0 = kings and pawns, 24 = all pieces). */
  phase = 0;
  /** Number of pieces per piece code. */
  counts = new Int8Array(16);

  /** Plies stored in the history (game moves before the root + search). */
  ply = 0;
  histMove = new Int32Array(HISTORY);
  histCap = new Int8Array(HISTORY);
  /** Castling rights / en passant square / sums before the move of ply i. */
  histCastle = new Int8Array(HISTORY);
  histEp = new Int8Array(HISTORY);
  histMg = new Int32Array(HISTORY);
  histEg = new Int32Array(HISTORY);
  histKeyLo = new Int32Array(HISTORY);
  histKeyHi = new Int32Array(HISTORY);
  /** checks[i]: side to move at history ply i is in check. */
  checks = new Uint8Array(HISTORY);
  /** Halfmove clock (plies since a capture or pawn move) at ply i. */
  quiet = new Int16Array(HISTORY);

  static initial(): ChessEnginePosition {
    return ChessEnginePosition.fromFen(START_FEN);
  }

  /** Standard FEN (the move counters are optional; the halfmove clock is kept). */
  static fromFen(fen: string): ChessEnginePosition {
    const pos = new ChessEnginePosition();
    const [placement = "", turn = "w", castling = "-", ep = "-", half = "0"] =
      fen.trim().split(/\s+/);
    const rows = placement.split("/");
    if (rows.length !== 8) throw new Error(`Bad FEN: ${fen}`);
    rows.forEach((row, i) => {
      const rank = 7 - i;
      let file = 0;
      for (const ch of row) {
        if (ch >= "1" && ch <= "8") {
          file += Number(ch);
          continue;
        }
        const t = FEN_TYPES[ch.toLowerCase()];
        if (!t || file > 7) throw new Error(`Bad FEN: ${fen}`);
        pos.board[sqOf(file, rank)] =
          (ch === ch.toLowerCase() ? BLACK : WHITE) | t;
        file++;
      }
    });
    pos.side = turn === "b" ? 1 : 0;
    pos.castling =
      (castling.includes("K") ? WK : 0) |
      (castling.includes("Q") ? WQ : 0) |
      (castling.includes("k") ? BK : 0) |
      (castling.includes("q") ? BQ : 0);
    pos.ep =
      ep === "-" ? -1 : sqOf(ep.charCodeAt(0) - 97, ep.charCodeAt(1) - 49);
    pos.recompute(Number(half) || 0);
    return pos;
  }

  /** Replay a game from the initial position (keeps the repetition history). */
  static fromMoves(
    moves: readonly Move[],
    fen: string = START_FEN
  ): ChessEnginePosition {
    const pos = ChessEnginePosition.fromFen(fen);
    for (const m of moves) {
      const code = pos.findMove(m);
      if (!code || !pos.make(code))
        throw new Error(`Illegal move in history at ply ${pos.ply}`);
    }
    return pos;
  }

  clone(): ChessEnginePosition {
    const p = new ChessEnginePosition();
    p.board.set(this.board);
    p.side = this.side;
    p.castling = this.castling;
    p.ep = this.ep;
    p.kings.set(this.kings);
    p.keyLo = this.keyLo;
    p.keyHi = this.keyHi;
    p.mg = this.mg;
    p.eg = this.eg;
    p.phase = this.phase;
    p.counts.set(this.counts);
    p.ply = this.ply;
    p.histMove.set(this.histMove);
    p.histCap.set(this.histCap);
    p.histCastle.set(this.histCastle);
    p.histEp.set(this.histEp);
    p.histMg.set(this.histMg);
    p.histEg.set(this.histEg);
    p.histKeyLo.set(this.histKeyLo);
    p.histKeyHi.set(this.histKeyHi);
    p.checks.set(this.checks);
    p.quiet.set(this.quiet);
    return p;
  }

  /** Rebuild keys, sums and counts from the board; clears the history. */
  private recompute(halfmove: number) {
    this.keyLo = 0;
    this.keyHi = 0;
    this.mg = 0;
    this.eg = 0;
    this.phase = 0;
    this.counts.fill(0);
    this.kings[0] = -1;
    this.kings[1] = -1;
    for (const s of SQUARES) {
      const p = this.board[s]!;
      if (!p) continue;
      this.keyLo ^= ZOB_LO[(p << 7) | s]!;
      this.keyHi ^= ZOB_HI[(p << 7) | s]!;
      this.mg += PST_MG[(p << 7) | s]!;
      this.eg += PST_EG[(p << 7) | s]!;
      this.phase += PIECE_PHASE[p & 7]!;
      this.counts[p]!++;
      if ((p & 7) === KING) this.kings[p & 8 ? 1 : 0] = s;
    }
    if (this.kings[0]! < 0 || this.kings[1]! < 0)
      throw new Error("Both kings are needed");
    // Keep an en passant square only if a pawn can take there.
    if (this.ep >= 0 && !this.epCapturable(this.ep, this.side)) this.ep = -1;
    this.keyLo ^= ZOB_CASTLE_LO[this.castling]!;
    this.keyHi ^= ZOB_CASTLE_HI[this.castling]!;
    if (this.ep >= 0) {
      this.keyLo ^= ZOB_EP_LO[fileOf(this.ep)]!;
      this.keyHi ^= ZOB_EP_HI[fileOf(this.ep)]!;
    }
    if (this.side) {
      this.keyLo ^= ZOB_SIDE_LO;
      this.keyHi ^= ZOB_SIDE_HI;
    }
    this.ply = 0;
    this.histKeyLo[0] = this.keyLo;
    this.histKeyHi[0] = this.keyHi;
    this.quiet[0] = halfmove;
    this.checks[0] = this.attacked(this.kings[this.side]!, this.side ^ 1)
      ? 1
      : 0;
  }

  /** Can a pawn of side `s` (0 / 1) take en passant on `ep`? */
  private epCapturable(ep: number, s: number): boolean {
    const pawn = (s ? BLACK : WHITE) | PAWN;
    // The capturing pawn stands beside the pushed pawn, one rank behind ep.
    const from = ep + (s ? 16 : -16);
    return (
      (((from - 1) & 0x88) === 0 && this.board[from - 1] === pawn) ||
      (((from + 1) & 0x88) === 0 && this.board[from + 1] === pawn)
    );
  }

  get turn(): Side {
    return this.side ? "b" : "r";
  }

  /** Side to move is in check (cached for the current ply). */
  get checked(): boolean {
    return this.checks[this.ply] === 1;
  }

  // -------------------------------------------------------------- attacks

  /** Is `sq` attacked by side `by` (0 White / 1 Black)? */
  attacked(sq: number, by: number): boolean {
    return attacked(this.board, sq, by);
  }

  /** Is side `s` (0 / 1) in check? */
  inCheck(s: number): boolean {
    return this.attacked(this.kings[s]!, s ^ 1);
  }

  // -------------------------------------------------------------- movegen

  /**
   * Pseudo-legal moves for the side to move (may leave the king in check;
   * make() rejects those). With `capturesOnly`: captures and queen
   * promotions. Returns the number of moves written at `start`.
   */
  generate(out: Int32Array, start: number, capturesOnly: boolean): number {
    return generateMoves(this, out, start, capturesOnly);
  }

  /** Is this move pseudo-legal for the side to move (e.g. a TT move)? */
  isPseudoLegal(m: number): boolean {
    const buf = scratch;
    const n = this.generate(buf, 0, false);
    for (let i = 0; i < n; i++) if (buf[i] === m) return true;
    return false;
  }

  /** Fully legal (pseudo-legal and doesn't leave the own king in check). */
  isLegal(m: number): boolean {
    if (!this.isPseudoLegal(m)) return false;
    if (!this.make(m)) return false;
    this.unmake();
    return true;
  }

  /** All legal moves for the side to move. */
  legalMoves(): number[] {
    const buf = scratch;
    const n = this.generate(buf, 0, false);
    const out: number[] = [];
    for (let i = 0; i < n; i++)
      if (this.make(buf[i]!)) {
        out.push(buf[i]!);
        this.unmake();
      }
    return out;
  }

  /** The legal move code of a rules move (0 if it isn't legal). */
  findMove(m: Move): number {
    if (!m.from) return 0;
    const from = sqOf(m.from[0], m.from[1]);
    const to = sqOf(m.to[0], m.to[1]);
    const promo = m.promotion ? PROMO_TYPES[m.promotion] : 0;
    // History replay and book parsing need one move. Check self-check only
    // on the matching code, retaining its castling / EP / double-push flags.
    const n = this.generate(scratch, 0, false);
    for (let i = 0; i < n; i++) {
      const code = scratch[i]!;
      if (fromOf(code) !== from || toOf(code) !== to || promoOf(code) !== promo)
        continue;
      if (this.make(code)) {
        this.unmake();
        return code;
      }
    }
    return 0;
  }

  // -------------------------------------------------------------- make / unmake

  /**
   * Play a pseudo-legal move. Returns false (and leaves the position
   * unchanged) if it would leave the mover's king in check.
   */
  make(m: number): boolean {
    const b = this.board;
    const from = fromOf(m);
    const to = toOf(m);
    const promo = promoOf(m);
    const special = specialOf(m);
    const p = b[from]!;
    const us = this.side;
    const color = us ? BLACK : WHITE;
    const capSq = special === SPECIAL_EP ? to + (us ? 16 : -16) : to;
    const cap = b[capSq]!;

    const ply = ++this.ply;
    this.histMove[ply] = m;
    this.histCap[ply] = cap;
    this.histCastle[ply] = this.castling;
    this.histEp[ply] = this.ep;
    this.histMg[ply] = this.mg;
    this.histEg[ply] = this.eg;

    let lo = this.keyLo ^ ZOB_SIDE_LO;
    let hi = this.keyHi ^ ZOB_SIDE_HI;
    const ip = p << 7;
    lo ^= ZOB_LO[ip | from]!;
    hi ^= ZOB_HI[ip | from]!;
    this.mg -= PST_MG[ip | from]!;
    this.eg -= PST_EG[ip | from]!;
    if (cap) {
      const ic = (cap << 7) | capSq;
      lo ^= ZOB_LO[ic]!;
      hi ^= ZOB_HI[ic]!;
      this.mg -= PST_MG[ic]!;
      this.eg -= PST_EG[ic]!;
      this.phase -= PIECE_PHASE[cap & 7]!;
      this.counts[cap]!--;
      b[capSq] = EMPTY;
    }
    const placed = promo ? color | promo : p;
    if (promo) {
      this.counts[p]!--;
      this.counts[placed]!++;
      this.phase += PIECE_PHASE[promo]!;
    }
    const iq = placed << 7;
    lo ^= ZOB_LO[iq | to]!;
    hi ^= ZOB_HI[iq | to]!;
    this.mg += PST_MG[iq | to]!;
    this.eg += PST_EG[iq | to]!;
    b[from] = EMPTY;
    b[to] = placed;
    if (special === SPECIAL_CASTLE) {
      const kingside = to > from;
      const rf = kingside ? from + 3 : from - 4;
      const rt = kingside ? from + 1 : from - 1;
      const rook = color | ROOK;
      const ir = rook << 7;
      lo ^= ZOB_LO[ir | rf]! ^ ZOB_LO[ir | rt]!;
      hi ^= ZOB_HI[ir | rf]! ^ ZOB_HI[ir | rt]!;
      this.mg += PST_MG[ir | rt]! - PST_MG[ir | rf]!;
      this.eg += PST_EG[ir | rt]! - PST_EG[ir | rf]!;
      b[rf] = EMPTY;
      b[rt] = rook;
    }
    if ((p & 7) === KING) this.kings[us] = to;

    // Castling rights and the en passant square.
    const castling = this.castling & CASTLE_MASK[from]! & CASTLE_MASK[to]!;
    if (castling !== this.castling) {
      lo ^= ZOB_CASTLE_LO[this.castling]! ^ ZOB_CASTLE_LO[castling]!;
      hi ^= ZOB_CASTLE_HI[this.castling]! ^ ZOB_CASTLE_HI[castling]!;
      this.castling = castling;
    }
    if (this.ep >= 0) {
      lo ^= ZOB_EP_LO[fileOf(this.ep)]!;
      hi ^= ZOB_EP_HI[fileOf(this.ep)]!;
      this.ep = -1;
    }
    this.side = us ^ 1;
    if (special === SPECIAL_DOUBLE) {
      const ep = (from + to) >> 1;
      if (this.epCapturable(ep, us ^ 1)) {
        this.ep = ep;
        lo ^= ZOB_EP_LO[fileOf(ep)]!;
        hi ^= ZOB_EP_HI[fileOf(ep)]!;
      }
    }
    this.keyLo = lo;
    this.keyHi = hi;
    if (this.inCheck(us)) {
      this.unmake();
      return false;
    }
    this.histKeyLo[ply] = lo;
    this.histKeyHi[ply] = hi;
    this.quiet[ply] = cap || (p & 7) === PAWN ? 0 : this.quiet[ply - 1]! + 1;
    this.checks[ply] = this.inCheck(us ^ 1) ? 1 : 0;
    return true;
  }

  unmake() {
    const ply = this.ply;
    const m = this.histMove[ply]!;
    const cap = this.histCap[ply]!;
    const b = this.board;
    const from = fromOf(m);
    const to = toOf(m);
    const promo = promoOf(m);
    const special = specialOf(m);
    this.side ^= 1;
    const us = this.side;
    const color = us ? BLACK : WHITE;
    const placed = b[to]!;
    const p = promo ? color | PAWN : placed;
    b[from] = p;
    b[to] = EMPTY;
    if (promo) {
      this.counts[placed]!--;
      this.counts[p]!++;
      this.phase -= PIECE_PHASE[promo]!;
    }
    if (cap) {
      const capSq = special === SPECIAL_EP ? to + (us ? 16 : -16) : to;
      b[capSq] = cap;
      this.phase += PIECE_PHASE[cap & 7]!;
      this.counts[cap]!++;
    }
    if (special === SPECIAL_CASTLE) {
      const kingside = to > from;
      b[kingside ? from + 3 : from - 4] = color | ROOK;
      b[kingside ? from + 1 : from - 1] = EMPTY;
    }
    if ((p & 7) === KING) this.kings[us] = from;
    this.castling = this.histCastle[ply]!;
    this.ep = this.histEp[ply]!;
    this.mg = this.histMg[ply]!;
    this.eg = this.histEg[ply]!;
    this.ply = ply - 1;
    this.keyLo = this.histKeyLo[ply - 1]!;
    this.keyHi = this.histKeyHi[ply - 1]!;
  }

  makeNull() {
    const ply = ++this.ply;
    this.histMove[ply] = 0;
    this.histCap[ply] = 0;
    this.histEp[ply] = this.ep;
    this.side ^= 1;
    this.keyLo ^= ZOB_SIDE_LO;
    this.keyHi ^= ZOB_SIDE_HI;
    if (this.ep >= 0) {
      this.keyLo ^= ZOB_EP_LO[fileOf(this.ep)]!;
      this.keyHi ^= ZOB_EP_HI[fileOf(this.ep)]!;
      this.ep = -1;
    }
    this.histKeyLo[ply] = this.keyLo;
    this.histKeyHi[ply] = this.keyHi;
    this.quiet[ply] = 0; // repetitions never span a null move
    this.checks[ply] = 0;
  }

  unmakeNull() {
    this.ep = this.histEp[this.ply]!;
    this.side ^= 1;
    this.ply--;
    this.keyLo = this.histKeyLo[this.ply]!;
    this.keyHi = this.histKeyHi[this.ply]!;
  }

  // -------------------------------------------------------------- draws

  /** The current position occurred before (same side to move) since the last capture / pawn move. */
  repeated(): boolean {
    const ply = this.ply;
    const limit = ply - this.quiet[ply]!;
    const lo = this.keyLo;
    const hi = this.keyHi;
    for (let i = ply - 4; i >= limit && i >= 0; i -= 2)
      if (this.histKeyLo[i] === lo && this.histKeyHi[i] === hi) return true;
    return false;
  }

  /** How often the current position occurred in the history (including now). */
  occurrences(): number {
    let n = 1;
    const ply = this.ply;
    const limit = ply - this.quiet[ply]!;
    for (let i = ply - 2; i >= limit && i >= 0; i -= 2)
      if (this.histKeyLo[i] === this.keyLo && this.histKeyHi[i] === this.keyHi)
        n++;
    return n;
  }

  /** Has side `s` a piece other than pawns (null move is unsafe without: zugzwang)? */
  hasPieces(s: number): boolean {
    const c = s ? BLACK : WHITE;
    return (
      this.counts[c | KNIGHT]! +
        this.counts[c | BISHOP]! +
        this.counts[c | ROOK]! +
        this.counts[c | QUEEN]! >
      0
    );
  }

  /** Neither side can mate: no pawns, rooks or queens and at most one minor piece each. */
  insufficientMaterial(): boolean {
    const c = this.counts;
    if (
      c[WHITE | PAWN]! +
        c[BLACK | PAWN]! +
        c[WHITE | ROOK]! +
        c[BLACK | ROOK]! +
        c[WHITE | QUEEN]! +
        c[BLACK | QUEEN]! >
      0
    )
      return false;
    return (
      c[WHITE | KNIGHT]! + c[WHITE | BISHOP]! <= 1 &&
      c[BLACK | KNIGHT]! + c[BLACK | BISHOP]! <= 1
    );
  }

  evaluate(): number {
    return evaluatePosition(this);
  }

  // -------------------------------------------------------------- conversions

  /** FEN without the move counters (placement, side, castling, en passant). */
  toFen(): string {
    const rows: string[] = [];
    for (let rank = 7; rank >= 0; rank--) {
      let row = "";
      let empty = 0;
      for (let file = 0; file < 8; file++) {
        const p = this.board[sqOf(file, rank)]!;
        if (!p) {
          empty++;
          continue;
        }
        if (empty) row += empty;
        empty = 0;
        const ch = TYPE_LETTER[p & 7]!;
        row += p & 8 ? ch.toLowerCase() : ch;
      }
      if (empty) row += empty;
      rows.push(row);
    }
    const c = this.castling;
    const castling =
      (c & WK ? "K" : "") +
        (c & WQ ? "Q" : "") +
        (c & BK ? "k" : "") +
        (c & BQ ? "q" : "") || "-";
    const ep =
      this.ep < 0
        ? "-"
        : `${String.fromCharCode(97 + fileOf(this.ep))}${rankOf(this.ep) + 1}`;
    return `${rows.join("/")} ${this.side ? "b" : "w"} ${castling} ${ep}`;
  }
}

const scratch = new Int32Array(MAX_MOVES);

const PROMO_LETTER: Record<number, PromotionPieceType> = {
  [QUEEN]: "Q",
  [ROOK]: "R",
  [BISHOP]: "B",
  [KNIGHT]: "N",
};

/** Engine move code → rules move (with `promotion`). */
export function toRulesMove(m: number): Move {
  const from = fromOf(m);
  const to = toOf(m);
  const move: Move = {
    from: [fileOf(from), rankOf(from)],
    to: [fileOf(to), rankOf(to)],
  };
  const promo = promoOf(m);
  if (promo) move.promotion = PROMO_LETTER[promo];
  return move;
}

/** Engine move code → UCI ("e2e4", "e7e8q"). */
export function uciOf(m: number): string {
  const sq = (s: number) =>
    `${String.fromCharCode(97 + fileOf(s))}${rankOf(s) + 1}`;
  const promo = promoOf(m);
  return `${sq(fromOf(m))}${sq(toOf(m))}${promo ? TYPE_LETTER[promo]!.toLowerCase() : ""}`;
}

/** UCI ("e2e4", "e7e8q") → the legal move code in this position (0 if none). */
export function parseUci(pos: ChessEnginePosition, uci: string): number {
  const sq = (s: string): [number, number] => [
    s.charCodeAt(0) - 97,
    s.charCodeAt(1) - 49,
  ];
  const letter = uci[4]?.toUpperCase() as PromotionPieceType | undefined;
  return pos.findMove({
    from: sq(uci.slice(0, 2)),
    to: sq(uci.slice(2, 4)),
    promotion: letter,
  });
}

/** Count leaf nodes (legal move paths) to `depth`. */
export function chessPerft(pos: ChessEnginePosition, depth: number): number {
  if (depth === 0) return 1;
  const buf = new Int32Array(MAX_MOVES);
  const n = pos.generate(buf, 0, false);
  let total = 0;
  for (let i = 0; i < n; i++) {
    if (!pos.make(buf[i]!)) continue;
    total += depth === 1 ? 1 : chessPerft(pos, depth - 1);
    pos.unmake();
  }
  return total;
}
