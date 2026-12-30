// O desenho da mesa: madeira, pano, luz, bolas que giram de verdade, guia de mira e taco. Tudo gerado em codigo, em 2D.
// De 8-Ball Pool (GPTGames), de Tobias Muller, na licenca MIT: ver public/licencas.txt. As contas de luz sao as do original.
import { Core } from './nucleo.js';

const { L, W, R, D } = Core, RAIL = 150, CUSH = 46, LAMP_H = 1150;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const PANO = { verde: [33, 104, 74], azul: [28, 92, 132], vinho: [112, 34, 48] };
const COLORS = { 1: [242, 183, 5], 2: [31, 79, 191], 3: [212, 42, 32], 4: [92, 44, 142], 5: [240, 106, 18], 6: [18, 122, 62], 7: [126, 31, 31], 8: [20, 20, 22] };
const colorOf = n => n === 0 ? [250, 250, 246] : COLORS[n > 8 ? n - 8 : n];
const LAMPS = [[L * 0.24, W / 2], [L * 0.5, W / 2], [L * 0.76, W / 2]];

/** mesa, pessoa e cor sao funcoes: a partida troca, o desenho fica. V guarda o que so a tela sabe: mira, distancia do taco, bolas caindo. */
export function criarCena({ cv, fx, mesa, pessoa, cor, V }) {
let ctx = cv.getContext('2d', { alpha: false }); const fctx = fx.getContext('2d');
if (!ctx || !fctx) throw new Error('sem canvas 2D');
let dpr = 1, cw = 0, ch = 0, k = 1, M = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, portrait = false, tableCache = null, cacheKey = '';
/** A mesa ocupa o maior espaco dentro de `area`, em pe ou deitada. A tela inteira e pintada em volta. */
function medir(l, a, nitidez, area) {
  dpr = nitidez; cw = l; ch = a;
  cv.width = fx.width = Math.max(1, Math.round(cw * dpr)); cv.height = fx.height = Math.max(1, Math.round(ch * dpr));
  portrait = area.h > area.w * 1.05;
  const TW = L + 2 * RAIL, TH = W + 2 * RAIL, tw = portrait ? TH : TW, th = portrait ? TW : TH;
  k = Math.max(.02, Math.min(area.w / tw, area.h / th));
  const left = area.x + (area.w - tw * k) / 2, top = area.y + (area.h - th * k) / 2;
  if (!portrait) M = { a: k, b: 0, c: 0, d: k, e: left + RAIL * k, f: top + RAIL * k };
  else M = { a: 0, b: -k, c: k, d: 0, e: left + RAIL * k, f: top + (L + RAIL) * k };
  V.sprite = [];
  return { x: left, y: top, w: tw * k, h: th * k };
}
const toScreen = (x, y) => [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f];
function toWorld(X, Y) {
  const det = M.a * M.d - M.b * M.c, x = X - M.e, y = Y - M.f;
  return [(M.d * x - M.c * y) / det, (-M.b * x + M.a * y) / det];
}
const worldT = (c = ctx) => c.setTransform(M.a * dpr, M.b * dpr, M.c * dpr, M.d * dpr, M.e * dpr, M.f * dpr);

// ---------------------------------------------------------------- deterministic noise
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ---------------------------------------------------------------- the table, drawn once per size
const holeOf = p => p.kind === 'corner' ? {x: p.cx - p.sx * 30, y: p.cy - p.sy * 30, r: 60} : {x: p.cx, y: p.cy - p.sy * 52, r: 57};
function drawTable() {
  const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
  const g = c.getContext('2d');
  const cloth = PANO[cor()];
  const rgb = (a, m = 1) => `rgb(${a[0] * m | 0},${a[1] * m | 0},${a[2] * m | 0})`;
  g.fillStyle = '#0d0a08'; g.fillRect(0, 0, c.width, c.height);
  worldT(g);
  // a soft shadow the table throws on the floor
  g.save(); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 60 * k * dpr; g.shadowOffsetY = 18 * k * dpr;
  rr(g, -RAIL, -RAIL, L + 2 * RAIL, W + 2 * RAIL, 70); g.fillStyle = '#3a2416'; g.fill(); g.restore();
  // wood rails
  rr(g, -RAIL, -RAIL, L + 2 * RAIL, W + 2 * RAIL, 70); g.fillStyle = '#7a4222'; g.fill();
  rr(g, -RAIL + 10, -RAIL + 10, L + 2 * RAIL - 20, W + 2 * RAIL - 20, 62); g.strokeStyle = 'rgba(255,214,160,.10)'; g.lineWidth = 3; g.stroke();
  // cushions: rubber under cloth, a bevel from the lit nose down to the rail
  const bevel = (x, y, w, h, x0, y0, x1, y1) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, rgb(cloth, 1.12)); gr.addColorStop(.35, rgb(cloth, .9)); gr.addColorStop(1, rgb(cloth, .55)); g.fillStyle = gr; g.fillRect(x, y, w, h); };
  bevel(-CUSH, -CUSH, L + 2 * CUSH, CUSH, 0, 0, 0, -CUSH); bevel(-CUSH, W, L + 2 * CUSH, CUSH, 0, W, 0, W + CUSH);
  g.save(); g.beginPath(); g.moveTo(-CUSH, -CUSH); g.lineTo(0, 0); g.lineTo(0, W); g.lineTo(-CUSH, W + CUSH); g.closePath(); g.clip(); bevel(-CUSH, -CUSH, CUSH, W + 2 * CUSH, 0, 0, -CUSH, 0); g.restore();
  g.save(); g.beginPath(); g.moveTo(L + CUSH, -CUSH); g.lineTo(L, 0); g.lineTo(L, W); g.lineTo(L + CUSH, W + CUSH); g.closePath(); g.clip(); bevel(L, -CUSH, CUSH, W + 2 * CUSH, L, 0, L + CUSH, 0); g.restore();
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 4; g.strokeRect(-CUSH, -CUSH, L + 2 * CUSH, W + 2 * CUSH);
  // pocket throats cut through the cushions: the slate shelf the ball drops over
  Core.pockets.forEach(p => {
    const pts = [];
    if (p.kind === 'corner') {
      const w = (x, y) => [p.cx + p.sx * x, p.cy + p.sy * y], m = Core.CORNER_M;
      pts.push(w(m, 0), w(m - 64 * .79, -64 * .62), w(-70, -70), w(-64 * .62, m - 64 * .79), w(0, m));
    } else {
      const s = Core.SIDE_S, w = (x, y) => [p.cx + x, p.cy + p.sy * y];
      pts.push(w(-s, 0), w(-s - 9, -45), w(-s - 9, -100), w(s + 9, -100), w(s + 9, -45), w(s, 0));
    }
    g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath();
    g.fillStyle = rgb(cloth, .22); g.fill();
  });
  // the bed
  g.fillStyle = rgb(cloth); g.fillRect(0, 0, L, W);
  // holes: stitched leather pocket covers on the rail, a cup with a lit lip, a deep shadow inside
  Core.pockets.forEach(p => {
    const h = holeOf(p);
    g.save(); rr(g, -RAIL + 4, -RAIL + 4, L + 2 * RAIL - 8, W + 2 * RAIL - 8, 66); g.clip();
    g.beginPath(); g.rect(-RAIL, -RAIL, L + 2 * RAIL, W + 2 * RAIL); g.rect(-CUSH, -CUSH, L + 2 * CUSH, W + 2 * CUSH); g.clip('evenodd');
    const pr = p.kind === 'corner' ? h.r + 62 : h.r + 44;
    const lg0 = g.createRadialGradient(h.x, h.y, h.r, h.x, h.y, pr);
    lg0.addColorStop(0, '#2a1b11'); lg0.addColorStop(.75, '#1d130c'); lg0.addColorStop(1, '#120b07');
    g.beginPath(); g.arc(h.x, h.y, pr, 0, Math.PI * 2); g.fillStyle = lg0; g.fill();
    g.restore();
  });
  Core.pockets.forEach(p => {
    const h = holeOf(p);
    const lp = nearestLamp(h.x, h.y), ang = Math.atan2(lp[1] - h.y, lp[0] - h.x);
    g.beginPath(); g.arc(h.x, h.y, h.r + 16, 0, Math.PI * 2);
    const lg = g.createLinearGradient(h.x + Math.cos(ang) * (h.r + 16), h.y + Math.sin(ang) * (h.r + 16), h.x - Math.cos(ang) * (h.r + 16), h.y - Math.sin(ang) * (h.r + 16));
    lg.addColorStop(0, '#5a3a24'); lg.addColorStop(.5, '#2a1a10'); lg.addColorStop(1, '#140c07');
    g.fillStyle = lg; g.fill();
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; g.stroke();
    const gr = g.createRadialGradient(h.x - Math.cos(ang) * 10, h.y - Math.sin(ang) * 10, h.r * .1, h.x, h.y, h.r);
    gr.addColorStop(0, '#000'); gr.addColorStop(.7, '#030201'); gr.addColorStop(.92, '#0d0805'); gr.addColorStop(1, '#2b1b11');
    g.beginPath(); g.arc(h.x, h.y, h.r, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
  });
  // the facings: angled rubber faces leading into each pocket
  for (const s of Core.segs.slice(0, 12)) {
    g.beginPath(); g.moveTo(s.ax, s.ay); g.lineTo(s.bx, s.by); g.strokeStyle = rgb(cloth, .95); g.lineWidth = 7; g.stroke();
    g.strokeStyle = 'rgba(255,250,235,.22)'; g.lineWidth = 2.5; g.stroke();
  }
  // nose highlight: the rubber's rounded top catches the lamp
  g.lineCap = 'round';
  for (const [a, b] of Core.noses) { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.strokeStyle = 'rgba(255,250,235,.26)'; g.lineWidth = 4; g.stroke(); }
  // a cushion shadow on the bed
  const sh = 22, edge = (x, y, w, h, gx0, gy0, gx1, gy1) => { const gr = g.createLinearGradient(gx0, gy0, gx1, gy1); gr.addColorStop(0, 'rgba(0,0,0,.30)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); };
  edge(0, 0, L, sh, 0, 0, 0, sh); edge(0, W - sh, L, sh, 0, W, 0, W - sh); edge(0, 0, sh, W, 0, 0, sh, 0); edge(L - sh, 0, sh, W, L, 0, L - sh, 0);
  // sights: mother-of-pearl diamonds
  const dia = (x, y, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.moveTo(0, -19); g.lineTo(10, 0); g.lineTo(0, 19); g.lineTo(-10, 0); g.closePath();
    const gr = g.createLinearGradient(-10, -19, 10, 19); gr.addColorStop(0, '#fbf6ea'); gr.addColorStop(.5, '#cfc6b5'); gr.addColorStop(1, '#f2ecdf'); g.fillStyle = gr; g.fill(); g.restore(); };
  const mid = CUSH + (RAIL - CUSH) / 2;
  for (let i = 1; i < 8; i++) { if (i === 4) continue; dia(L * i / 8, -mid, 0); dia(L * i / 8, W + mid, 0); }
  for (let i = 1; i < 4; i++) { dia(-mid, W * i / 4, Math.PI / 2); dia(L + mid, W * i / 4, Math.PI / 2); }
  // head string and foot spot, chalked faintly
  g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(Core.HEAD, 4); g.lineTo(Core.HEAD, W - 4); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(Core.FOOT, W / 2, 5, 0, 7); g.fill();
  g.beginPath(); g.arc(Core.HEAD, W / 2, 5, 0, 7); g.fill();

  // light and grain, per pixel, from world coordinates: lamps above, wood grain along the rails, nap in the cloth
  g.setTransform(1, 0, 0, 1, 0, 0);
  const img = g.getImageData(0, 0, c.width, c.height), px = img.data;
  // The table lies along the screen or across it, so x and y each follow one screen axis. What depends on x alone or on y
  // alone (a lamp's falloff, the place in the nap) is worked out once per column and row: per pixel it froze a phone for seconds.
  const det = M.a * M.d - M.b * M.c, flat = !!M.a;
  const axis = (n, off, mul, lamp, soft, nap) => {
    const v = new Float64Array(n), cell = new Int32Array(n), t = new Float64Array(n), glow = LAMPS.map(() => new Float64Array(n));
    for (let q = 0; q < n; q++) {
      v[q] = (q / dpr - off) * mul / det; const f = Math.floor(v[q] / nap), e = v[q] / nap - f; cell[q] = f; t[q] = e * e * (3 - 2 * e);
      LAMPS.forEach((l, z) => { const d = (v[q] - l[lamp]) / soft; glow[z][q] = Math.exp(-d * d); });
    }
    return {v, cell, t, glow};
  };
  const ax = flat ? axis(c.width, M.e, M.d, 0, 520, 6) : axis(c.height, M.f, -M.c, 0, 520, 6);
  const ay = flat ? axis(c.height, M.f, M.a, 1, 540, 30) : axis(c.width, M.e, -M.b, 1, 540, 30);
  const xs = ax.v, ys = ay.v;
  let nx = NaN, ny = NaN, na = 0, nb = 0, nc = 0, nd = 0;
  for (let j = 0; j < c.height; j++) {
    for (let i = 0; i < c.width; i++) {
      const p = flat ? i : j, q = flat ? j : i, x = xs[p], y = ys[q];
      const o = (j * c.width + i) * 4;
      let light = 0; for (let z = 0; z < LAMPS.length; z++) light += ax.glow[z][p] * ay.glow[z][q];
      const onTable = x > -RAIL && x < L + RAIL && y > -RAIL && y < W + RAIL;
      let m;
      if (!onTable) { m = 1 + light * 1.6; px[o] = 13 * m + light * 10; px[o + 1] = 10 * m + light * 5; px[o + 2] = 8 * m; continue; }
      m = 0.26 + 0.98 * Math.min(1.2, light);
      const inBed = x > -CUSH && x < L + CUSH && y > -CUSH && y < W + CUSH;
      if (!inBed) {
        // walnut: long grain along each rail
        const along = (y < 0 || y > W) ? x : y, across = (y < 0 || y > W) ? y : x;
        const gr = vnoise(along / 260, across / 9) * .6 + vnoise(along / 40, across / 3) * .25 + Math.sin(across / 5 + vnoise(along / 300, across / 30) * 9) * .08;
        m *= 0.8 + gr * 0.45;
        // the rail's top catches the lamp along its inner edge
        const dEdge = Math.min(Math.abs(x + CUSH), Math.abs(x - L - CUSH), Math.abs(y + CUSH), Math.abs(y - W - CUSH));
        if (dEdge < 30) m *= 1 + (1 - dEdge / 30) * .25;
        // a long lamp highlight down the middle of each rail top
        const dMid = Math.abs(Math.min(Math.abs(x + (RAIL + CUSH) / 2), Math.abs(x - L - (RAIL + CUSH) / 2), Math.abs(y + (RAIL + CUSH) / 2), Math.abs(y - W - (RAIL + CUSH) / 2)));
        m *= 1 + Math.exp(-dMid * dMid / 900) * .28 * Math.min(1, light);
      } else {
        const xi = ax.cell[p], yi = ay.cell[q], u = ax.t[p], v = ay.t[q];
        if (xi !== nx || yi !== ny) { nx = xi; ny = yi; na = hash(xi, yi); nb = hash(xi + 1, yi); nc = hash(xi, yi + 1); nd = hash(xi + 1, yi + 1); }
        m *= 0.95 + hash(i, j) * 0.06 + (na + (nb - na) * u + (nc - na) * v + (na - nb - nc + nd) * u * v) * 0.05;
      }
      px[o] = Math.min(255, px[o] * m); px[o + 1] = Math.min(255, px[o + 1] * m); px[o + 2] = Math.min(255, px[o + 2] * m);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

const MASK = 128;
let masks = [];
function buildMasks() {
  masks = [];
  const c = document.createElement('canvas'); c.width = c.height = MASK; const g = c.getContext('2d', {willReadFrequently: true});
  for (let n = 0; n < 16; n++) {
    g.clearRect(0, 0, MASK, MASK);
    if (n) {
      g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `800 ${n > 9 ? 60 : 84}px Rubik, system-ui, sans-serif`;
      g.fillText(String(n), MASK / 2, MASK / 2 + 4);
      if (n === 6 || n === 9) { g.fillRect(MASK / 2 - 18, MASK / 2 + 42, 36, 6); }
    }
    const a = g.getImageData(0, 0, MASK, MASK).data, m = new Uint8Array(MASK * MASK);
    for (let i = 0; i < m.length; i++) m[i] = a[i * 4 + 3];
    masks.push(m);
  }
}
// orientation: columns are the ball's own axes in world space (x right, y down, z toward the viewer)
function initOrient(n, s) {
  const r = () => Core.rng({rng: (s * 977 + n * 131) | 0});
  // numbers face up in the rack, with a little wobble
  const a = (r() - .5) * .9, b = (r() - .5) * .9, c = r() * Math.PI * 2;
  let m = CANON.slice();                               // number facing up, upright
  m = rot(m, [0, 0, 1], c); m = rot(m, [1, 0, 0], a); m = rot(m, [0, 1, 0], b);
  if (n === 0) m = rot([1, 0, 0, 0, 1, 0, 0, 0, 1], [1, 1, 0], 0.7);
  return m;
}
// rotate matrix m (row-major, columns = axes) by angle t about world axis u
function rot(m, u, t) {
  const l = Math.hypot(u[0], u[1], u[2]) || 1, x = u[0] / l, y = u[1] / l, z = u[2] / l, c = Math.cos(t), s = Math.sin(t), C = 1 - c;
  const r = [c + x * x * C, x * y * C - z * s, x * z * C + y * s, y * x * C + z * s, c + y * y * C, y * z * C - x * s, z * x * C - y * s, z * y * C + x * s, c + z * z * C];
  const o = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = r[i * 3] * m[j] + r[i * 3 + 1] * m[3 + j] + r[i * 3 + 2] * m[6 + j];
  return o;
}
function ortho(m) {
  // Gram-Schmidt on the columns, so long games never drift into a squashed ball
  let a = [m[0], m[3], m[6]], b = [m[1], m[4], m[7]];
  const na = Math.hypot(...a); a = a.map(v => v / na);
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; b = b.map((v, i) => v - d * a[i]); const nb = Math.hypot(...b); b = b.map(v => v / nb);
  const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]];
}
// canonical pose: local x toward the viewer, local y to screen right, local z to screen down
const CANON = [0, 1, 0, 0, 0, 1, 1, 0, 0];
const SPOT = Math.cos(0.68), SPOTS = Math.sin(0.68), BAND = 0.5, DOT = Math.cos(0.16);
function paintBall(n, m, size, lx, ly, cloth, opt = {}) {
  const c = opt.canvas || document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), img = g.createImageData(size, size), px = img.data;
  const r = size / 2 - 0.5, col = colorOf(n), stripe = n > 8, mask = masks[n];
  // light from the nearest lamp, a little from the room
  let Lx = lx, Ly = ly, Lz = LAMP_H; const ll = Math.hypot(Lx, Ly, Lz); Lx /= ll; Ly /= ll; Lz /= ll;
  let Hx = Lx, Hy = Ly, Hz = Lz + 1; const hl = Math.hypot(Hx, Hy, Hz); Hx /= hl; Hy /= hl; Hz /= hl;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const X = (i + .5 - size / 2) / r, Y = (j + .5 - size / 2) / r, q = X * X + Y * Y, o = (j * size + i) * 4;
    const dist = Math.sqrt(q) * r, a = clamp(r - dist + .5, 0, 1);
    if (a <= 0) { px[o + 3] = 0; continue; }
    const Z = Math.sqrt(Math.max(0, 1 - q));
    const l0 = m[0] * X + m[3] * Y + m[6] * Z, l1 = m[1] * X + m[4] * Y + m[7] * Z, l2 = m[2] * X + m[5] * Y + m[8] * Z;
    let cr, cg, cb;
    if (n === 0) {
      cr = col[0]; cg = col[1]; cb = col[2];
      if (!opt.plain && (Math.abs(l0) > DOT || Math.abs(l1) > DOT || Math.abs(l2) > DOT)) { cr = 196; cg = 36; cb = 40; }
    } else {
      const inSpot = Math.abs(l0) > SPOT;
      if (inSpot) {
        const u = (l0 > 0 ? l1 : -l1) / SPOTS * .62, v = l2 / SPOTS * .62;
        const mi = Math.round((u * .5 + .5) * (MASK - 1)), mj = Math.round((v * .5 + .5) * (MASK - 1));
        const ink = mi >= 0 && mj >= 0 && mi < MASK && mj < MASK ? mask[mj * MASK + mi] / 255 : 0;
        cr = 250 - 236 * ink; cg = 246 - 232 * ink; cb = 236 - 222 * ink;
      } else if (stripe && Math.abs(l2) > BAND) { cr = 236; cg = 224; cb = 198; }
      else { cr = col[0]; cg = col[1]; cb = col[2]; }
    }
    const nd = X * Lx + Y * Ly + Z * Lz, diff = Math.max(0, nd);
    const nh = Math.max(0, X * Hx + Y * Hy + Z * Hz);
    const n2 = nh * nh, n4 = n2 * n2, spec = (nh > .88 ? Math.pow(nh, 110) * 1.15 : 0) + n4 * n4 * n4 * n2 * .07;
    const ao = 0.62 + 0.38 * Math.pow(Z, .6);
    const sh = (0.3 + 0.82 * diff) * ao, bounce = (1 - Z) * Math.max(0, Y * Ly + X * Lx < 0 ? .5 : .2) * .22;
    px[o] = Math.min(255, cr * sh + cloth[0] * bounce + 255 * spec);
    px[o + 1] = Math.min(255, cg * sh + cloth[1] * bounce + 255 * spec);
    px[o + 2] = Math.min(255, cb * sh + cloth[2] * bounce + 255 * spec);
    px[o + 3] = a * 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
const nearestLamp = (x, y) => LAMPS.reduce((m, l) => (l[0] - x) ** 2 + (l[1] - y) ** 2 < (m[0] - x) ** 2 + (m[1] - y) ** 2 ? l : m);
function spriteFor(b) {
  const size = Math.max(8, Math.ceil(D * k * dpr) + 2);
  let sp = V.sprite[b.n];
  const lp = nearestLamp(b.x, b.y);
  if (!sp || sp.size !== size || V.dirty[b.n] || Math.abs(sp.lx - (lp[0] - b.x)) > 40 || Math.abs(sp.ly - (lp[1] - b.y)) > 40) {
    const lx = lp[0] - b.x, ly = lp[1] - b.y;
    const c = paintBall(b.n, V.orient[b.n], size, lx, ly, PANO[cor()], {canvas: sp && sp.c});
    sp = V.sprite[b.n] = {c, size, lx, ly}; V.dirty[b.n] = false;
  }
  return sp.c;
}
function resetOrient() { V.orient = mesa().balls.map(b => initOrient(b.n, mesa().seed)); V.last = mesa().balls.map(b => [b.x, b.y]); V.dirty = V.orient.map(() => true); }
function advanceOrient(dt) {
  for (const b of mesa().balls) {
    const l = V.last[b.n]; if (!l) continue;
    const dx = b.x - l[0], dy = b.y - l[1], d = Math.hypot(dx, dy);
    if (b.on && (d > 0.02 || Math.abs(b.wz) > 0.05)) {
      let m = V.orient[b.n];
      if (d > 0.02) m = rot(m, [-dy, dx, 0], d / R);
      if (Math.abs(b.wz) > 0.05) m = rot(m, [0, 0, 1], -b.wz * dt);
      V.orient[b.n] = ortho(m); V.dirty[b.n] = true;
    }
    l[0] = b.x; l[1] = b.y;
  }
}

function draw() {
  const S = mesa();
  const key = [cor(), cv.width, cv.height, dpr, ...Object.values(M)].join();   // laid out twice while opening, painted once
  if (!tableCache || cacheKey !== key) { tableCache = drawTable(); cacheKey = key; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(tableCache, 0, 0);
  worldT();
  // kitchen while placing behind the head string
  if (S.inHand === 'kitchen' && S.phase === 'aim') {
    ctx.fillStyle = 'rgba(255,248,230,.035)'; ctx.fillRect(0, 0, Core.HEAD, W);
    ctx.strokeStyle = 'rgba(255,248,230,.16)'; ctx.lineWidth = 3; ctx.setLineDash([14, 12]); ctx.beginPath(); ctx.moveTo(Core.HEAD, 0); ctx.lineTo(Core.HEAD, W); ctx.stroke(); ctx.setLineDash([]);
  }
  // the winning eight warms the lamp
  if (V.glow > 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const hp = Core.pockets[V.glowAt] ? holeOf(Core.pockets[V.glowAt]) : {x: L / 2, y: W / 2}, a = ease(V.glow / 1.1) * .75, c = toScreen(hp.x, hp.y);
    const gr = ctx.createRadialGradient(c[0] * dpr, c[1] * dpr, 0, c[0] * dpr, c[1] * dpr, Math.max(cw, ch) * .45 * dpr);
    gr.addColorStop(0, `rgba(255,196,110,${a})`); gr.addColorStop(.55, `rgba(255,170,80,${a * .45})`); gr.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = gr; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalCompositeOperation = 'source-over'; worldT();
  }
  // shadows away from the lamp above
  for (const b of S.balls) {
    if (!b.on || !V.bolas) continue;
    const lp = nearestLamp(b.x, b.y), dx = (b.x - lp[0]) * .03, dy = (b.y - lp[1]) * .03;
    const gr = ctx.createRadialGradient(b.x + dx, b.y + dy, R * .2, b.x + dx * 1.3, b.y + dy * 1.3, R * 1.3);
    gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(.55, 'rgba(0,0,0,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(b.x + dx * 1.2, b.y + dy * 1.2, R * 1.4, 0, 7); ctx.fill();
  }
  // balls dropping into their pockets
  for (const d of V.drops) {
    const p = Core.pockets[d.p], h = holeOf(p), u = ease(d.t / 0.32);
    const x = d.x + (h.x - d.x) * u, y = d.y + (h.y - d.y) * u, s = 1 - .32 * u;
    ctx.save(); ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, 7); ctx.rect(0, 0, L, W); ctx.clip();
    ctx.globalAlpha = 1 - clamp((d.t - .18) / .25, 0, 1);
    ctx.drawImage(spriteFor({n: d.n, x: d.x, y: d.y}), x - R * s, y - R * s, D * s, D * s);
    ctx.fillStyle = `rgba(0,0,0,${u * .7})`; ctx.beginPath(); ctx.arc(x, y, R * s, 0, 7); ctx.fill();
    ctx.restore();
  }
  const menu = !V.bolas;
  // the balls you may hit wear a soft brass rim while you aim
  if (!menu && S.phase === 'aim' && pessoa() && V.vivo && !V.stroke && S.broken) {
    const tg = Core.legalTargets(S, S.turn), pulse = .8 + .2 * Math.sin(V.time * 2.4);
    ctx.lineWidth = 3 / k; ctx.strokeStyle = `rgba(226,181,107,${pulse})`;
    for (const n of tg) { const b = S.balls[n]; if (!b.on) continue; ctx.beginPath(); ctx.arc(b.x, b.y, R + 2.5 / k, 0, 7); ctx.stroke(); }
  }
  for (const b of S.balls) {
    if (!b.on || menu) continue;
    // a cue ball back from a scratch is set down, not popped in
    if (b.n === 0 && V.appear != null && V.appear < .45) { const u = ease(V.appear / .45), s = .55 + .45 * u; ctx.globalAlpha = u; ctx.drawImage(spriteFor(b), b.x - R * s, b.y - R * s - (1 - u) * 30, D * s, D * s); ctx.globalAlpha = 1; continue; }
    if (b.n === 0 && V.carry > 0) { const s = 1 + .14 * V.carry; ctx.fillStyle = `rgba(0,0,0,${.25 * V.carry})`; ctx.beginPath(); ctx.arc(b.x + 14 * V.carry, b.y + 20 * V.carry, R * 1.1, 0, 7); ctx.fill(); ctx.drawImage(spriteFor(b), b.x - R * s, b.y - R * s, D * s, D * s); continue; }
    ctx.drawImage(spriteFor(b), b.x - R, b.y - R, D, D);
  }
  const cb = S.balls[0];
  // ball in hand: a slow breathing ring
  if (S.inHand && S.phase === 'aim' && pessoa() && cb.on && !V.aiBusy && V.vivo) {
    const u = (Math.sin(V.inHandRing * 3) + 1) / 2;
    ctx.strokeStyle = `rgba(95,178,239,${.5 + u * .4})`; ctx.lineWidth = 3.5 / k * .9;
    ctx.beginPath(); ctx.arc(cb.x, cb.y, R * (1.55 + u * .2), 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(95,178,239,.85)';
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, rr2 = R * 2.25 + u * 6; ctx.save(); ctx.translate(cb.x + Math.cos(a) * rr2, cb.y + Math.sin(a) * rr2); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-4, -8); ctx.lineTo(-4, 8); ctx.closePath(); ctx.fill(); ctx.restore(); }
  }
  const showCue = cb.on && (S.phase === 'aim' || V.stroke) && V.vivo;
  // the cue, its guide and the effects go on a layer above the controls, so nothing ever clips the stick
  const main = ctx; ctx = fctx;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, fx.width, fx.height); worldT();
  if (showCue && V.cueA > 0) {
    ctx.save(); ctx.globalAlpha = ease(V.cueA);
    if (!V.stroke && (pessoa() || V.aiBusy)) drawGuide(cb);
    drawCue(cb); ctx.restore();
  }
  // a brass ripple where a ball dropped
  for (const fl of V.flash) {
    const h = holeOf(Core.pockets[fl.p]), u = ease(fl.t / .6);
    ctx.strokeStyle = `rgba(255,226,170,${(1 - u)})`; ctx.lineWidth = (5 - 3.5 * u) / k;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r * (1 + u * .9), 0, 7); ctx.stroke();
  }
  ctx = main;
}

function drawGuide(cb) {
  const S = mesa(), tr = Core.trace(S, cb.x, cb.y, V.aim), px = 1 / k;
  const cpu = !pessoa();
  const alpha = cpu ? .45 : 1;
  ctx.save(); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.rect(0, 0, L, W); for (const p of Core.pockets) { const h = holeOf(p); ctx.moveTo(h.x + h.r, h.y); ctx.arc(h.x, h.y, h.r, 0, 7); } ctx.clip('nonzero');
  const dx = Math.cos(V.aim), dy = Math.sin(V.aim);
  const sx = cb.x + dx * R, sy = cb.y + dy * R;
  // the line to the contact
  ctx.strokeStyle = `rgba(255,252,244,${.7 * alpha})`; ctx.lineWidth = 2 * px; ctx.setLineDash([7 * px, 6 * px]);
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tr.x - dx * R, tr.y - dy * R); ctx.stroke(); ctx.setLineDash([]);
  // the ghost ball, where the cue ball will be at contact
  const bad = tr.kind === 'ball' && Core.legalTargets(S, S.turn).indexOf(tr.n) < 0;
  ctx.strokeStyle = bad ? `rgba(255,106,61,${.95 * alpha})` : `rgba(255,252,244,${.9 * alpha})`; ctx.lineWidth = 2 * px;
  ctx.beginPath(); ctx.arc(tr.x, tr.y, R, 0, 7); ctx.stroke();
  if (V.fino) { ctx.strokeStyle = 'rgba(226,181,107,.95)'; ctx.lineWidth = 4 * px; ctx.beginPath(); ctx.arc(tr.x, tr.y, R + 7 * px, V.aim - Math.PI / 2 - .5, V.aim - Math.PI / 2 + .5); ctx.stroke(); ctx.beginPath(); ctx.arc(tr.x, tr.y, R + 7 * px, V.aim + Math.PI / 2 - .5, V.aim + Math.PI / 2 + .5); ctx.stroke(); }
  if (bad) { ctx.beginPath(); ctx.moveTo(tr.x - R * .5, tr.y - R * .5); ctx.lineTo(tr.x + R * .5, tr.y + R * .5); ctx.moveTo(tr.x + R * .5, tr.y - R * .5); ctx.lineTo(tr.x - R * .5, tr.y + R * .5); ctx.stroke(); }
  if (tr.kind === 'ball' && !bad && !V.curta) {
    // where the object ball goes, and where the cue ball glances off
    let ol = 140 + 760 * tr.transfer * tr.transfer;
    const edge = (p, d, lo, hi) => d > 0 ? (hi - p) / d : d < 0 ? (lo - p) / d : 1e9;
    ol = Math.min(ol, edge(tr.ox, tr.onx, R, L - R) + R, edge(tr.oy, tr.ony, R, W - R) + R);
    const gr = ctx.createLinearGradient(tr.ox, tr.oy, tr.ox + tr.onx * ol, tr.oy + tr.ony * ol);
    gr.addColorStop(0, `rgba(255,252,244,${.95 * alpha})`); gr.addColorStop(1, 'rgba(255,252,244,0)');
    ctx.strokeStyle = gr; ctx.lineWidth = 3 * px;
    ctx.beginPath(); ctx.moveTo(tr.ox + tr.onx * R, tr.oy + tr.ony * R); ctx.lineTo(tr.ox + tr.onx * ol, tr.oy + tr.ony * ol); ctx.stroke();
    let cl = 260 + 520 * (1 - tr.transfer);
    if (tr.ctx || tr.cty) cl = Math.min(cl, (tr.ctx > 0 ? (L - R - tr.x) / tr.ctx : tr.ctx < 0 ? (R - tr.x) / tr.ctx : 1e9), (tr.cty > 0 ? (W - R - tr.y) / tr.cty : tr.cty < 0 ? (R - tr.y) / tr.cty : 1e9));
    if (tr.ctx || tr.cty) {
      const g2 = ctx.createLinearGradient(tr.x, tr.y, tr.x + tr.ctx * cl, tr.y + tr.cty * cl);
      g2.addColorStop(0, `rgba(140,205,250,${1 * alpha})`); g2.addColorStop(.6, `rgba(140,205,250,${.7 * alpha})`); g2.addColorStop(1, 'rgba(140,205,250,0)');
      ctx.strokeStyle = g2; ctx.lineWidth = 3 * px;
      ctx.beginPath(); ctx.moveTo(tr.x + tr.ctx * R, tr.y + tr.cty * R); ctx.lineTo(tr.x + tr.ctx * cl, tr.y + tr.cty * cl); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCue(cb) {
  const a = V.aim, gap = V.gap;
  ctx.save(); ctx.translate(cb.x, cb.y); ctx.rotate(a);
  const x0 = -R - gap, len = 1460;
  // shadow on the cloth, a little away from the lamp
  ctx.save(); ctx.translate(4, 6); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 10 * k * dpr;
  ctx.beginPath(); ctx.moveTo(x0, -5); ctx.lineTo(x0 - len, -13); ctx.lineTo(x0 - len, 13); ctx.lineTo(x0, 5); ctx.closePath(); ctx.fill(); ctx.restore();
  const seg = (from, to, w0, w1, stops) => {
    const gr = ctx.createLinearGradient(0, -w1, 0, w1);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x0 - from, -w0); ctx.lineTo(x0 - to, -w1); ctx.lineTo(x0 - to, w1); ctx.lineTo(x0 - from, w0); ctx.closePath(); ctx.fill();
  };
  const W0 = 6.6, W1 = 15;
  const wAt = d => W0 + (W1 - W0) * d / len;
  const shade = (c1, c2, c3) => [[0, c3], [.3, c2], [.45, c1], [.7, c2], [1, c3]];
  seg(0, 9, W0, wAt(9), shade('#7fc4f5', '#2f86c9', '#164e7a'));                  // the chalked tip
  seg(9, 32, wAt(9), wAt(32), shade('#fffaf0', '#e9e1cf', '#9b927f'));             // ferrule
  seg(32, 800, wAt(32), wAt(800), shade('#f7e3bb', '#d9b57c', '#7d5a2c'));         // maple shaft
  seg(800, 822, wAt(800), wAt(822), shade('#e9e9e9', '#9b9b9b', '#3d3d3d'));       // joint
  seg(822, 1060, wAt(822), wAt(1060), shade('#6b3b1d', '#3b1f0f', '#120904'));     // forearm
  // inlaid points
  ctx.fillStyle = '#e7dcc4';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x0 - 1040, s * wAt(1040) * .9); ctx.lineTo(x0 - 900, 0); ctx.lineTo(x0 - 1040, s * wAt(1040) * .2); ctx.closePath(); ctx.globalAlpha = .55; ctx.fill(); ctx.globalAlpha = 1; }
  seg(1060, 1330, wAt(1060), wAt(1330), shade('#3d3a37', '#24211f', '#0b0a09'));   // wrap
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.2;
  for (let d = 1068; d < 1330; d += 9) { ctx.beginPath(); ctx.moveTo(x0 - d, -wAt(d)); ctx.lineTo(x0 - d - 5, wAt(d)); ctx.stroke(); }
  seg(1330, 1452, wAt(1330), wAt(1452), shade('#6b3b1d', '#3b1f0f', '#120904'));   // butt sleeve
  seg(1452, 1460, wAt(1452), wAt(1460), shade('#333', '#151515', '#000'));         // bumper
  ctx.restore();
}

/** O retrato de uma bola, para o placar. */
function retrato(n, lado) {
  const m = n === 0 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : rot(CANON, [1, 0, 0], -.14);
  return paintBall(n, m, lado, -300, -400, [40, 40, 40], { plain: true });
}
buildMasks();
return { medir, desenhar: draw, girar: advanceOrient, zerar: resetOrient, naMesa: toWorld, naTela: toScreen, buraco: i => holeOf(Core.pockets[i]), retrato,
  /** Refaz os numeros quando a letra do site termina de carregar. */
  letraPronta() { buildMasks(); V.dirty = V.dirty.map(() => true); },
  get escala() { return k; }, get deitada() { return !portrait; }, get eixos() { return M; } };
}
