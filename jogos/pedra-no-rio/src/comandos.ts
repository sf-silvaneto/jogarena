// O controle: os botoes nos menus, o analogico ou o direcional para o angulo, e o A segurado para carregar. Toque e teclado estao em jogo.ts.
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

export function criarComandos() {
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0;
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  addEventListener('keydown', () => { tocou = false; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());
  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    /** O A esta apertado. */
    get segura() { return !!controle()?.buttons[0]?.pressed; },
    botoes(dt: number): Botoes {
      const p = controle(), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
      const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); let passo: -1 | 0 | 1 = 0;
      repete -= dt; if (Math.abs(y) < .5) repete = 0; else if (repete <= 0) { passo = y > 0 ? 1 : -1; repete = .16; }
      const r = { passo, confirma: novo(0), fecha: novo(1), pausa: novo(9), lado: Number(novo(15)) - Number(novo(14)) };
      if (p && (b.some(Boolean) || p.axes.some(a => Math.abs(a) > .3))) tocou = false;
      antes = b; return r;
    },
  };
}
