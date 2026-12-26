// Desafio do dia: a mesma semente para todo mundo, trocada à meia-noite de Brasília.
import { useSyncExternalStore } from 'react';
import { terras } from './terras';

/** A mesma conta existe em jogos/brasa/src/63-partida.js e em public/tema.js. Mude nos três. */
export function sementeDoDia(agora: number): number {
  return Math.floor((agora - 3 * 3_600_000) / 86_400_000);
}
export function terraDaSemente(semente: number) {
  return terras[semente % terras.length] ?? terras[0];
}

/** direto=1 pula a abertura do jogo: a pessoa já escolheu jogar. */
/** Nas corridas e no Mar Bravo, o dia vai no endereço; no Brasa, é o mapa. */
export const linkDaProva = (jogo: { id: string; endereco: string }, dia: number | null) =>
  jogo.id === 'brasa' ? linkDoDesafio(dia) : `${jogo.endereco}#${dia === null ? '' : `dia=${dia}&`}direto=1`;
export const linkDoDesafio = (semente: number | null) => (semente === null ? '/jogar/brasa/#direto=1' : `/jogar/brasa/#semente=${semente}&direto=1`);
/** O mesmo texto existe em linkDoConvite, em jogos/brasa/src/63-partida.js. Mude nos dois. */
export function linkDoConvite(semente: number, onda: number): string {
  const texto = `Cheguei à onda ${onda} no jogo Defenda o Fogo. Duvido você passar! https://jogarena.pages.dev/jogar/brasa/#semente=${semente}&meta=${onda}`;
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

export function assinar(avisar: () => void) {
  // pageshow cobre a volta do jogo pelo botão "voltar"; visibilitychange, a aba que virou o dia aberta.
  window.addEventListener('pageshow', avisar);
  window.addEventListener('storage', avisar);
  window.addEventListener('jogarena:guardado', avisar);
  document.addEventListener('visibilitychange', avisar);
  const relogio = setInterval(avisar, 60_000); // a meia-noite pode chegar com a página à vista
  return () => {
    window.removeEventListener('pageshow', avisar);
    window.removeEventListener('storage', avisar);
    window.removeEventListener('jogarena:guardado', avisar);
    document.removeEventListener('visibilitychange', avisar);
    clearInterval(relogio);
  };
}
export function ler(chave: string): string {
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
/** Apaga deste aparelho e avisa a página, porque o evento storage só chega às outras abas. */
export function esquecer(...chaves: string[]): void {
  try {
    for (const c of chaves) localStorage.removeItem(c);
  } catch {
    // sem acesso ao que está guardado, não há o que apagar
  }
  window.dispatchEvent(new Event('jogarena:guardado'));
}
/** Nulo na página gerada, porque o dia só é conhecido no navegador. */
export function useSementeDoDia(): number | null {
  return useSyncExternalStore(assinar, () => sementeDoDia(Date.now()), () => null);
}
