/**
 * Fast xiangqi board for the built-in engine (Apache-2.0, independent of the UI
 * rules in ../rules.ts, which it is cross-checked against in the tests).
 *
 * Layout: a 16x16 mailbox in an Int8Array. Square index
 *   sq = (y + 3) * 16 + (x + 3)
 * with x = 0..8 (files from Red's left) and y = 0..9 (Red's back rank is 0),
 * the same coordinates as rules.ts. Everything outside the 9x10 board holds
 * OFF, so sliding pieces stop on their own and leaper look-ups never leave
 * the array.
 *
 * Pieces: side bit (0 = red, 8 = black) | type (1..7).
 * Moves: from | (to << 8), always > 0.
 */
import { prng32 } from "../../engine/random.ts";
import type { Board, Move, Side, XiangqiPieceType } from "../../board.ts";
import {
  ADVISOR,
  BISHOP,
  BLACK,
  CANNON,
  DIAG,
  EMPTY,
  fileOf,
  HALF,
  IN_BOARD,
  KING,
  KN_DELTA,
  KN_LEG,
  KNIGHT,
  moveOf,
  OFF,
  ORTHO,
  PALACE,
  PAWN,
  rankOf,
  RED,
  ROOK,
  SQUARES,
  sqOf,
  TYPE_LETTER,
  TYPE_OF,
} from "./constants.ts";
import { evaluatePosition, PIECE_PHASE, PST_EG, PST_MG } from "./eval.ts";

// ---------------------------------------------------------------- zobrist
const ZOB_LO = new Int32Array(16 * 256);
const ZOB_HI = new Int32Array(16 * 256);
let ZOB_SIDE_LO = 0;
let ZOB_SIDE_HI = 0;
{
  const rnd = prng32(0x5eed1234);
  for (let i = 0; i < ZOB_LO.length; i++) {
    ZOB_LO[i] = rnd();
    ZOB_HI[i] = rnd();
  }
  ZOB_SIDE_LO = rnd();
  ZOB_SIDE_HI = rnd();
}

const FEN_TYPES: Record<string, number> = {
  K: KING,
  A: ADVISOR,
  B: BISHOP,
  E: BISHOP,
  N: KNIGHT,
  H: KNIGHT,
  R: ROOK,
  C: CANNON,
  P: PAWN,
};

/** Enough for any real game plus search depth. */
const HISTORY = 4096 + 256;

export const MAX_MOVES = 160;

/**
 * Engine position with incremental make/unmake, Zobrist keys and
 * incremental material + piece-square sums (red's point of view).
 */
export class EnginePosition {
  board = new Int8Array(256).fill(OFF);
  /** 0 = red to move, 1 = black. */
  side = 0;
  kings = new Int32Array(2);
  keyLo = 0;
  keyHi = 0;
  mg = 0;
  eg = 0;
  /** Material phase (0 = bare kings and pawns, 24+ = opening). */
  phase = 0;
  /** Number of pieces per piece code. */
  counts = new Int8Array(16);

  /** Plies stored in the history (game moves before the root + search). */
  ply = 0;
  histMove = new Int32Array(HISTORY);
  histCap = new Int8Array(HISTORY);
  histKeyLo = new Int32Array(HISTORY);
  histKeyHi = new Int32Array(HISTORY);
  /** checks[i]: side to move at history ply i is in check. */
  checks = new Uint8Array(HISTORY);
  /** Plies since the last capture (or null move) at history ply i. */
  quiet = new Int16Array(HISTORY);

  static initial(): EnginePosition {
    return EnginePosition.fromFen(
      "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w"
    );
  }

  /** Standard xiangqi FEN (as produced by positionKey in rules.ts). */
  static fromFen(fen: string): EnginePosition {
    const pos = new EnginePosition();
    const [placement = "", turn = "w"] = fen.trim().split(/\s+/);
    const rows = placement.split("/");
    if (rows.length !== 10) throw new Error(`Bad FEN: ${fen}`);
    for (const s of SQUARES) pos.board[s] = EMPTY;
    rows.forEach((row, i) => {
      const y = 9 - i;
      let x = 0;
      for (const ch of row) {
        if (ch >= "1" && ch <= "9") {
          x += Number(ch);
          continue;
        }
        const t = FEN_TYPES[ch.toUpperCase()];
        if (!t || x > 8) throw new Error(`Bad FEN: ${fen}`);
        const side = ch === ch.toUpperCase() ? RED : BLACK;
        pos.board[sqOf(x, y)] = side | t;
        x++;
      }
    });
    pos.side = turn === "b" ? 1 : 0;
    pos.recompute();
    return pos;
  }

