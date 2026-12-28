// Teclado e botoes na tela sao do motor da ilha (ilha/ilha.js). Aqui ficam o controle e os botoes das telas.
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number; x: boolean; y: boolean; lb: boolean; rb: boolean; menu: boolean; corre: boolean; ax: number; ay: number }

export function criarComandos() {
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0;
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true); addEventListener('keydown', () => { tocou = false; });
  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    botoes(dt: number): Botoes {
      const p = controle(), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
      const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0), x = (p?.axes[0] ?? 0) + (b[15] ? 1 : 0) - (b[14] ? 1 : 0); let passo: -1 | 0 | 1 = 0;
      repete -= dt; const eixo = Math.abs(y) >= .5 ? y : 0; if (!eixo) repete = 0; else if (repete <= 0) { passo = eixo > 0 ? 1 : -1; repete = .24; }
      const r = { passo, confirma: novo(0), fecha: novo(1), pausa: novo(9), lado: Number(novo(15)) - Number(novo(14)), x: novo(2), y: novo(3), lb: novo(4), rb: novo(5), menu: novo(8), corre: !!b[1] || !!b[7], ax: x, ay: y };
      if (p && (b.some(Boolean) || p.axes.some(a => Math.abs(a) > .3))) tocou = false;
      antes = b; return r;
    },
  };
}
