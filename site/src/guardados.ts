// O que a página mostra das cartas e das preferências. As regras ficam em jogos/album.ts.
import { useMemo } from 'react';
import { abrirGuardado, type Guardado } from '../../jogos/album';
import { useGuardado } from './desafio';

export function useAlbum(): Guardado {
  const texto = useGuardado('jogarena.album');
  return useMemo(() => abrirGuardado(texto), [texto]);
}
const FAVORITOS = 'jogarena.favoritos';
export function useFavoritos(): string[] {
  return useGuardado(FAVORITOS).split(',').filter(Boolean);
}
export function alternarFavorito(atuais: string[], id: string): void {
  try {
    localStorage.setItem(FAVORITOS, (atuais.includes(id) ? atuais.filter(f => f !== id) : [...atuais, id]).join(','));
    localStorage.setItem('jogarena.favoritos-em', String(Math.floor(Date.now() / 1000)));
  } catch {
    // aba anônima: não há onde guardar
  }
  window.dispatchEvent(new Event('jogarena:guardado'));
}
