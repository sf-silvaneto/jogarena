// A mao que arremessa: pega a bola, leva, puxa ou pula, e solta. Tambem desenha os tracos por cima da quadra. As contas sao as do original.
// Os lugares da tela chegam em pontos; por dentro, tudo e fracao da altura, para o mesmo gesto valer igual em qualquer tela.
import { Hoops, type Bola, type Lugar } from './quadra/regras.js';
import type { Partida } from './partida.ts';

const { clamp } = Hoops;
interface Ponto { dx: number; dy: number; t: number }
/** id: o dedo, ou -1 para teclado e controle. ox, oy: quanto o dedo comecou longe da bola. */
interface Pega { id: number; x: number; y: number; desde: number; ox: number; oy: number; dx: number; dy: number; pontos: Ponto[]; pulo: boolean }

export interface Tela { l: number; a: number }
/** agora: o relogio do jogo, em ms. soltou: a bola saiu da mao. */
export function criarMao(o: { partida(): Partida; tela(): Tela; agora(): number; soltou(b: Bola): void; pegou(): void }) {
  let pega: Pega | null = null, bola: readonly number[] = [0, 0, 0], tracos = '';
  const p = o.partida, lugar = (): Lugar => p().lugar;
  const origem = () => { const { l, a } = o.tela(), { ball } = Hoops.view(lugar()); return [l / 2 + ball.x * a, a * (.5 + ball.y)] as const; };
  const pode = () => p().fase === 'pronto' && !p().acabou;
  function comecar(novo: Pega) { pega = novo; p().segura = true; o.pegou(); if (novo.pulo) subir(0); else levar(); }
  function cancelar() { pega = null; tracos = ''; p().segura = false; bola = p().mao(); }
  function solta(b: Bola) { pega = null; tracos = ''; bola = [b.x, b.y, b.z]; o.soltou(b); }

  /** O arco que a bola faria, so na descida, com o vento. A cesta e a tabela ainda contam no voo de verdade. */
  function arco(b: Bola) {
    const { l, a } = o.tela(), { eye } = Hoops.view(lugar()), { cos: c, sin: s } = Hoops.view(lugar()); let svg = '';
    for (let i = 0; i < 420; i++) {
      b.vx += b.wind * Hoops.step; b.vy -= 9.81 * Hoops.step; b.x += b.vx * Hoops.step; b.y += b.vy * Hoops.step; b.z += b.vz * Hoops.step; if (b.vy >= 0) continue;
      const x = b.x - eye[0]!, z = b.z - eye[2]!, k = .84 * a / (-x * s - z * c), px = (l / 2 + (x * c - z * s) * k).toFixed(1), y = a / 2 + (eye[1]! - b.y) * k, py = y.toFixed(1);
      if (b.z <= 0 || b.y < 1.6) return svg + `<circle cx="${px}" cy="${py}" r="${clamp(.07 * k, 5, 14).toFixed(1)}" stroke="#ffe081" stroke-width="2.5"/>`;
      if (i % 8 === 0 && y > a * .2) svg += `<circle cx="${px}" cy="${py}" r="2.7" fill="#fff3cd"/>`;
    }
    return svg;
  }
  function levar() {
    if (!pega || pega.pulo) return; const { dx, dy, ox, oy } = pega;
    if (p().estilo !== 'estilingue') { bola = Hoops.held(lugar(), dx + ox, dy + oy); return; }
    const baixo = Math.max(0, dy), vale = baixo > .03, b = Hoops.sling(lugar(), dx, baixo), { a } = o.tela(), x = pega.x + dx * a, y = pega.y + dy * a; bola = [b.x, b.y, b.z];
    tracos = `<path d="M${pega.x.toFixed(1)} ${pega.y.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}" stroke-width="3"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" stroke-width="2"/>` + (vale ? arco(b) : '');
  }
  function subir(t: number) {
    const [x, y] = origem(), alto = Hoops.rise(t), k = Hoops.view(lugar()).ball.scale * o.tela().a, cy = (y - k * alto).toFixed(1), r = k * Hoops.R + 6, perto = Math.abs(t - 1) < .115, m = p().mao();
    bola = [m[0], m[1] + alto, m[2]];
    tracos = `<circle cx="${x.toFixed(1)}" cy="${cy}" r="${r.toFixed(1)}" stroke-width="2" opacity=".8"/><circle cx="${x.toFixed(1)}" cy="${cy}" r="${(r + Math.abs(t - 1) * o.tela().a * .1).toFixed(1)}" stroke="${perto ? '#7bffbf' : '#ffce65'}" stroke-width="${perto ? 6 : 4}"/>`;
  }
  /** 0 ao sair do chao, 1 no alto, 2 de volta. */
  const altura = (ms: number) => clamp((ms - pega!.desde) / 1000 / Hoops.apex(lugar()), 0, 2);
  const vazia = (id: number, x: number, y: number, pulo: boolean, ms = 0): Pega => ({ id, x, y, desde: pulo ? o.agora() : ms, ox: 0, oy: 0, dx: 0, dy: 0, pontos: [], pulo });

  return {
    pode, cancelar, origem,
    get segura() { return !!pega; }, get id() { return pega?.id ?? null; }, get bola() { return bola; }, get tracos() { return tracos; },
    /** Onde o pulo esta: subindo, na hora de soltar ou caindo. Vazio fora do pulo. */
    get pulo() { if (!pega?.pulo) return ''; const t = altura(o.agora()); return Math.abs(t - 1) < .115 ? 'solte' : t < 1 ? 'subindo' : 'caindo'; },
    get puxando() { return !!pega && !pega.pulo && p().estilo === 'estilingue' && pega.dy > .03; },
    /** Chame quando a partida muda de lugar ou recomeca. */
    descansar() { if (!pega) bola = p().mao(); },
    // --- mouse e dedo
    apertar(id: number, x: number, y: number, ms: number) {
      if (!pode() || pega) return; const [bx, by] = origem(), { a } = o.tela(), n = vazia(id, x, y, p().estilo === 'pulo', ms);
      if (Math.hypot(x - bx, y - by) > a * Hoops.view(lugar()).ball.scale * Hoops.R * 1.1) { n.ox = (x - bx) / a; n.oy = (y - by) / a; }
      n.pontos.push({ dx: 0, dy: 0, t: ms }); comecar(n);
    },
    arrastar(id: number, x: number, y: number, ms: number) {
      if (pega?.id !== id || pega.pulo) return; const { a } = o.tela(); pega.dx = (x - pega.x) / a; pega.dy = (y - pega.y) / a;
      const u = pega.pontos.at(-1); if (!u || u.dx !== pega.dx || u.dy !== pega.dy) pega.pontos.push({ dx: pega.dx, dy: pega.dy, t: ms }); if (pega.pontos.length > 256) pega.pontos.shift(); levar();
    },
    levantar(id: number, ms: number) {
      if (pega?.id !== id) return; const { dx, dy, pontos, desde } = pega, s = lugar();
      if (pega.pulo) { solta(Hoops.jump(s, altura(o.agora()))); return; }
      if (p().estilo === 'estilingue') { if (dy <= .03) cancelar(); else solta(Hoops.sling(s, dx, dy)); return; }
      if (-dy < .045) { cancelar(); return; }
      // So os ultimos 120 ms dizem a velocidade: segurar a bola parada antes nao pode enfraquecer o arremesso.
      const primeiro = pontos.find(q => q.t >= ms - 120) ?? pontos.at(-1)!, andou = primeiro.dy - dy > .025, sobe = andou ? primeiro.dy - dy : -dy, seg = (ms - (andou ? primeiro.t : desde)) / 1000;
      const metade = pontos.find(q => q.dy <= dy / 2), curva = metade ? dx * metade.dy / dy - metade.dx : 0;
      solta(Hoops.flick(s, dx * sobe / -dy, sobe, seg, bola, curva));
    },
    // --- teclado e controle: sem gesto, o jeito de deslizar vira pulo
    pular() { if (!pode() || pega) return; const [x, y] = origem(); comecar(vazia(-1, x, y, true)); },
    /** Puxa o elastico aos poucos. A primeira puxada ja comeca na forca que chega a cesta em linha reta. */
    puxar(dx: number, dy: number) {
      if (!pega) { if (!pode()) return; const [x, y] = origem(), n = vazia(-1, x, y, false); n.dy = .105; comecar(n); }
      if (pega!.id !== -1) return; pega!.dx = clamp(pega!.dx + dx, -.29, .29); pega!.dy = clamp(pega!.dy + dy, 0, .25); levar();
    },
    soltarTecla() { if (pega?.id !== -1) return; if (pega.pulo) solta(Hoops.jump(lugar(), altura(o.agora()))); else if (pega.dy > .03) solta(Hoops.sling(lugar(), pega.dx, pega.dy)); else cancelar(); },
    quadro() { if (pega?.pulo) subir(altura(o.agora())); },
  };
}
