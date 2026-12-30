// Passar os jogos arrastando a arte, na página inicial. Tocar em uma miniatura continua valendo.
import { useEffect, useRef, type RefObject } from 'react';

/** Menos que isto é um clique com a mão tremida. */
const FOLGA = 6;
/** Quanto a arte grande precisa ser arrastada para trocar de jogo. */
const PASSO = 50;

/** Ouve um arrasto e engole o clique que o navegador manda quando ele termina. */
function ouvir(e: HTMLElement, { serve, soltar }: { serve: (p: PointerEvent) => boolean; soltar: (dx: number, dy: number) => void }) {
  let dedo = -1, x = 0, y = 0, arrastou = false;
  const fim = new AbortController(), em = { signal: fim.signal };
  e.addEventListener('pointerdown', p => {
    arrastou = false;
    // O segundo dedo é zoom, não arrasto.
    if (dedo !== -1 || !serve(p)) { dedo = -1; return; }
    dedo = p.pointerId; x = p.clientX; y = p.clientY;
  }, em);
  e.addEventListener('pointermove', p => {
    if (p.pointerId !== dedo) return;
    const dx = p.clientX - x;
    if (!arrastou) {
      if (Math.abs(dx) < FOLGA || Math.abs(dx) < Math.abs(p.clientY - y)) return;
      arrastou = true; e.dataset.arrasta = '';
      // Segue o arrasto mesmo quando ele sai do elemento.
      e.setPointerCapture(dedo);
    }
  }, em);
  const largar = (p: PointerEvent, valeu: boolean) => {
    if (p.pointerId !== dedo) return;
    dedo = -1; delete e.dataset.arrasta;
    if (arrastou && valeu) soltar(p.clientX - x, p.clientY - y);
    // O clique do arrasto vem junto com o soltar; com o dedo, nem vem. Um Enter depois disto precisa valer.
    setTimeout(() => { arrastou = false; });
  };
  e.addEventListener('pointerup', p => largar(p, true), em);
  e.addEventListener('pointercancel', p => largar(p, false), em);
  // Apertou e saiu antes de virar arrasto: solta fora daqui não chega.
  e.addEventListener('pointerleave', p => { if (!arrastou && p.pointerId === dedo) dedo = -1; }, em);
  e.addEventListener('click', c => { if (arrastou) { arrastou = false; c.preventDefault(); c.stopPropagation(); } }, { ...em, capture: true });
  // Sem isto, o navegador arrasta a imagem ou o link no lugar.
  e.addEventListener('dragstart', d => d.preventDefault(), em);
  return () => fim.abort();
}

/** Arrastar para o lado chama `passar`: 1 vai ao próximo e -1 volta. Vale com o dedo e com o mouse. */
export function useArrastarParaPassar(onde: RefObject<HTMLElement | null>, passar: (lado: 1 | -1) => void) {
  const agora = useRef(passar); agora.current = passar;
  useEffect(() => {
    const e = onde.current; if (!e) return;
    return ouvir(e, {
      // A fila de miniaturas corre de lado sozinha: ali, arrastar não troca de jogo.
      serve: p => p.isPrimary && p.button === 0 && !(p.target as Element).closest('[data-rola]'),
      soltar: (dx, dy) => { if (Math.abs(dx) >= PASSO && Math.abs(dx) > Math.abs(dy) * 1.5) agora.current(dx < 0 ? 1 : -1); },
    });
  }, []);
}
