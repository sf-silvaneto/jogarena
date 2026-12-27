// O controle nas telas: passar, confirmar, fechar e pausar. Durante a partida, quem le teclado, toque e controle e descida/input/input.ts.
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number; algum: boolean }
export function criarBotoes() {
  let antes: boolean[] = [], repete = 0;
  return (dt: number): Botoes => {
    const p = navigator.getGamepads?.().find(g => g?.connected), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
    const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); let passo: -1 | 0 | 1 = 0;
    repete -= dt; if (Math.abs(y) < .5) repete = 0; else if (repete <= 0) { passo = y > 0 ? 1 : -1; repete = .28; }
    const r = { passo, confirma: novo(0), fecha: novo(1), pausa: novo(9), lado: Number(novo(15)) - Number(novo(14)), algum: b.some(Boolean) };
    antes = b; return r;
  };
}
