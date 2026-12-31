/**
 * Alpha-beta search: iterative deepening PVS with a transposition table,
 * move ordering (TT move, MVV-LVA, killers, history), null-move pruning,
 * late-move reductions, futility pruning, check extension and a capture
 * quiescence search. Chess and xiangqi share the search, not the rules
 * for draws, captures, promotions, stalemate or zugzwang detection.
 */
import {
  MATE,
  MATE_BOUND,
  type SearchInfo,
  type SearchLimits,
  mulberry32,
  now,
  pickMove,
} from "./search.ts";

interface Position {
  side: number;
  checked: boolean;
  keyLo: number;
  keyHi: number;
  legalMoves(): number[];
  generate(out: Int32Array, start: number, capturesOnly: boolean): number;
  make(move: number): boolean;
  unmake(): void;
  makeNull(): void;
  unmakeNull(): void;
  evaluate(): number;
}

const INF = 32000;
const MAX_PLY = 100;
const EXACT = 1;
const LOWER = 2;
const UPPER = 3;

export abstract class PvsSearcher<P extends Position> {
  protected abstract adjudicate(
    pos: P,
    quiescence: boolean
  ): number | undefined;
  protected abstract canPass(pos: P): boolean;
  protected abstract noMoves(inCheck: boolean, ply: number): number;
  protected abstract quiet(pos: P, move: number): boolean;
  protected abstract gain(pos: P, move: number): number;
  protected abstract tacticalScore(pos: P, move: number): number;

  private mask: number;
  private ttKey: Int32Array;
  private ttMove: Uint16Array | Int32Array;
  private ttScore: Int16Array;
  private ttDepth: Int8Array;
  private ttFlag: Uint8Array;
  private history: Int32Array;
  private killers = new Int32Array(MAX_PLY * 2);
  private moves: Int32Array;
  private order: Int32Array;
  private pvTable = new Int32Array(MAX_PLY * MAX_PLY);
  private pvLen = new Int32Array(MAX_PLY);
  private pos!: P;
  private deadline = Infinity;
  private maxNodes = Infinity;
  private stopped = false;
  private draw = 0;
  private rootSide = 0;
  nodes = 0;

  protected constructor(
    ttBits: number,
    private readonly maxMoves: number,
    private readonly historyMask: number,
    MoveArray: Int32ArrayConstructor | Uint16ArrayConstructor
  ) {
    this.history = new Int32Array(historyMask + 1);
    this.moves = new Int32Array(MAX_PLY * maxMoves);
    this.order = new Int32Array(MAX_PLY * maxMoves);
    const size = 1 << ttBits;
    this.mask = size - 1;
    this.ttKey = new Int32Array(size);
    this.ttMove = new MoveArray(size);
    this.ttScore = new Int16Array(size);
    this.ttDepth = new Int8Array(size);
    this.ttFlag = new Uint8Array(size);
  }

  clear() {
    this.ttKey.fill(0);
    this.ttMove.fill(0);
    this.ttFlag.fill(0);
    this.history.fill(0);
    this.killers.fill(0);
  }

  // -------------------------------------------------------------- root

