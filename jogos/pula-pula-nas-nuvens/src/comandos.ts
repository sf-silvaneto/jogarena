// Teclado, toque e controle viram a mesma coisa: para onde andar (x e s, de -1 a 1), pular e voltar para a bandeira.
// Os botoes do controle nos menus tambem saem daqui.
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }
const ANDAR = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function criarComandos(jogando: () => boolean, pular: () => void, voltar: () => void) {
  const teclas = new Set<string>(), manche = document.getElementById('manche')!, bolinha = manche.querySelector('i')!, pulo = document.getElementById('pulo')!;
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0, dedo: { x: number; s: number } | null = null, dono = -1;
  const soltar = () => { teclas.clear(); dedo = null; dono = -1; bolinha.style.transform = ''; pulo.classList.remove('aceso'); };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (ANDAR.has(e.code) || e.code === 'Space' || e.code === 'KeyR') tocou = false;
    if (!jogando()) return;
    if (ANDAR.has(e.code)) { e.preventDefault(); teclas.add(e.code); }
    else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) pular(); }
    else if (e.code === 'KeyR' && !e.repeat) voltar();
  });
  addEventListener('keyup', e => { teclas.delete(e.code); });
  addEventListener('blur', soltar);
  function empurrar(e: PointerEvent) {
    const r = manche.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, m = Math.max(40, Math.hypot(x, y));
    dedo = { x: x / m, s: -y / m }; bolinha.style.transform = `translate(${x / m * 37}px,${y / m * 37}px)`;
  }
  manche.addEventListener('pointerdown', e => { e.preventDefault(); dono = e.pointerId; manche.setPointerCapture(e.pointerId); empurrar(e); });
  manche.addEventListener('pointermove', e => { if (e.pointerId === dono) empurrar(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) manche.addEventListener(ev, e => { if (e.pointerId === dono) { dedo = null; dono = -1; bolinha.style.transform = ''; } });
  pulo.addEventListener('pointerdown', e => { e.preventDefault(); pulo.classList.add('aceso'); if (jogando()) pular(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) pulo.addEventListener(ev, () => pulo.classList.remove('aceso'));
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  const limitar = (n: number) => Math.max(-1, Math.min(1, n));
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    andar(): { x: number; s: number } {
      const p = controle(), ax = p?.axes[0] ?? 0, ay = p?.axes[1] ?? 0, m = Math.hypot(ax, ay), forca = m > .17 ? Math.min(1, (m - .17) / .79) / m : 0;
      const t = (a: string, b: string, botao: number) => Number(teclas.has(a) || teclas.has(b) || !!p?.buttons[botao]?.pressed);
      return {
        x: limitar(ax * forca + (dedo?.x ?? 0) + t('KeyD', 'ArrowRight', 15) - t('KeyA', 'ArrowLeft', 14)),
        s: limitar(-ay * forca + (dedo?.s ?? 0) + t('KeyW', 'ArrowUp', 12) - t('KeyS', 'ArrowDown', 13)),
      };
    },
    /** Uma vez por quadro: le o controle, pula e volta na partida, e devolve o que serve aos menus. */
    botoes(dt: number): Botoes {
      const p = controle(), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
      const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); let passo: -1 | 0 | 1 = 0;
      repete -= dt; if (Math.abs(y) < .5) repete = 0; else if (repete <= 0) { passo = y > 0 ? 1 : -1; repete = .28; }
      const r = { passo, confirma: novo(0), fecha: novo(1), pausa: novo(9), lado: Number(novo(15)) - Number(novo(14)) };
      if (p && (b.some(Boolean) || p.axes.some(a => Math.abs(a) > .3))) tocou = false;
      if (jogando()) { if (novo(0)) pular(); if (novo(3)) voltar(); }
      antes = b; return r;
    },
  };
}
