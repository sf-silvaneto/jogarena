// Teclado, toque e controle viram a mesma coisa: virar, acelerar e frear. As teclas, a folga do analogico e o dedo que desliza entre as setas sao do original (estrada/controls.js).
import { keyMap, readControls, stick, touchSteer } from './estrada/controls.js';
import type { Comando } from './partida.ts';

export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

export function criarComandos(jogando: () => boolean) {
  // Teclas entram pelo nome e dedos pelo numero: soltar um nao solta o outro.
  const presos = new Map<string | number, any>(), v: Comando = { gas: 0, brake: 0, steer: 0 }, mapa = keyMap as Record<string, unknown>;
  const area = document.getElementById('toque')!, [esq, dir] = [...area.querySelectorAll<HTMLElement>('[data-lado]')] as [HTMLElement, HTMLElement], pedais = [...area.querySelectorAll<HTMLElement>('[data-pedal]')], setas = area.querySelector<HTMLElement>('.setas')!;
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0;
  const lado = (x: number) => { const a = esq.getBoundingClientRect(), b = dir.getBoundingClientRect(); return touchSteer(x, a.x + a.width / 2, b.x + b.width / 2); };
  const acender = (x: number) => { esq.classList.toggle('aceso', x < -.05); dir.classList.toggle('aceso', x > .05); };
  const soltar = () => { presos.clear(); acender(0); for (const p of pedais) p.classList.remove('aceso'); };
  addEventListener('keydown', e => { if (!(e.code in mapa)) return; tocou = false; if (!jogando() || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (!e.repeat) presos.set(e.code, mapa[e.code]); });
  addEventListener('keyup', e => { presos.delete(e.code); }); addEventListener('blur', soltar);
  // O dedo pode deslizar de uma seta para a outra: no meio, a moto vai reta.
  setas.addEventListener('pointerdown', e => { e.preventDefault(); setas.setPointerCapture(e.pointerId); const x = lado(e.clientX); presos.set(e.pointerId, x); acender(x); });
  setas.addEventListener('pointermove', e => { if (!presos.has(e.pointerId)) return; const x = lado(e.clientX); presos.set(e.pointerId, x); acender(x); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) setas.addEventListener(ev, e => { presos.delete(e.pointerId); acender(0); });
  for (const p of pedais) {
    p.addEventListener('pointerdown', e => { e.preventDefault(); p.setPointerCapture(e.pointerId); presos.set(e.pointerId, p.dataset.pedal); p.classList.add('aceso'); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) p.addEventListener(ev, e => { presos.delete(e.pointerId); p.classList.remove('aceso'); });
  }
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    ler(): Comando {
      const p = controle(), b = (i: number) => p?.buttons[i]?.value ?? 0, folga = (x: number) => Math.max(0, (x - .035) / .965);
      readControls(presos, p && { gas: folga(b(7)), brake: folga(b(6)), steer: b(15) - b(14) || stick(p.axes[0] ?? 0) }, v); return v;
    },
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
