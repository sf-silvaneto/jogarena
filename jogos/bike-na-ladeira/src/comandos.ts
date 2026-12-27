// Teclado, toque e controle viram a mesma coisa: para que lado virar, frear e fazer manobra. A bicicleta pedala sozinha.
const LADO: Record<string, number> = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }, FREIO = new Set(['ArrowDown', 'KeyS', 'ShiftLeft', 'ShiftRight']), MANOBRA = new Set(['Space', 'KeyE', 'ArrowUp', 'KeyW']), CURSO = 54;
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

export function criarComandos(jogando: () => boolean) {
  const $ = (id: string) => document.getElementById(id)!, area = $('area'), trilho = $('trilho'), bola = $('bola'), freio = $('freio'), manobra = $('manobra'), teclas = new Set<string>();
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0, dedo = -1, x0 = 0, dx = 0, freando = false, quer = false, antesManobra = false;
  const pintar = () => { bola.style.transform = `translateX(${dx * CURSO}px)`; trilho.classList.toggle('aceso', dedo >= 0); freio.classList.toggle('aceso', freando); };
  const soltar = () => { teclas.clear(); dedo = -1; dx = 0; freando = quer = false; manobra.classList.remove('aceso'); pintar(); };
  addEventListener('keydown', e => {
    if (!LADO[e.code] && !FREIO.has(e.code) && !MANOBRA.has(e.code)) return; tocou = false; if (!jogando() || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.repeat) return;
    if (MANOBRA.has(e.code)) quer = true; else teclas.add(e.code);
  });
  addEventListener('keyup', e => { teclas.delete(e.code); }); addEventListener('blur', soltar);
  // O lado esquerdo inteiro vira o guidao: o centro e onde o dedo encosta, e ele acompanha quem passa do fim.
  const levar = (e: PointerEvent) => { const x = (e.clientX - x0) / CURSO; dx = Math.max(-1, Math.min(1, x)); if (Math.abs(x) > 1) x0 = e.clientX - dx * CURSO; pintar(); };
  area.addEventListener('pointerdown', e => {
    e.preventDefault(); if (dedo >= 0) return; dedo = e.pointerId; area.setPointerCapture(dedo); const r = trilho.getBoundingClientRect();
    x0 = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top - 12 ? r.left + r.width / 2 : e.clientX; levar(e);
  });
  area.addEventListener('pointermove', e => { if (e.pointerId === dedo) levar(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    area.addEventListener(ev, e => { if (e.pointerId === dedo) { dedo = -1; dx = 0; pintar(); } });
    freio.addEventListener(ev, () => { freando = false; pintar(); }); manobra.addEventListener(ev, () => manobra.classList.remove('aceso'));
  }
  freio.addEventListener('pointerdown', e => { e.preventDefault(); freio.setPointerCapture(e.pointerId); freando = true; pintar(); });
  manobra.addEventListener('pointerdown', e => { e.preventDefault(); manobra.setPointerCapture(e.pointerId); quer = true; manobra.classList.add('aceso'); });
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    /** O pedido de manobra vale uma vez, e nunca se perde entre dois quadros. */
    ler(): { lado: number; freio: boolean; manobra: boolean } {
      const p = controle(), b = (i: number) => !!p?.buttons[i]?.pressed, eixo = p?.axes[0] ?? 0; let lado = dx + (Math.abs(eixo) < .12 ? 0 : eixo) + Number(b(15)) - Number(b(14)); for (const k of teclas) lado += LADO[k] ?? 0;
      const m = b(0) || b(2) || b(12); if (m && !antesManobra) quer = true; antesManobra = m;
      const r = { lado: Math.max(-1, Math.min(1, lado)), freio: freando || b(1) || b(6) || b(7) || [...teclas].some(k => FREIO.has(k)), manobra: quer }; quer = false; return r;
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