  static fromBoard(board: Board, turn: Side): EnginePosition {
    const pos = new EnginePosition();
    for (const s of SQUARES) pos.board[s] = EMPTY;
    for (let y = 0; y < 10; y++)
      for (let x = 0; x < 9; x++) {
        const p = board[y]?.[x];
        if (p)
          pos.board[sqOf(x, y)] =
            (p.side === "r" ? RED : BLACK) |
            TYPE_OF[p.type as XiangqiPieceType];
      }
    pos.side = turn === "r" ? 0 : 1;
    pos.recompute();
    return pos;
  }

  /**
   * Replay a game from the initial position, or from `fen` (keeps
   * repetition history).
   */
  static fromMoves(moves: readonly Move[], fen?: string): EnginePosition {
    const pos = fen ? EnginePosition.fromFen(fen) : EnginePosition.initial();
    for (const m of moves) {
      if (!m.from) throw new Error(`Illegal move in history at ply ${pos.ply}`);
      const code = moveOf(sqOf(m.from[0], m.from[1]), sqOf(m.to[0], m.to[1]));
      if (!pos.isLegal(code) || !pos.make(code))
        throw new Error(`Illegal move in history at ply ${pos.ply}`);
    }
    return pos;
  }

  clone(): EnginePosition {
    const p = new EnginePosition();
    p.board.set(this.board);
    p.side = this.side;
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
    p.histKeyLo.set(this.histKeyLo);
    p.histKeyHi.set(this.histKeyHi);
    p.checks.set(this.checks);
    p.quiet.set(this.quiet);
    return p;
  }

  /** Rebuild keys, sums and counts from the board; clears the history. */
  private recompute() {
    this.keyLo = 0;
    this.keyHi = 0;
    this.mg = 0;
    this.eg = 0;
    this.phase = 0;
    this.counts.fill(0);
    this.kings[0] = 0;
    this.kings[1] = 0;
    for (const s of SQUARES) {
      const p = this.board[s]!;
      if (!p) continue;
      this.keyLo ^= ZOB_LO[(p << 8) | s]!;
      this.keyHi ^= ZOB_HI[(p << 8) | s]!;
      this.mg += PST_MG[(p << 8) | s]!;
      this.eg += PST_EG[(p << 8) | s]!;
      this.phase += PIECE_PHASE[p & 7]!;
      this.counts[p]!++;
      if ((p & 7) === KING) this.kings[p & 8 ? 1 : 0] = s;
    }
    if (this.side) {
      this.keyLo ^= ZOB_SIDE_LO;
      this.keyHi ^= ZOB_SIDE_HI;
    }
    this.ply = 0;
    this.histKeyLo[0] = this.keyLo;
    this.histKeyHi[0] = this.keyHi;
    this.quiet[0] = 0;
    this.checks[0] = this.inCheck(this.side) ? 1 : 0;
  }

  get turn(): Side {
    return this.side ? "b" : "r";
  }

  /** Side to move is in check (cached for the current ply). */
  get checked(): boolean {
    return this.checks[this.ply] === 1;
  }

  // -------------------------------------------------------------- attacks

  /** Is side `s` (0 red / 1 black) in check, including the flying general? */
  inCheck(s: number): boolean {
    const b = this.board;
    const k = this.kings[s]!;
    if (!k) return true;
    const opp = s ? RED : BLACK;
    const oP = opp | PAWN;
    // Pawns: the enemy pawn in front of the king, or beside it (any enemy
    // pawn inside our palace has crossed the river).
    if (b[k + (s ? -16 : 16)] === oP || b[k - 1] === oP || b[k + 1] === oP)
      return true;
    const oN = opp | KNIGHT;
    for (let i = 0; i < 8; i++) {
      const h = k - KN_DELTA[i]!;
      if (b[h] === oN && b[h + KN_LEG[i]!] === EMPTY) return true;
    }
    const oR = opp | ROOK;
    const oC = opp | CANNON;
    const oK = opp | KING;
    for (let i = 0; i < 4; i++) {
      const d = ORTHO[i]!;
      let t = k + d;
      while (b[t] === EMPTY) t += d;
      const p = b[t];
      if (p === oR || p === oK) return true;
      if (p === OFF) continue;
      t += d;
      while (b[t] === EMPTY) t += d;
      if (b[t] === oC) return true;
    }
    return false;
  }

  // -------------------------------------------------------------- movegen

