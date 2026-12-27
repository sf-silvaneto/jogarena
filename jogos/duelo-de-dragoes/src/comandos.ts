// Teclado, mouse, toque e controle no voo sao do original (batalha/client/js/input.js). Aqui ficam os botoes das telas.
import { Input } from './batalha/client/js/input.js';
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

export function criarComandos(tela: HTMLCanvasElement) {
  const mesa: any = new Input(tela); let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0;
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true); addEventListener('keydown', () => { tocou = false; });
  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    mesa,
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar() { mesa.keys.clear(); mesa.pressed.clear(); Object.assign(mesa.mouse, { dx: 0, dy: 0, left: false, right: false, middle: false }); mesa.releaseTouch?.(); },
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    botoes(dt: number): Botoes {
      const p = controle(), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
      const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); let passo: -1 | 0 | 1 = 0;
      repete -= dt; if (Math.abs(y) < .5) repete = 0; else if (repete <= 0) { passo = y > 0 ? 1 : -1; repete = .28; }
      const r = { passo, confirma: novo(0), fecha: novo(1), pausa: novo(9), lado: Number(novo(15)) - Number(novo(14)) };
      if (p && (b.some(Boolean) || p.axes.some(a => Math.abs(a) > .3))) tocou = false;
      antes = b; return r;
    },
  };
}
