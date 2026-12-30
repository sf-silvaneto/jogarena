// Mouse, dedo, teclado e controle viram a mesma coisa: girar a mira, puxar o taco, soltar, dar efeito e mover a branca quando ela esta na mao.
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }
/** O que a partida deixa fazer. Os lugares sao em pontos da tela. */
export interface Acoes {
  /** E a vez de uma pessoa, e nada esta rolando. */
  pode(): boolean;
  naMao(): boolean; perto(x: number, y: number, folga: number): boolean; mirarEm(x: number, y: number): void; girar(rad: number): void;
  /** Quanto o movimento do mouse puxou o taco para tras, em pontos da tela. */
  puxou(dx: number, dy: number): number; forca(p: number): void; tacar(): void;
  pegar(x: number, y: number): void; levar(x: number, y: number): void; mover(dx: number, dy: number): void; soltarBranca(): void;
  efeito(x: number, y: number): void; efeitoAtual(): [number, number]; fino(ligado: boolean): void; abriuEfeito(): void;
}
const $ = (id: string) => document.getElementById(id)!;
const TECLAS = new Set(['ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight']), limitar = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Segundos ate a forca toda, com a tecla ou o botao apertado. */
const CARGA = 1.5;

export function criarComandos(jogando: () => boolean, m: Acoes) {
  const teclas = new Set<string>(), tela = $('cena'), barra = $('forca'), roda = $('fina'), bola = $('efeito-bola');
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0, gira = 0, carga = -1, movendo = false, travado = false;
  let dedo: { id: number; modo: 'mira' | 'puxa' | 'branca'; x: number; y: number } | null = null, naBarra: { id: number; y: number; p: number } | null = null, naRoda: { id: number; y: number } | null = null, noEfeito = false;
  const pode = () => jogando() && m.pode();
  const largar = () => { if (carga >= 0 || dedo?.modo === 'puxa' || naBarra) m.forca(0); carga = -1; dedo = null; naBarra = null; if (naRoda) m.fino(false); naRoda = null; noEfeito = false; };
  const soltar = () => { teclas.clear(); travado = true; largar(); fecharEfeito(); };

  // --- na mesa: o mouse mira andando e puxa apertado; o dedo so mira, e a forca fica na barra
  tela.addEventListener('pointerdown', e => {
    if (!pode() || dedo || e.button) return; const mouse = e.pointerType === 'mouse', branca = m.naMao() && m.perto(e.clientX, e.clientY, mouse ? 1.8 : 3.2);
    tela.setPointerCapture(e.pointerId); dedo = { id: e.pointerId, modo: branca ? 'branca' : mouse ? 'puxa' : 'mira', x: e.clientX, y: e.clientY };
    if (branca) m.pegar(e.clientX, e.clientY); else m.mirarEm(e.clientX, e.clientY);
  });
  tela.addEventListener('pointermove', e => {
    if (!dedo) { if (e.pointerType === 'mouse' && pode() && carga < 0) { const b = m.naMao() && m.perto(e.clientX, e.clientY, 1.8); tela.style.cursor = b ? 'grab' : 'crosshair'; if (!b) m.mirarEm(e.clientX, e.clientY); } return; }
    if (e.pointerId !== dedo.id || !pode()) return;
    if (dedo.modo === 'branca') { tela.style.cursor = 'grabbing'; m.levar(e.clientX, e.clientY); } else if (dedo.modo === 'mira') m.mirarEm(e.clientX, e.clientY);
    else m.forca(limitar(m.puxou(e.clientX - dedo.x, e.clientY - dedo.y) / 240));
  });
  const levantou = (e: PointerEvent) => {
    if (!dedo || e.pointerId !== dedo.id) return; const { modo } = dedo; dedo = null;
    if (modo === 'branca') { tela.style.cursor = 'grab'; m.soltarBranca(); } else if (modo === 'puxa') { if (e.type === 'pointerup' && pode()) m.tacar(); else m.forca(0); }
  };
  tela.addEventListener('pointerup', levantou); tela.addEventListener('pointercancel', levantou);
  document.addEventListener('contextmenu', e => { e.preventDefault(); if (dedo?.modo === 'puxa') { dedo = null; m.forca(0); } });

  // --- a coluna: forca, mira fina e efeito
  barra.addEventListener('pointerdown', e => { if (!pode()) return; e.preventDefault(); barra.setPointerCapture(e.pointerId); naBarra = { id: e.pointerId, y: e.clientY, p: 0 }; });
  barra.addEventListener('pointermove', e => { if (naBarra?.id !== e.pointerId || !pode()) return; naBarra.p = limitar((e.clientY - naBarra.y) / Math.max(90, barra.clientHeight - 60)); m.forca(naBarra.p); });
  const fimDaBarra = (e: PointerEvent) => { if (naBarra?.id !== e.pointerId) return; naBarra = null; if (e.type === 'pointerup' && pode()) m.tacar(); else m.forca(0); };
  barra.addEventListener('pointerup', fimDaBarra); barra.addEventListener('pointercancel', fimDaBarra);
  roda.addEventListener('pointerdown', e => { if (!pode()) return; e.preventDefault(); roda.setPointerCapture(e.pointerId); naRoda = { id: e.pointerId, y: e.clientY }; m.fino(true); });
  roda.addEventListener('pointermove', e => { if (naRoda?.id !== e.pointerId || !pode()) return; m.girar((e.clientY - naRoda.y) * .0009); naRoda.y = e.clientY; });
  const fimDaRoda = (e: PointerEvent) => { if (naRoda?.id === e.pointerId) { naRoda = null; m.fino(false); } };
  roda.addEventListener('pointerup', fimDaRoda); roda.addEventListener('pointercancel', fimDaRoda);
  function fecharEfeito() { $('efeito-tela').hidden = true; }
  const noPonto = (e: PointerEvent) => { const r = bola.getBoundingClientRect(); m.efeito(((e.clientX - r.left) / r.width * 2 - 1) / .8, -((e.clientY - r.top) / r.height * 2 - 1) / .8); };
  $('efeito').addEventListener('click', () => { if (pode()) { $('efeito-tela').hidden = false; m.abriuEfeito(); } });
  $('efeito-tela').addEventListener('pointerdown', e => { if (e.target === $('efeito-tela')) fecharEfeito(); });
  $('efeito-ok').addEventListener('click', fecharEfeito); $('efeito-meio').addEventListener('click', () => m.efeito(0, 0));
  bola.addEventListener('pointerdown', e => { e.preventDefault(); noEfeito = true; bola.setPointerCapture(e.pointerId); noPonto(e); });
  bola.addEventListener('pointermove', e => { if (noEfeito) noPonto(e); });
  for (const ev of ['pointerup', 'pointercancel'] as const) bola.addEventListener(ev, () => { noEfeito = false; });

  addEventListener('keydown', e => {
    if (!TECLAS.has(e.code) || !jogando() || e.ctrlKey || e.metaKey || e.altKey) return; tocou = false; e.preventDefault(); if (!e.repeat) teclas.add(e.code);
  });
  addEventListener('keyup', e => { teclas.delete(e.code); });
  addEventListener('blur', soltar);
  addEventListener('pointerdown', e => { tocou = e.pointerType !== 'mouse'; }, true);

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  const eixo = (v = 0) => Math.abs(v) < .16 ? 0 : (Math.abs(v) - .16) / .84 * Math.sign(v);
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    get comEfeito() { return !$('efeito-tela').hidden; }, fecharEfeito,
    /** Teclado e controle, a cada quadro da partida. */
    quadro(dt: number) {
      const p = controle(), tem = (t: string, b = -1) => teclas.has(t) || !!p?.buttons[b]?.pressed;
      const puxa = teclas.has('Space') || !!p?.buttons[0]?.pressed || (p?.buttons[7]?.value ?? 0) > .2;
      // O botao que confirmou uma tela nao pode ja puxar o taco.
      if (travado) { if (puxa) return; travado = false; }
      if (!pode()) { if (carga >= 0) { carga = -1; m.forca(0); } return; }
      const lado = Number(tem('ArrowRight', 15)) - Number(tem('ArrowLeft', 14)), alavanca = eixo(p?.axes[0]);
      // Um toque curto ajusta fino; segurar acelera. O Shift ja comeca rapido.
      gira = lado ? gira + dt : 0;
      const passo = lado * (teclas.has('ShiftLeft') || teclas.has('ShiftRight') ? 1.1 : gira < .35 ? .07 : Math.min(1.1, .07 + (gira - .35) * .9)) + alavanca * alavanca * alavanca * 1.6;
      if (passo) m.girar(passo * dt);
      const x = Number(teclas.has('KeyD')) - Number(teclas.has('KeyA')) + eixo(p?.axes[2]), y = Number(teclas.has('KeyS')) - Number(teclas.has('KeyW')) + eixo(p?.axes[3]);
      if (m.naMao()) { if (x || y) { m.mover(x * dt * 260, y * dt * 260); movendo = true; } else if (movendo) { movendo = false; m.soltarBranca(); } }
      else if (x || y) { const [a, b] = m.efeitoAtual(); m.efeito(a + x * dt * 1.6, b - y * dt * 1.6); }
      if (!dedo && !naBarra) { if (puxa) { carga = Math.min(1, Math.max(0, carga) + dt / CARGA); m.forca(carga); } else if (carga >= 0) { carga = -1; m.tacar(); } }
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
