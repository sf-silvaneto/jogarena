// Dedo, mouse, teclado e controle. Arrastar uma peca para o lado, ou tocar em duas vizinhas, troca. No teclado e no controle ha um cursor. Os botoes do controle nos menus tambem saem daqui.
import type { Tela } from './cena/tela.ts';
import { aoLado } from './regras/tabuleiro.ts';

export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }
const SETAS: Record<string, [number, number]> = { ArrowRight: [1, 0], KeyD: [1, 0], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };

export interface Acoes { /** O cursor mudou de casa. */ andou(casa: number): void; escolheu(casa: number): void; disparar(): void }
export function criarComandos(jogando: () => boolean, tela: () => Tela, faz: Acoes) {
  const cena = document.getElementById('cena')!; let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0, anda = 0, dedo: { id: number; x: number; y: number; casa: number; longe: boolean } | null = null, travado = false;
  /** Arrastou um instante antes de o tabuleiro parar: vale assim que ele parar, se a peca ainda estiver la. */
  let quer: { id: number; casa: number; dx: number; dy: number; ate: number } | null = null;
  const temPeca = (i: number) => { const q = i >= 0 ? tela().dan.partida.tab.pecas[i] : null; return !!q && q.item.e !== 'caixa'; };
  function trocar(a: number, dx: number, dy: number) { const { dan, mao } = tela(), b = aoLado(a, dx, dy); if (b < 0 || !dan.partida.tab.existe[b]) return false; mao.pega = -1; const deu = dan.trocar(a, b); if (deu && mao.cursor >= 0) mao.cursor = b; return true; }
  /** Escolhe esta casa, ou troca com a que ja estava escolhida. */
  function escolher(i: number) {
    const { mao, dan } = tela(), a = mao.pega; if (!dan.livre) return;
    if (a === i) { mao.pega = -1; return; } if (a >= 0) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (aoLado(a, dx, dy) === i) { trocar(a, dx, dy); return; }
    if (temPeca(i)) { mao.pega = i; faz.escolheu(i); }
  }
  function mover(dx: number, dy: number) {
    const { mao, dan } = tela(); dan.acordar(); if (dan.premio) return;
    if (mao.pega >= 0) { if (dan.livre) { mao.cursor = mao.pega; trocar(mao.pega, dx, dy); } return; }
    if (mao.cursor < 0) { const { existe } = dan.partida.tab; mao.cursor = [31, 24, 38, ...existe.keys()].find(i => existe[i])!; faz.andou(mao.cursor); return; }
    for (let i = aoLado(mao.cursor, dx, dy); i >= 0; i = aoLado(i, dx, dy)) if (dan.partida.tab.existe[i]) { mao.cursor = i; faz.andou(i); return; }
  }
  function confirmar() { const { mao, dan } = tela(); if (dan.premio) { dan.apressar(); return; } dan.acordar(); if (mao.cursor < 0) mover(0, 0); else escolher(mao.cursor); }

  cena.addEventListener('pointerdown', e => {
    if (!jogando() || e.button || dedo) return; e.preventDefault(); try { cena.setPointerCapture(e.pointerId); } catch { /* dedo que ja saiu */ } const { dan, mao } = tela(); if (dan.premio) { dan.apressar(); return; }
    dan.acordar(); mao.cursor = -1; dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, casa: tela().casaEm(e.clientX, e.clientY), longe: false };
  });
  cena.addEventListener('pointermove', e => {
    if (!dedo || dedo.id !== e.pointerId || !jogando()) return; const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y, l = Math.hypot(dx, dy); if (l > 14) dedo.longe = true;
    if (l < tela().lugares.c * .36 || !temPeca(dedo.casa)) return; const { casa } = dedo, deitado = Math.abs(dx) > Math.abs(dy), sx = deitado ? Math.sign(dx) : 0, sy = deitado ? 0 : Math.sign(dy), { dan } = tela(); dedo = null;
    if (dan.livre) trocar(casa, sx, sy); else quer = { id: dan.partida.tab.pecas[casa]!.id, casa, dx: sx, dy: sy, ate: performance.now() + 450 };
  });
  cena.addEventListener('pointerup', e => {
    if (!dedo || dedo.id !== e.pointerId) return; const { x, y, casa, longe } = dedo, { dan, mao, toto } = tela(); dedo = null; if (!jogando() || longe) return;
    if (casa >= 0) { escolher(casa); return; } mao.pega = -1; if (dan.livre && toto.tocou(x, y)) { if (dan.partida.tab.cheio) faz.disparar(); else dan.carinho(); }
  });
  for (const ev of ['pointercancel', 'lostpointercapture'] as const) cena.addEventListener(ev, e => { if (dedo?.id === e.pointerId) dedo = null; });
  document.addEventListener('contextmenu', e => e.preventDefault());

  addEventListener('keydown', e => {
    if (!jogando() || e.ctrlKey || e.metaKey || e.altKey) return; const s = SETAS[e.code];
    if (s) { tocou = false; e.preventDefault(); mover(...s); return; } if (e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'KeyE') return;
    tocou = false; e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyE') faz.disparar(); else confirmar();
  });
  addEventListener('pointerdown', e => { tocou = e.pointerType !== 'mouse'; }, true);

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar() { dedo = quer = null; travado = true; },
    /** A cada quadro da partida: faz a troca que ficou esperando. */
    atender() { if (!quer || !tela().dan.livre) return; const q = quer; quer = null; if (performance.now() < q.ate && tela().dan.partida.tab.pecas[q.casa]?.id === q.id) trocar(q.casa, q.dx, q.dy); },
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    /** O controle, a cada quadro da partida. `b` vem de botoes(). */
    quadro(dt: number, b: Botoes & { extra: boolean }) {
      const p = controle(); if (!p) return; if (travado) { if (p.buttons.some(q => q.pressed)) return; travado = false; } // o botao que fechou uma tela nao pode ja escolher
      const x = (p.axes[0] ?? 0) + (p.buttons[15]?.pressed ? 1 : 0) - (p.buttons[14]?.pressed ? 1 : 0), y = (p.axes[1] ?? 0) + (p.buttons[13]?.pressed ? 1 : 0) - (p.buttons[12]?.pressed ? 1 : 0);
      anda -= dt; if (Math.max(Math.abs(x), Math.abs(y)) < .5) anda = 0; else if (anda <= 0) { anda = .2; if (Math.abs(x) > Math.abs(y)) mover(Math.sign(x), 0); else mover(0, Math.sign(y)); }
      if (b.confirma) confirmar(); if (b.extra) faz.disparar(); if (b.fecha) tela().mao.pega = -1;
    },
    botoes(dt: number): Botoes & { extra: boolean } {
      const p = controle(), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
      const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); let passo: -1 | 0 | 1 = 0;
      repete -= dt; if (Math.abs(y) < .5) repete = 0; else if (repete <= 0) { passo = y > 0 ? 1 : -1; repete = .28; }
      const r = { passo, confirma: novo(0), fecha: novo(1), pausa: novo(9), lado: Number(novo(15)) - Number(novo(14)), extra: novo(2) || novo(3) };
      if (p && (b.some(Boolean) || p.axes.some(a => Math.abs(a) > .3))) tocou = false;
      antes = b; return r;
    },
  };
}
