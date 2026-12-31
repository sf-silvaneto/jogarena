// O computador da partida pensa aqui, fora do fio da tela.
import { pensar as escolher, type Nivel } from './regras/avesso.ts';
import type { Jogada, Posicao } from './regras/xadrez.ts';

export interface Pedido { id: number; posicao: Posicao; nivel: Nivel; semente: number; vistas: string[] }

export function pensar({ posicao, nivel, semente, vistas }: Omit<Pedido, 'id'>): Jogada | null {
  let a = semente >>> 0 || 1;
  const sorte = () => { a = (Math.imul(a, 48271) + 1) >>> 0; return a / 4294967296; };
  return escolher(posicao, nivel, sorte, new Set(vistas));
}
if (typeof document === 'undefined') self.addEventListener('message', e => { const { id, ...p } = (e as MessageEvent<Pedido>).data; self.postMessage({ id, jogada: pensar(p) }); });
