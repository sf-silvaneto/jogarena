// Teclado e mouse sao lidos pelo motor (mar/core/Input.js). Aqui o controle aperta as mesmas teclas e anda pelas telas.
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }
interface Entrada { apertar(code: string): void; keys: Set<string>; look: { x: number; y: number }; mouseDown: boolean; rightDown: boolean; giro: number }

/** Botao do controle -> tecla do motor. RT ou X lanca, fisga e recolhe; LT ou B recolhe a linha vazia. */
const TECLAS: [number, string][] = [[0, 'KeyE'], [3, 'KeyR'], [4, 'ShiftLeft'], [5, 'KeyV'], [8, 'KeyI'], [10, 'ShiftLeft'], [11, 'Space'], [12, 'KeyL'], [13, 'KeyC']];
export function criarComandos() {
  let usando = false, antes: boolean[] = [], repete = 0; const presas = new Set<string>(); let puxa = false, solta = false;
  for (const ev of ['keydown', 'pointerdown', 'mousemove'] as const) addEventListener(ev, e => { if (ev !== 'mousemove' || Math.abs((e as MouseEvent).movementX) > 2) usando = false; }, true);
  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    get temControle() { return !!controle(); },
    /** Verdadeiro se o ultimo comando veio do controle: decide que nome de botao aparece. */
    get noControle() { return usando; },
    botoes(dt: number): Botoes {
      const p = controle(), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
      const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); let passo: -1 | 0 | 1 = 0;
      repete -= dt; if (Math.abs(y) < .5) repete = 0; else if (repete <= 0) { passo = y > 0 ? 1 : -1; repete = .28; }
      const r = { passo, confirma: novo(0), fecha: novo(1), pausa: novo(9), lado: Number(novo(15)) - Number(novo(14)) };
      if (p && (b.some(Boolean) || p.axes.some(a => Math.abs(a) > .3))) usando = true;
      antes = b; return r;
    },
    /** Durante o jogo: analogico esquerdo anda, o direito olha, e os botoes apertam as teclas do motor. */
    jogar(e: Entrada, dt: number) {
      const p = controle(), quer = new Set<string>(), eixo = (i: number) => { const v = p?.axes[i] ?? 0; return Math.abs(v) < .16 ? 0 : v; };
      if (p) {
        if (eixo(1) < -.4) quer.add('KeyW'); if (eixo(1) > .4) quer.add('KeyS'); if (eixo(0) < -.4) quer.add('KeyA'); if (eixo(0) > .4) quer.add('KeyD');
        for (const [i, t] of TECLAS) if (p.buttons[i]?.pressed) quer.add(t);
        const curva = (v: number) => v * Math.abs(v) * 1150 * dt * e.giro; e.look.x += curva(eixo(2)); e.look.y += curva(eixo(3)) * .7;
      }
      // sem mouse: F e H olham para os lados, T e G para cima e para baixo
      const tecla = (t: string) => Number(e.keys.has(t)); e.look.x += (tecla('KeyH') - tecla('KeyF')) * 620 * dt * e.giro; e.look.y += (tecla('KeyG') - tecla('KeyT')) * 430 * dt * e.giro;
      for (const t of quer) if (!presas.has(t)) { presas.add(t); e.apertar(t); }
      for (const t of [...presas]) if (!quer.has(t)) { presas.delete(t); e.keys.delete(t); }
      const l = !!p && !!(p.buttons[7]?.pressed || p.buttons[2]?.pressed), d = !!p && !!(p.buttons[6]?.pressed || p.buttons[1]?.pressed);
      if (l !== puxa) e.mouseDown = puxa = l; if (d !== solta) e.rightDown = solta = d;
    },
    soltar() { presas.clear(); puxa = solta = false; },
  };
}
