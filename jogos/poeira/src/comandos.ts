// Teclado, toque e controle viram o mesmo Input do motor fisico.
import type { Input } from './nucleo/driving.ts';
import { clamp } from './nucleo/map.ts';

const TECLAS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; pista: boolean; lado: number }

export function criarComandos(correndo: () => boolean) {
  const teclas = new Set<string>(), acoes = new Set<string>();
  let lado = 0, dedo = -1, tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0;
  const volante = document.getElementById('volante')!, soltar = () => { teclas.clear(); acoes.clear(); lado = 0; dedo = -1; pintar(); };
  function pintar() {
    volante.querySelectorAll<HTMLElement>('b').forEach(b => b.classList.toggle('aceso', Number(b.dataset.lado) === lado));
    document.querySelectorAll<HTMLElement>('.pedais button').forEach(b => b.classList.toggle('aceso', acoes.has(b.dataset.acao!)));
  }
  addEventListener('keydown', e => { if (!correndo() || !TECLAS.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); teclas.add(e.code); });
  addEventListener('keyup', e => { teclas.delete(e.code); });
  addEventListener('blur', soltar);
  // O volante e uma area so: da para escorregar o dedo de um lado para o outro.
  const virar = (e: PointerEvent) => { const r = volante.getBoundingClientRect(); lado = e.clientX < r.left + r.width / 2 ? -1 : 1; pintar(); };
  volante.addEventListener('pointerdown', e => { e.preventDefault(); if (dedo >= 0) return; dedo = e.pointerId; volante.setPointerCapture(dedo); virar(e); });
  volante.addEventListener('pointermove', e => { if (e.pointerId === dedo) virar(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) volante.addEventListener(ev, e => { if (e.pointerId === dedo) { dedo = -1; lado = 0; pintar(); } });
  document.querySelectorAll<HTMLElement>('.pedais button').forEach(b => {
    const a = b.dataset.acao!;
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); acoes.add(a); pintar(); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(ev, () => { acoes.delete(a); pintar(); });
  });
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  addEventListener('keydown', e => { if (TECLAS.has(e.code)) tocou = false; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    entrada(): Input {
      const p = controle(), tem = (...k: string[]) => k.some(q => teclas.has(q)), eixo = p?.axes[0] ?? 0;
      const direita = tem('KeyD', 'ArrowRight') || !!p?.buttons[15]?.pressed, esquerda = tem('KeyA', 'ArrowLeft') || !!p?.buttons[14]?.pressed;
      const gatilho = p?.buttons[7]?.value ?? 0, freio = p?.buttons[6]?.value ?? 0;
      if (p && (Math.abs(eixo) > .3 || gatilho > .1)) tocou = false;
      const pisa = tem('KeyS', 'ArrowDown') || acoes.has('freio') ? 1 : freio > .03 ? freio : 0;
      return {
        steer: direita || esquerda ? Number(direita) - Number(esquerda) : lado || Math.sign(eixo) * clamp((Math.abs(eixo) - .1) / .9, 0, 1),
        throttle: tem('KeyW', 'ArrowUp') ? 1 : gatilho > .03 ? gatilho : tocou && !pisa ? 1 : 0, // no toque, acelera sozinho
        brake: pisa, handbrake: tem('Space') || acoes.has('mao') || !!p?.buttons[0]?.pressed, nitro: tem('ShiftLeft', 'ShiftRight') || acoes.has('nitro') || !!p?.buttons[5]?.pressed,
      };
    },
    /** Botoes do controle apertados agora, para as telas e a pausa. */
    botoes(dt: number): Botoes {
      const p = controle(), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
      const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); let passo: -1 | 0 | 1 = 0;
      repete -= dt; if (Math.abs(y) < .5) repete = 0; else if (repete <= 0) { passo = y > 0 ? 1 : -1; repete = .28; }
      const r = { passo, confirma: novo(0), fecha: novo(1), pausa: novo(9), pista: novo(3), lado: Number(novo(15)) - Number(novo(14)) };
      // Quem aperta o controle no celular dirige pelo controle: o carro nao acelera sozinho.
      if (p && (b.some(Boolean) || p.axes.some(a => Math.abs(a) > .3))) tocou = false;
      antes = b; return r;
    },
  };
}
