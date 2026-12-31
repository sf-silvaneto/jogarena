import { PvsSearcher } from "../../engine/pvs.ts";
import { MATE } from "../../engine/search.ts";
import { type ChessEnginePosition, MAX_MOVES } from "./board.ts";
import { KING, PAWN, promoOf, specialOf, SPECIAL_EP, toOf } from "./constants.ts";
import { VALUE_MG } from "./eval.ts";

export {
  MATE,
  MATE_BOUND,
  type SearchInfo,
  type SearchLimits,
  mulberry32,
} from "../../engine/search.ts";

/** Plies without capture or pawn move before the game is drawn (fifty moves). */
const QUIET_LIMIT = 100;

export class Searcher extends PvsSearcher<ChessEnginePosition> {
  constructor(ttBits = 20) {
    super(ttBits, MAX_MOVES, 0x3fff, Int32Array);
  }

  protected adjudicate(pos: ChessEnginePosition, quiescence: boolean) {
    if (
      pos.repeated() ||
      (!quiescence &&
        (pos.quiet[pos.ply]! >= QUIET_LIMIT || pos.insufficientMaterial()))
    )
      return this.drawValue();
  }

  protected canPass(pos: ChessEnginePosition) {
    return pos.hasPieces(pos.side);
  }

  protected noMoves(inCheck: boolean, ply: number) {
    return inCheck ? -MATE + ply : this.drawValue();
  }

  protected quiet(pos: ChessEnginePosition, m: number) {
    return (
      pos.board[toOf(m)] === 0 && !promoOf(m) && specialOf(m) !== SPECIAL_EP
    );
  }

  protected gain(pos: ChessEnginePosition, m: number) {
    const victim = specialOf(m) === SPECIAL_EP ? PAWN : pos.board[toOf(m)]! & 7;
    const promo = promoOf(m);
    return VALUE_MG[victim]! + (promo ? VALUE_MG[promo]! - 90 : 0);
  }

  protected tacticalScore(pos: ChessEnginePosition, m: number) {
    const b = pos.board;
    const victim = specialOf(m) === SPECIAL_EP ? PAWN : b[toOf(m)]! & 7;
    const promo = promoOf(m);
    if (victim || promo) {
      // Under-promotions last of all.
      if (promo && promo !== 5) return -(1 << 20) + promo;
      const attacker = b[m & 127]! & 7;
      return (
        (1 << 28) +
        (VALUE_MG[victim]! + (promo ? VALUE_MG[promo]! : 0)) * 16 -
        (attacker === KING ? 0 : VALUE_MG[attacker]!)
      );
    }
    return 0;
  }
}
