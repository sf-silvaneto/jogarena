// Teclado, toque e controle viram a mesma coisa: ir para o lado, pular e atirar tinta. No toque, arrastar leva, e tocar na cena pula.
import { lane } from './motor/race.js';
const LADO: Record<string, number> = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }, PULO = new Set(['Space', 'ArrowUp', 'KeyW']), TINTA = new Set(['KeyE', 'KeyJ', 'ShiftLeft', 'ShiftRight']);
/** Quem aperta um pouco antes da hora tambem acerta: o pedido espera este tempo, e nunca se perde antes do primeiro quadro, por mais lento que seja o aparelho. */
const ESPERA = .15;
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

/** alvo: onde ele esta indo. mirar: leva ate um ponto da pista, de -lane a lane. */
export function criarComandos(jogando: () => boolean, alvo: () => number, mirar: (x: number) => void) {
  const $ = (id: string) => document.getElementById(id)!, area = $('area'), pulo = $('pulo'), tinta = $('tinta');
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0, passos = 0, puloAte = 0, tintaAte = 0, puloNovo = false, tintaNova = false, eixoAntes = 0, antesPulo = false, antesTinta = false;
  let dedo: { id: number; x: number; y: number; de: number; quando: number; arrastou: boolean; pulou: boolean } | null = null;
  const agora = () => performance.now() / 1000, pular = () => { puloAte = agora() + ESPERA; puloNovo = true; }, atirar = () => { tintaAte = agora() + ESPERA; tintaNova = true; };
  const soltar = () => { dedo = null; passos = 0; puloAte = tintaAte = 0; puloNovo = tintaNova = false; pulo.classList.remove('aceso'); tinta.classList.remove('aceso'); };
  addEventListener('keydown', e => {
    const lado = LADO[e.code], p = PULO.has(e.code), t = TINTA.has(e.code); if (!lado && !p && !t) return;
    tocou = false; if (!jogando() || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.repeat) return;
    if (lado) passos += lado; else if (p) pular(); else atirar();
  });
  addEventListener('blur', soltar);
  area.addEventListener('pointerdown', e => {
    if (e.button || !jogando()) return; e.preventDefault(); if (dedo) { pular(); return; }
    area.setPointerCapture(e.pointerId); dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, de: alvo(), quando: e.timeStamp, arrastou: false, pulou: false };
  });
  area.addEventListener('pointermove', e => {
    if (!dedo || dedo.id !== e.pointerId || !jogando()) return; const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y;
    if (!dedo.pulou && dy < -23 && -dy > Math.abs(dx) * .62) { pular(); dedo.pulou = true; }
    if (Math.abs(dx) > 7) dedo.arrastou = true; if (!dedo.arrastou) return;
    const x = Math.max(-lane, Math.min(lane, dedo.de + lane * dx / Math.min(innerWidth * .18, 106))); mirar(x);
    if (Math.abs(x) === lane) { dedo.x = e.clientX; dedo.de = x; }
  });
  area.addEventListener('pointerup', e => {
    if (!dedo || dedo.id !== e.pointerId) return; const d = dedo; dedo = null; if (!jogando()) return;
    if (d.arrastou) { const andou = alvo() - d.de, rapido = e.timeStamp - d.quando < 245 && Math.abs(andou) > lane * .23; mirar(Math.max(-1, Math.min(1, Math.round(alvo() / lane + (rapido ? Math.sign(andou) * .27 : 0)))) * lane); }
    else if (!d.pulou && e.timeStamp - d.quando < 385) pular();
  });
  for (const ev of ['pointercancel', 'lostpointercapture'] as const) area.addEventListener(ev, e => { if (dedo?.id === e.pointerId) { dedo = null; mirar(Math.round(alvo() / lane) * lane); } });
  for (const [b, faz] of [[pulo, pular], [tinta, atirar]] as const) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); faz(); b.classList.add('aceso'); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) b.addEventListener(ev, () => b.classList.remove('aceso'));
  }
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    /** Quantas faixas para o lado, se quer pular e se quer atirar. */
    ler(): { passo: number; pulo: boolean; tinta: boolean } {
      const p = controle(), b = (i: number) => !!p?.buttons[i]?.pressed;
      if (p) {
        const x = (p.axes[0] ?? 0) + Number(b(15)) - Number(b(14)), e = Math.abs(x) > .5 ? Math.sign(x) : Math.abs(x) < .3 ? 0 : eixoAntes; if (e && e !== eixoAntes) passos += e; eixoAntes = e;
        const s = b(0) || b(12), t = b(1) || b(2) || b(5) || b(7); if (s && !antesPulo) pular(); if (t && !antesTinta) atirar(); antesPulo = s; antesTinta = t;
      }
      const passo = Math.sign(passos); passos -= passo;
      const r = { passo, pulo: puloNovo || puloAte > agora(), tinta: tintaNova || tintaAte > agora() }; puloNovo = tintaNova = false; return r;
    },
    /** O pedido foi atendido: nao vale duas vezes. */
    pulou() { puloAte = 0; }, atirou() { tintaAte = 0; },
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
