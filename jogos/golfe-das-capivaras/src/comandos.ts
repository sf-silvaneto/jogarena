// Teclado, toque, mouse e controle viram os mesmos pedidos: mirar, trocar de taco, tacar, ver de cima e acelerar. Os botoes do controle nos menus tambem saem daqui.
const DIREITA = ['KeyD', 'ArrowRight'], ESQUERDA = ['KeyA', 'ArrowLeft'], TECLAS = new Set([...DIREITA, ...ESQUERDA, 'KeyW', 'KeyS', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'NumpadEnter', 'KeyV']);
export interface Botoes { passo: -1 | 0 | 1; confirma: boolean; fecha: boolean; pausa: boolean; lado: number }
export interface Pedidos { /** hora: quando a pessoa apertou, no relogio de performance.now(). */ tacar(hora: number): void; taco(passo: number): void; ver(): void; /** Quanto o dedo andou, em partes da largura da tela. */ arrastar(dx: number): void; /** A barra esta andando: o toque vale na hora em que encosta. */ correndo(): boolean }

export function criarComandos(jogando: () => boolean, tela: HTMLElement, p: Pedidos) {
  const teclas = new Set<string>(), $ = (id: string) => document.getElementById(id)!; let tocou = matchMedia('(hover:none) and (pointer:coarse)').matches, antes: boolean[] = [], repete = 0, segurando = 0, segura = false, ladoDoDedo = 0;
  let dedo: { id: number; x: number; x0: number; andou: boolean; usado: boolean } | null = null;
  const soltar = () => { teclas.clear(); dedo = null; segura = false; ladoDoDedo = 0; };
  addEventListener('keydown', e => {
    if (!TECLAS.has(e.code)) return; tocou = false; if (!jogando() || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); teclas.add(e.code); if (e.repeat) return;
    if (e.code === 'Space' || e.code.endsWith('Enter')) p.tacar(e.timeStamp); else if (e.code === 'KeyV') p.ver(); else if (e.code === 'KeyW' || e.code === 'ArrowUp') p.taco(-1); else if (e.code === 'KeyS' || e.code === 'ArrowDown') p.taco(1);
  });
  addEventListener('keyup', e => { teclas.delete(e.code); }); addEventListener('blur', soltar);
  // No campo: arrastar mira, tocar taca.
  tela.addEventListener('pointerdown', e => { if (dedo || !jogando() || e.button) return; e.preventDefault(); try { tela.setPointerCapture(e.pointerId); } catch { /* toque de teste */ } const usado = p.correndo(); dedo = { id: e.pointerId, x: e.clientX, x0: e.clientX, andou: false, usado }; segura = true; if (usado) p.tacar(e.timeStamp); });
  tela.addEventListener('pointermove', e => { if (dedo?.id !== e.pointerId || dedo.usado) return; if (Math.abs(e.clientX - dedo.x0) > 8) dedo.andou = true; if (dedo.andou) p.arrastar((e.clientX - dedo.x) / innerWidth); dedo.x = e.clientX; });
  const fim = (e: PointerEvent, vale: boolean) => { if (dedo?.id !== e.pointerId) return; const d = dedo; dedo = null; segura = false; if (vale && !d.andou && !d.usado) p.tacar(e.timeStamp); };
  tela.addEventListener('pointerup', e => fim(e, true)); tela.addEventListener('pointercancel', e => fim(e, false));
  // Os botoes da partida respondem ao encostar, e nao ao soltar: e a hora que conta na barra. O clique sem dedo vem do leitor de tela.
  const botao = (id: string, f: (hora: number) => void) => { const b = $(id); b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); f(e.timeStamp); }); b.addEventListener('click', e => { if (!e.detail) f(e.timeStamp); }); };
  botao('tacar', h => { segura = true; p.tacar(h); }); botao('taco-menos', () => p.taco(1)); botao('taco-mais', () => p.taco(-1)); botao('ver', () => p.ver());
  for (const [id, l] of [['mira-esq', -1], ['mira-dir', 1]] as const) { botao(id, () => { ladoDoDedo = l; }); }
  for (const ev of ['pointerup', 'pointercancel'] as const) addEventListener(ev, () => { ladoDoDedo = 0; if (!dedo) segura = false; });
  addEventListener('pointerdown', e => { tocou = e.pointerType === 'touch'; }, true); document.addEventListener('contextmenu', e => e.preventDefault());

  const controle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(g => g?.connected) : null) ?? null;
  return {
    /** Chame ao pausar e ao recomecar, para nada continuar apertado. */
    soltar,
    get toque() { return tocou; }, get temControle() { return !!controle(); },
    /** Quem segura durante o voo ve a bola chegar mais depressa. */
    get acelera() { return segura || teclas.has('Space') || teclas.has('Enter') || !!controle()?.buttons[0]?.pressed; },
    /** Para onde virar a mira, de -1 a 1. Comeca devagar, para o acerto fino, e ganha pressa em quem segura. */
    mirar(dt: number): number {
      const g = controle(), eixo = g?.axes[0] ?? 0, tem = (l: string[], b: number) => l.some(t => teclas.has(t)) || !!g?.buttons[b]?.pressed, lado = Number(tem(DIREITA, 15)) - Number(tem(ESQUERDA, 14)) || ladoDoDedo;
      if (lado) { segurando += dt; return lado * Math.min(1, .16 + segurando * segurando * .7); } segurando = 0; return Math.abs(eixo) > .15 ? Math.sign(eixo) * ((Math.abs(eixo) - .15) / .85) ** 2 : 0;
    },
    botoes(dt: number, emJogo: boolean): Botoes {
      const g = controle(), b = g ? g.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i];
      if (emJogo) { if (novo(0)) p.tacar(performance.now()); if (novo(4) || novo(13)) p.taco(1); if (novo(5) || novo(12)) p.taco(-1); if (novo(3)) p.ver(); }
      const y = (g?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); let passo: -1 | 0 | 1 = 0;
      repete -= dt; if (Math.abs(y) < .5) repete = 0; else if (repete <= 0) { passo = y > 0 ? 1 : -1; repete = .28; }
      const r = { passo, confirma: novo(0), fecha: novo(1), pausa: novo(9), lado: Number(novo(15)) - Number(novo(14)) };
      if (g && (b.some(Boolean) || g.axes.some(a => Math.abs(a) > .3))) tocou = false; antes = b; return r;
    },
  };
}
