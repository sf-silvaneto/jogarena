// Geometry shared by the colliders and the renderer.
import { ShapeUtils, Vector2 } from 'three';

// Top strip + skirts for a prism. Shared by physics (positions/indices) and rendering (normals/uvs).
export function prismMesh(p) {
  const alongX = p.type === 'prismX';
  const pr = p.profile, a = alongX ? p.z0 : p.x0, b = alongX ? p.z1 : p.x1;
  const V = (t, y, w) => (alongX ? [t, y, w] : [w, y, t]);
  const pos = [], nor = [], idx = [];
  const quad = (A, B, C, D, nA, nB, nC, nD) => { // A,B,C,D counter-clockwise seen from outside
    const i = pos.length / 3;
    pos.push(...A, ...B, ...C, ...D); nor.push(...nA, ...nB, ...nC, ...nD);
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  const segN = [];
  for (let i = 0; i < pr.length - 1; i++) {
    const dt = pr[i + 1][0] - pr[i][0], dy = pr[i + 1][1] - pr[i][1], l = Math.hypot(dt, dy) || 1;
    segN.push([-dy / l, dt / l]);
  }
  const flip = alongX; // handedness differs between the two orientations
  const push = (A, B, C, D, ...n) => (flip ? quad(D, C, B, A, n[3], n[2], n[1], n[0]) : quad(A, B, C, D, ...n));
  for (let i = 0; i < pr.length - 1; i++) {
    let n0 = segN[i], n1 = segN[i];
    if (p.smooth) {
      const avg = (u, v) => { if (!v || u[0] * v[0] + u[1] * v[1] < 0.93) return u; const x = u[0] + v[0], y = u[1] + v[1], l = Math.hypot(x, y); return [x / l, y / l]; };
      n0 = avg(segN[i], segN[i - 1]); n1 = avg(segN[i], segN[i + 1]);
    }
    const N0 = V(n0[0], n0[1], 0), N1 = V(n1[0], n1[1], 0);
    push(V(pr[i][0], pr[i][1], a), V(pr[i + 1][0], pr[i + 1][1], a), V(pr[i + 1][0], pr[i + 1][1], b), V(pr[i][0], pr[i][1], b), N0, N1, N1, N0);
    // side skirts
    for (const [w, s] of [[a, -1], [b, 1]]) {
      const N = V(0, 0, s);
      const P = [V(pr[i][0], p.base, w), V(pr[i + 1][0], p.base, w), V(pr[i + 1][0], pr[i + 1][1], w), V(pr[i][0], pr[i][1], w)];
      if (s < 0) push(P[1], P[0], P[3], P[2], N, N, N, N); else push(P[0], P[1], P[2], P[3], N, N, N, N);
    }
  }
  const f = pr[0], l = pr[pr.length - 1];
  if (f[1] - p.base > 1e-3) { const N = V(-1, 0, 0); push(V(f[0], p.base, a), V(f[0], f[1], a), V(f[0], f[1], b), V(f[0], p.base, b), N, N, N, N); }
  if (l[1] - p.base > 1e-3) { const N = V(1, 0, 0); push(V(l[0], l[1], a), V(l[0], p.base, a), V(l[0], p.base, b), V(l[0], l[1], b), N, N, N, N); }
  // make every triangle agree with its normal, whatever the profile direction was
  for (let t = 0; t < idx.length; t += 3) {
    const [i, j, k] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    const ux = pos[j] - pos[i], uy = pos[j + 1] - pos[i + 1], uz = pos[j + 2] - pos[i + 2];
    const vx = pos[k] - pos[i], vy = pos[k + 1] - pos[i + 1], vz = pos[k + 2] - pos[i + 2];
    const d = (uy * vz - uz * vy) * nor[i] + (uz * vx - ux * vz) * nor[i + 1] + (ux * vy - uy * vx) * nor[i + 2];
    if (d < 0) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; }
  }
  return { pos, nor, idx };
}

// ---------------------------------------------------------------- bowls
/** Points round a rounded rectangle, counter-clockwise seen from above, each with its outward normal. Insetting by d < rc stays exact. */
export function roundRect(hx, hz, rc, arcN, sideN = 1) {
  const out = [], C = [[hx - rc, hz - rc, 0], [-(hx - rc), hz - rc, 1], [-(hx - rc), -(hz - rc), 2], [hx - rc, -(hz - rc), 3]];
  C.forEach(([cx, cz, q], k) => {
    for (let i = 0; i <= arcN; i++) { const a = (q + i / arcN) * Math.PI / 2; out.push({ x: cx + rc * Math.cos(a), z: cz + rc * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a) }); }
    const n = C[(k + 1) % 4], a = (q + 1) * Math.PI / 2, dx = n[0] - cx, dz = n[1] - cz;
    if (Math.hypot(dx, dz) > 1e-3) for (let i = 1; i < sideN; i++) out.push({ x: cx + rc * Math.cos(a) + dx * i / sideN, z: cz + rc * Math.sin(a) + dz * i / sideN, nx: Math.cos(a), nz: Math.sin(a) });
  });
  return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p.x - q.x, p.z - q.z) > 1e-4; });
}

/** Sweeps a wall profile round the rim. profile(p) -> [[inset, y]...] from the deck to the flat bottom, same length for every rim point. */
export function bowlMesh({ x, z, y, rim, profile }) {
  const pos = [], idx = [], n = rim.length; let m = 0;
  for (const p of rim) { const pr = profile(p); m = pr.length; for (const [d, h] of pr) pos.push(x + p.x - p.nx * d, y + h, z + p.z - p.nz * d); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = ((i + 1) % n) * m + j; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const c = pos.length / 3; pos.push(x, pos[(m - 1) * 3 + 1], z); for (let i = 0; i < n; i++) idx.push(i * m + m - 1, c, ((i + 1) % n) * m + m - 1);
  return { pos, idx, nor: smoothNormals(pos, idx) };
}
export function smoothNormals(pos, idx) {
  const nor = new Array(pos.length).fill(0);
  for (let t = 0; t < idx.length; t += 3) { const [i, j, k] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], ux = pos[j] - pos[i], uy = pos[j + 1] - pos[i + 1], uz = pos[j + 2] - pos[i + 2], vx = pos[k] - pos[i], vy = pos[k + 1] - pos[i + 1], vz = pos[k + 2] - pos[i + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [i, j, k]) { nor[q] += nx; nor[q + 1] += ny; nor[q + 2] += nz; } }
  for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; } return nor;
}
/** A flat slab top with holes cut for the bowls. outer and holes are lists of [x, z]. */
export function deckMesh(outer, holes, y) {
  const V = (p) => new Vector2(p[0], p[1]), o = outer.map(V), h = holes.map(q => q.map(V)); if (ShapeUtils.isClockWise(o)) o.reverse(); h.forEach(q => { if (!ShapeUtils.isClockWise(q)) q.reverse(); });
  const f = ShapeUtils.triangulateShape(o, h), all = [o, ...h].flat(), pos = [], idx = []; for (const p of all) pos.push(p.x, y, p.y); for (const t of f) idx.push(t[0], t[2], t[1]);
  return { pos, idx, nor: all.flatMap(() => [0, 1, 0]) };
}
