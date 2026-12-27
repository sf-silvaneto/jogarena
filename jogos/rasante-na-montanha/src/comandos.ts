// Teclado, toque e controle viram a mesma coisa: para que lado virar, subir ou descer, e dar um giro. O voo nao para.
const TECLAS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']), GIRO = new Set(['Space', 'KeyE']), RAIO = 52, DESENHO = 32; // o dedo anda RAIO; a bolinha anda menos, para caber no circulo
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

export function criarComandos(jogando: () => boolean) {
  const $ = (id: string) => document.getElementById(id)!, area = $('area'), manche = $('manche'), bola = $('bola'), giro = $('giro'), teclas = new Set<string>();
  let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0, dedo = -1, x0 = 0, y0 = 0, dx = 0, dy = 0, quer = false, antesGiro = false;
  const pintar = () => { bola.style.transform = `translate(${dx * DESENHO}px,${dy * DESENHO}px)`; manche.classList.toggle('aceso', dedo >= 0); };
  const soltar = () => { teclas.clear(); dedo = -1; dx = dy = 0; quer = false; giro.classList.remove('aceso'); pintar(); };
  addEventListener('keydown', e => {
    if (!TECLAS.has(e.code) && !GIRO.has(e.code)) return; tocou = false; if (!jogando() || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.repeat) return;
    if (GIRO.has(e.code)) quer = true; else teclas.add(e.code);
  });
  addEventListener('keyup', e => { teclas.delete(e.code); }); addEventListener('blur', soltar);
  // O lado esquerdo inteiro e o manche: o centro e onde o dedo encosta, e ele acompanha quem passa do fim.
  const levar = (e: PointerEvent) => { const x = (e.clientX - x0) / RAIO, y = (e.clientY - y0) / RAIO, l = Math.max(1, Math.hypot(x, y)); dx = x / l; dy = y / l; if (l > 1) { x0 = e.clientX - dx * RAIO; y0 = e.clientY - dy * RAIO; } pintar(); };
  area.addEventListener('pointerdown', e => {
    e.preventDefault(); if (dedo >= 0) return; dedo = e.pointerId; area.setPointerCapture(dedo); const r = manche.getBoundingClientRect(), mx = r.left + r.width / 2, my = r.top + r.height / 2, perto = Math.hypot(e.clientX - mx, e.clientY - my) < r.width * .7;
    x0 = perto ? mx : e.clientX; y0 = perto ? my : e.clientY; levar(e);
  });
  area.addEventListener('pointermove', e => { if (e.pointerId === dedo) levar(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    area.addEventListener(ev, e => { if (e.pointerId === dedo) { dedo = -1; dx = dy = 0; pintar(); } }); giro.addEventListener(ev, () => giro.classList.remove('aceso'));
  }
  giro.addEventListener('pointerdown', e => { e.preventDefault(); giro.setPointerCapture(e.pointerId); quer = true; giro.classList.add('aceso'); });
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    /** `sobe` positivo levanta o voo; `invertido` troca subir e descer, como em avioes de verdade. O pedido de giro vale uma vez, e nunca se perde entre dois quadros. */
    ler(invertido: boolean): { lado: number; sobe: number; giro: boolean } {
      const p = controle(), b = (i: number) => Number(!!p?.buttons[i]?.pressed), eixo = (i: number) => { const v = p?.axes[i] ?? 0; return Math.abs(v) < .12 ? 0 : v; }, tem = (...k: string[]) => Number(k.some(q => teclas.has(q))), um = (v: number) => Math.max(-1, Math.min(1, v));
      const g = !!(b(0) || b(2) || b(5)); if (g && !antesGiro) quer = true; antesGiro = g;
      const r = { lado: um(tem('KeyD', 'ArrowRight') - tem('KeyA', 'ArrowLeft') + dx + eixo(0) + b(15) - b(14)), sobe: um(tem('KeyW', 'ArrowUp') - tem('KeyS', 'ArrowDown') - dy - eixo(1) + b(12) - b(13)) * (invertido ? -1 : 1), giro: quer }; quer = false; return r;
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