  search(pos: P, limits: SearchLimits = {}): SearchInfo {
    const t0 = now();
    this.pos = pos;
    this.nodes = 0;
    this.stopped = false;
    this.rootSide = pos.side;
    this.draw = limits.drawScore ?? 0;
    const unlimited =
      limits.maxDepth !== undefined || limits.maxNodes !== undefined;
    this.deadline = t0 + (limits.timeMs ?? (unlimited ? Infinity : 1000));
    this.maxNodes = limits.maxNodes ?? Infinity;
    const maxDepth = Math.min(limits.maxDepth ?? 64, MAX_PLY - 10);
    this.killers.fill(0);
    for (let i = 0; i < this.history.length; i++) this.history[i]! >>= 3;

    const rootMoves = pos.legalMoves();
    const result: SearchInfo = {
      move: rootMoves[0] ?? 0,
      score: pos.checked || !rootMoves.length ? -MATE : 0,
      depth: 0,
      nodes: 0,
      pv: rootMoves.length ? [rootMoves[0]!] : [],
      timeMs: 0,
    };
    if (rootMoves.length <= 1) {
      if (rootMoves.length === 1) result.score = pos.evaluate();
      result.timeMs = now() - t0;
      return result;
    }

    const rng = mulberry32(limits.seed ?? 1);
    const noiseAmp = limits.rootNoise ?? 0;
    // Sample in generation order, before sorting captures ahead of quiet moves.
    const order = rootMoves.map((m) => ({
      m,
      n: noiseAmp ? Math.round((rng() * 2 - 1) * noiseAmp) : 0,
      k: this.scoreMove(m, 0, 0),
    }));
    order.sort((a, b) => b.k - a.k);

    for (let depth = 1; depth <= maxDepth; depth++) {
      let alpha = -INF;
      const beta = INF;
      let best = -INF;
      let bestIdx = -1;
      for (let i = 0; i < order.length; i++) {
        const { m } = order[i]!;
        // Root noise shifts the window around a normal alpha; mate scores
        // (and the first move, searched with an open window) stay exact.
        const n = Math.abs(alpha) < MATE_BOUND - 500 ? order[i]!.n : 0;
        pos.make(m);
        const noisy = (v: number) => (Math.abs(v) >= MATE_BOUND ? v : v + n);
        let s: number;
        if (i === 0)
          s = noisy(-this.negamax(depth - 1, -beta + n, -alpha + n, 1, true));
        else {
          s = noisy(
            -this.negamax(depth - 1, -alpha + n - 1, -alpha + n, 1, true)
          );
          if (s > alpha && !this.stopped)
            s = noisy(-this.negamax(depth - 1, -beta + n, -alpha + n, 1, true));
        }
        pos.unmake();
        if (this.stopped) break;
        if (s > best) {
          best = s;
          bestIdx = i;
          if (s > alpha) {
            alpha = s;
            this.updatePv(0, m);
          }
        }
      }
      if (bestIdx >= 0 && (!this.stopped || bestIdx > 0 || depth === 1)) {
        // A move found during an aborted iteration is still a proven lower
        // bound better than the previous best.
        const entry = order.splice(bestIdx, 1)[0]!;
        order.unshift(entry);
        result.move = entry.m;
        result.score = best;
        result.depth = this.stopped ? depth - 1 : depth;
        result.pv = Array.from(this.pvTable.subarray(0, this.pvLen[0]!));
      }
      if (this.stopped) break;
      result.nodes = this.nodes;
      result.timeMs = now() - t0;
      limits.onIteration?.({ ...result });
      // Proven mate: no need to look deeper.
      if (Math.abs(best) >= MATE_BOUND && depth > MATE - Math.abs(best) + 1)
        break;
      // Not enough time left for another iteration.
      if (limits.timeMs !== undefined && now() - t0 > limits.timeMs * 0.55)
        break;
    }
    result.nodes = this.nodes;
    result.timeMs = now() - t0;
    return result;
  }

  /**
   * Exact score of every root move at a fixed shallow depth (for the weak
   * levels that pick among several decent moves).
   */
  scoreRootMoves(pos: P, depth: number): { move: number; score: number }[] {
    this.pos = pos;
    this.nodes = 0;
    this.stopped = false;
    this.rootSide = pos.side;
    this.draw = 0;
    this.deadline = Infinity;
    this.maxNodes = Infinity;
    const out: { move: number; score: number }[] = [];
    for (const m of pos.legalMoves()) {
      pos.make(m);
      const s = -this.negamax(depth - 1, -INF, INF, 1, true);
      pos.unmake();
      out.push({ move: m, score: s });
    }
    return out;
  }

  // -------------------------------------------------------------- helpers

  private checkLimits() {
    if (this.nodes >= this.maxNodes || now() >= this.deadline)
      this.stopped = true;
  }

  protected drawValue(): number {
    return this.pos.side === this.rootSide ? this.draw : -this.draw;
  }

