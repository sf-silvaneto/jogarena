// O Toto: um boneco montado de partes desenhadas no mesmo espaco (300 x 330, com os pes em y = 322). As orelhas balancam, o rabo abana e a cara muda.
// Vem de Rufus Crush, de Brandon Hoult (MIT): game/src/rufus.rs.
import { prender, saltar, sorte, type Ponto } from './contas.ts';
import type { Efeitos } from './efeitos.ts';
import { BRANCO, type Fig, type Pincel } from './pincel.ts';

export type Humor = 'calmo' | 'feliz' | 'animado' | 'alerta' | 'triste' | 'dormindo' | 'confuso' | 'aflito' | 'orgulhoso' | 'pidao';
const PESCOCO = { x: 150, y: 182 }, RABO = { x: 208, y: 306 }, ORELHA = { x: 100, y: 60 };
/** Ritmo do rabo, do pulo e para onde a cabeca inclina (o segundo numero e quanto ela balanca, e o terceiro o ritmo). */
const JEITO: Record<Humor, [rabo: number, pulo: number, cabeca: number, balanco: number, ritmo: number]> = {
  calmo: [5, 0, 0, 0, 0], feliz: [17, 0, 0, .05, 5], animado: [24, 10.5, 0, .07, 9], alerta: [0, 0, 0, 0, 0], triste: [0, 0, .06, 0, 0], dormindo: [0, 0, .16, 0, 0], confuso: [2, 0, .34, 0, 0], aflito: [1.5, 0, -.05, 0, 0], orgulhoso: [14, 0, -.06, 0, 0], pidao: [3.2, 0, .13, 0, 0],
};
const ABANA: Record<Humor, [quanto: number, cai: number]> = { calmo: [.16, 0], feliz: [.42, -.08], orgulhoso: [.42, -.08], animado: [.55, -.12], triste: [0, .55], dormindo: [0, .55], aflito: [.05, .3], alerta: [0, -.25], confuso: [.08, 0], pidao: [.07, .42] };
const OLHOS: Record<Humor, string> = { calmo: 'open', confuso: 'open', dormindo: 'closed', feliz: 'happy', animado: 'happy', orgulhoso: 'happy', triste: 'sad', pidao: 'pitiful', alerta: 'wide', aflito: 'wide' };
const BOCA: Record<Humor, string> = { calmo: 'open', feliz: 'open', animado: 'open', triste: 'sad', aflito: 'sad', pidao: 'sad', dormindo: 'smile', alerta: 'smile', confuso: 'smile', orgulhoso: 'smile' };

