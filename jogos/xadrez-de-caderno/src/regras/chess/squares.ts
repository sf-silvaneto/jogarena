/**
 * Chess coordinates: the project's `[x, y]` (x = file 0–7 = a–h, y = 0 is
 * White's back rank = rank 1) ↔ algebraic squares ("e4"), and the piece /
 * side letters of chess.js ↔ the project's (`"r"` = White, `"b"` = Black;
 * piece letters upper case).
 */
import type {
  ChessPieceType,
  PromotionPieceType,
  Side,
  Square,
} from "../board.ts";

export const FILES = "abcdefgh";

/** `[x, y]` → "e4". */
export const squareName = ([x, y]: Square): string => `${FILES[x]}${y + 1}`;

/** "e4" → `[x, y]`. */
export const squareOf = (name: string): Square => [
  name.charCodeAt(0) - 97,
  name.charCodeAt(1) - 49,
];

/** chess.js colour ("w" / "b") → side. */
export const sideOfColor = (color: "w" | "b"): Side =>
  color === "w" ? "r" : "b";

/** Side → chess.js colour. */
export const colorOfSide = (side: Side): "w" | "b" =>
  side === "r" ? "w" : "b";

/** chess.js piece symbol ("q") → piece type ("Q"). */
export const typeOfSymbol = (symbol: string): ChessPieceType =>
  symbol.toUpperCase() as ChessPieceType;

/** Promotion piece ("Q") → chess.js symbol ("q"). */
export const symbolOfPromotion = (type: PromotionPieceType): string =>
  type.toLowerCase();
