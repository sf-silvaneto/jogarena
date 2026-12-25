// O que a página mostra das cartas e das preferências. As regras ficam em jogos/album.ts.
import { useEffect, useMemo, useState } from 'react';
import { abrirGuardado, type Guardado } from '../../jogos/album';
import { ler, useGuardado } from './desafio';

export function useAlbum(): Guardado {
  const texto = useGuardado('jogarena.album');
  return useMemo(() => abrirGuardado(texto), [texto]);
}
const FAVORITOS = 'jogarena.favoritos';
const separar = (texto: string) => texto.split(',').filter(Boolean);
export function useFavoritos(): string[] {
  return separar(useGuardado(FAVORITOS));
}
/** Os favoritos de quando a página abriu. A ordem do álbum segue estes, para o jogo não fugir da tela ao tocar no coração. */
export function useFavoritosDaChegada(): string[] {
  const [chegada, setChegada] = useState<string[]>([]);
  useEffect(() => setChegada(separar(ler(FAVORITOS))), []);
  return chegada;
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
