// Teclado, mouse, toque e controle viram a mesma coisa: uma direcao, o pulo alto e o corte.
// Os botoes do controle nos menus tambem saem daqui.
const TECLAS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyK']), CORTE = new Set(['ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyK']);
/** Quem aperta um pouco antes de tocar no bambu tambem acerta: o pedido espera este tempo. */
const ESPERA_PULO = .16, ESPERA_CORTE = .14, RAIO = 52, DESENHO = 32; // o dedo anda RAIO; a bolinha anda menos, para caber no circulo
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }

export function criarComandos(jogando: () => boolean) {
  const $ = (id: string) => document.getElementById(id)!, manche = $('manche'), bola = $('bola'), pulo = $('pulo'), corte = $('corte');
  const teclas = new Set<string>(); let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0, dedo = -1, x0 = 0, y0 = 0, dx = 0, dy = 0, puloAte = 0, corteAte = 0, segura = false, antesCorte = false;
  const agora = () => performance.now() / 1000;
  const pintar = () => { bola.style.transform = `translate(${dx * DESENHO}px,${dy * DESENHO}px)`; manche.classList.toggle('aceso', dedo >= 0); pulo.classList.toggle('aceso', segura); };
  const soltar = () => { teclas.clear(); dedo = -1; dx = dy = 0; puloAte = corteAte = 0; segura = false; pintar(); };
  addEventListener('keydown', e => {
    if (!TECLAS.has(e.code)) return; tocou = false; if (!jogando() || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.repeat) return;
    teclas.add(e.code); if (e.code === 'Space') puloAte = agora() + ESPERA_PULO; if (CORTE.has(e.code)) corteAte = agora() + ESPERA_CORTE;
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
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) { $('area').addEventListener(ev, e => { if (e.pointerId === dedo) { dedo = -1; dx = dy = 0; pintar(); } }); pulo.addEventListener(ev, () => { segura = false; pintar(); }); corte.addEventListener(ev, () => corte.classList.remove('aceso')); }
  pulo.addEventListener('pointerdown', e => { e.preventDefault(); pulo.setPointerCapture(e.pointerId); segura = true; puloAte = agora() + ESPERA_PULO; pintar(); });
  corte.addEventListener('pointerdown', e => { e.preventDefault(); corte.setPointerCapture(e.pointerId); corteAte = agora() + ESPERA_CORTE; corte.classList.add('aceso'); });
  // No computador, o clique na cena tambem corta.
  $('cena').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && jogando()) corteAte = agora() + ESPERA_CORTE; });
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? null;
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; },
    get temControle() { return !!controle(); },
    /** Para onde a pessoa aponta (y para a frente), se quer pulo alto e se quer cortar. */
    ler(): { x: number; y: number; alto: boolean; corte: boolean } {
      const p = controle(), b = (i: number) => !!p?.buttons[i]?.pressed, tem = (...k: string[]) => k.some(q => teclas.has(q)), eixo = (i: number) => { const v = p?.axes[i] ?? 0; return Math.abs(v) < .18 ? 0 : v; };
      const c = b(1) || b(2) || b(5) || b(7); if (c && !antesCorte) corteAte = agora() + ESPERA_CORTE; antesCorte = c;
      let x = Number(tem('KeyD', 'ArrowRight') || b(15)) - Number(tem('KeyA', 'ArrowLeft') || b(14)) + dx + eixo(0), y = Number(tem('KeyW', 'ArrowUp') || b(12)) - Number(tem('KeyS', 'ArrowDown') || b(13)) - dy - eixo(1); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      return { x, y, alto: teclas.has('Space') || segura || b(0) || puloAte > agora(), corte: corteAte > agora() };
    },
    /** O corte saiu: o mesmo pedido nao vale duas vezes. */
    cortou() { corteAte = 0; },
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