  /**
   * Pseudo-legal moves for the side to move (may leave the king in check;
   * make() rejects those). Returns the number of moves written at `start`.
   */
  generate(out: Int32Array, start: number, capturesOnly: boolean): number {
    const b = this.board;
    const me = this.side ? BLACK : RED;
    const myPalace = this.side ? 2 : 1;
    const myHalf = this.side;
    let n = start;
    // A target is ours if it's a piece (not empty, not OFF) of our colour.
    for (let i = 0; i < 90; i++) {
      const s = SQUARES[i]!;
      const p = b[s]!;
      if (p === EMPTY || (p & 8) !== me) continue;
      switch (p & 7) {
        case KING:
        case ADVISOR: {
          const steps = (p & 7) === KING ? ORTHO : DIAG;
          for (let j = 0; j < 4; j++) {
            const t = s + steps[j]!;
            if (PALACE[t] !== myPalace) continue;
            const q = b[t]!;
            if (q === EMPTY) {
              if (!capturesOnly) out[n++] = s | (t << 8);
            } else if ((q & 8) !== me) out[n++] = s | (t << 8);
          }
          break;
        }
        case BISHOP:
          for (let j = 0; j < 4; j++) {
            const eye = s + DIAG[j]!;
            if (b[eye] !== EMPTY) continue;
            const t = eye + DIAG[j]!;
            if (!IN_BOARD[t] || HALF[t] !== myHalf) continue;
            const q = b[t]!;
            if (q === EMPTY) {
              if (!capturesOnly) out[n++] = s | (t << 8);
            } else if ((q & 8) !== me) out[n++] = s | (t << 8);
          }
          break;
        case KNIGHT:
          for (let j = 0; j < 8; j++) {
            if (b[s + KN_LEG[j]!] !== EMPTY) continue;
            const t = s + KN_DELTA[j]!;
            const q = b[t]!;
            if (q === EMPTY) {
              if (!capturesOnly) out[n++] = s | (t << 8);
            } else if (q !== OFF && (q & 8) !== me) out[n++] = s | (t << 8);
          }
          break;
        case ROOK:
        case CANNON:
          for (let j = 0; j < 4; j++) {
            const d = ORTHO[j]!;
            let t = s + d;
            while (b[t] === EMPTY) {
              if (!capturesOnly) out[n++] = s | (t << 8);
              t += d;
            }
            // Only cannons jump over the first piece to capture.
            if ((p & 7) === CANNON) {
              if (b[t] === OFF) continue;
              t += d;
              while (b[t] === EMPTY) t += d;
            }
            const q = b[t]!;
            if (q !== OFF && (q & 8) !== me) out[n++] = s | (t << 8);
          }
          break;
        case PAWN: {
          const fwd = s + (this.side ? -16 : 16);
          const q = b[fwd]!;
          if (q === EMPTY) {
            if (!capturesOnly) out[n++] = s | (fwd << 8);
          } else if (q !== OFF && (q & 8) !== me) out[n++] = s | (fwd << 8);
          if (HALF[s] !== myHalf)
            for (let t = s - 1; t <= s + 1; t += 2) {
              const r = b[t]!;
              if (r === EMPTY) {
                if (!capturesOnly) out[n++] = s | (t << 8);
              } else if (r !== OFF && (r & 8) !== me) out[n++] = s | (t << 8);
            }
          break;
        }
      }
    }
    return n - start;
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

  // -------------------------------------------------------------- make / unmake

  /**
   * Play a pseudo-legal move. Returns false (and leaves the position
   * unchanged) if it would leave the mover's king in check.
   */
  make(m: number): boolean {
    const b = this.board;
    const from = m & 255;
    const to = m >> 8;
    const p = b[from]!;
    const cap = b[to]!;
    const ip = p << 8;
    let lo = this.keyLo ^ ZOB_LO[ip | from]! ^ ZOB_LO[ip | to]! ^ ZOB_SIDE_LO;
    let hi = this.keyHi ^ ZOB_HI[ip | from]! ^ ZOB_HI[ip | to]! ^ ZOB_SIDE_HI;
    this.mg += PST_MG[ip | to]! - PST_MG[ip | from]!;
    this.eg += PST_EG[ip | to]! - PST_EG[ip | from]!;
    if (cap) {
      const ic = (cap << 8) | to;
      lo ^= ZOB_LO[ic]!;
      hi ^= ZOB_HI[ic]!;
      this.mg -= PST_MG[ic]!;
      this.eg -= PST_EG[ic]!;
      this.phase -= PIECE_PHASE[cap & 7]!;
      this.counts[cap]!--;
    }
    b[to] = p;
    b[from] = EMPTY;
    const mover = this.side;
    if ((p & 7) === KING) this.kings[mover] = to;
    const ply = ++this.ply;
    this.histMove[ply] = m;
    this.histCap[ply] = cap;
    this.keyLo = lo;
    this.keyHi = hi;
    this.side = mover ^ 1;
    if (this.inCheck(mover)) {
      this.unmake();
      return false;
    }
    this.histKeyLo[ply] = lo;
    this.histKeyHi[ply] = hi;
    this.quiet[ply] = cap ? 0 : this.quiet[ply - 1]! + 1;
    this.checks[ply] = this.inCheck(this.side) ? 1 : 0;
    return true;
  }

  unmake() {
    const ply = this.ply;
    const m = this.histMove[ply]!;
    const cap = this.histCap[ply]!;
    const b = this.board;
    const from = m & 255;
    const to = m >> 8;
    const p = b[to]!;
    const ip = p << 8;
    b[from] = p;
    b[to] = cap;
    this.side ^= 1;
    if ((p & 7) === KING) this.kings[this.side] = from;
    this.mg -= PST_MG[ip | to]! - PST_MG[ip | from]!;
    this.eg -= PST_EG[ip | to]! - PST_EG[ip | from]!;
    if (cap) {
      const ic = (cap << 8) | to;
      this.mg += PST_MG[ic]!;
      this.eg += PST_EG[ic]!;
      this.phase += PIECE_PHASE[cap & 7]!;
      this.counts[cap]!++;
    }
    this.ply = ply - 1;
    this.keyLo = this.histKeyLo[ply - 1]!;
    this.keyHi = this.histKeyHi[ply - 1]!;
  }

  makeNull() {
    const ply = ++this.ply;
    this.histMove[ply] = 0;
    this.histCap[ply] = 0;
    this.side ^= 1;
    this.keyLo ^= ZOB_SIDE_LO;
    this.keyHi ^= ZOB_SIDE_HI;
    this.histKeyLo[ply] = this.keyLo;
    this.histKeyHi[ply] = this.keyHi;
    this.quiet[ply] = 0; // repetitions never span a null move
    this.checks[ply] = 0;
  }

  unmakeNull() {
    this.side ^= 1;
    this.ply--;
    this.keyLo = this.histKeyLo[this.ply]!;
    this.keyHi = this.histKeyHi[this.ply]!;
  }

  // -------------------------------------------------------------- repetition

  /**
   * Repetition status of the current position against earlier positions
   * with the same side to move (since the last capture):
   *   0 = none, 1 = draw, 2 = the side to move wins (the opponent checked
   *   with every move of the cycle), 3 = the side to move loses (it was the
   *   one giving perpetual check).
   */
  repetition(): number {
    const ply = this.ply;
    const limit = ply - this.quiet[ply]!;
    const lo = this.keyLo;
    const hi = this.keyHi;
    for (let i = ply - 4; i >= limit; i -= 2) {
      if (this.histKeyLo[i] !== lo || this.histKeyHi[i] !== hi) continue;
      // Positions i+1..ply. Those at ply, ply-2… were reached by the
      // opponent's moves; ply-1, ply-3… by ours.
      let oppAll = true;
      let ourAll = true;
      for (let j = ply; j > i; j -= 2) if (!this.checks[j]) oppAll = false;
      for (let j = ply - 1; j > i; j -= 2) if (!this.checks[j]) ourAll = false;
      if (oppAll && !ourAll) return 2;
      if (ourAll && !oppAll) return 3;
      return 1;
    }
    return 0;
  }

  /** Has the side to move any piece that can give mate on its own? */
  hasAttackers(s: number): boolean {
    const c = s ? BLACK : RED;
    return (
      this.counts[c | ROOK]! +
        this.counts[c | KNIGHT]! +
        this.counts[c | CANNON]! >
      0
    );
  }

  evaluate(): number {
    return evaluatePosition(this);
  }

  // -------------------------------------------------------------- conversions

  toFen(): string {
    const rows: string[] = [];
    for (let y = 9; y >= 0; y--) {
      let row = "";
      let empty = 0;
      for (let x = 0; x < 9; x++) {
        const p = this.board[sqOf(x, y)]!;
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
    return `${rows.join("/")} ${this.side ? "b" : "w"}`;
  }
}

const scratch = new Int32Array(MAX_MOVES);

/** Engine move code → rules.ts move. */
export function toRulesMove(m: number): Move {
  const from = m & 255;
  const to = m >> 8;
  return { from: [fileOf(from), rankOf(from)], to: [fileOf(to), rankOf(to)] };
}

/** rules.ts move → engine move code. */
export function fromRulesMove(m: Move): number {
  if (!m.from) throw new Error("Xiangqi does not support drop moves");
  return moveOf(sqOf(m.from[0], m.from[1]), sqOf(m.to[0], m.to[1]));
}

/** Count leaf nodes (legal move paths) to `depth`. */
export function enginePerft(pos: EnginePosition, depth: number): number {
  if (depth === 0) return 1;
  const buf = new Int32Array(MAX_MOVES);
  const n = pos.generate(buf, 0, false);
  let total = 0;
  for (let i = 0; i < n; i++) {
    if (!pos.make(buf[i]!)) continue;
    total += depth === 1 ? 1 : enginePerft(pos, depth - 1);
    pos.unmake();
  }
  return total;
}
