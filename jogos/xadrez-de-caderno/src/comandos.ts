// O controle: nas telas, anda entre os botões; no tabuleiro, o direcional leva o cursor, A escolhe, B solta, X volta a jogada e Y dá a dica.
export interface Botoes { passo: -1 | 0 | 1; lado: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; desfaz: boolean; dica: boolean }

export function criarComandos() {
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repY = 0, repX = 0;
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  addEventListener('keydown', () => { tocou = false; }, true);
  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    botoes(dt: number): Botoes {
      const p = controle(), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
      const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0), x = (p?.axes[0] ?? 0) + (b[15] ? 1 : 0) - (b[14] ? 1 : 0);
      // Um passo por aperto; segurando, repete devagar.
      let passo: -1 | 0 | 1 = 0, lado: -1 | 0 | 1 = 0;
      repY -= dt; if (Math.abs(y) < .5) repY = 0; else if (repY <= 0) { passo = y > 0 ? 1 : -1; repY = .28; }
      repX -= dt; if (Math.abs(x) < .5) repX = 0; else if (repX <= 0) { lado = x > 0 ? 1 : -1; repX = .28; }
      const r = { passo, lado, confirma: novo(0), fecha: novo(1), pausa: novo(9), desfaz: novo(2), dica: novo(3) };
      if (p && (b.some(Boolean) || p.axes.some(a => Math.abs(a) > .3))) tocou = false;
      antes = b; return r;
    },
  };
}
