// Teclado, toque e controle viram o mesmo leme: forca do motor e lado.
import type { Helm } from './nucleo/simulation/vessel.ts';
import { clamp } from './nucleo/simulation/math.ts';

const TECLAS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

export function criarComandos(jogando: () => boolean) {
  const teclas = new Set<string>(), volante = document.getElementById('volante')!, re = document.getElementById('re')!;
  let lado = 0, dedo = -1, tras = false, tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0;
  const pintar = () => { volante.querySelectorAll<HTMLElement>('b').forEach(b => b.classList.toggle('aceso', Number(b.dataset.lado) === lado)); re.classList.toggle('aceso', tras); };
  const soltar = () => { teclas.clear(); lado = 0; dedo = -1; tras = false; pintar(); };
  addEventListener('keydown', e => { if (TECLAS.has(e.code)) tocou = false; if (!jogando() || !TECLAS.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); teclas.add(e.code); });
  addEventListener('keyup', e => { teclas.delete(e.code); });
  addEventListener('blur', soltar);
  const virar = (e: PointerEvent) => { const r = volante.getBoundingClientRect(); lado = e.clientX < r.left + r.width / 2 ? -1 : 1; pintar(); };
  volante.addEventListener('pointerdown', e => { e.preventDefault(); if (dedo >= 0) return; dedo = e.pointerId; volante.setPointerCapture(dedo); virar(e); });
  volante.addEventListener('pointermove', e => { if (e.pointerId === dedo) virar(e); });
  re.addEventListener('pointerdown', e => { e.preventDefault(); re.setPointerCapture(e.pointerId); tras = true; pintar(); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    volante.addEventListener(ev, e => { if (e.pointerId === dedo) { dedo = -1; lado = 0; pintar(); } });
    re.addEventListener(ev, () => { tras = false; pintar(); });
  }
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    leme(): Helm {
      const p = controle(), tem = (...k: string[]) => k.some(q => teclas.has(q)), eixo = p?.axes[0] ?? 0, b = (i: number) => !!p?.buttons[i]?.pressed;
      const frente = Math.max(p?.buttons[7]?.value ?? 0, b(0) ? 1 : 0), atras = p?.buttons[6]?.value ?? 0;
      if (p && (Math.abs(eixo) > .3 || frente > .1)) tocou = false;
      const direita = tem('KeyD', 'ArrowRight') || b(15), esquerda = tem('KeyA', 'ArrowLeft') || b(14);
      return {
        turn: direita || esquerda ? Number(direita) - Number(esquerda) : lado || Math.sign(eixo) * clamp((Math.abs(eixo) - .12) / .88, 0, 1),
        thrust: tem('KeyS', 'ArrowDown', 'Space') || tras ? -1 : atras > .05 ? -atras : tem('KeyW', 'ArrowUp') ? 1 : frente > .05 ? frente : tocou ? 1 : 0, // no toque, o barco anda sozinho
      };
    },
    botoes(dt: number): Botoes {
      const p = controle(), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
      const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); let passo: -1 | 0 | 1 = 0;
      repete -= dt; if (Math.abs(y) < .5) repete = 0; else if (repete <= 0) { passo = y > 0 ? 1 : -1; repete = .28; }
      const r = { passo, confirma: novo(0), fecha: novo(1), pausa: novo(9), lado: Number(novo(15)) - Number(novo(14)) };
      // Quem aperta o controle no celular leva o barco pelo controle: ele nao anda sozinho.
      if (p && (b.some(Boolean) || p.axes.some(a => Math.abs(a) > .3))) tocou = false;
      antes = b; return r;
    },
  };
}
