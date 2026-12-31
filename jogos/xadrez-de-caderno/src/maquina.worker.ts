// O computador pensa aqui, para a tela não travar. Os motores são os do original (regras/*/engine).
import type { Move } from './regras/board.ts';
import { chessEngineSearch } from './regras/chess/engine/index.ts';
import type { EngineLevel } from './regras/engine/levels.ts';
import { EnginePosition, searchBestMove } from './regras/xiangqi/engine/index.ts';
import type { Variant } from './regras/variant.ts';

export interface Pedido { id: number; variante: Variant; jogadas: Move[]; nivel: EngineLevel; semente: number; tempo?: number }
export function pensar(p: Omit<Pedido, 'id'>): Move | null {
  const opcoes = { level: p.nivel, seed: p.semente, ...(p.tempo ? { timeMs: p.tempo } : {}) };
  return (p.variante === 'chess' ? chessEngineSearch(p.jogadas, opcoes) : searchBestMove(EnginePosition.fromMoves(p.jogadas), opcoes)).move;
}
if (typeof document === 'undefined') self.onmessage = (e: MessageEvent<Pedido>) => self.postMessage({ id: e.data.id, jogada: pensar(e.data) });
