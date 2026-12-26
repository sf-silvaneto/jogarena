// Tema escuro, o dos menus dos jogos, até a pessoa escolher o claro; public/tema.js aplica na abertura.
import { useSyncExternalStore } from 'react';

export type Tema = 'claro' | 'escuro';
const CHAVE = 'jogarena.tema';
const FUNDO: Record<Tema, string> = { claro: '#ffc933', escuro: '#1c0b28' };
const ouvintes = new Set<() => void>();

function salvo(): Tema | null {
  try {
    const t = localStorage.getItem(CHAVE);
    return t === 'claro' || t === 'escuro' ? t : null;
  } catch {
    return null;
  }
}
function aplicar(tema: Tema) {
  document.documentElement.dataset.tema = tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FUNDO[tema]);
  ouvintes.forEach(avisar => avisar());
}
export function escolherTema(tema: Tema) {
  try {
    localStorage.setItem(CHAVE, tema);
  } catch {
    // Navegação privada pode bloquear: a escolha vale só nesta página.
  }
  aplicar(tema);
}
function assinar(avisar: () => void) {
  const seguir = () => aplicar(salvo() ?? 'escuro');
  const outraAba = (e: StorageEvent) => { if (e.key === CHAVE) seguir(); };
  ouvintes.add(avisar);
  window.addEventListener('pageshow', seguir); // volta pelo botão do navegador, sem recarregar
  window.addEventListener('storage', outraAba);
  return () => {
    ouvintes.delete(avisar);
    window.removeEventListener('pageshow', seguir);
    window.removeEventListener('storage', outraAba);
  };
}
export function useTema(): Tema {
  return useSyncExternalStore<Tema>(assinar, () => (document.documentElement.dataset.tema === 'claro' ? 'claro' : 'escuro'), () => 'escuro');
}
