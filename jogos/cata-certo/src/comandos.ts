// O controle: nas telas, anda entre os botões; na esteira, escolhe a caçamba com o direcional e manda o item aceso com A.
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number; deixa: boolean }

export function criarComandos() {
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0, lateral = 0;
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  addEventListener('keydown', () => { tocou = false; }, true);
  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    botoes(dt: number): Botoes {
      const p = controle(), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
      const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); let passo: -1 | 0 | 1 = 0;
      repete -= dt; if (Math.abs(y) < .5) repete = 0; else if (repete <= 0) { passo = y > 0 ? 1 : -1; repete = .28; }
      // O analógico vale um passo por empurrão, como o direcional.
      const x = p?.axes[0] ?? 0, empurrao = Math.abs(x) > .5 ? Math.sign(x) : 0, lado = Number(novo(15)) - Number(novo(14)) || (empurrao !== lateral ? empurrao : 0); lateral = empurrao;
      if (p && (b.some(Boolean) || p.axes.some(a => Math.abs(a) > .3))) tocou = false;
      const r = { passo, confirma: novo(0), fecha: novo(1), pausa: novo(9), lado, deixa: novo(2) };
      antes = b; return r;
    },
  };
}
