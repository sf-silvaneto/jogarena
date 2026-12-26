// Que aparelho a pessoa está usando. A mesma regra, em CSS, fica em .so-computador e .so-toque, em site.css.
import { useSyncExternalStore } from 'react';

const SO_TOQUE = '(hover:none) and (pointer:coarse)';
function assinar(avisar: () => void) {
  const consulta = matchMedia(SO_TOQUE);
  consulta.addEventListener?.('change', avisar);
  return () => consulta.removeEventListener?.('change', avisar);
}
/** Verdadeiro no celular e no tablet, onde os jogos só de computador não abrem. Falso na página gerada. */
export function useSoToque(): boolean {
  return useSyncExternalStore(assinar, () => matchMedia(SO_TOQUE).matches, () => false);
}
