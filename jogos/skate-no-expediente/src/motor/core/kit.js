// What every level is made of: boxes, curves, edges to grind and basins to drop into.
// 1 unit is a metre to him and five centimetres to you.
import { bowlMesh, deckMesh, roundRect } from './mesh.js';
import { basinShape } from './basin.js';

/** a quarter circle that starts flat at `toe` and climbs H */
export const arc = (toe, dir, R, H, y0, n = 26) => { const a1 = Math.acos(1 - H / R), p = []; for (let i = 0; i <= n; i++) { const a = a1 * i / n; p.push([toe + dir * R * Math.sin(a), y0 + R * (1 - Math.cos(a))]); } return p; };
export const box = (x0, x1, y0, y1, z0, z1, mat, extra = {}) => ({ type: 'box', x0, x1, y0, y1, z0, z1, mat, ...extra });
export const cyl = (x, z, y0, y1, r, extra = {}) => ({ type: 'cyl', x, z, y0, y1, r, mat: 'prop', ...extra });
export const ball = (x, y, z, r, extra = {}) => ({ type: 'ball', x, y, z, r, mat: 'prop', surf: 'rubber', ...extra });
/** profile: [[z, y]...] along Z, extruded over x0..x1 down to `base`; prismX is the same along X */
export const prism = (x0, x1, profile, base, mat, extra = {}) => ({ type: 'prism', x0, x1, profile, base, mat, ...extra });
export const prismX = (z0, z1, profile, base, mat, extra = {}) => ({ type: 'prismX', z0, z1, profile, base, mat, ...extra });
export const deck = (name, outer, holes, y, mat, extra = {}) => ({ type: 'mesh', name, mat, surf: 'stone', ...deckMesh(outer, holes, y), ...extra });
export const ease = (t) => t * t * (3 - 2 * t);

/** the wall of a basin: a small rolled lip, then one long transition to the flat */
export function wall(H, a1, n = 22) {
  const R = H / (1 - Math.cos(a1)), W = R * Math.sin(a1), lip = [[-0.34, 0], [-0.26, 0.014], [-0.17, 0.04], [-0.09, 0.055], [-0.02, 0.05], [0.03, 0.02]], out = [...lip];
  for (let i = n - 1; i >= 0; i--) { const a = a1 * i / n; out.push([W - R * Math.sin(a) + 0.05, -H + R * (1 - Math.cos(a))]); } return out;
}

/** a cloth, a sheet of dough, a printout: lies flat at (t0, y0), hangs to (t1, y1), lies flat again. t0 < t1 */
export function drape(t0, y0, t1, y1, n = 34, k0 = 0.2, k1 = 0.3) {
  const P = [[t0, y0 + 0.004], [t0 + 0.15, y0 + 0.05]], sl = (t) => Math.min(ease(Math.min(1, t / k0)), ease(Math.min(1, (1 - t) / k1))), S = [0]; let sum = 0; for (let i = 0; i < n; i++) S.push(sum += sl((i + 0.5) / n));
  for (let i = 0; i <= n; i++) P.push([t0 + 0.8 + (t1 - t0 - 1.35) * i / n, y0 + 0.055 + (y1 - y0) * S[i] / sum]); P.push([t1 - 0.15, y1 + 0.05], [t1, y1 + 0.004]); return P;
}

export class Kit {
  constructor() { this.solids = []; this.edges = []; this.rails = []; this.basins = []; }
  add(...s) { this.solids.push(...s); }
  edge(name, kind, pts, side = null, extra = {}) { this.edges.push({ name, kind, pts, side, ...extra }); }
  rail(name, pts, r, extra = {}) { this.rails.push({ name, pts, r, posts: [], ...extra }); this.edge(name, 'rail', pts.map(p => [p[0], p[1] + r, p[2]]), null, extra); }
  /** a box whose two long edges grind. axis: which way it is long */
  ledge(name, b, axis = 'z') {
    this.add(b); const { x0, x1, y1: y, z0, z1 } = b;
    if (axis === 'z') { this.edge(name, 'ledge', [[x0, y, z0], [x0, y, z1]], [-1, 0, 0]); this.edge(name, 'ledge', [[x1, y, z0], [x1, y, z1]], [1, 0, 0]); }
    else { this.edge(name, 'ledge', [[x0, y, z0], [x1, y, z0]], [0, 0, -1]); this.edge(name, 'ledge', [[x0, y, z1], [x1, y, z1]], [0, 0, 1]); }
  }
  /** b: { x, z, y, hx, hz, rc, H }. mat is what it looks like; the wheels always treat a basin as one. Returns its rim. */
  basin(b, name, profile, arcN, sideN, mat = 'porcelain', extra = {}) {
    const rim = roundRect(b.hx, b.hz, b.rc, arcN, sideN), s = { type: 'mesh', name, mat, surf: 'porcelain', ...bowlMesh({ x: b.x, z: b.z, y: b.y, rim, profile }), ...extra };
    s.y = b.y; s.H = b.H; s.shape = basinShape(b, (nx) => profile({ nx }), name); this.add(s); this.basins.push(s); return rim;
  }
  /** the hole a basin needs in the slab around it */
  cut(b, rim, d = 0.34) { return rim.map(p => [b.x + p.x + p.nx * d, b.z + p.z + p.nz * d]); }
  ring(b, rim, d = 0.06, h = 0.055) { return rim.map(p => ({ p: [b.x + p.x + p.nx * d, b.y + h, b.z + p.z + p.nz * d], n: [-p.nx, 0, -p.nz] })); }
  /** the whole rim grinds */
  coping(b, rim, name) { const r = this.ring(b, rim), pts = r.map(q => q.p); pts.push(pts[0]); this.edge(name, 'coping', pts, null, { closed: true, sides: r.map(q => q.n), rim: true }); }
  level(o) { return { solids: this.solids, edges: this.edges, rails: this.rails, basins: this.basins, barriers: [], ...o }; }
}
