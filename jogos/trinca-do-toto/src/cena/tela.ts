// A tela: onde fica cada coisa, em pe e deitado, e o desenho de cada quadro. As figuras vao pelo pincel (WebGL); os letreiros, por um canvas comum em cima.
// O desenho das pecas e o tabuleiro sao os de Rufus Crush, de Brandon Hoult (MIT): game/src/play.rs. A posicao deitada, para computador, e da Jogarena.
import { capituloDe, lugarDo, type Lugar } from '../regras/fases.ts';
import { CASAS, casa, COLUNAS, colunaDe, LINHAS, linhaDe } from '../regras/tabuleiro.ts';
import type { Som } from '../sintese.ts';
import { CORES, luzDo } from '../textos.ts';
import { pintarAmbiente, pintarManchas } from './ambiente.ts';
import { entrar, entre, prender, sair, saltar, suave, tremer, type Ponto } from './contas.ts';
import { COR_DA_PECA, criarCoreografia, NOME_DA_FIG, OURO, PIDAO_FIM, type Lugares, type Peca } from './coreografia.ts';
import { criarEfeitos, pulo } from './efeitos.ts';
import { BRANCO, BRILHO, criarPincel, iluminar, LUZ, misturar, NORMAL } from './pincel.ts';
import { criarToto } from './toto.ts';

const RETO = Math.PI / 2, LETRA = '"Lilita One",Rubik,system-ui,sans-serif';
export interface Medidas { l: number; a: number; nitidez: number; /** Bordas seguras do aparelho. */ topo: number; pe: number; esq: number; dir: number; /** Ate onde desce o placar, e a altura da barra da disparada. */ placar: number; barra: number; /** Enfeites que pesam: manchas de luz e reflexo. */ rico: boolean; /** Nos menus, onde comeca o titulo; na partida, -1. */ titulo: number }
export interface Opcoes { calmo(): boolean; tocar(s: Som, alto?: number): void; vibrar(forca: number, ms: number): void; alvo(i: number): Ponto; parou(): void; acabou(ganhou: boolean): void }
interface Pronta { q: Peca; x: number; y: number; lado: number; t: number; sx: number; sy: number; giro: number; a: number; clarao: number }