export function criarToto(p: Pincel) {
  const { figs } = p, rodar = (v: Ponto, a: number) => { const s = Math.sin(a), c = Math.cos(a); return { x: v.x * c - v.y * s, y: v.x * s + v.y * c }; }, meio = (f: Fig): Ponto => ({ x: f.vx + f.vl / 2, y: f.vy + f.va / 2 });
  let humor: Humor = 'calmo', base: Humor = 'calmo', dura = 0, t = 0, pisca = 0, piscaEm = 2, rabo = 0, latidos = 0, late = 0, cabeca = 0, pulo = 0, orelha = 0, orelhaV = 0, segura: Fig | null = null, seguraPor = 0, zEm = 1;
  const eu = {
    /** Onde a cabeca e a boca ficaram no ultimo desenho, e a escala. */
    cabeca: { x: 0, y: 0 }, boca: { x: 0, y: 0 }, k: 1, caixa: { x: 0, y: 0, l: 0, a: 0 },
    fala: null as { texto: string; t: number; vida: number } | null,
    get humor() { return humor; },
    /** Uma reacao que passa; depois ele volta ao humor de descanso. */
    reagir(h: Humor, seg: number) { humor = h; dura = seg; },
    descansar(h: Humor) { base = h; if (dura <= 0) humor = h; },
    latir(n: number) { latidos = Math.min(4, latidos + n); },
    dizer(texto: string, seg: number) { eu.fala = { texto, t: 0, vida: seg }; },
    calar() { eu.fala = null; },
    segurar(f: Fig | null, seg: number) { segura = f; seguraPor = seg; },
    tocou: (x: number, y: number) => x > eu.caixa.x && x < eu.caixa.x + eu.caixa.l && y > eu.caixa.y && y < eu.caixa.y + eu.caixa.a,
    quadro(dt: number, fx: Efeitos) {
      t += dt; if (dura > 0 && (dura -= dt) <= 0) humor = base;
      if (pisca > 0) pisca -= dt; else if ((piscaEm -= dt) <= 0) { pisca = .13; piscaEm = sorte(1.8, 5); }
      if (late > 0) late -= dt; else if (latidos > 0) { latidos--; late = .21; }
      const [ra, pu, ca, ba, ri] = JEITO[humor]; rabo += ra * dt;
      if (pu > 0) pulo += pu * dt; else { const f = pulo % Math.PI; pulo = f > .05 ? pulo + 10.5 * dt : 0; if (pulo % Math.PI < f) pulo = 0; }
      cabeca += (ca + ba * Math.sin(t * ri) - cabeca) * (1 - Math.exp(-dt * 9));
      const alvo = (humor === 'alerta' ? .55 : humor === 'triste' || humor === 'dormindo' ? -.06 : humor === 'pidao' ? -.1 : humor === 'animado' || humor === 'feliz' ? .12 : 0) + Math.abs(Math.sin(pulo)) * .5 + (late > 0 ? .3 : 0);
      orelhaV += ((alvo - orelha) * 140 - orelhaV * 11) * dt; orelha += orelhaV * dt;
      if (seguraPor > 0 && (seguraPor -= dt) <= 0) segura = null;
      if (eu.fala && (eu.fala.t += dt) >= eu.fala.vida) eu.fala = null;
      if (humor === 'dormindo' && (zEm -= dt) <= 0) { zEm = .9; fx.letreiro('z', eu.cabeca.x + 34 * eu.k, eu.cabeca.y - 40 * eu.k, 30 * Math.max(.4, eu.k), BRANCO, 0x3b4a8a, 1.6).sobe = -26 * Math.max(.4, eu.k); }
      if (humor === 'animado' && Math.random() < dt * 5) fx.por(figs.p_heart!, eu.cabeca.x + sorte(-50, 50) * eu.k, eu.cabeca.y + sorte(-70, -30) * eu.k, { vx: sorte(-20, 20) * eu.k, vy: -60 * eu.k, giro: sorte(-.3, .3), lado: 34 * eu.k, cresce: 1.3, vida: .9 });
    },
    /** Sentado, com os pes em (x, chao). */
    pintar(x: number, chao: number, alto: number) {
      const k = eu.k = alto / 330, salto = Math.abs(Math.sin(pulo)) * 20, na = (q: Ponto): Ponto => ({ x: x + (q.x - 150) * k, y: chao + (q.y - 322 - salto) * k });
      const parte = (f: Fig, em: Ponto, giro: number, espelho = false, ey = 1) => { const q = na(em); p.fig(f, q.x, q.y, f.vl * k, f.va * k * ey, giro, BRANCO, 1, espelho); };
      const som = 1 - salto / 60; p.fig(figs.p_dot!, x, chao - 2 * k, 210 * k * som, 26 * k * som, 0, 0, .2 * som);
      const [quanto, cai] = ABANA[humor], ga = Math.sin(rabo) * quanto + cai, fr = figs.toto_tail!, mr = meio(fr), vr = rodar({ x: mr.x - RABO.x, y: mr.y - RABO.y }, ga); parte(fr, { x: RABO.x + vr.x, y: RABO.y + vr.y }, ga);
      // Respira dos pes para cima.
      const ar = humor === 'dormindo' ? .02 * Math.sin(t * 1.6) : .012 * Math.sin(t * 4.2), corpo = figs.toto_body!, mc = meio(corpo), pe = corpo.vy + corpo.va; parte(corpo, { x: mc.x, y: pe - (pe - mc.y) * (1 + ar) }, 0, false, 1 + ar);
      const tranco = late > 0 ? Math.sin(late / .21 * Math.PI) : 0, baixa = humor === 'triste' ? 7 : humor === 'dormindo' ? 12 : humor === 'pidao' ? 11 : 0, treme = humor === 'pidao' ? Math.sin(t * 31) * .7 : 0, gc = cabeca - tranco * .07;
      const cab = (q: Ponto): Ponto => { const v = rodar({ x: q.x - PESCOCO.x, y: q.y - PESCOCO.y }, gc); return { x: PESCOCO.x + v.x + treme, y: PESCOCO.y + v.y - ar * 170 - tranco * 9 + baixa }; };
      parte(figs.toto_head!, cab(meio(figs.toto_head!)), gc);
      const fo = figs.toto_ear!, mo = meio(fo), go = orelha + .03 * Math.sin(t * 2.7), e1 = rodar({ x: mo.x - ORELHA.x, y: mo.y - ORELHA.y }, go), e2 = rodar({ x: ORELHA.x - mo.x, y: mo.y - ORELHA.y }, -go);
      parte(fo, cab({ x: ORELHA.x + e1.x, y: ORELHA.y + e1.y }), gc + go); parte(fo, cab({ x: 300 - ORELHA.x + e2.x, y: ORELHA.y + e2.y }), gc - go, true);
      const olhos = figs['toto_eyes_' + (pisca > 0 && OLHOS[humor] === 'open' ? 'closed' : OLHOS[humor])]!; parte(olhos, cab(meio(olhos)), gc);
      const qual = late > 0 ? 'bark' : BOCA[humor], boca = figs['toto_mouth_' + qual]!, arfa = qual === 'open' ? .05 * Math.sin(t * 11) : 0, mb = meio(boca); parte(boca, cab({ x: mb.x, y: boca.vy + (mb.y - boca.vy) * (1 + arfa) }), gc, false, 1 + arfa);
      if (segura) { const q = na(cab({ x: 150, y: 170 })); p.cabe(segura, q.x, q.y, 82 * k, gc + .25); }
      eu.cabeca = na(cab({ x: 150, y: 100 })); eu.boca = na(cab({ x: 150, y: 165 })); eu.caixa = { x: x - 105 * k, y: chao - 300 * k, l: 210 * k, a: 300 * k };
    },
    /** O tamanho do balao, de 0 a 1, e quanto ele aparece. */
    get balao() { const f = eu.fala; if (!f) return null; const fim = prender((f.vida - f.t) / .2); return { texto: f.texto, k: saltar(f.t / .2) * (.6 + .4 * fim), forca: fim }; },
  };
  return eu;
}
export type Toto = ReturnType<typeof criarToto>;
