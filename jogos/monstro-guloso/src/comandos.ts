// Teclado, toque e controle viram a mesma coisa: uma direcao (x, z) e o impulso. Os botoes do controle nos menus tambem saem daqui.
// O toque e o arrasto no chao seguem os controles do original: tocar leva o monstro ate o ponto, arrastar vira o leme.
import { beginSteering, isTap, updateSteering } from './ilha/controls.js';

export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }
export interface Ponto { x: number; z: number }
interface Dedo { id: number; mouse: boolean; x: number; y: number; dragging: boolean; tapUntil: number; point: Ponto | null; dx: number; dz: number }

const X = new Map<string, number>([['KeyD', 1], ['ArrowRight', 1], ['KeyA', -1], ['ArrowLeft', -1]]);
const Z = new Map<string, number>([['KeyS', 1], ['ArrowDown', 1], ['KeyW', -1], ['ArrowUp', -1]]);

export function criarComandos(o: {
  jogando: () => boolean;
  tela: HTMLCanvasElement;
  ponto: (x: number, y: number) => Ponto | null;
  moverPara: (x: number, z: number) => void;
  limparDestino: () => void;
  impulso: () => void;
}) {
  const teclas = new Set<string>(), cabo = document.getElementById('cabo')!, polegar = document.getElementById('polegar')!, impulsoBtn = document.getElementById('impulso')!;
  let dedo: Dedo | null = null, tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0;
  /** Onde o ponteiro esta, de -1 a 1: a camera olha um pouco para onde a pessoa aponta. */
  const olhar = { x: 0, y: 0 };

  const soltar = () => { teclas.clear(); dedo = null; cabo.hidden = true; };
  addEventListener('keydown', e => {
    if (X.has(e.code) || Z.has(e.code)) {
      tocou = false;
      if (!o.jogando() || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault(); o.limparDestino(); teclas.add(e.code);
    } else if (e.code === 'Space' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (!o.jogando()) return;
      e.preventDefault(); tocou = false; o.impulso();
    }
  });
  addEventListener('keyup', e => { teclas.delete(e.code); });
  addEventListener('blur', soltar);

  const apontar = (e: PointerEvent) => { olhar.x = (e.clientX / innerWidth) * 2 - 1; olhar.y = (e.clientY / innerHeight) * 2 - 1; };
  function mexer(e: PointerEvent) {
    if (!dedo) return;
    updateSteering(dedo, e);
    if (dedo.mouse) { dedo.dx = e.clientX - innerWidth / 2; dedo.dz = e.clientY - innerHeight / 2; }
    else {
      cabo.hidden = !dedo.dragging;
      dedo.dx = e.clientX - dedo.x; dedo.dz = e.clientY - dedo.y;
      const f = Math.min(1, 38 / (Math.hypot(dedo.dx, dedo.dz) || 1));
      polegar.style.transform = `translate(${dedo.dx * f}px,${dedo.dz * f}px)`;
    }
  }
  o.tela.addEventListener('pointerdown', e => {
    apontar(e);
    if (e.button !== 0 || dedo || !o.jogando()) return;
    o.limparDestino();
    dedo = { ...beginSteering(e), point: o.ponto(e.clientX, e.clientY), dx: 0, dz: 0 };
    o.tela.setPointerCapture?.(e.pointerId);
    if (!dedo.mouse) { cabo.style.left = dedo.x + 'px'; cabo.style.top = dedo.y + 'px'; }
    mexer(e);
  });
  o.tela.addEventListener('pointermove', e => { apontar(e); if (dedo?.id === e.pointerId) mexer(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    o.tela.addEventListener(ev, e => {
      if (dedo?.id !== e.pointerId) return;
      if (dedo.point && isTap(dedo, e)) o.moverPara(dedo.point.x, dedo.point.z);
      dedo = null; cabo.hidden = true;
    });
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  impulsoBtn.addEventListener('pointerdown', e => { e.preventDefault(); tocou = true; o.impulso(); });
  document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  const tecla = (l: Map<string, number>) => { let n = 0; for (const [k, v] of l) if (teclas.has(k)) n += v; return n; };
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    olhar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    /** A direcao de agora, de -1 a 1 em cada eixo. */
    direcao(): [number, number] {
      let x = tecla(X), z = tecla(Z);
      if (!x && !z && dedo && (dedo.dragging || (dedo.mouse && performance.now() >= dedo.tapUntil))) {
        const d = Math.hypot(dedo.dx, dedo.dz);
        if (d > (dedo.mouse ? 12 : 4)) { const f = 1 / Math.max(dedo.mouse ? 67 : 37, d); x = dedo.dx * f; z = dedo.dz * f; }
      }
      const p = controle(), d = (i: number) => Number(!!p?.buttons[i]?.pressed), ax = d(15) - d(14) || (p?.axes[0] ?? 0), az = d(13) - d(12) || (p?.axes[1] ?? 0);
      if (!x && !z && Math.hypot(ax, az) > .15) { x = ax; z = az; }
      return [x, z];
    },
    botoes(dt: number): Botoes {
      const p = controle(), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
      if (novo(0) && o.jogando()) o.impulso();
      const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); let passo: -1 | 0 | 1 = 0;
      repete -= dt; if (Math.abs(y) < .5) repete = 0; else if (repete <= 0) { passo = y > 0 ? 1 : -1; repete = .28; }
      const r = { passo, confirma: novo(0), fecha: novo(1), pausa: novo(9), lado: Number(novo(15)) - Number(novo(14)) };
      if (p && (b.some(Boolean) || p.axes.some(a => Math.abs(a) > .3))) tocou = false;
      antes = b; return r;
    },
  };
}
