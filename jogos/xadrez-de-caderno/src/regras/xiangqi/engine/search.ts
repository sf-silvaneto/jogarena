import { PvsSearcher } from "../../engine/pvs.ts";
import { MATE, PERPETUAL } from "../../engine/search.ts";
import { type EnginePosition, MAX_MOVES } from "./board.ts";
import { KING } from "./constants.ts";
import { VALUE_MG } from "./eval.ts";

export {
  MATE,
  MATE_BOUND,
  PERPETUAL,
  type SearchInfo,
  type SearchLimits,
  mulberry32,
} from "../../engine/search.ts";

/** Plies without capture before the game is drawn (game.ts). */
const QUIET_LIMIT = 120;

export class Searcher extends PvsSearcher<EnginePosition> {
  constructor(ttBits = 20) {
    super(ttBits, MAX_MOVES, 0xffff, Uint16Array);
  }

  protected adjudicate(pos: EnginePosition, quiescence: boolean) {
    const rep = pos.repetition();
    if (rep)
      return rep === 1 ? this.drawValue() : rep === 2 ? PERPETUAL : -PERPETUAL;
    if (!quiescence && pos.quiet[pos.ply]! >= QUIET_LIMIT)
      return this.drawValue();
  }

  protected canPass(pos: EnginePosition) {
    return pos.hasAttackers(pos.side);
  }

  protected noMoves(_inCheck: boolean, ply: number) {
    // No legal move loses in xiangqi, even in stalemate.
    return -MATE + ply;
  }

  protected quiet(pos: EnginePosition, m: number) {
    return pos.board[m >> 8] === 0;
  }

  protected gain(pos: EnginePosition, m: number) {
    return VALUE_MG[pos.board[m >> 8]! & 7]!;
  }

  protected tacticalScore(pos: EnginePosition, m: number) {
    const b = pos.board;
    const victim = b[m >> 8]!;
    if (victim) {
      const attacker = b[m & 255]! & 7;
      return (
        (1 << 28) +
        VALUE_MG[victim & 7]! * 16 -
        (attacker === KING ? 0 : VALUE_MG[attacker]!)
      );
    }
    return 0;
  }
}