export async function criarTela(cv: HTMLCanvasElement, cl: HTMLCanvasElement, o: Opcoes) {
  const p = await criarPincel(cv), { figs } = p, g = cl.getContext('2d')!, fx = criarEfeitos(p, o.calmo), toto = criarToto(p);
  const L: Lugares = { u: 1, c: 40, bx: 0, by: 0, palco: { x: 0, y: 0, l: 1, a: 1 }, linhas: [0, LINHAS - 1] };
  let M: Medidas = { l: 1, a: 1, nitidez: 1, topo: 0, pe: 0, esq: 0, dir: 0, placar: 90, barra: 48, rico: true, titulo: -1 }, emPe = true, T = { x: 0, chao: 0, alto: 100 }, pf = 1, lugar: Lugar = 'quintal', cima = 0, baixo = 0, luz = BRANCO, tinhaLetra = false;
  const dan = criarCoreografia({ lugares: L, fx, toto, figs, tocar: o.tocar, vibrar: o.vibrar, alvo: o.alvo, parou: o.parou, acabou: o.acabou });
  /** Cursor do teclado e do controle, e a peca escolhida. */
  const mao = { cursor: -1, pega: -1 };

  function medir(m: Medidas) {
    M = m; const { l, a } = m; emPe = l < a * .95; pf = m.nitidez;
    const lp = Math.round(l * pf), ap = Math.round(a * pf); if (cv.width !== lp || cv.height !== ap) { cv.width = cl.width = lp; cv.height = cl.height = ap; } arrumar();
  }
  function arrumar() {
    const { l, a, topo, pe, esq, dir, placar, barra } = M, usa = L.linhas[1] - L.linhas[0] + 1, util = l - esq - dir;
    if (emPe) {
      const u = L.u = prender(Math.min(l / 390, a / 720), .75, 1.7), fim = a - pe - barra - 10 * u; let palco = Math.max(placar + 30 * u, topo + prender(a * .24, 140 * u, 215 * u));
      const cabe = (h: number) => prender(Math.min((util - 12) / COLUNAS, (fim - h - 8 * u) / usa), 8, 96), folga = fim - palco - 8 * u - usa * cabe(palco); palco += prender(folga * .5, 0, 80 * u); L.c = cabe(palco);
      L.palco = { x: 0, y: 0, l, a: palco }; L.bx = esq + (util - L.c * COLUNAS) / 2; L.by = palco + 8 * u + (fim - palco - 8 * u - usa * L.c) / 2 - L.linhas[0] * L.c;
      const alto = Math.min((palco - topo) * .64, 170 * u); T = { x: esq + Math.max(8, 10 * u) + alto * .32, chao: palco - 12 * u, alto };
    } else {
      const u = L.u = prender(a / 760, .62, 1.6), meio = l * .66; L.c = prender(Math.min((a - topo - pe - 22 * u) / usa, (l * .34 - dir - 66) / 3.5, 104), 8, 104);
      L.palco = { x: 0, y: 0, l, a }; L.bx = meio - L.c * 3.5; L.by = topo + (a - topo - pe - usa * L.c) / 2 - L.linhas[0] * L.c;
      const coluna = L.bx - esq - 24 * u, chao = a - pe - barra - 22 * u; T = { x: esq + coluna / 2, chao, alto: Math.min(chao - placar - 46 * u, a * .5, coluna * .95) };
    }
    // Nos menus o Toto sai de tras do texto: em pe, senta em cima do titulo; deitado, vai para a frente do tabuleiro.
    if (M.titulo >= 0) { if (emPe) { const chao = Math.min(T.chao, M.titulo + 4), alto = Math.min(chao - topo - 14, T.alto * 1.15); T = { x: l - dir - alto * .5 - 6, chao, alto }; } else { const alto = a * .52; T = { x: l - dir - alto * .5, chao: a - pe - 8, alto }; } }
  }
  function vestir() { const c = capituloDe(dan.partida.numero), [t, b] = CORES[lugarDo(c)]; lugar = lugarDo(c); luz = luzDo(c); cima = iluminar(t, luz); baixo = iluminar(b, luz); return p.trocarCenario(lugar, L.palco.l, L.palco.a, pf); }
  const temOsso = () => dan.partida.fase.objetivos.some(q => q.e === 'ossos');

  // --- as pecas
  function prontas(tr: Ponto): Pronta[] {
    const { dica, fase, t } = dan, paradas: Pronta[] = [], soltas: Pronta[] = [];
    for (const q of dan.pecas) {
      let { x, y } = q, k = 1, a = 1, giro = 0;
      if (q.cai) { a = prender((q.y - (dan.partida.tab.topoDe(Math.round(q.x)) - 1)) / .55); if (a <= 0) continue; }
      if (q.de && fase.e === 'mistura') { const v = suave(fase.t / .6), puxa = Math.sin(v * Math.PI); x = entre(entre(q.de.x, q.x, v), COLUNAS / 2 - .5, puxa * .45); y = entre(entre(q.de.y, q.y, v), (L.linhas[0] + L.linhas[1]) / 2, puxa * .45); giro = puxa * 1.2 * (q.id % 2 ? -1 : 1); }
      if (q.some) { const v = Math.min(1, q.some.t / .22), e = entrar(v); if (q.some.para) { x = entre(x, q.some.para.x, e); y = entre(y, q.some.para.y, e); k = 1 - .55 * e; a = 1 - e * .5; } else { k = v < .35 ? 1 + .3 * (v / .35) : 1.3 * (1 - (v - .35) / .65); giro = v * .5; a = 1 - e; } }
      if (q.nasceu < .4) k *= saltar(q.nasceu / .4); if (q.treme < .35) x += tremer(q.treme, 55, 9) * .07; if (q.mexe < .6) giro += tremer(q.mexe, 22, 6) * .16;
      if (dica) { const i = casa(Math.round(q.x), Math.round(q.y)), outra = i === dica.a ? dica.b : i === dica.b ? dica.a : -1; if (outra >= 0) { const v = .5 + .5 * Math.sin(t * 6.5); x += (colunaDe(outra) - q.x) * .13 * v; y += (linhaDe(outra) - q.y) * .13 * v; k *= 1 + .06 * v; } }
      // Achata ao pousar, com os pes no lugar.
      const am = q.pousou < .5 ? tremer(q.pousou, 26, 9) * .17 : 0, c = dan.em(x, y), lado = L.c * .95 * k;
      (q.cai || q.some || q.nasceu < .4 || q.de ? soltas : paradas).push({ q, x: c.x + tr.x, y: c.y + tr.y + lado * .5 * am, lado, t: t + q.id * .37, sx: 1 + am * .8, sy: 1 - am, giro, a, clarao: q.clarao / .35 });
    }
    return paradas.concat(soltas);
  }
  function luzDaPeca({ q: { item: i }, x, y, lado: s, t, a }: Pronta) {
    if (i.e === 'peca' && (i.poder === 'linha' || i.poder === 'coluna')) { const v = .6 + .3 * Math.sin(t * 6); p.fig(figs.glow!, x, y, s * 1.75, s * 1.75, 0, COR_DA_PECA[i.tipo]!, a * v); p.fig(figs.streak!, x, y, s * 2.1, s * .36, i.poder === 'linha' ? 0 : RETO, BRANCO, a * .4 * v); }
    else if (i.e === 'peca' && i.poder === 'bomba') p.fig(figs.glow!, x, y, s * 2, s * 2, 0, 0xff8a2a, a * (.55 + .25 * Math.sin(t * 5)));
    else if (i.e === 'dourado') { p.fig(figs.rays!, x, y, s * 2.5, s * 2.5, t * .5, OURO, a * .6); p.fig(figs.rays!, x, y, s * 1.9, s * 1.9, -t * .35, 0xfff2b8, a * .45); p.fig(figs.glow!, x, y, s * 1.7, s * 1.7, 0, OURO, a * .6); }
    else if (i.e === 'osso') p.fig(figs.glow!, x, y, s * 1.5, s * 1.5, 0, 0xfff2b8, a * .5);
  }
  function corpoDaPeca({ q: { item: i }, x, y, lado: s, t, sx, sy, giro, a }: Pronta) {
    if (i.e === 'peca') { if (i.poder === 'bomba') { const v = s * 1.22 * (1 + .07 * Math.sin(t * 5)); p.fig(figs.fx_burst!, x, y, v, v, t * .6, BRANCO, a); } const k = i.poder ? .86 : 1; p.fig(figs[NOME_DA_FIG[i.tipo]!]!, x, y, s * sx * k, s * sy * k, giro, BRANCO, a); }
    else if (i.e === 'dourado') p.fig(figs.super!, x, y, s * sx, s * sy, giro + .07 * Math.sin(t * 3), BRANCO, a); else if (i.e === 'osso') p.fig(figs.bone!, x, y, s * sx, s * sy, giro + .06 * Math.sin(t * 2.4), BRANCO, a); else p.fig(i.vida >= 2 ? figs.box2! : figs.box!, x, y, s * sx, s * sy, giro, BRANCO, a);
  }
  function sinalDaPeca({ q: { item: i }, x, y, lado: s, t, a }: Pronta) {
    if (i.e === 'peca' && (i.poder === 'linha' || i.poder === 'coluna')) { const d = s * (.42 + .05 * Math.sin(t * 7)), r = i.poder === 'linha' ? 0 : RETO, dx = r ? 0 : d, dy = r ? d : 0, w = s * .42; p.fig(figs.fx_arrow!, x + dx, y + dy, w, w, r, BRANCO, a); p.fig(figs.fx_arrow!, x - dx, y - dy, w, w, r + Math.PI, BRANCO, a); }
    else if (i.e === 'dourado') { const v = t * 1.7 % 1, ang = Math.floor(t * 1.7) * 2.4, k = s * .3 * Math.sin(v * Math.PI); p.fig(figs.p_spark!, x + Math.cos(ang) * s * .36, y + Math.sin(ang) * s * .36, k, k, 0, BRANCO, a); }
  }
  function tabuleiro(tr: Ponto) {
    const { tab } = dan.partida, { u, c } = L, { t } = dan, em = (i: number) => { const q = dan.em(colunaDe(i), linhaDe(i)); return { x: q.x + tr.x, y: q.y + tr.y }; }; let x0 = COLUNAS, x1 = -1;
    for (let i = 0; i < CASAS; i++) if (tab.existe[i]) { x0 = Math.min(x0, colunaDe(i)); x1 = Math.max(x1, colunaDe(i)); }
    // Uma bandeja de vidro, onde o tabuleiro inteiro fica.
    const a = em(casa(x0, L.linhas[0])), z = em(casa(x1, L.linhas[1])), folga = c * .5 + (emPe ? 5 : 9) * u, B = { x: a.x - folga, y: a.y - folga, l: z.x - a.x + folga * 2, a: z.y - a.y + folga * 2 }, r = 20 * u, pill = figs.pill!;
    p.nove(pill, B.x, B.y + 5 * u, B.l, B.a, 30, r, 0, .22); p.nove(pill, B.x, B.y, B.l, B.a, 30, r, misturar(baixo, 0, .45), emPe ? .5 : .62); p.nove(pill, B.x + 2 * u, B.y + 2 * u, B.l - 4 * u, B.a * .5, 30, r, BRANCO, .07);
    const clara = misturar(0xfffaec, cima, .07), escura = misturar(0xf6e7c4, cima, .2);
    for (let i = 0; i < CASAS; i++) if (tab.existe[i]) { const q = em(i); p.fig(figs.tile!, q.x, q.y + 2.5 * u, c * 1.12, c * 1.12, 0, 0x1a1206, .3); }
    for (let i = 0; i < CASAS; i++) if (tab.existe[i]) { const q = em(i); p.fig(figs.tile!, q.x, q.y, c, c, 0, (colunaDe(i) + linhaDe(i)) % 2 ? escura : clara); }
    for (let i = 0; i < CASAS; i++) if (dan.lama[i]) { const q = em(i); p.fig(dan.lama[i]! >= 2 ? figs.mud2! : figs.mud1!, q.x, q.y, c * .98, c * .98); }
    if (temOsso()) for (let x = 0; x < COLUNAS; x++) { const y = tab.fundoDe(x); if (y < 0) continue; const q = dan.em(x, y + .62 + .06 * Math.sin(t * 4 + x)); p.fig(figs.fx_arrow!, q.x + tr.x, q.y + tr.y, c * .34, c * .34, RETO, 0xfff4d6, .9); }
    if (mao.cursor >= 0) { const q = em(mao.cursor); p.fig(figs.sel!, q.x, q.y, c * 1.08, c * 1.08, 0, 0x1a1206, .55); p.fig(figs.sel!, q.x, q.y, c * 1.02, c * 1.02, 0, mao.pega === mao.cursor ? OURO : BRANCO); }
    if (mao.pega >= 0) { const q = em(mao.pega), s = c * (1.06 + .05 * Math.sin(t * 8)); p.fig(figs.sel!, q.x, q.y, s, s, 0, OURO); }
    // A luz embaixo de tudo, depois as pecas, que pegam o reflexo, e por cima os sinais.
    const l = prontas(tr); p.jeito(LUZ); l.forEach(luzDaPeca); p.jeito(BRILHO); l.forEach(corpoDaPeca); p.jeito(NORMAL); l.forEach(sinalDaPeca); p.jeito(LUZ); for (const d of l) if (d.clarao > 0) p.fig(figs.glow!, d.x, d.y, d.lado * 1.7, d.lado * 1.7, 0, BRANCO, d.clarao); p.jeito(NORMAL);
    const { dica } = dan; if (dica && dan.ensina) { const k = t * .9 % 1, v = suave((k - .25) / .45), de = em(dica.a), para = em(dica.b); p.fig(figs.pointer!, entre(de.x, para.x, v) + c * .12, entre(de.y, para.y, v) + c * .6, c * 1.1, c * 1.1, -.25, BRANCO, k > .85 ? 1 - (k - .85) / .15 : Math.min(1, k / .12)); }
  }
  /** Os bichos e brinquedos que aparecem no cenario. */
  function visita(naFrente: boolean) {
    const v = dan.visita; if (!v) return; const { u, palco: s } = L, { tipo, t } = v, q = 44 * u * (emPe ? 1 : 1.5), fim = emPe ? s.l : L.bx + L.c, cerca = s.y + s.a * .56, vem = (a: number, b: number, c: number) => t < a ? saltar(t / a) : t > b ? 1 - entrar((t - b) / c) : 1;
    if (tipo === 1 && !naFrente) { const k = t / 2.2; p.fig(figs.squirrel!, entre(fim + q, -q, k), cerca - q * .3 - Math.abs(Math.sin(t * 13)) * 10 * u, q, q, Math.sin(t * 13) * .12, BRANCO, 1, true); }
    if (tipo === 2 && !naFrente) { const k = t < .6 ? sair(t / .6) : vem(0, 2.3, .6); p.fig(figs.cat!, emPe ? s.l * .43 : T.x + T.alto * .55, cerca + q * .9 - q * 1.15 * k, q * 1.1, q * 1.1); }
    if (tipo === 0 && naFrente) { const k = t / 2; p.fig(figs.ball!, entre(fim + q, -q, k), T.chao - q * .35 - Math.abs(Math.sin(t * 6.5)) * 46 * u * (1 - k * .6), q * .8, q * .8, -t * 9); }
    if (tipo === 6 && naFrente) p.cabe(figs.stick!, toto.boca.x + 4 * u, toto.boca.y + T.alto * .09, T.alto * .98 * vem(.4, 2.5, .5), .62 + Math.sin(t * 6) * .07);
    if (tipo === 4 && naFrente) p.fig(figs.poodle!, T.x + T.alto * .62, T.chao + q * .75 - q * 1.05 * vem(.5, 2.2, .6), q * 1.2, q * 1.2, Math.sin(t * 5) * .08);
  }

  // --- letras
  const cor = (c: number, a: number) => `rgba(${c >> 16 & 255},${c >> 8 & 255},${c & 255},${a})`, fonte = (n: number) => { g.font = `${n}px ${LETRA}`; };
  /** Uma linha com o meio em (x, y). Se nao cabe em `larga`, encolhe. */
  function escrever(texto: string, x: number, y: number, n: number, c: number, a: number, borda = -1, giro = 0, larga = M.l - 16) {
    if (a <= .01 || n < 1) return; fonte(n); const w = g.measureText(texto).width, k = Math.min(1, larga / Math.max(1, w + n * .3)); w * k / 2 + 6 > Math.min(x, M.l - x) && w * k < M.l - 12 && (x = prender(x, w * k / 2 + 8, M.l - w * k / 2 - 8));
    g.save(); g.translate(x, y); if (giro) g.rotate(giro); g.scale(k, k); g.globalAlpha = a; if (borda >= 0) { g.lineWidth = Math.max(2.4, n * .19); g.strokeStyle = cor(borda, 1); g.strokeText(texto, 0, n * .05); g.strokeText(texto, 0, 0); } g.fillStyle = cor(c, 1); g.fillText(texto, 0, 0); g.restore();
  }
  function quebrar(texto: string, n: number, larga: number) { fonte(n); const l: string[] = []; let linha = ''; for (const w of texto.split(' ')) { const x = linha ? `${linha} ${w}` : w; if (linha && g.measureText(x).width > larga) { l.push(linha); linha = w; } else linha = x; } l.push(linha); return l; }
  let balaoPronto: (() => void) | null = null;
  /** O balao de fala. aoLado: sai da direita da cabeca, para caber embaixo do placar. */
  function balao(esq: number, dir: number, teto: number, aoLado: boolean) {
    const b = toto.balao; balaoPronto = null; if (!b || b.k <= .01) return; const u = Math.max(.9, L.u), n = 15 * u, linhas = quebrar(b.texto, n, 150 * u), tw = Math.max(...linhas.map(l => g.measureText(l).width)), bl = Math.max(46 * u, tw + 24 * u) * b.k, ba = (linhas.length * n * 1.15 + 18 * u) * b.k, rabo = 15 * u * b.k, cab = toto.cabeca, k = toto.k; let x: number, y: number;
    if (aoLado) { x = Math.min(cab.x + 92 * k + rabo * .5, dir - bl); y = prender(cab.y - ba * .4, teto, Math.max(teto, T.chao - ba)); p.nove(figs.bubble!, x, y, bl, ba, 30, 13 * u * b.k, BRANCO, b.forca); p.fig(figs.bubble_tail!, x - rabo * .28, prender(cab.y, y + 12 * u, y + ba - 12 * u), rabo, rabo, RETO, BRANCO, b.forca); }
    else { const ax = cab.x + 52 * k, ay = cab.y - 58 * k; x = prender(ax - 14 * u, esq, Math.max(esq, dir - bl)); y = Math.max(teto, ay - ba); p.nove(figs.bubble!, x, y, bl, ba, 30, 13 * u * b.k, BRANCO, b.forca); p.fig(figs.bubble_tail!, prender(ax, x + 14 * u, Math.max(x + 14 * u, x + bl - 14 * u)), y + ba + rabo * .28, rabo, rabo, 0, BRANCO, b.forca); }
    balaoPronto = () => linhas.forEach((l, i) => escrever(l, x + bl / 2, y + (9 * u + n * 1.15 * (i + .5)) * b.k, n * b.k, 0x22283f, b.forca));
  }

  function desenhar() {
    const { l, a, rico } = M, { u, c, palco: s } = L, { t, fase, faixa, au } = dan, tr = fx.tremida, figura = rico && !o.calmo(); g.setTransform(pf, 0, 0, pf, 0, 0); if (tinhaLetra) g.clearRect(0, 0, l, a); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; tinhaLetra = false;
    p.comecar(l, a, t, figura);
    if (emPe) {
      p.degrade(0, 0, l, a, cima, 1, baixo); for (let i = 0; i < 16; i++) p.fig(figs.p_paw!, i * .618034 % 1 * l, s.a + (i * .372 + .11) % 1 * (a - s.a), 30 * u, 30 * u, i * 1.3, BRANCO, .055);
      if (rico) pintarManchas(p, 0, s.a, l, a - s.a, o.calmo() ? 0 : t, u, misturar(cima, BRANCO, .45)); p.degrade(0, a - 170 * u, l, 170 * u, 0, 0, 0, .24);
      p.cenario(s.x, s.y, s.l, s.a, luz); pintarAmbiente(p, lugar, s.x, s.y, s.l, s.a, t, u); p.degrade(0, s.a - 1, l, 14 * u, 0, .22, 0, 0);
    } else { p.degrade(0, 0, l, a, cima, 1, baixo); p.cenario(0, 0, l, a, luz); pintarAmbiente(p, lugar, 0, 0, l, a, t, u * 1.6); p.degrade(0, a * .6, l, a * .4, 0, 0, 0, .28); }
    const pede = fase.e === 'pede' ? fase : null;
    const menu = M.titulo >= 0; if (!menu) visita(false); if (!pede && (!menu || emPe)) toto.pintar(T.x, T.chao, T.alto); if (!menu) visita(true); tabuleiro(tr); if (menu && !emPe) toto.pintar(T.x, T.chao, T.alto);
    for (const r of dan.corridas) {
      const { p: q, tras } = dan.lugarDaCorrida(r), agua = dan.naAgua(), f = figs[`toto_${agua ? 'swim' : 'run'}${Math.floor(r.t * (agua ? 9 : 15)) % 2 + 1}`]!, w = c * 2.1, h = w * f.a / f.l, x = q.x + tr.x - tras.x * c * .15, y = q.y + tr.y - tras.y * c * .15;
      if (!agua) { p.jeito(LUZ); p.fig(figs.streak!, x - tras.x * c * 1.7, y - tras.y * c * 1.7, c * 3, c * .62, Math.atan2(tras.y, tras.x) + Math.PI, 0xffe9a8, .6); p.fig(figs.glow!, x, y, c * 2.4, c * 1.7, 0, 0xffd27a, .35); p.jeito(NORMAL); }
      if (r.deitada) p.fig(f, x, y - c * .08, w, h, 0, BRANCO, 1, r.lado < 0); else p.fig(f, x, y, w, h, RETO * r.lado);
    }
    for (const b of dan.buscas) { const q = dan.lugarDaBusca(b); p.fig(figs.glow!, q.x, q.y, c * .9, c * .9, 0, OURO, .8); p.fig(figs.p_paw!, q.x, q.y, c * .42, c * .42, b.t * 9); }
    if (!pede) fx.pintar();
    if (au) { const v = 1 - prender((au.t - .4) / .3), d = c * (au.grande ? 4.6 : 3.3) * saltar(au.t / .16); p.fig(figs.fx_burst!, au.x + tr.x, au.y + tr.y, d, d, au.t * 1.5, BRANCO, v); }
    for (const v of dan.voos) { const k = suave(v.t / v.dura), mx = (v.de.x + v.para.x) / 2 + (v.para.y - v.de.y) * .18, my = (v.de.y + v.para.y) / 2 - 40 * u; p.cabe(v.f, entre(entre(v.de.x, mx, k), entre(mx, v.para.x, k), k), entre(entre(v.de.y, my, k), entre(my, v.para.y, k), k), v.lado * (1 - .45 * k), k * 2, BRANCO, .95); }
    // A faixa fica no alto do tabuleiro.
    const fk = faixa ? saltar(faixa.t / .3) : 0, fa = faixa ? 1 - prender((faixa.t - 1.7) / .5) : 0, fx0 = L.bx + c * COLUNAS / 2, fy = L.by + c * (L.linhas[0] + .6), fl = Math.min(l * .92, c * 6.6) * fk; if (faixa) p.fig(figs.ribbon!, fx0, fy + 6 * u, fl, fl * .28, 0, BRANCO, fa);
    if (!pede) balao(M.esq, emPe ? l - M.dir : L.bx - 14 * u, M.placar + 6 * u, emPe);
    if (fx.clarao > 0) p.degrade(0, 0, l, a, BRANCO, Math.min(1, fx.clarao) * .8);
    if (pede) pidao(pede.t, pede.deu);
    p.terminar();

    if (au) { const v = 1 - prender((au.t - .4) / .3), d = c * (au.grande ? 4.6 : 3.3) * saltar(au.t / .16); escrever(au.grande ? 'AU AU!' : 'AU!', au.x + tr.x, au.y + tr.y, d * (au.grande ? .24 : .3), BRANCO, v, 0xc2260a, -.12); tinhaLetra = true; }
    if (!pede) for (const q of fx.letreiros) if (q.t >= 0) { const { lado, forca } = pulo(q); escrever(q.texto, q.x, q.y, lado, q.cor, forca, q.borda, q.giro, q.lado > 22 * u ? Math.min(l - 16, c * COLUNAS * 1.12) : l - 16); tinhaLetra = true; }
    if (faixa) { escrever(faixa.texto, fx0, fy - fl * .012, 26 * u * fk * Math.min(1.3, Math.max(1, c / 60)), BRANCO, fa, 0x7d0f1b, 0, fl * .74); tinhaLetra = true; }
    if (pede) { letrasDoPidao(pede.t, pede.deu); tinhaLetra = true; }
    if (balaoPronto) { balaoPronto(); tinhaLetra = true; }
  }

  // --- o olhar pidao, de perto
  const focoDoPidao = (t: number) => { const { l, a } = M, u = L.u, some = entrar(prender((t - (PIDAO_FIM - .4)) / .4)), alto = Math.min(a * .4, 320 * u); return { x: l / 2, a, u, some, forca: sair(t / .3) * (1 - some), alto, chao: a * .5 + alto * .5 + (1 - saltar(t / .5) + some) * a * .62 }; };
  function pidao(t: number, _deu: boolean) { const f = focoDoPidao(t); p.degrade(0, 0, M.l, M.a, 0x0b1026, .84 * f.forca); p.fig(figs.glow!, f.x, f.chao - f.alto * .5, f.alto * 1.5, f.alto * 1.35, 0, 0xb8d4ff, .42 * f.forca); toto.pintar(f.x, f.chao, f.alto); fx.pintar(); balao(8, M.l - 8, 8, false); }
  function letrasDoPidao(t: number, deu: boolean) {
    const f = focoDoPidao(t), u = Math.max(.85, f.u); escrever('ACABARAM AS JOGADAS...', f.x, f.a * .5 - f.alto * .5 - 50 * u, 25 * u, BRANCO, f.forca, 0x3b4a6a);
    const n = 17 * u, y = f.a * .5 + f.alto * .5 + 16 * u, l = quebrar(dan.legenda, n, Math.min(M.l - 40, 520 * u)), a = sair((t - .8) / .35) * f.forca; l.forEach((q, i) => escrever(q, f.x, y + n * 1.25 * (i + .5), n, BRANCO, a, 0x1c2a4a));
    if (deu) { const k = saltar((t - 1.9) / .3) * (1 - f.some); escrever('TÁ BOM. +3 JOGADAS', f.x, y + l.length * n * 1.25 + 26 * u, 31 * u * k, OURO, 1, 0x7d0f1b, -.05); }
  }

  return {
    dan, mao, toto, pincel: p, medir, desenhar,
    get emPe() { return emPe; }, get lugares() { return L; },
    /** Troca a partida e o cenario. A promessa cumpre quando o cenario novo esta pronto. */
    montar(nova: Parameters<typeof dan.montar>[0]) { dan.montar(nova); mao.pega = -1; arrumar(); return vestir(); },
    /** Depois de mudar o tamanho: refaz o cenario na nitidez certa. */
    vestir,
    /** A casa embaixo deste ponto da tela, ou -1. */
    casaEm(x: number, y: number): number { const i = Math.floor((x - L.bx) / L.c), j = Math.floor((y - L.by) / L.c); return i >= 0 && j >= 0 && i < COLUNAS && j < LINHAS && dan.partida.tab.existe[casa(i, j)] ? casa(i, j) : -1; },
    naTela: (i: number) => dan.em(colunaDe(i), linhaDe(i)),
  };
}
export type Tela = Awaited<ReturnType<typeof criarTela>>;
