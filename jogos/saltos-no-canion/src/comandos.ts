// Teclado, mouse, toque e controle na descida sao do original (descida/input.js). Aqui ficam os botoes das telas e o que chega ate a partida.
import { createInput } from './descida/input.js';
import type { Comando } from './partida.ts';

export type Acao = 'camera' | 'retry';
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

export function criarComandos(jogando: () => boolean, fazer: (a: Acao) => void) {
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0;
  const ajustes = { assist: .9, invert: false, grounded: true };
  const mesa: any = createInput({ action: (a: string) => { if (jogando() && (a === 'camera' || a === 'retry')) fazer(a); }, unlock() {}, settings: ajustes });
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true); addEventListener('keydown', () => { tocou = false; });
  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar() { mesa.clear(); mesa.poll('pausa'); },
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    /** Uma vez por quadro, durante a descida. */
    ler(noChao: boolean): Comando { mesa.poll('ride'); return mesa.read({ ...ajustes, grounded: noChao }); },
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
