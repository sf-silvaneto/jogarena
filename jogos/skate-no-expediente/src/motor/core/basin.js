// The basins as exact shapes. The mesh is what you see (flat triangles, a few millimetres off the true curve);
// the wheels ride the curve itself, so there are no seams to trip over and the normal never jumps.
import { Vector3 as V3 } from 'three';

/** b: { x, y, z, hx, hz, rc, H }; profile(nx) -> [[inset, height]...], the wall used by bowlMesh for a rim point whose outward normal has that x */
export function basinShape(b, profile, name) {
  const cx = b.hx - b.rc, cz = b.hz - b.rc, cache = new Map(), rim = { d: 0, nx: 0, nz: 0, r: Infinity }, eps = 0.05;
  // profile + its normals, for one direction. The bath changes shape round one end, so keep a fine table of them.
  const wall = (nx) => {
    const key = Math.round(nx * 2048); let w = cache.get(key); if (w) return w;
    const p = profile(key / 2048), pts = [[-60, 0], ...p, [p.at(-1)[0] + 60, p.at(-1)[1]]], seg = [], nor = [];
    for (let i = 0; i < pts.length - 1; i++) { const x = pts[i + 1][0] - pts[i][0], y = pts[i + 1][1] - pts[i][1], l = Math.hypot(x, y); seg.push([-y / l, x / l]); }
    for (let i = 0; i < pts.length; i++) { const a = seg[Math.max(0, i - 1)], c = seg[Math.min(seg.length - 1, i)], x = a[0] + c[0], y = a[1] + c[1], l = Math.hypot(x, y); nor.push([x / l, y / l]); }
    cache.set(key, w = { pts, seg, nor }); return w;
  };
  /** where a point is relative to the rim: d metres inside it, and which way is out */
  const rimAt = (px, pz) => {
    const lx = px - b.x, lz = pz - b.z, qx = Math.abs(lx) - cx, qz = Math.abs(lz) - cz, sx = lx < 0 ? -1 : 1, sz = lz < 0 ? -1 : 1;
    if (qx > 0 && qz > 0) { const r = Math.hypot(qx, qz); rim.d = b.rc - r; rim.nx = sx * qx / r; rim.nz = sz * qz / r; rim.r = r; }
    else if (qx > qz) { rim.d = b.rc - qx; rim.nx = sx; rim.nz = 0; rim.r = Infinity; } else { rim.d = b.rc - qz; rim.nx = 0; rim.nz = sz; rim.r = Infinity; }
    return rim;
  };
  const out = { s: 0, a: 0, h: 0 };
  const section = (nx, d, y) => { // signed distance to the wall in the plane across the rim, and its smooth normal
    const { pts, seg, nor } = wall(nx); let best = Infinity;
    for (let i = 0; i < seg.length; i++) {
      const A = pts[i], B = pts[i + 1], ex = B[0] - A[0], ey = B[1] - A[1], l2 = ex * ex + ey * ey, t = Math.min(1, Math.max(0, ((d - A[0]) * ex + (y - A[1]) * ey) / l2)), dx = d - A[0] - ex * t, dy = y - A[1] - ey * t, q = dx * dx + dy * dy;
      if (q < best) { best = q; const a = nor[i][0] + (nor[i + 1][0] - nor[i][0]) * t, h = nor[i][1] + (nor[i + 1][1] - nor[i][1]) * t, l = Math.hypot(a, h); out.a = a / l; out.h = h / l; out.s = Math.sqrt(q) * (dx * out.a + dy * out.h < 0 ? -1 : 1); }
    }
    return out;
  };
  /** nearest surface: s = height above it along n, d = how far inside the rim, (ox, oz) = the way out */
  const at = (p, r = { n: new V3(), s: 0, d: 0, ox: 0, oz: 0 }) => {
    const { d, nx, nz, r: rad } = rimAt(p.x, p.z), y = p.y - b.y, { s, a, h } = section(nx, d, y); let k = 0;
    if (b.lean && rad < Infinity && rad > 0.3 && nx > 0 && d > 0) { const t = Math.atan2(nz, nx), g = (u) => section(Math.cos(u), d, y).s; k = (g(t + eps) - g(t - eps)) / (2 * eps * rad); } // the wall also leans along the rim here
    r.n.set(-nx * a - nz * k, h, -nz * a + nx * k).normalize(); r.s = s / Math.hypot(1, k); r.d = d; r.ox = nx; r.oz = nz; return r;
  };
  return { name, x: b.x, y: b.y, z: b.z, hx: b.hx, hz: b.hz, H: b.H, lip: b.y + 0.055, at, rimAt };
}
