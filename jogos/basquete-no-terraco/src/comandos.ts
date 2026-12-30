// Mouse, dedo, teclado e controle chegam a mao (mao.ts). Os botoes do controle nos menus tambem saem daqui.
import type { criarMao } from './mao.ts';
import { ESTILOS, type Estilo } from './partida.ts';

export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }
const DIREITA = ['ArrowRight', 'KeyD'], ESQUERDA = ['ArrowLeft', 'KeyA'], CIMA = ['ArrowUp', 'KeyW'], BAIXO = ['ArrowDown', 'KeyS'], TECLAS = new Set([...DIREITA, ...ESQUERDA, ...CIMA, ...BAIXO, 'Space', 'Digit1', 'Digit2', 'Digit3']);

/** mudar: escolhe outro jeito de arremessar, antes do primeiro arremesso. */
export function criarComandos(jogando: () => boolean, mao: ReturnType<typeof criarMao>, estilo: () => Estilo, mudar: (e: Estilo) => void) {
  const teclas = new Set<string>(), tela = document.getElementById('cena')!;
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0, ritmo = 0, apertado = false, travado = false, trocou = false;
  /** Quem aperta com a bola ainda voltando ja pega a bola quando ela chegar, se continuar apertando. */
  let cedo: { id: number; x: number; y: number } | null = null, teclaCedo = false;
  const soltar = () => { teclas.clear(); travado = true; apertado = false; cedo = null; teclaCedo = false; mao.cancelar(); };

  tela.addEventListener('pointerdown', e => { if (!jogando() || e.button || mao.segura) return; e.preventDefault(); tela.setPointerCapture(e.pointerId); if (!mao.pode()) cedo = { id: e.pointerId, x: e.clientX, y: e.clientY }; else mao.apertar(e.pointerId, e.clientX, e.clientY, e.timeStamp); });
  tela.addEventListener('pointermove', e => { if (cedo?.id === e.pointerId) { cedo.x = e.clientX; cedo.y = e.clientY; } else if (jogando()) mao.arrastar(e.pointerId, e.clientX, e.clientY, e.timeStamp); });
  tela.addEventListener('pointerup', e => { if (cedo?.id === e.pointerId) cedo = null; else if (jogando()) { mao.arrastar(e.pointerId, e.clientX, e.clientY, e.timeStamp); mao.levantar(e.pointerId, e.timeStamp); } });
  for (const ev of ['pointercancel', 'lostpointercapture'] as const) tela.addEventListener(ev, e => { if (cedo?.id === e.pointerId) cedo = null; if (mao.id === e.pointerId) mao.cancelar(); });
  document.addEventListener('contextmenu', e => { e.preventDefault(); if (mao.segura) mao.cancelar(); });

  addEventListener('keydown', e => {
    if (!TECLAS.has(e.code) || !jogando() || e.ctrlKey || e.metaKey || e.altKey) return; tocou = false; e.preventDefault(); if (e.repeat) return; teclas.add(e.code);
    if (e.code.startsWith('Digit')) mudar(ESTILOS[Number(e.code[5]) - 1]!); else if (e.code === 'Space') { if (mao.pode()) acao(); else teclaCedo = true; }
  });
  addEventListener('keyup', e => { if (e.code === 'Space') teclaCedo = false; if (teclas.delete(e.code) && e.code === 'Space' && jogando() && mao.pulo) mao.soltarTecla(); });
  addEventListener('blur', soltar);
  addEventListener('pointerdown', e => { tocou = e.pointerType !== 'mouse'; }, true);
  /** Espaco ou A: no estilingue solta a bola; nos outros, segura para pular. */
  function acao() { if (estilo() !== 'estilingue') mao.pular(); else if (mao.puxando) mao.soltarTecla(); else mao.puxar(0, 0); }

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  const eixo = (v = 0) => Math.abs(v) < .18 ? 0 : (Math.abs(v) - .18) / .82 * Math.sign(v);
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    /** Teclado e controle, a cada quadro da partida. */
    quadro(dt: number) {
      if (mao.pode() && !mao.segura) { if (cedo) { const c = cedo; cedo = null; mao.apertar(c.id, c.x, c.y, performance.now()); } else if (teclaCedo) { teclaCedo = false; acao(); } }
      const p = controle(), tem = (l: string[], b: number) => l.some(t => teclas.has(t)) || !!p?.buttons[b]?.pressed, botao = !!p?.buttons[0]?.pressed || (p?.buttons[7]?.value ?? 0) > .3, troca = !!p?.buttons[3]?.pressed;
      // O botao que confirmou uma tela nao pode ja arremessar.
      if (travado && !botao) travado = false;
      if (!travado) { if (botao && !apertado) { if (!mao.pode()) return; acao(); } else if (!botao && apertado && mao.pulo) mao.soltarTecla(); apertado = botao; }
      if (troca && !trocou) mudar(ESTILOS[(ESTILOS.indexOf(estilo()) + 1) % 3]!); trocou = troca;
      if (estilo() === 'estilingue') {
        const x = Number(tem(DIREITA, 15)) - Number(tem(ESQUERDA, 14)) || eixo(p?.axes[0]), y = Number(tem(BAIXO, 13)) - Number(tem(CIMA, 12)) || eixo(p?.axes[1]);
        // Um toque curto ajusta fino; segurar acelera.
        ritmo = x || y ? Math.min(1, ritmo + dt * 1.6) : 0; if (x || y) { const v = (.03 + .17 * ritmo) * dt; mao.puxar(x * v, y * v); }
      }
      mao.quadro();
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
