/**
 * Difficulty levels, options and results shared by every variant's engine
 * (one engine per variant, see engine/index.ts).
 */
import type { Move } from "../board.ts";

export type EngineLevel = "novice" | "normal" | "expert" | "master";

/** `label` / `blurb` are Chinese, for scripts (selfplay); pages use the `ai-game` dictionary. */
export interface EngineLevelConfig {
  label: string;
  blurb: string;
  /** Time budget per move (ms). */
  timeMs: number;
  maxDepth: number;
  /** ± centipawns of root noise (opening variety / weaker play). */
  noise: number;
  /** Apply the noise only during the first N plies of the game. */
  noisePlies: number;
}

export const ENGINE_LEVELS: Record<EngineLevel, EngineLevelConfig> = {
  novice: {
    label: "新手",
    blurb: "刚学会走棋，常常看漏",
    timeMs: 300,
    maxDepth: 2,
    noise: 0,
    noisePlies: 0,
  },
  normal: {
    label: "普通",
    blurb: "想四步，偶尔犯迷糊",
    timeMs: 500,
    maxDepth: 4,
    noise: 14,
    noisePlies: 999,
  },
  expert: {
    label: "高手",
    blurb: "深思两秒，招招算计",
    timeMs: 2000,
    maxDepth: 64,
    noise: 8,
    noisePlies: 12,
  },
  master: {
    label: "大师",
    blurb: "每步想五秒，小心了",
    timeMs: 5000,
    maxDepth: 64,
    noise: 4,
    noisePlies: 8,
  },
};

export const ENGINE_LEVEL_ORDER: readonly EngineLevel[] = [
  "novice",
  "normal",
  "expert",
  "master",
];

export interface EngineSearchOptions {
  level?: EngineLevel;
  /** Override the level's time budget. */
  timeMs?: number;
  /** Override the level's depth limit. */
  depth?: number;
  /** Node limit (deterministic searches for tests). */
  nodes?: number;
  /** Seed for random choices (default: random). */
  seed?: number;
  /** Override the root noise. */
  noise?: number;
  /** Use the small opening book (default: on, except for 新手). */
  book?: boolean;
}

export interface EngineSearchResult {
  /** null when the side to move has no legal move (it has lost). */
  move: Move | null;
  /** Centipawns from the side to move's view; ±(ENGINE_MATE - n) = mate in n plies. */
  score: number;
  depth: number;
  nodes: number;
  pv: Move[];
  timeMs: number;
  /** Mate distance in moves (positive = we mate), if the score is a mate. */
  mateIn: number | null;
  /** The move came from the opening book. */
  book: boolean;
}