  /** Ordering key for a move in the current position (before making it). */
  private scoreMove(m: number, ttMove: number, ply: number): number {
    if (m === ttMove) return 1 << 30;
    const tactical = this.tacticalScore(this.pos, m);
    if (tactical) return tactical;
    if (m === this.killers[ply * 2]) return (1 << 27) + 2;
    if (m === this.killers[ply * 2 + 1]) return (1 << 27) + 1;
    return Math.min(this.history[m & this.historyMask]!, (1 << 27) - 1);
  }

  private ttStore(
    depth: number,
    flag: number,
    score: number,
    move: number,
    ply: number
  ) {
    const i = this.pos.keyLo & this.mask;
    if (
      this.ttKey[i] === this.pos.keyHi &&
      this.ttDepth[i]! > depth &&
      flag !== EXACT
    )
      return;
    if (score >= MATE_BOUND) score += ply;
    else if (score <= -MATE_BOUND) score -= ply;
    this.ttKey[i] = this.pos.keyHi;
    this.ttMove[i] = move;
    this.ttScore[i] = score;
    this.ttDepth[i] = depth;
    this.ttFlag[i] = flag;
  }

  private updatePv(ply: number, m: number) {
    const base = ply * MAX_PLY;
    this.pvTable[base + ply] = m;
    const len = this.pvLen[ply + 1]!;
    for (let j = ply + 1; j < len; j++)
      this.pvTable[base + j] = this.pvTable[(ply + 1) * MAX_PLY + j]!;
    this.pvLen[ply] = Math.max(len, ply + 1);
  }

  // -------------------------------------------------------------- negamax

