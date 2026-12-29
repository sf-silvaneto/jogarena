// Teclado, mouse, toque e controle viram a mesma coisa: para onde virar, subir ou descer, e quanto acelerar.
// Os botoes do controle nos menus tambem saem daqui.
const TECLAS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight']), RAIO = 52, DESENHO = 32; // o dedo anda RAIO; a bolinha anda menos, para caber no circulo
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

export function criarComandos(jogando: () => boolean) {
  const $ = (id: string) => document.getElementById(id)!, manche = $('manche'), bola = $('bola'), mais = $('mais'), menos = $('menos'), giros = [[$('giro-esq'), -1], [$('giro-dir'), 1]] as const;
  const teclas = new Set<string>(); let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0, dedo = -1, x0 = 0, y0 = 0, dx = 0, dy = 0, acelera = 0, giro = 0;
  const pintar = () => { bola.style.transform = `translate(${dx * DESENHO}px,${dy * DESENHO}px)`; manche.classList.toggle('aceso', dedo >= 0); mais.classList.toggle('aceso', acelera > 0); menos.classList.toggle('aceso', acelera < 0); for (const [b, n] of giros) b.classList.toggle('aceso', giro === n); };
  const soltar = () => { teclas.clear(); dedo = -1; dx = dy = 0; acelera = giro = 0; pintar(); };
  addEventListener('keydown', e => {
    if (!TECLAS.has(e.code)) return; tocou = false; if (!jogando() || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.repeat) return;
    teclas.add(e.code);
  });
  addEventListener('keyup', e => { teclas.delete(e.code); });
  addEventListener('blur', soltar);
  // A area do lado esquerdo inteira e o manche: o centro e onde o dedo encosta.
  const levar = (e: PointerEvent) => { const x = (e.clientX - x0) / RAIO, y = (e.clientY - y0) / RAIO, l = Math.max(1, Math.hypot(x, y)); dx = x / l; dy = y / l; pintar(); };
  $('area').addEventListener('pointerdown', e => {
    e.preventDefault(); if (dedo >= 0) return; dedo = e.pointerId; $('area').setPointerCapture(dedo); const r = manche.getBoundingClientRect(), mx = r.left + r.width / 2, my = r.top + r.height / 2;
    // Perto do desenho, vale o centro dele; longe, o centro e o proprio dedo.
    if (Math.hypot(e.clientX - mx, e.clientY - my) < r.width * .8) { x0 = mx; y0 = my; } else { x0 = e.clientX; y0 = e.clientY; } levar(e);
  });
  $('area').addEventListener('pointermove', e => { if (e.pointerId === dedo) levar(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) { $('area').addEventListener(ev, e => { if (e.pointerId === dedo) { dedo = -1; dx = dy = 0; pintar(); } }); for (const b of [mais, menos]) b.addEventListener(ev, () => { acelera = 0; pintar(); }); for (const [b] of giros) b.addEventListener(ev, () => { giro = 0; pintar(); }); }
  for (const [b, n] of [[mais, 1], [menos, -1]] as const) b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); acelera = n; pintar(); });
  for (const [b, n] of giros) b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); giro = n; pintar(); });
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    /** `y` para cima levanta o bico. `invertido` troca subir e descer, como em avioes de verdade. */
    ler(invertido: boolean): { bank: number; pitch: number; yaw: number; thrust: number } {
      const p = controle(), b = (i: number) => p?.buttons[i]?.value || 0, tem = (...k: string[]) => Number(k.some(q => teclas.has(q))), eixo = (i: number) => { const v = p?.axes[i] ?? 0; return Math.abs(v) < .12 ? 0 : v; }, um = (v: number) => Math.max(-1, Math.min(1, v));
      return {
        bank: um(tem('KeyD', 'ArrowRight') - tem('KeyA', 'ArrowLeft') + dx + eixo(0) + b(15) - b(14)),
        pitch: um(tem('KeyW', 'ArrowUp') - tem('KeyS', 'ArrowDown') - dy - eixo(1) + b(12) - b(13)) * (invertido ? -1 : 1),
        yaw: um(tem('KeyE') - tem('KeyQ') + giro + b(5) - b(4)),
        thrust: um(tem('Space') - tem('ShiftLeft', 'ShiftRight') + acelera + b(7) + b(0) - b(6)),
      };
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
