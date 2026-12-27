// O que a página mostra das cartas e das preferências. As regras ficam em jogos/comum/album.ts.
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { abrirGuardado, type Guardado } from '../../jogos/comum/album';
import { ler, useGuardado } from './desafio';

export function useAlbum(): Guardado {
  const texto = useGuardado('jogarena.album');
  return useMemo(() => abrirGuardado(texto), [texto]);
}
let guarda: boolean | undefined;
function guardaAlgo(): boolean {
  if (guarda === undefined) try { localStorage.setItem('jogarena.prova', '1'); guarda = localStorage.getItem('jogarena.prova') === '1'; localStorage.removeItem('jogarena.prova'); } catch { guarda = false; }
  return guarda;
}
/** Verdadeiro quando o navegador bloqueia o que o site guarda. */
export const useSemMemoria = () => useSyncExternalStore(() => () => {}, () => !guardaAlgo(), () => false);
const FAVORITOS = 'jogarena.favoritos';
const separar = (texto: string) => texto.split(',').filter(Boolean);
export function useFavoritos(): string[] {
  return separar(useGuardado(FAVORITOS));
}
/** Os favoritos de quando a página abriu. O jogo em destaque sai destes, para o palco não trocar ao tocar no coração. */
export function useFavoritosDaChegada(): string[] {
  const [chegada, setChegada] = useState<string[]>([]);
  useEffect(() => setChegada(separar(ler(FAVORITOS))), []);
  return chegada;
}
export const alternarFavorito = (atuais: string[], id: string) => guardarFavoritos(atuais.includes(id) ? atuais.filter(f => f !== id) : [...atuais, id]);
/** Falso quando o navegador não deixa guardar. */
export function guardarFavoritos(lista: string[]): boolean {
  let guardou = true;
  try {
    localStorage.setItem(FAVORITOS, lista.join(','));
    localStorage.setItem('jogarena.favoritos-em', String(Math.floor(Date.now() / 1000)));
  } catch {
    guardou = false; // aba anônima: não há onde guardar
  }
  window.dispatchEvent(new Event('jogarena:guardado'));
  return guardou;
}
