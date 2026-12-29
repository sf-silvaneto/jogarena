// Teclado, toque e controle viram a mesma coisa: virar, acelerar ou frear, puxar o freio de mao, voltar para a estrada e trocar a camera. No toque, o carro acelera sozinho.
import type { Comando } from './partida.ts';

const TECLAS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyR', 'KeyC']), RAIO = 46, DESENHO = 32;
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

export function criarComandos(jogando: () => boolean) {
  const $ = (id: string) => document.getElementById(id)!, area = $('area'), manche = $('manche'), bola = $('bola'), teclas = new Set<string>();
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0, dedo = -1, x0 = 0, dx = 0, quer = false, troca = false, camera = false; const preso = { mao: false, frear: false };
  const pintar = () => { bola.style.transform = `translateX(${dx * DESENHO}px)`; manche.classList.toggle('aceso', dedo >= 0); };
  const soltar = () => { teclas.clear(); dedo = -1; dx = 0; quer = troca = false; for (const b of ['mao', 'frear'] as const) { preso[b] = false; $(b).classList.remove('aceso'); } pintar(); };
  addEventListener('keydown', e => {
    if (!TECLAS.has(e.code)) return; tocou = false; if (!jogando() || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.repeat) return;
    if (e.code === 'KeyR') quer = true; if (e.code === 'KeyC') troca = true; teclas.add(e.code);
  });
  addEventListener('keyup', e => { teclas.delete(e.code); }); addEventListener('blur', soltar);
  // O lado esquerdo inteiro vira: o centro e onde o dedo encosta, e ele acompanha quem passa do fim.
  const levar = (e: PointerEvent) => { const x = (e.clientX - x0) / RAIO; dx = Math.max(-1, Math.min(1, x)); if (Math.abs(x) > 1) x0 = e.clientX - dx * RAIO; pintar(); };
  area.addEventListener('pointerdown', e => { e.preventDefault(); if (dedo >= 0) return; dedo = e.pointerId; area.setPointerCapture(dedo); const r = manche.getBoundingClientRect(), mx = r.left + r.width / 2; x0 = Math.abs(e.clientX - mx) < r.width * .7 ? mx : e.clientX; levar(e); });
  area.addEventListener('pointermove', e => { if (e.pointerId === dedo) levar(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    area.addEventListener(ev, e => { if (e.pointerId === dedo) { dedo = -1; dx = 0; pintar(); } });
    for (const b of ['mao', 'frear'] as const) $(b).addEventListener(ev, () => { preso[b] = false; $(b).classList.remove('aceso'); });
  }
  for (const b of ['mao', 'frear'] as const) $(b).addEventListener('pointerdown', e => { e.preventDefault(); $(b).setPointerCapture(e.pointerId); preso[b] = true; $(b).classList.add('aceso'); });
  $('volta-pista').addEventListener('pointerdown', e => { e.preventDefault(); quer = true; }); $('outra-camera').addEventListener('pointerdown', e => { e.preventDefault(); troca = true; });
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    /** `frente` positivo acelera; negativo freia e da re. `firme`: comando com meio-termo (dedo ou analogico). */
    ler(): Comando {
      const p = controle(), b = (i: number) => p?.buttons[i]?.value ?? 0, x = p?.axes[0] ?? 0, tem = (...k: string[]) => Number(k.some(q => teclas.has(q))), um = (v: number) => Math.max(-1, Math.min(1, v));
      const freia = Math.max(tem('KeyS', 'ArrowDown'), b(1), b(6), Number(preso.frear)), acelera = Math.max(tem('KeyW', 'ArrowUp'), b(0), b(7), Number(tocou && !preso.frear));
      const teclado = tem('KeyD', 'ArrowRight') - tem('KeyA', 'ArrowLeft') + b(15) - b(14), suave = dx + (Math.abs(x) < .1 ? 0 : Math.sign(x) * Math.abs(x) ** 1.4);
      const r = { lado: um(teclado + suave), frente: freia ? -freia : acelera, mao: preso.mao || !!tem('Space') || b(5) > .5 || b(2) > .5, voltar: quer || b(3) > .5, firme: !teclado && !!suave }; quer = false; return r;
    },
    /** Pediu outra camera desde a ultima vez? */
    trocou() { const p = controle(), v = !!p?.buttons[8]?.pressed, r = troca || (v && !camera); camera = v; troca = false; return r; },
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
