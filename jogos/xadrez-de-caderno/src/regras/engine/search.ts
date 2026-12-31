/** Search scores, limits and seeded randomness common to all three engines. */
export const MATE = 10000;
/** Scores beyond this are mates (MATE - plies to mate). */
export const MATE_BOUND = MATE - 256;
/** Winning / losing by perpetual check (not a mate, not ply-adjusted). */
export const PERPETUAL = 8000;

export interface SearchLimits {
  /** Time budget in ms (default: unlimited when maxDepth/maxNodes is set). */
  timeMs?: number;
  maxDepth?: number;
  maxNodes?: number;
  /** Seed for the root noise / random choices. */
  seed?: number;
  /** Random noise (± centipawns) added to each root move's score. */
  rootNoise?: number;
  /** Draw score from the root side's view (negative = avoid draws). */
  drawScore?: number;
  onIteration?: (info: SearchInfo) => void;
}

export interface SearchInfo {
  /** Best move code (0 when there is no legal move). */
  move: number;
  score: number;
  depth: number;
  nodes: number;
  pv: number[];
  timeMs: number;
}

export const now: () => number =
  typeof performance !== "undefined" && performance.now
    ? () => performance.now()
    : () => Date.now();

export { mulberry32 } from "./random.ts";

/** Swap the best remaining move into slot i. Strict comparison preserves tie order. */
export function pickMove(
  moves: Int32Array,
  order: Int32Array,
  i: number,
  end: number
): number {
  let bestIdx = i;
  let bestOrd = order[i]!;
  for (let j = i + 1; j < end; j++) {
    if (order[j]! > bestOrd) {
      bestOrd = order[j]!;
      bestIdx = j;
    }
  }
  if (bestIdx !== i) {
    const tmpM = moves[i]!;
    moves[i] = moves[bestIdx]!;
    moves[bestIdx] = tmpM;
    order[bestIdx] = order[i]!;
    order[i] = bestOrd;
  }

  return moves[i]!;
}
