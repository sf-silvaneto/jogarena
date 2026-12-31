// De Gary vs. Gravity, de AIHubMix (MIT, Copyright (c) 2026 UESTC-NAD). Textos em português e ligação com a Jogarena por nós.
// A física da língua, os pombos e as falas. Os números são os do original.
import { dist, grad, ice, ZONES, TOP, clamp, lerp } from './montanha.js';

export const REACH = 4.1, RAD = .5, GRAV = 20, HOLD = 2.2, BOCA = .2;
const QUEDA = ['Você tem toda razão em soltar.', 'Conforme o último e-mail: segure firme.', 'Isso não é um erro. É um ajuste fino.', 'Ótima pergunta! Você está caindo.', 'Seu progresso ficou fora do contexto.', 'Regressão detectada.', 'Vamos retomar isso. Lá embaixo.'];
const QUEDONA = ['Tanto processamento. Para isso.', 'Os investidores foram avisados.', 'O Zé foi remanejado para um novo cargo: chão.', 'Aquilo era a demonstração. Isto é a produção.'];
const POMBOS = 5;

/** avisos: { som, dizer(texto, seg), poeira(x, y, n), tremer(forca), foto(), chegou() } */
export function criarEscalada(avisos) {
  const S = avisos.som, cur = { x: 0, y: 4 };
  const passaros = Array.from({ length: POMBOS }, () => ({ x: 0, y: 0, by: 0, d: 1, t: 0, held: 0, up: false }));
  let p, tg = null, held = false, stats, zona = 0, sorte = Math.random, topo = false, descanso = false, base = null;
  const pick = a => a[Math.random() * a.length | 0];
  const corpo = (x, y) => ({ x, y, vx: 0, vy: 0, rot: 0, vr: 0, ground: false, peak: 0, squash: 0, flat: 0, laugh: 0, cool: 0, air: 0, screamed: false, shot: 0 });

  /** semente: função de sorte do dia; comDescanso: queda grande volta ao último trecho alcançado. */
  function reiniciar({ semente, comDescanso } = {}) {
    sorte = semente ?? Math.random; descanso = !!comDescanso; base = { x: -1.2, y: .8 };
    p = corpo(base.x, base.y); tg = null; held = false; zona = 0; topo = false; stats = { max: 0, falls: 0, worst: 0, licks: 0, birds: 0, t: 0 };
    passaros.forEach((b, i) => { b.x = (i % 2 ? 1 : -1) * 2; b.y = b.by = 18 + i * 21; b.d = i % 2 ? 1 : -1; b.t = i * 2; b.held = 0; });
    cur.x = 0; cur.y = 4;
  }

  /** Até onde a língua vai na direção do cursor: o pombo ou a pedra que ela alcança. */
  function mira(comPombo) {
    let dx = cur.x - p.x, dy = cur.y - p.y - BOCA; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    let pedra = null, passaro = null, d = .3;
    while (d < REACH) {
      const x = p.x + dx * d, y = p.y + BOCA + dy * d;
      if (comPombo) { for (const b of passaros) if (Math.hypot(b.x - x, b.y - y) < .55) passaro = b; if (passaro) break; }
      const q = dist(x, y); if (q < .03) { pedra = { x, y }; break; } d += clamp(q * .8, .03, .3);
    }
    return { dx, dy, d: Math.min(d, REACH), pedra, passaro };
  }

  function apertar() {
    held = true;
    if (p.cool > 0 || p.flat > 0 || tg || topo) return;
    stats.licks++; S.lick();
    const m = mira(true);
    tg = { s: 'out', dx: m.dx, dy: m.dy, len: 0, max: m.d, hit: m.pedra, bird: m.passaro, t: 0, x: p.x, y: p.y };
  }
  function soltar() { held = false; if (tg && tg.s !== 'out') largar(); }
  function largar() { tg = null; p.cool = .12; S.pop(); }

  function passo(dt) {
    stats.t += dt; p.cool -= dt;
    for (const b of passaros) { b.t += dt; if (b.held > 0) { b.held -= dt; b.y += (b.up ? 3.2 : -3.6) * dt; b.x += b.d * dt; } else { b.x += b.d * 1.5 * dt; b.y += (b.by + Math.sin(b.t) * .5 - b.y) * dt; } if (dist(b.x + b.d * .9, b.y) < .3) b.d = b.x > 0 ? -1 : 1; }
    p.vy -= GRAV * dt;
    if (tg) {
      tg.t += dt;
      if (tg.s === 'out') {
        tg.len += 55 * dt; tg.x = p.x + tg.dx * tg.len; tg.y = p.y + BOCA + tg.dy * tg.len;
        if (tg.len >= tg.max) {
          if (tg.bird) { tg.s = 'bird'; tg.t = 0; tg.bird.held = 2.4; tg.bird.up = sorte() < .35; stats.birds++; S.coo(); avisos.dizer(tg.bird.up ? 'O pombo acredita em você.' : 'Você lambeu um pombo. Ele tem planos.'); }
          else if (tg.hit) { tg.s = 'on'; tg.t = 0; tg.x = tg.hit.x; tg.y = tg.hit.y; tg.ice = ice(tg.x, tg.y) > .5; S.stick(); if (!held) largar(); }
          else { if (p.ground) { p.vy = 5.2; p.vx = Math.sign(tg.dx) * 4; S.pop(); } tg = null; p.cool = .25; }
        }
      } else if (tg.s === 'on') {
        // O sapo é puxado para o cursor, mas só até onde a língua aguenta.
        let ax = (cur.x - p.x) * 70 - p.vx * 9, ay = (cur.y - p.y) * 70 - p.vy * 9 + GRAV; const a = Math.hypot(ax, ay), m = 44; if (a > m) { ax *= m / a; ay *= m / a; }
        const over = p.y - tg.y; if (over > .1 && ay > 0) ay *= clamp(1 - (over - .1) / 1.1, 0, 1);
        p.vx += ax * dt; p.vy += ay * dt;
        const dx = p.x - tg.x, dy = p.y - tg.y, d = Math.hypot(dx, dy); if (d > REACH) { const nx = dx / d, ny = dy / d, v = p.vx * nx + p.vy * ny; if (v > 0) { p.vx -= v * nx; p.vy -= v * ny; } p.x -= nx * (d - REACH); p.y -= ny * (d - REACH); }
        const lim = tg.ice ? .55 : HOLD; if (tg.t > lim) { const gelo = tg.ice; tg = null; p.cool = .2; S.slip(); avisos.dizer(gelo ? 'Erro 429: lambidas demais.' : 'Cãibra na língua.', 1.4); }
      } else { const b = tg.bird; tg.x = b.x; tg.y = b.y - .15; p.vx = (b.x - p.x) * 6; p.vy = (b.y - 1.7 - p.y) * 7; if (b.held <= 0 || !held) { largar(); b.held = 0; } }
    }
    const sp = Math.hypot(p.vx, p.vy), mx = tg ? 8.6 : 24; if (sp > mx) { p.vx *= mx / sp; p.vy *= mx / sp; }
    p.x = clamp(p.x + p.vx * dt, -14, 14); p.y += p.vy * dt;
    const d = dist(p.x, p.y); let gr = false;
    if (d < RAD) {
      const [nx, ny] = grad(p.x, p.y); p.x += nx * (RAD - d); p.y += ny * (RAD - d); const vn = p.vx * nx + p.vy * ny;
      if (vn < 0) { const forte = -vn; p.vx -= nx * vn * 1.18; p.vy -= ny * vn * 1.18; if (forte > 5) { S.thud(clamp(forte / 14, .2, 1)); p.squash = clamp(forte / 26, .1, .7); if (forte > 13) { avisos.tremer(.5); avisos.poeira(p.x - nx * .4, p.y - ny * .4, 26); } if (!tg && ny < .7) p.vr = -Math.sign(nx || 1) * forte * .5; } }
      const f = Math.exp(-(ny > .72 ? 11 : ny > .3 ? 2.2 : .8) * dt), t = -p.vx * ny + p.vy * nx, vv = p.vx * nx + p.vy * ny, t2 = t * f; p.vx = -ny * t2 + nx * vv; p.vy = nx * t2 + ny * vv; gr = ny > .55;
    }
    p.air = gr ? 0 : p.air + dt; p.ground = p.air < .08;
    if (tg && tg.s !== 'out' || p.vy > .3) p.peak = Math.max(p.y, tg ? p.y : p.peak); if (tg && tg.s === 'on') { p.peak = p.y; p.screamed = false; }
    const queda = p.peak - p.y;
    if (queda > 5 && !p.ground && !p.screamed) { p.screamed = true; S.scream(); p.vr = (Math.random() < .5 ? -1 : 1) * 5; }
    if (queda > 7 && !p.shot && !p.ground) { p.shot = 1; avisos.foto(); }
    if (p.ground) {
      if (queda > 5) { stats.falls++; stats.worst = Math.max(stats.worst, queda); p.flat = clamp(.8 + queda * .04, 1, 2.2); avisos.dizer(queda > 35 ? pick(QUEDONA) : pick(QUEDA), 3.4); avisos.tremer(clamp(queda * .03, .3, 1)); if (descanso && queda > 8) { const flat = p.flat; p = corpo(base.x, base.y); p.flat = flat; tg = null; } }
      p.peak = p.y; p.screamed = false; p.shot = 0; p.vr = 0; const h = p.y - RAD; if (h > stats.max) stats.max = h;
      if (h > TOP - .8 && p.x < .6 && !topo) { topo = true; p.laugh = 99; S.win(); S.laugh(); avisos.dizer('IAG alcançada. Ela pediu um dia de folga.', 4); avisos.chegou(); }
      let z = 0; ZONES.forEach((q, i) => { if (h >= q[0] - .6) z = i; }); if (z > zona) { zona = z; base = { x: p.x, y: p.y }; if (z < 5) avisos.dizer(ZONES[z][1]); }
    }
    if (p.flat > 0) { p.flat -= dt; if (p.flat <= 0) { p.laugh = 1.5; S.laugh(); } } if (p.laugh > 0) p.laugh -= dt;
    if (p.vr) p.rot += p.vr * dt; else { p.rot = ((p.rot + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; const g = tg && tg.s === 'on' ? clamp(-p.vx * .05, -.5, .5) : 0; p.rot += (g - p.rot) * (1 - Math.exp(-10 * dt)); }
    if (tg) p.vr = 0;
    p.squash *= Math.exp(-8 * dt);
  }

  reiniciar();
  return {
    cur, passaros, reiniciar, apertar, soltar, passo, mira,
    /** Põe o sapo em um lugar: só os testes e as fotos usam. */
    ir(x, y) { p = corpo(x, y); p.peak = y; tg = null; const h = y - RAD; let z = 0; ZONES.forEach((q, i) => { if (h >= q[0] - .6) z = i; }); zona = z; base = { x, y }; if (h > stats.max) stats.max = h; },
    get p() { return p; }, get lingua() { return tg; }, get stats() { return stats; }, get topo() { return topo; }, get zona() { return zona; },
    get altura() { return Math.max(0, p.y - RAD); },
    humor: () => p.flat > 0 ? 'flat' : p.laugh > 0 ? 'laugh' : !p.ground && p.peak - p.y > 3.5 ? 'scream' : !p.ground && !tg && p.vy < -5 ? 'worry' : 'idle',
    lerp,
  };
}
