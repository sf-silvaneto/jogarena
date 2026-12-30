// A fisica, as regras e os adversarios da sinuca. De 8-Ball Pool (GPTGames), de Tobias Muller, na licenca MIT: ver public/licencas.txt.
// Nada aqui usa Math.random nem a tela: a mesma semente e as mesmas tacadas dao a mesma partida.
export const Core = (() => {
  const L = 2540, W = 1270, R = 28.575, D = 2 * R;
  const G = 9810, MU_S = 0.2, MU_R = 0.016, SPIN_DECEL = 14, E_BALL = 0.95, E_RAIL = 0.78, MU_RAIL = 0.2;
  const DT = 1 / 1000;
  const HEAD = L / 4, FOOT = 3 * L / 4;
  const VMAX = 7600;                                        // cue speed at full power, mm/s
  const CORNER_M = 2.1 * D / Math.SQRT2, SIDE_S = 1.12 * D, FACE = 64;

  // ---- table geometry: cushion noses, jaw facings, pockets ----
  const segs = [], pockets = [];
  const seg = (a, b) => segs.push({ax: a[0], ay: a[1], bx: b[0], by: b[1]});
  const c38 = Math.cos(38 * Math.PI / 180), s38 = Math.sin(38 * Math.PI / 180);
  const c14 = Math.cos(12 * Math.PI / 180), s14 = Math.sin(12 * Math.PI / 180);
  // corners: local (x, y) -> world (cx + sx*x, cy + sy*y)
  [[0, 0, 1, 1], [L, 0, -1, 1], [0, W, 1, -1], [L, W, -1, -1]].forEach(([cx, cy, sx, sy]) => {
    const w = (x, y) => [cx + sx * x, cy + sy * y];
    seg(w(CORNER_M, 0), w(CORNER_M - FACE * c38, -FACE * s38));
    seg(w(0, CORNER_M), w(-FACE * s38, CORNER_M - FACE * c38));
    pockets.push({kind: 'corner', x: cx + sx * -22, y: cy + sy * -22, cx, cy, sx, sy, mx: cx + sx * CORNER_M / 2, my: cy + sy * CORNER_M / 2});
  });
  [[0, 1], [W, -1]].forEach(([cy, sy]) => {
    const w = (x, y) => [L / 2 + x, cy + sy * y];
    seg(w(-SIDE_S, 0), w(-SIDE_S - FACE * 0.7 * s14, -FACE * 0.7 * c14));
    seg(w(SIDE_S, 0), w(SIDE_S + FACE * 0.7 * s14, -FACE * 0.7 * c14));
    pockets.push({kind: 'side', x: L / 2, y: cy + sy * -40, cx: L / 2, cy, sx: 1, sy, mx: L / 2, my: cy});
  });
  // order pockets: TL, TS, TR, BL, BS, BR
  pockets.sort((a, b) => (a.cy - b.cy) || (a.cx - b.cx));
  const noses = [
    [[CORNER_M, 0], [L / 2 - SIDE_S, 0]], [[L / 2 + SIDE_S, 0], [L - CORNER_M, 0]],
    [[CORNER_M, W], [L / 2 - SIDE_S, W]], [[L / 2 + SIDE_S, W], [L - CORNER_M, W]],
    [[0, CORNER_M], [0, W - CORNER_M]], [[L, CORNER_M], [L, W - CORNER_M]]];
  noses.forEach(([a, b]) => seg(a, b));
  segs.forEach(s => { const dx = s.bx - s.ax, dy = s.by - s.ay, l = Math.hypot(dx, dy); s.len = l; s.tx = dx / l; s.ty = dy / l; });

  // which pocket, if any, a ball centre at (x, y) has fallen into
  function pocketAt(x, y) {
    for (let i = 0; i < 6; i++) {
      const p = pockets[i];
      if (p.kind === 'corner') { if (p.sx * (x - p.cx) + p.sy * (y - p.cy) < 6) return i; }
      else if (p.sy * (y - p.cy) < -24 && Math.abs(x - p.cx) < SIDE_S + 40) return i;
    }
    if (x < -120 || x > L + 120 || y < -120 || y > W + 120) {            // never expected; a safety net
      let best = 0, bd = 1e18; pockets.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = i; } }); return best;
    }
    return -1;
  }

  // ---- random numbers ----
  const rng = s => { s.rng = (s.rng + 0x6D2B79F5) | 0; let t = s.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const groupOf = n => n === 0 ? 'cue' : n === 8 ? 'eight' : n < 8 ? 'solids' : 'stripes';
  const mkBall = (n, x, y) => ({n, x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true, pocket: -1});

  function rack(s) {
    // the eight in the middle, a solid and a stripe in the back corners, everything else shuffled
    const rest = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15];
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rng(s) * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    const apex = rest.indexOf(1) >= 0 ? null : null;           // (kept simple: any ball may lead)
    const corner1 = rest.findIndex(n => n < 8), c1 = rest.splice(corner1, 1)[0];
    const corner2 = rest.findIndex(n => n > 8), c2 = rest.splice(corner2, 1)[0];
    const flip = rng(s) < 0.5;
    const slots = [];
    const gap = D * 1.0018, row = gap * Math.sqrt(3) / 2;
    for (let k = 0; k < 5; k++) for (let j = 0; j <= k; j++) slots.push([FOOT + k * row, W / 2 + (j - k / 2) * gap, k, j]);
    const balls = [mkBall(0, HEAD, W / 2)];
    let ri = 0;
    for (const [x, y, k, j] of slots) {
      let n;
      if (k === 2 && j === 1) n = 8;
      else if (k === 4 && j === 0) n = flip ? c1 : c2;
      else if (k === 4 && j === 4) n = flip ? c2 : c1;
      else n = rest[ri++];
      // a hair of jitter, as no rack is perfect: breaks differ from rack to rack
      balls.push(mkBall(n, x + (rng(s) - 0.5) * 0.06, y + (rng(s) - 0.5) * 0.06));
    }
    balls.sort((a, b) => a.n - b.n);
    return balls;
  }

  function newGame(o = {}) {
    const s = {v: 1, seed: o.seed >>> 0 || 1, rng: o.seed >>> 0 || 1, turn: 0, groups: [null, null], phase: 'aim',
      inHand: 'kitchen', broken: false, winner: -1, reason: '', shots: 0, foul: '', lastPots: [], stats: [{pots: 0, fouls: 0, shots: 0}, {pots: 0, fouls: 0, shots: 0}]};
    s.balls = rack(s);
    return s;
  }
  const clone = s => JSON.parse(JSON.stringify(s));
  const ball = (s, n) => s.balls[n];

  // ---- physics ----
  const moving = b => b.on && (b.vx * b.vx + b.vy * b.vy > 1 || Math.abs(b.wz) > 0.5 || b.wx * b.wx + b.wy * b.wy > 0.5);

  function strike(s, shot) {
    // shot: {a: angle (rad), p: power 0..1, sx: side (-1..1, + is right english), sy: top (-1..1, + is follow)}
    const cb = s.balls[0], V = speedOf(shot.p) * (s.broken ? 1 : BREAK_BOOST);
    const dx = Math.cos(shot.a), dy = Math.sin(shot.a);
    const h = 0.5 * R;                                       // full-tip offset: half a radius
    const k = 5 * h / (2 * R * R);
    cb.vx = V * dx; cb.vy = V * dy;
    // follow and draw spin about the axis perpendicular to the shot; natural roll is (wx, wy) = (-vy, vx)/R
    const top = (shot.sy || 0) * k * V;
    cb.wx = -dy * top; cb.wy = dx * top;
    cb.wz = (shot.sx || 0) * k * V;                          // right english: clockwise seen from above; the rails throw it to the ball's own right
    s.ev = {first: -1, rail: false, railBalls: 0, railSet: {}, pots: [], cueOff: false, contacts: 0, t: 0, log: []};
  }
  const speedOf = p => 140 + VMAX * Math.pow(Math.max(0, Math.min(1, p)), 1.55);
  const BREAK_BOOST = 1.25;

  function stepBall(b, dt) {
    const vx = b.vx, vy = b.vy;
    const ux = vx - R * b.wy, uy = vy + R * b.wx;               // contact point velocity on the cloth
    const u = Math.hypot(ux, uy);
    if (u > 4) {
      const dv = MU_S * G * dt;
      if (3.5 * dv >= u) { b.vx -= ux * 2 / 7; b.vy -= uy * 2 / 7; b.wy = b.vx / R; b.wx = -b.vy / R; }
      else {
        const ax = -dv * ux / u, ay = -dv * uy / u;
        b.vx += ax; b.vy += ay;
        b.wx += 2.5 / R * ay; b.wy -= 2.5 / R * ax;
      }
    } else {
      const v = Math.hypot(vx, vy), dv = MU_R * G * dt;
      if (v <= dv) { b.vx = b.vy = 0; } else { b.vx -= dv * vx / v; b.vy -= dv * vy / v; }
      b.wy = b.vx / R; b.wx = -b.vy / R;
    }
    const dw = SPIN_DECEL * dt;
    if (Math.abs(b.wz) <= dw) b.wz = 0; else b.wz -= Math.sign(b.wz) * dw;
    b.x += b.vx * dt; b.y += b.vy * dt;
  }

  function cushion(s, b, i) {
    for (const sg of segs) {
      const px = b.x - sg.ax, py = b.y - sg.ay;
      let t = px * sg.tx + py * sg.ty; t = t < 0 ? 0 : t > sg.len ? sg.len : t;
      const qx = sg.ax + t * sg.tx, qy = sg.ay + t * sg.ty;
      let nx = b.x - qx, ny = b.y - qy; const d = Math.hypot(nx, ny);
      if (d >= R || d === 0) continue;
      nx /= d; ny /= d;
      const vn = b.vx * nx + b.vy * ny;
      b.x += nx * (R - d); b.y += ny * (R - d);
      if (vn >= 0) continue;
      const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty;
      const e = E_RAIL - Math.min(0.12, -vn / 40000);            // harder hits bounce a little deader
      const vt2 = vt;
      // english grips the rubber: tangential friction against the contact point's slide
      const vct = vt - R * b.wz;
      let P = MU_RAIL * (1 + e) * -vn; P = Math.min(P, Math.abs(vct) * 2 / 7) * -Math.sign(vct);
      const vtN = vt2 + P;
      b.wz -= 2.5 * P / R;
      const vnN = -e * vn;
      b.vx = nx * vnN + tx * vtN; b.vy = ny * vnN + ty * vtN;
      // the nose sits above the ball's equator: the roll into the rail is mostly killed
      const rx = R * b.wy, ry = -R * b.wx;                       // the velocity the spin would roll at
      const rn = rx * nx + ry * ny, rt = rx * tx + ry * ty;
      const rn2 = rn * -0.25, rt2 = rt * 0.9;
      const fx = nx * rn2 + tx * rt2, fy = ny * rn2 + ty * rt2;
      b.wy = fx / R; b.wx = -fy / R;
      if (s.ev) {
        s.ev.log.push({k: 'rail', n: b.n, v: -vn, t: s.ev.t});
        if (s.ev.first >= 0) { s.ev.rail = true; if (!s.ev.railSet[b.n]) { s.ev.railSet[b.n] = 1; s.ev.railBalls++; } }
      }
    }
  }

  function collide(s, a, b) {
    let nx = b.x - a.x, ny = b.y - a.y; const d2 = nx * nx + ny * ny;
    if (d2 >= D * D) return false;
    // wind both balls back to the instant they touched, so the line of centres is exact at any speed
    const rvx = b.vx - a.vx, rvy = b.vy - a.vy, vv = rvx * rvx + rvy * rvy, dv = nx * rvx + ny * rvy;
    let tb = 0;
    if (vv > 1e-9 && dv < 0) {
      const disc = dv * dv - vv * (d2 - D * D);
      if (disc >= 0) { tb = (-dv - Math.sqrt(disc)) / vv; if (tb < -2 * DT) tb = 0; if (tb > 0) tb = 0; }
    }
    a.x += a.vx * tb; a.y += a.vy * tb; b.x += b.vx * tb; b.y += b.vy * tb;
    nx = b.x - a.x; ny = b.y - a.y;
    const d = Math.hypot(nx, ny) || 1e-6; nx /= d; ny /= d;
    if (d < D) { const over = D - d; a.x -= nx * over / 2; a.y -= ny * over / 2; b.x += nx * over / 2; b.y += ny * over / 2; }
    const vrel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (vrel > 0) {
      const J = (1 + E_BALL) / 2 * vrel;
      a.vx -= J * nx; a.vy -= J * ny; b.vx += J * nx; b.vy += J * ny;
      if (s.ev) {
        if (s.ev.first < 0 && (a.n === 0 || b.n === 0)) s.ev.first = a.n === 0 ? b.n : a.n;
        s.ev.contacts++;
        s.ev.log.push({k: 'ball', a: a.n, b: b.n, v: vrel, t: s.ev.t});
      }
    }
    // and forward again with the new velocities
    a.x -= a.vx * tb; a.y -= a.vy * tb; b.x -= b.vx * tb; b.y -= b.vy * tb;
    return vrel > 0;
  }

  // Contacts are solved together, not pair by pair: a ball pressed against two others shares its push between them,
  // as it does in a real rack. First the table is wound back to the instant of the earliest new contact, so the
  // line of centres is exact at any speed; then impulses are relaxed over every touching pair at once.
  const TOUCH = 0.12;
  function contacts(s, bs) {
    let tb = 0, any = false;
    for (let i = 0; i < 16; i++) { const a = bs[i]; if (!a.on) continue;
      for (let j = i + 1; j < 16; j++) { const b = bs[j]; if (!b.on) continue;
        const nx = b.x - a.x, ny = b.y - a.y; if (Math.abs(nx) >= D || Math.abs(ny) >= D) continue;
        const d2 = nx * nx + ny * ny; if (d2 >= (D + TOUCH) ** 2) continue;
        any = true;
        if (d2 >= D * D) continue;
        const rvx = b.vx - a.vx, rvy = b.vy - a.vy, vv = rvx * rvx + rvy * rvy, dv = nx * rvx + ny * rvy;
        if (vv > 1e-9 && dv < 0) { const disc = dv * dv - vv * (d2 - D * D); if (disc >= 0) { const t = (-dv - Math.sqrt(disc)) / vv; if (t < 0 && t > -2 * DT && t < tb) tb = t; } }
      } }
    if (!any) return;
    if (tb < 0) for (const b of bs) if (b.on) { b.x += b.vx * tb; b.y += b.vy * tb; }
    const list = [];
    for (let i = 0; i < 16; i++) { const a = bs[i]; if (!a.on) continue;
      for (let j = i + 1; j < 16; j++) { const b = bs[j]; if (!b.on) continue;
        let nx = b.x - a.x, ny = b.y - a.y; if (Math.abs(nx) >= D + TOUCH || Math.abs(ny) >= D + TOUCH) continue;
        const d = Math.hypot(nx, ny); if (d >= D + TOUCH) continue;
        nx /= d; ny /= d;
        const v0 = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        // a pair inside the touching band but still closing in has not met yet; only resting neighbours share now
        if (d > D + 0.002 && Math.abs(v0) > 1) continue;
        list.push({a, b, nx, ny, d, v0, J: 0});
      } }
    for (let it = 0; it < 24; it++) {
      let moved = 0;
      for (const c of list) {
        const vrel = (c.a.vx - c.b.vx) * c.nx + (c.a.vy - c.b.vy) * c.ny;
        const target = c.v0 > 0 ? -E_BALL * c.v0 : 0;          // approaching pairs bounce; resting pairs just do not pass through
        let dJ = (vrel - target) / 2, J = Math.max(0, c.J + dJ); dJ = J - c.J; c.J = J;
        if (dJ) { c.a.vx -= dJ * c.nx; c.a.vy -= dJ * c.ny; c.b.vx += dJ * c.nx; c.b.vy += dJ * c.ny; moved += Math.abs(dJ); }
      }
      if (moved < 0.01) break;
    }
    for (const c of list) {
      if (c.d < D) { const o = (D - c.d) / 2; c.a.x -= c.nx * o; c.a.y -= c.ny * o; c.b.x += c.nx * o; c.b.y += c.ny * o; }
      if (c.J > 0.5 && s.ev) {
        if (s.ev.first < 0 && (c.a.n === 0 || c.b.n === 0)) s.ev.first = c.a.n === 0 ? c.b.n : c.a.n;
        s.ev.contacts++; s.ev.log.push({k: 'ball', a: c.a.n, b: c.b.n, v: c.J * 2 / (1 + E_BALL), t: s.ev.t});
      }
    }
    if (tb < 0) for (const b of bs) if (b.on) { b.x -= b.vx * tb; b.y -= b.vy * tb; }
  }

  // advance the table by dt seconds; returns true while anything moves
  function step(s, dt = DT) {
    // fast frames (the break) are cut finer, so a cluster's contacts resolve in the order they happen
    let vmax = 0; for (const b of s.balls) if (b.on) { const v = b.vx * b.vx + b.vy * b.vy; if (v > vmax) vmax = v; }
    const sub = Math.min(8, Math.max(1, Math.ceil(Math.sqrt(vmax) * dt / (R * 0.12))));
    if (sub > 1) { let any = false; for (let i = 0; i < sub; i++) any = subStep(s, dt / sub) || any; return any; }
    return subStep(s, dt);
  }
  function subStep(s, dt) {
    const bs = s.balls;
    let any = false;
    for (const b of bs) if (b.on && moving(b)) { stepBall(b, dt); any = true; }
    if (!any) { for (const b of bs) { b.vx = b.vy = b.wx = b.wy = b.wz = 0; } return false; }
    contacts(s, bs);
    for (const b of bs) {
      if (!b.on) continue;
      if (b.x < R + 2 || b.x > L - R - 2 || b.y < R + 2 || b.y > W - R - 2) cushion(s, b);
      const p = pocketAt(b.x, b.y);
      if (p >= 0) {
        b.on = false; b.pocket = p; b.vx = b.vy = b.wx = b.wy = b.wz = 0;
        if (s.ev) { s.ev.pots.push(b.n); if (b.n === 0) s.ev.cueOff = true; s.ev.log.push({k: 'pot', n: b.n, p, t: s.ev.t}); }
      }
    }
    if (s.ev) s.ev.t += dt;
    return true;
  }

  // run a shot to rest (bounded); returns the event record
  function runOut(s, maxT = 40) {
    let t = 0;
    while (step(s) && t < maxT) t += DT;
    return s.ev;
  }

  // ---- the rules ----
  const legalTargets = (s, p) => {
    const g = s.groups[p];
    if (!g) return s.balls.filter(b => b.on && b.n !== 0 && b.n !== 8).map(b => b.n);
    const own = s.balls.filter(b => b.on && groupOf(b.n) === g).map(b => b.n);
    return own.length ? own : [8];
  };
  const groupCleared = (s, p) => !!s.groups[p] && !s.balls.some(b => b.on && groupOf(b.n) === s.groups[p]);

  // judge the shot that has just come to rest; returns a summary for the view
  function judge(s) {
    const ev = s.ev || {first: -1, rail: false, pots: [], cueOff: false};
    const p = s.turn, o = 1 - p, wasBreak = !s.broken;
    const before = s.groups[p];
    const targets = s._targets || legalTargets(s, p);
    const pots = ev.pots.filter(n => n !== 0);
    let foul = '';
    if (ev.cueOff) foul = 'scratch';
    else if (ev.first < 0) foul = 'miss';
    else if (!wasBreak && targets.indexOf(ev.first) < 0) foul = 'wrong';
    else if (!wasBreak && !pots.length && !ev.rail) foul = 'rail';
    const st = s.stats[p]; st.shots++; if (foul) st.fouls++;
    const res = {player: p, foul, pots: ev.pots.slice(), first: ev.first, assigned: null, win: -1, reason: '', keep: false, wasBreak};
    s.broken = true; s.shots++;
    // the eight
    if (pots.indexOf(8) >= 0) {
      if (wasBreak && !ev.cueOff) {
        // eight on the break: spot it and carry on
        spot(s, 8); res.respot = true;
      } else {
        const clearedBefore = before && targets.length === 1 && targets[0] === 8;
        if (clearedBefore && !foul) { s.winner = p; s.reason = 'eight'; }
        else { s.winner = o; s.reason = foul ? 'eight-foul' : 'eight-early'; }
        s.phase = 'over'; res.win = s.winner; res.reason = s.reason;
        st.pots += pots.length;
        return finish(s, res);
      }
    }
    const legalPots = pots.filter(n => n !== 8);
    st.pots += legalPots.length;
    // claim a group: the first ball potted on an open table, after the break, on a fair shot
    if (!s.groups[p] && !wasBreak && !foul && legalPots.length) {
      const firstPot = groupOf(ev.first) !== 'eight' && legalPots.indexOf(ev.first) >= 0 ? ev.first : legalPots[0];
      s.groups[p] = groupOf(firstPot); s.groups[o] = s.groups[p] === 'solids' ? 'stripes' : 'solids';
      res.assigned = s.groups[p];
    }
    const mine = s.groups[p];
    const scored = legalPots.some(n => !mine || groupOf(n) === mine);
    if (foul) {
      s.turn = o; s.inHand = wasBreak ? 'kitchen' : 'anywhere';
      if (ev.cueOff) { const cb = s.balls[0]; cb.on = true; cb.pocket = -1; placeFree(s, cb, wasBreak ? 'kitchen' : 'anywhere'); }
    } else if (scored) { res.keep = true; s.inHand = null; }
    else { s.turn = o; s.inHand = null; }
    s.foul = foul;
    return finish(s, res);
  }
  function finish(s, res) { s.lastPots = res.pots; s.ev = null; s._targets = null; if (s.phase !== 'over') s.phase = 'aim'; return res; }

  // put a ball back on the foot spot, or behind it along the long string
  function spot(s, n) {
    const b = s.balls[n]; b.on = true; b.pocket = -1; b.vx = b.vy = b.wx = b.wy = b.wz = 0;
    for (let x = FOOT; x < L - R; x += 2) { b.x = x; b.y = W / 2; if (free(s, b, x, W / 2)) return; }
    for (let x = FOOT; x > R; x -= 2) { b.x = x; b.y = W / 2; if (free(s, b, x, W / 2)) return; }
  }
  const free = (s, b, x, y) => s.balls.every(o => o === b || !o.on || (o.x - x) ** 2 + (o.y - y) ** 2 >= (D + 0.5) ** 2);
  const inBounds = (x, y, zone) => x >= R && x <= (zone === 'kitchen' ? HEAD : L - R) && y >= R && y <= W - R;
  function canPlace(s, x, y, zone = s.inHand) { return !!zone && inBounds(x, y, zone) && free(s, s.balls[0], x, y); }
  // nearest legal spot to a wish, used by ball-in-hand dragging and by the house
  function nearestFree(s, x, y, zone = s.inHand) {
    const clampX = v => Math.max(R, Math.min(zone === 'kitchen' ? HEAD : L - R, v)), clampY = v => Math.max(R, Math.min(W - R, v));
    x = clampX(x); y = clampY(y);
    if (free(s, s.balls[0], x, y)) return [x, y];
    for (let r = 4; r < 900; r += 4) for (let k = 0; k < 24; k++) {
      const a = k / 24 * Math.PI * 2, xx = clampX(x + Math.cos(a) * r), yy = clampY(y + Math.sin(a) * r);
      if (free(s, s.balls[0], xx, yy)) return [xx, yy];
    }
    return [x, y];
  }
  function placeFree(s, b, zone) { const [x, y] = nearestFree(s, zone === 'kitchen' ? HEAD : L / 2, W / 2, zone); b.x = x; b.y = y; }
  function place(s, x, y) { if (!canPlace(s, x, y)) return false; const b = s.balls[0]; b.x = x; b.y = y; return true; }

  // start a shot: fixes who may be hit, clears ball in hand, strikes
  function shoot(s, shot) {
    if (s.phase !== 'aim') return false;
    s._targets = legalTargets(s, s.turn);
    s.inHand = null; s.phase = 'rolling'; s.lastShot = shot;
    strike(s, shot);
    return true;
  }

  // ---- aiming: what the cue ball meets first along a line ----
  function trace(s, x, y, a, skip = 0) {
    const dx = Math.cos(a), dy = Math.sin(a);
    let best = 1e9, hit = null;
    for (const b of s.balls) {
      if (!b.on || b.n === skip) continue;
      const fx = b.x - x, fy = b.y - y, t = fx * dx + fy * dy;
      if (t <= 0) continue;
      const c2 = fx * fx + fy * fy - t * t;
      if (c2 >= D * D) continue;
      const tt = t - Math.sqrt(D * D - c2);
      if (tt < best && tt > -1) { best = tt; hit = b; }
    }
    // cushions: a moving circle against the segments, sampled finely enough for a guide line
    let rail = null;
    const lim = Math.min(best, 4000);
    for (let t = 0; t < lim; t += 3) {
      const px = x + dx * t, py = y + dy * t;
      if (px < R + 1 || px > L - R - 1 || py < R + 1 || py > W - R - 1) {
        for (const sg of segs) {
          const qx = px - sg.ax, qy = py - sg.ay; let u = qx * sg.tx + qy * sg.ty; u = u < 0 ? 0 : u > sg.len ? sg.len : u;
          if (Math.hypot(px - sg.ax - u * sg.tx, py - sg.ay - u * sg.ty) < R) { rail = {t, x: px, y: py, seg: sg}; break; }
        }
        if (rail) break;
        if (pocketAt(px, py) >= 0) { rail = {t, x: px, y: py, pocket: true}; break; }
      }
    }
    if (rail && rail.t < best) return {kind: rail.pocket ? 'pocket' : 'rail', x: rail.x, y: rail.y, t: rail.t, seg: rail.seg};
    if (!hit) return {kind: 'none', x: x + dx * 4000, y: y + dy * 4000, t: 4000};
    const gx = x + dx * best, gy = y + dy * best;
    let nx = hit.x - gx, ny = hit.y - gy; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    // cue ball heads off along the tangent line (stun); the object ball along the line of centres
    const along = dx * nx + dy * ny;
    let tx = dx - along * nx, ty = dy - along * ny; const tl = Math.hypot(tx, ty);
    if (tl > 1e-6) { tx /= tl; ty /= tl; } else { tx = ty = 0; }
    return {kind: 'ball', n: hit.n, x: gx, y: gy, t: best, ox: hit.x, oy: hit.y, onx: nx, ony: ny, ctx: tx, cty: ty, cut: Math.acos(Math.max(-1, Math.min(1, along))), transfer: along};
  }

  // ---- the house players ----
  const LEVELS = {
    barfly:  {aim: 0.020, power: 0.12, sims: 0,  look: 6,  spin: false, safety: false},
    regular: {aim: 0.0065, power: 0.06, sims: 24, look: 10, spin: true,  safety: true},
    shark:   {aim: 0.0016, power: 0.025, sims: 70, look: 18, spin: true,  safety: true}};

  // a pocket's aiming point: corners at the mouth's middle, sides a touch deeper
  const aimPoint = p => p.kind === 'corner' ? {x: p.cx + p.sx * 6, y: p.cy + p.sy * 6} : {x: p.cx, y: p.cy - p.sy * 4};

  const clearPath = (s, x0, y0, x1, y1, skip, rad = D) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
    for (const b of s.balls) {
      if (!b.on || skip.indexOf(b.n) >= 0) continue;
      const fx = b.x - x0, fy = b.y - y0, t = (fx * dx + fy * dy) / l;
      if (t < 0 || t > l) continue;
      if (Math.abs(fx * dy - fy * dx) / l < rad) return false;
    }
    return true;
  };

  // straight-in shots: every (legal ball, pocket) pair with an open line, scored by difficulty
  function candidates(s, from) {
    const cb = from || s.balls[0], out = [];
    const targets = legalTargets(s, s.turn);
    for (const n of targets) {
      const b = s.balls[n]; if (!b.on) continue;
      pockets.forEach((p, pi) => {
        const ap = aimPoint(p);
        let dx = ap.x - b.x, dy = ap.y - b.y; const dl = Math.hypot(dx, dy); dx /= dl; dy /= dl;
        // side pockets refuse steep approaches
        if (p.kind === 'side' && Math.abs(dy) < 0.45) return;
        if (p.kind === 'corner' && (dx * p.sx > 0.2 || dy * p.sy > 0.2)) return;
        const gx = b.x - dx * D, gy = b.y - dy * D;
        if (!inside(gx, gy)) return;
        let ex = gx - cb.x, ey = gy - cb.y; const el = Math.hypot(ex, ey); if (el < 1) return;
        ex /= el; ey /= el;
        const cosCut = ex * dx + ey * dy; if (cosCut < 0.17) return;
        if (!clearPath(s, b.x, b.y, ap.x, ap.y, [n, 0], D * 0.98)) return;
        if (!clearPath(s, cb.x, cb.y, gx, gy, [n, 0], D * 0.98)) return;
        // difficulty: longer and thinner is harder; the error a cut multiplies is roughly 1/cos
        const diff = (el + dl * 1.3) / cosCut / (p.kind === 'side' ? 0.8 : 1);
        out.push({n, pocket: pi, a: Math.atan2(ey, ex), cut: Math.acos(cosCut), dist: el, odist: dl, diff});
      });
    }
    out.sort((a, b) => a.diff - b.diff);
    return out;
  }
  const inside = (x, y) => x > R && x < L - R && y > R && y < W - R;

  // how good the table is for the shooter: their best few straight-in shots from the cue ball
  function leave(s) {
    if (!s.balls[0].on) return -1;
    const c = candidates(s);
    if (!c.length) return 0;
    return c.slice(0, 3).reduce((a, x, i) => a + (1 / (1 + x.diff / 1500)) / (i + 1), 0);
  }

  // score what a simulated shot leaves, from the shooter's point of view
  function evaluate(s0, shot, me) {
    const s = clone(s0);
    shoot(s, shot); runOut(s, 30);
    const r = judge(s);
    if (s.phase === 'over') return s.winner === me ? 1000 : -1000;
    if (r.foul) return -60 - (s.groups[me] ? 0 : 0);
    if (s.turn === me) return 100 + 40 * leave(s);
    // gave the table away: how much did we leave them?
    return -10 - 30 * leave(s);
  }

  // choose a shot; rand is a source of noise so the house is not a machine
  function plan(s, level, budget) {
    const L_ = LEVELS[level] || LEVELS.regular, me = s.turn;
    const r = () => rng(s);
    const gauss = () => (r() + r() + r() - 1.5) * 1.15;
    let shot;
    if (!s.broken) {
      shot = {a: Math.atan2(s.balls[1 + Math.floor(r() * 15)] && 0, 1), p: 1, sx: 0, sy: -0.1};
      const apex = s.balls.filter(b => b.on && b.n).reduce((m, b) => b.x < m.x ? b : m);
      const cb = s.balls[0];
      shot.a = Math.atan2(apex.y - cb.y, apex.x - cb.x) + gauss() * 0.004;
      shot.p = level === 'barfly' ? 0.82 : 0.97;
      return finishPlan(s, shot, L_, gauss, {kind: 'break'});
    }
    const cands = candidates(s).slice(0, L_.look);
    let best = null;
    if (L_.sims && cands.length) {
      const tries = [];
      for (const c of cands) {
        const base = 0.18 + Math.min(0.55, (c.dist + c.odist) / 5200 + c.cut * 0.12);
        const powers = [base * 0.75, base, base * 1.35];
        const spins = L_.spin ? [0, 0.6, -0.6] : [0];
        for (const pw of powers) for (const sy of spins) tries.push({c, shot: {a: c.a, p: Math.min(0.95, pw), sx: 0, sy}});
      }
      // easiest first, within the budget
      tries.sort((a, b) => a.c.diff - b.c.diff);
      const lim = Math.min(tries.length, budget || L_.sims * 3);
      for (let i = 0; i < lim; i++) {
        const t = tries[i];
        // judge each try a few times with the house's own shaking hand, so it prefers shots it can make
        let v = 0; const reps = 2;
        for (let k = 0; k < reps; k++) v += evaluate(s, {...t.shot, a: t.shot.a + gauss() * L_.aim}, me);
        v /= reps;
        v -= t.c.diff / 400;
        if (!best || v > best.v) best = {v, shot: t.shot, c: t.c};
      }
      if (best && best.v < 20 && L_.safety) {
        const saf = safety(s, me, Math.max(10, L_.sims / 2), gauss, L_);
        if (saf && saf.v > best.v) best = saf;
      }
    } else if (cands.length) {
      const c = cands[Math.min(cands.length - 1, Math.floor(r() * r() * 3))];
      best = {shot: {a: c.a, p: 0.22 + Math.min(0.5, (c.dist + c.odist) / 5200 + c.cut * 0.15), sx: 0, sy: 0}, c};
    }
    if (!best) best = safety(s, me, L_.sims ? 14 : 6, gauss, L_) || {shot: {a: Math.atan2(s.balls[legalTargets(s, me)[0]].y - s.balls[0].y, s.balls[legalTargets(s, me)[0]].x - s.balls[0].x), p: 0.35, sx: 0, sy: 0}};
    return finishPlan(s, best.shot, L_, gauss, best.c ? {kind: 'pot', n: best.c.n, pocket: best.c.pocket} : {kind: 'safety'});
  }
  function finishPlan(s, shot, L_, gauss, intent) {
    return {shot: {a: shot.a + gauss() * L_.aim, p: Math.max(0.05, Math.min(1, shot.p * (1 + gauss() * L_.power))), sx: shot.sx || 0, sy: shot.sy || 0}, intent};
  }
  // nothing to pot: touch a legal ball and get to a rail, leaving as little as possible
  function safety(s, me, n, gauss, L_) {
    const targets = legalTargets(s, me), cb = s.balls[0];
    let best = null;
    const tries = [];
    for (const t of targets) {
      const b = s.balls[t]; if (!b.on) continue;
      const base = Math.atan2(b.y - cb.y, b.x - cb.x);
      for (const off of [0, -0.25, 0.25, -0.45, 0.45]) {
        const d = Math.hypot(b.x - cb.x, b.y - cb.y), a = base + Math.asin(Math.max(-1, Math.min(1, off * D / d * 1.9)));
        for (const p of [0.25, 0.4]) tries.push({a, p, sx: 0, sy: 0});
      }
      // one-rail kicks: aim at the target's mirror image in each cushion
      for (const [mx, my] of [[b.x, -b.y], [b.x, 2 * W - b.y], [-b.x, b.y], [2 * L - b.x, b.y]]) tries.push({a: Math.atan2(my - cb.y, mx - cb.x), p: 0.45, sx: 0, sy: 0});
    }
    if (!n) return tries.length ? {shot: tries[0], v: -50} : null;
    for (let i = 0; i < tries.length && i < n * 3; i++) {
      const sh = tries[(i * 7) % tries.length];
      const v = evaluate(s, {...sh, a: sh.a + gauss() * L_.aim}, me);
      if (!best || v > best.v) best = {shot: sh, v};
    }
    return best;
  }

  // where to put the cue ball with ball in hand: try spots behind good shots
  function planPlacement(s, level) {
    const zone = s.inHand, me = s.turn, L_ = LEVELS[level] || LEVELS.regular;
    if (!s.broken) return nearestFree(s, HEAD - 60 - rng(s) * 200, W / 2 + (rng(s) - 0.5) * 500, zone);
    const targets = legalTargets(s, me);
    let best = null;
    for (const n of targets) {
      const b = s.balls[n];
      pockets.forEach(p => {
        const ap = aimPoint(p); let dx = ap.x - b.x, dy = ap.y - b.y; const dl = Math.hypot(dx, dy); dx /= dl; dy /= dl;
        if (p.kind === 'side' && Math.abs(dy) < 0.5) return;
        if (!clearPath(s, b.x, b.y, ap.x, ap.y, [n, 0], D * 0.98)) return;
        for (const back of [260, 420]) for (const ang of [0, 0.35, -0.35]) {
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const ux = dx * ca - dy * sa, uy = dx * sa + dy * ca;
          const x = b.x - ux * back, y = b.y - uy * back;
          if (!canPlace(s, x, y, zone)) continue;
          const sc = dl / 1000 + Math.abs(ang) * 1.5 + back / 1500 + (L_ === LEVELS.barfly ? rng(s) : 0);
          if (!best || sc < best.sc) best = {sc, x, y};
        }
      });
    }
    if (best) return [best.x, best.y];
    return nearestFree(s, zone === 'kitchen' ? HEAD - 100 : L / 2, W / 2, zone);
  }

  // ---- save ----
  const save = s => JSON.stringify({v: 1, seed: s.seed, rng: s.rng, turn: s.turn, groups: s.groups, inHand: s.inHand, broken: s.broken, shots: s.shots, foul: s.foul, stats: s.stats,
    balls: s.balls.map(b => [b.n, Math.round(b.x * 10) / 10, Math.round(b.y * 10) / 10, b.on ? 1 : 0, b.pocket])});
  function load(str) {
    try {
      const o = JSON.parse(str);
      if (!o || o.v !== 1 || !Array.isArray(o.balls) || o.balls.length !== 16) return null;
      const s = newGame({seed: o.seed});
      for (let i = 0; i < 16; i++) {
        const [n, x, y, on, pk] = o.balls[i];
        if (n !== i || !isFinite(x) || !isFinite(y)) return null;
        const b = s.balls[i]; b.x = +x; b.y = +y; b.on = !!on; b.pocket = on ? -1 : (pk | 0);
        if (b.on && !(b.x > R - 3 && b.x < L - R + 3 && b.y > R - 3 && b.y < W - R + 3)) return null;
      }
      if (!s.balls[0].on) return null;
      if (o.turn !== 0 && o.turn !== 1) return null;
      const ok = g => g === null || g === 'solids' || g === 'stripes';
      if (!Array.isArray(o.groups) || !ok(o.groups[0]) || !ok(o.groups[1])) return null;
      Object.assign(s, {rng: o.rng | 0, turn: o.turn, groups: o.groups, inHand: o.inHand === 'kitchen' || o.inHand === 'anywhere' ? o.inHand : null, broken: !!o.broken, shots: o.shots | 0, foul: o.foul || '',
        stats: Array.isArray(o.stats) && o.stats.length === 2 ? o.stats : s.stats});
      if (!s.balls[8].on) return null;
      return s;
    } catch (e) { return null; }
  }

  return {L, W, R, D, HEAD, FOOT, DT, VMAX, segs, pockets, noses, CORNER_M, SIDE_S, LEVELS,
    newGame, clone, rack, strike, step, runOut, judge, shoot, trace, candidates, plan, planPlacement, leave, evaluate,
    legalTargets, groupOf, groupCleared, canPlace, nearestFree, place, spot, pocketAt, speedOf, save, load, moving, rng};
})();
