// Desafio do dia: a mesma semente para todo mundo, trocada à meia-noite de Brasília.
import { useSyncExternalStore } from 'react';
import { terras } from './terras';

/** A mesma conta existe em jogos/brasa/src/63-partida.js. Mude nos dois. */
export function sementeDoDia(agora: number): number {
  return Math.floor((agora - 3 * 3_600_000) / 86_400_000);
}
export function terraDaSemente(semente: number) {
  return terras[semente % terras.length] ?? terras[0];
}

function assinar(avisar: () => void) {
  // pageshow cobre a volta do jogo pelo botão "voltar"; visibilitychange, a aba que virou o dia aberta.
  window.addEventListener('pageshow', avisar);
  window.addEventListener('storage', avisar);
  document.addEventListener('visibilitychange', avisar);
  const relogio = setInterval(avisar, 60_000); // a meia-noite pode chegar com a página à vista
  return () => {
    window.removeEventListener('pageshow', avisar);
    window.removeEventListener('storage', avisar);
    document.removeEventListener('visibilitychange', avisar);
    clearInterval(relogio);
  };
}
function ler(chave: string): string {
  try {
    return localStorage.getItem(chave) ?? '';
  } catch {
    return '';
  }
}
/** Texto guardado neste aparelho; vazio na página gerada e quando não há nada salvo. */
export function useGuardado(chave: string): string {
  return useSyncExternalStore(assinar, () => ler(chave), () => '');
}
/** Nulo na página gerada, porque o dia só é conhecido no navegador. */
export function useSementeDoDia(): number | null {
  return useSyncExternalStore(assinar, () => sementeDoDia(Date.now()), () => null);
}