  private negamax(
    depth: number,
    alpha: number,
    beta: number,
    ply: number,
    nullOk: boolean
  ): number {
    const pos = this.pos;
    this.pvLen[ply] = ply;

    const terminal = this.adjudicate(pos, false);
    if (terminal !== undefined) return terminal;
    // Mate distance pruning.
    if (-MATE + ply >= beta) return beta;
    if (MATE - ply - 1 <= alpha) return alpha;

    const inCheck = pos.checked;
    if (inCheck) depth++;
    if (depth <= 0) return this.qsearch(alpha, beta, ply);
    if (ply >= MAX_PLY - 2) return pos.evaluate();

    this.nodes++;
    if ((this.nodes & 1023) === 0) this.checkLimits();
    if (this.stopped) return 0;

    const pvNode = beta - alpha > 1;
    const origAlpha = alpha;
    const ti = pos.keyLo & this.mask;
    let ttMove = 0;
    if (this.ttKey[ti] === pos.keyHi && this.ttFlag[ti]) {
      ttMove = this.ttMove[ti]!;
      if (!pvNode && this.ttDepth[ti]! >= depth) {
        let s = this.ttScore[ti]!;
        if (s >= MATE_BOUND) s -= ply;
        else if (s <= -MATE_BOUND) s += ply;
        const f = this.ttFlag[ti];
        if (
          f === EXACT ||
          (f === LOWER && s >= beta) ||
          (f === UPPER && s <= alpha)
        )
          return s;
      }
    }

    let futile = false;
    if (!pvNode && !inCheck && Math.abs(beta) < MATE_BOUND) {
      const staticEval = pos.evaluate();
      // Reverse futility: far above beta at shallow depth.
      if (depth <= 3 && staticEval - 110 * depth >= beta) return staticEval;

      // Avoid null moves in bare endgames where zugzwang matters.
      if (nullOk && depth >= 3 && staticEval >= beta && this.canPass(pos)) {
        const r = depth >= 6 ? 3 : 2;
        pos.makeNull();
        const s = -this.negamax(
          depth - 1 - r,
          -beta,
          -beta + 1,
          ply + 1,
          false
        );
        pos.unmakeNull();
        if (this.stopped) return 0;
        if (s >= beta) return s >= MATE_BOUND ? beta : s;
      }
      futile = depth <= 2 && staticEval + 140 * depth <= alpha;
    }

    const base = ply * this.maxMoves;
    const n = pos.generate(this.moves, base, false);
    for (let i = 0; i < n; i++)
      this.order[base + i] = this.scoreMove(this.moves[base + i]!, ttMove, ply);

    let best = -INF;
    let bestMove = 0;
    let legal = 0;
    for (let i = 0; i < n; i++) {
      const m = pickMove(this.moves, this.order, base + i, base + n);
      const quiet = this.quiet(pos, m);
      if (!pos.make(m)) continue;
      legal++;
      const givesCheck = pos.checked;
      if (futile && quiet && !givesCheck && legal > 1) {
        pos.unmake();
        continue;
      }
      let s: number;
      if (legal === 1)
        s = -this.negamax(depth - 1, -beta, -alpha, ply + 1, true);
      else {
        let r = 0;
        if (
          depth >= 3 &&
          legal > 3 &&
          quiet &&
          !inCheck &&
          !givesCheck &&
          m !== this.killers[ply * 2] &&
          m !== this.killers[ply * 2 + 1]
        )
          r = legal > 12 && depth >= 5 && !pvNode ? 2 : 1;
        s = -this.negamax(depth - 1 - r, -alpha - 1, -alpha, ply + 1, true);
        if (s > alpha && r > 0 && !this.stopped)
          s = -this.negamax(depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (s > alpha && s < beta && !this.stopped)
          s = -this.negamax(depth - 1, -beta, -alpha, ply + 1, true);
      }
      pos.unmake();
      if (this.stopped) return 0;
      if (s > best) {
        best = s;
        bestMove = m;
        if (s > alpha) {
          alpha = s;
          this.updatePv(ply, m);
          if (s >= beta) {
            if (quiet) {
              if (this.killers[ply * 2] !== m) {
                this.killers[ply * 2 + 1] = this.killers[ply * 2]!;
                this.killers[ply * 2] = m;
              }
              this.history[m & this.historyMask]! += depth * depth;
            }
            break;
          }
        }
      }
    }
    if (legal === 0) return this.noMoves(inCheck, ply);
    if (best === -INF) best = alpha; // everything was futility-pruned
    this.ttStore(
      depth,
      best >= beta ? LOWER : best > origAlpha ? EXACT : UPPER,
      best,
      bestMove,
      ply
    );
    return best;
  }

  // -------------------------------------------------------------- quiescence

  private qsearch(alpha: number, beta: number, ply: number): number {
    const pos = this.pos;
    this.pvLen[ply] = ply;
    this.nodes++;
    if ((this.nodes & 1023) === 0) this.checkLimits();
    if (this.stopped) return 0;
    const inCheck = pos.checked;
    if (ply >= MAX_PLY - 2) return pos.evaluate();

    let best: number;
    let stand = 0;
    if (inCheck) {
      const terminal = this.adjudicate(pos, true);
      if (terminal !== undefined) return terminal;
      best = -MATE + ply;
    } else {
      stand = pos.evaluate();
      if (stand >= beta) return stand;
      if (stand > alpha) alpha = stand;
      best = stand;
    }

    const base = ply * this.maxMoves;
    const n = pos.generate(this.moves, base, !inCheck);
    for (let i = 0; i < n; i++)
      this.order[base + i] = this.scoreMove(this.moves[base + i]!, 0, ply);
    for (let i = 0; i < n; i++) {
      const m = pickMove(this.moves, this.order, base + i, base + n);
      // Delta pruning: even winning this piece can't lift us to alpha.
      if (!inCheck && stand + this.gain(pos, m) + 200 <= alpha) continue;
      if (!pos.make(m)) continue;
      const s = -this.qsearch(-beta, -alpha, ply + 1);
      pos.unmake();
      if (this.stopped) return 0;
      if (s > best) {
        best = s;
        if (s > alpha) {
          alpha = s;
          this.updatePv(ply, m);
          if (s >= beta) break;
        }
      }
    }
    return best;
  }
}
