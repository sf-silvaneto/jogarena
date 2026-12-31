import type { Move } from "../board.ts";
import {
  ENGINE_LEVELS,
  type EngineSearchOptions,
  type EngineSearchResult,
} from "./levels.ts";
import {
  MATE,
  MATE_BOUND,
  mulberry32,
  type SearchInfo,
  type SearchLimits,
} from "./search.ts";

interface Searcher<P> {
  nodes: number;
  search(pos: P, limits: SearchLimits): SearchInfo;
  scoreRootMoves(pos: P, depth: number): { move: number; score: number }[];
}

const novice = {
  shallowChance: 0.6,
  mateChance: 0.8,
  margin: 160,
  temperature: 55,
};

/** Each variant retains its own opening book, searcher and transposition table. */
export function createBestMove<
  P extends { ply: number; clone(): P },
  S extends Searcher<P>,
>(
  Search: new () => S,
  bookMove: (pos: P, rng: () => number) => number | null,
  toRulesMove: (code: number) => Move,
  tuning = novice
) {
  let shared: S | undefined;

  function finish(info: SearchInfo, book = false): EngineSearchResult {
    const mateIn =
      Math.abs(info.score) >= MATE_BOUND
        ? Math.sign(info.score) * Math.ceil((MATE - Math.abs(info.score)) / 2)
        : null;
    return {
      move: info.move ? toRulesMove(info.move) : null,
      score: info.score,
      depth: info.depth,
      nodes: info.nodes,
      pv: info.pv.map(toRulesMove),
      timeMs: Math.round(info.timeMs),
      mateIn,
      book,
    };
  }

  /** Pick a move without changing `position`. Fixed depth/nodes and seed are deterministic. */
  return function searchBestMove(
    position: P,
    options: EngineSearchOptions = {},
    searcher?: S
  ): EngineSearchResult {
    const level = ENGINE_LEVELS[options.level ?? "normal"];
    const seed = options.seed ?? Math.floor(Math.random() * 2 ** 31);
    // Book lookup only reads the position. Don't clone history or allocate
    // a multi-megabyte transposition table until we actually need to search.
    if (options.book ?? options.level !== "novice") {
      const move = bookMove(position, mulberry32(seed));
      if (move)
        return finish(
          { move, score: 0, depth: 0, nodes: 0, pv: [move], timeMs: 0 },
          true
        );
    }
    const engine = searcher ?? (shared ??= new Search());
    const pos = position.clone();
    if (options.level === "novice" && options.timeMs === undefined)
      return finish(noviceMove(pos, engine, tuning, seed, options.depth));
    const deterministic =
      options.nodes !== undefined || options.depth !== undefined;
    const noise =
      options.noise ?? (pos.ply < level.noisePlies ? level.noise : 0);
    return finish(
      engine.search(pos, {
        timeMs: options.timeMs ?? (deterministic ? undefined : level.timeMs),
        maxDepth: options.depth ?? level.maxDepth,
        maxNodes: options.nodes,
        seed,
        rootNoise: noise,
        // Mildly avoid draws: an even repetition counts as slightly bad.
        drawScore: -15,
      })
    );
  };
}

/** Score 1–2 plies deep with captures resolved, then sample reasonable moves. */
function noviceMove<P>(
  pos: P,
  searcher: Searcher<P>,
  tuning: typeof novice,
  seed: number,
  depthOverride?: number
): SearchInfo {
  const rng = mulberry32(seed);
  const t0 = Date.now();
  const depth = depthOverride ?? (rng() < tuning.shallowChance ? 1 : 2);
  const scored = searcher.scoreRootMoves(pos, depth);
  if (!scored.length)
    return { move: 0, score: -MATE, depth: 0, nodes: 0, pv: [], timeMs: 0 };
  scored.sort((a, b) => b.score - a.score);
  const top = scored[0]!;
  let pick = top;
  if (!(top.score >= MATE_BOUND && rng() < tuning.mateChance)) {
    const weights: number[] = [];
    let total = 0;
    for (const { score } of scored) {
      if (score < top.score - tuning.margin) break;
      const weight =
        Math.exp((score - top.score) / tuning.temperature) * (0.5 + rng());
      weights.push(weight);
      total += weight;
    }
    let r = rng() * total;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i]!;
      if (r <= 0) {
        pick = scored[i]!;
        break;
      }
    }
  }
  return {
    move: pick.move,
    score: pick.score,
    depth,
    nodes: searcher.nodes,
    pv: [pick.move],
    timeMs: Date.now() - t0,
  };
}
