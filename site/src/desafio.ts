// Desafio do dia: a mesma semente para todo mundo, trocada à meia-noite de Brasília.
import { useSyncExternalStore } from 'react';
import { terras } from './terras';

/** A mesma conta existe em jogos/defenda-o-fogo/src/63-partida.js e em public/tema.js. Mude nos três. */
export function sementeDoDia(agora: number): number {
  return Math.floor((agora - 3 * 3_600_000) / 86_400_000);
}
export function terraDaSemente(semente: number) {
  return terras[semente % terras.length] ?? terras[0];
}

/** direto=1 pula a abertura do jogo: a pessoa já escolheu jogar. */
/** Nas corridas e no Resgate no Temporal, o dia vai no endereço; no Defenda o Fogo, é o mapa. */
export const linkDaProva = (jogo: { id: string; endereco: string }, dia: number | null) =>
  jogo.id === 'defenda-o-fogo' ? linkDoDesafio(dia) : `${jogo.endereco}#${dia === null ? '' : `dia=${dia}&`}direto=1`;
export const linkDoDesafio = (semente: number | null) => (semente === null ? '/jogar/defenda-o-fogo/#direto=1' : `/jogar/defenda-o-fogo/#semente=${semente}&direto=1`);
/** Uma só assinatura para a página inteira: um relógio e quatro ouvintes, por mais itens que a tela esteja mostrando. */
const ouvintes = new Set<() => void>();
let parar: (() => void) | null = null;
export function assinar(avisar: () => void) {
  ouvintes.add(avisar);
  if (!parar) {
    const todos = () => { for (const o of ouvintes) o(); };
    // pageshow cobre a volta do jogo pelo botão "voltar"; visibilitychange, a aba que virou o dia aberta.
    window.addEventListener('pageshow', todos);
    window.addEventListener('storage', todos);
    window.addEventListener('jogarena:guardado', todos);
    document.addEventListener('visibilitychange', todos);
    const relogio = setInterval(todos, 60_000); // a meia-noite pode chegar com a página à vista
    parar = () => {
      window.removeEventListener('pageshow', todos);
      window.removeEventListener('storage', todos);
      window.removeEventListener('jogarena:guardado', todos);
      document.removeEventListener('visibilitychange', todos);
      clearInterval(relogio);
    };
  }
  return () => {
    ouvintes.delete(avisar);
    if (!ouvintes.size) { parar?.(); parar = null; }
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
