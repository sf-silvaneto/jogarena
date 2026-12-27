// Teclado, toque e controle viram a mesma coisa: virar, acelerar, frear, freio de mao e olhar para os lados. O volante e os pedais do toque sao do original (estrada/touch.js).
import { TouchDeck } from './estrada/touch.js';
import type { Comando } from './partida.ts';

type Tecla = 'esq' | 'dir' | 'throttle' | 'brake' | 'hand' | 'olhaEsq' | 'olhaDir' | 'back';
const TECLAS: Record<string, Tecla> = { ArrowLeft: 'esq', ArrowRight: 'dir', ArrowUp: 'throttle', ArrowDown: 'brake', KeyW: 'throttle', KeyS: 'brake', KeyA: 'esq', KeyD: 'dir', Space: 'hand', KeyQ: 'olhaEsq', KeyE: 'olhaDir', KeyB: 'back' };
export type Acao = 'camera' | 'recover' | 'upshift' | 'downshift';
const ACOES: Record<string, Acao> = { KeyC: 'camera', KeyR: 'recover', KeyX: 'upshift', KeyZ: 'downshift' };
const folga = (x: number) => Math.sign(x) * Math.min(1, Math.max(0, (Math.abs(x) - .1) / .9));
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

export function criarComandos(jogando: () => boolean, manual: () => boolean, fazer: (a: Acao) => void) {
  const teclas = new Set<string>(), mesa: any = new TouchDeck({ reach: 1 }), v = { turn: 0, throttle: 0, brake: 0, hand: 0, look: 0, back: 0 };
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], agora: boolean[] = [], repete = 0;
  const soltar = () => { teclas.clear(); mesa.clear(); };
  addEventListener('keydown', e => {
    if (!TECLAS[e.code] && !ACOES[e.code]) return; tocou = false; if (!jogando() || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.repeat) return;
    if (ACOES[e.code]) fazer(ACOES[e.code]!); else teclas.add(e.code);
  });
  addEventListener('keyup', e => { teclas.delete(e.code); }); addEventListener('blur', soltar); addEventListener('resize', () => mesa.clear());
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; const b = (e.target as Element | null)?.closest?.('[data-hold]'); if (b && jogando()) { e.preventDefault(); mesa.begin(e, b); } }, true);
  addEventListener('pointermove', e => mesa.move(e), { passive: true });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) addEventListener(ev, e => mesa.end(e.pointerId));
  document.addEventListener('contextmenu', e => e.preventDefault());
  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    ler(): Comando {
      const p = controle(), b = (i: number) => p?.buttons[i]?.value ?? 0, tem = (t: Tecla) => Number([...teclas].some(k => TECLAS[k] === t));
      v.turn = tem('dir') - tem('esq'); v.look = tem('olhaDir') - tem('olhaEsq'); v.throttle = tem('throttle'); v.brake = tem('brake'); v.hand = tem('hand'); v.back = tem('back');
      if (p) {
        v.turn += folga(p.axes[0] ?? 0) + b(15) - b(14); v.look += folga(p.axes[2] ?? 0); v.throttle = Math.max(v.throttle, b(7)); v.brake = Math.max(v.brake, b(6)); v.hand = Math.max(v.hand, b(0)); if ((p.axes[3] ?? 0) > .69 || (!manual() && b(5) > .5)) v.back = 1;
        const novo = (i: number) => !!p.buttons[i]?.pressed && !agora[i]; if (novo(2)) fazer('recover'); if (novo(3)) fazer('camera'); if (manual() && novo(4)) fazer('downshift'); if (manual() && novo(5)) fazer('upshift'); agora = p.buttons.map(q => q.pressed);
      }
      mesa.read(v); v.turn = Math.max(-1, Math.min(1, v.turn)); v.look = Math.max(-1, Math.min(1, v.look)); return v;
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
