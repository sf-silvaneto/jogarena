// Teclado, toque e controle viram a mesma coisa: um lado, de -1 a 1. Os botoes do controle nos menus tambem saem daqui.
const DIREITA = ['KeyD', 'ArrowRight'], ESQUERDA = ['KeyA', 'ArrowLeft'], TECLAS = new Set([...DIREITA, ...ESQUERDA]);
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

export function criarComandos(jogando: () => boolean) {
  const teclas = new Set<string>(), toque = document.getElementById('toque')!, botoes = [...toque.querySelectorAll<HTMLElement>('b')], dedos = new Map<number, number>();
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0;
  /** O ultimo dedo manda: quem troca de lado sem levantar o outro dedo vira na hora. */
  const ladoDoDedo = () => [...dedos.values()].at(-1) ?? 0;
  const pintar = () => botoes.forEach(b => b.classList.toggle('aceso', Number(b.dataset.lado) === ladoDoDedo()));
  const soltar = () => { teclas.clear(); dedos.clear(); pintar(); };
  addEventListener('keydown', e => { if (!TECLAS.has(e.code)) return; tocou = false; if (!jogando() || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); teclas.add(e.code); });
  addEventListener('keyup', e => { teclas.delete(e.code); });
  addEventListener('blur', soltar);
  for (const b of botoes) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); dedos.set(e.pointerId, Number(b.dataset.lado)); pintar(); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(ev, e => { dedos.delete(e.pointerId); pintar(); });
  }
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    lado(): number {
      const p = controle(), eixo = p?.axes[0] ?? 0, tem = (l: string[], b: number) => l.some(t => teclas.has(t)) || !!p?.buttons[b]?.pressed;
      return Number(tem(DIREITA, 15)) - Number(tem(ESQUERDA, 14)) || ladoDoDedo() || (Math.abs(eixo) > .15 ? eixo : 0);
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
