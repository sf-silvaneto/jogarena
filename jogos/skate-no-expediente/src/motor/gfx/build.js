// Tools for building a room out of level data: a merged pool per material, soft-edged boxes, sheets that follow a profile.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { prismMesh } from '../core/mesh.js';
import { boxUV, TILE } from './materials.js';
import { makeOutside } from './atmosphere.js';

let seed = 11; export const reseed = () => { seed = 11; }; export const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, RR = (a, b) => a + (b - a) * R();
export const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const strip = (g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g.index ? g.toNonIndexed() : g; };
export const buf = (pos, idx, nor, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); return g; };
export const lathe = (p, n = 48) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
export const tube = (pts, r, n = 60, s = 14, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed, 'centripetal'), n, r, s, closed);
/** grid surface: f(u, v) -> [x, y, z] */
export const sheet = (nu, nv, f, uvf) => { const p = [], uv = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, j / nv)); uv.push(...(uvf ? uvf(i / nu, j / nv) : [i / nu, j / nv])); if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } } return buf(p, ix, null, uv); };
/** textures drawn by hand are thrown away with the room */
export const canvas = (w, h, draw, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
export const SANS = '"Avenir Next","Helvetica Neue",Arial,sans-serif', SERIF = 'Didot,"Bodoni 72","Times New Roman",serif';


export const label = (w, h, bg, fn) => canvas(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; fn(g, w, h); });
export const txt = (g, s, x, y, font, color, sp = 0) => { g.font = font; g.fillStyle = color; g.letterSpacing = sp + 'px'; g.fillText(s, x, y); };
export function leaf() { return sheet(14, 10, (u, v) => { const s = (v - 0.5) * 2, w = 2.1 * Math.pow(Math.sin(PI * Math.min(1, 0.06 + u * 0.95)), 0.75) * (1 - u * 0.35), cut = 1 - 0.32 * Math.pow(Math.abs(s), 3) * (0.5 + 0.5 * Math.sin(u * 34)); return [s * w * cut, 0.35 * Math.abs(s) * w * 0.35 - 0.9 * u * u, u * 4.6]; }); }

/** a prism with textures that follow its curve */
export function prismGeo(s) {
  const m = prismMesh(s), g = buf(m.pos, m.idx, m.nor); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(m.pos.length / 3 * 2), 2)); const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, T = TILE[s.mat] || 5, px = s.type === 'prismX', arc = [0]; for (let i = 1; i < s.profile.length; i++) arc.push(arc[i - 1] + Math.hypot(s.profile[i][0] - s.profile[i - 1][0], s.profile[i][1] - s.profile[i - 1][1]));
      const sAt = (t, y) => { let b = 0, bd = 1e9; s.profile.forEach((q, i) => { const d = Math.abs(q[0] - t) + Math.abs(q[1] - y); if (d < bd) { bd = d; b = arc[i]; } }); return b; };
      for (let i = 0; i < p.count; i++) { const side = Math.abs(px ? n.getZ(i) : n.getX(i)) > 0.9, t = px ? p.getX(i) : p.getZ(i), w = px ? p.getZ(i) : p.getX(i), k = side ? p.getY(i) : sAt(t, p.getY(i)); uv.setXY(i, (side ? t : w) / T, k / T); }
  return g;
}

/** custom(s, B): a level draws its own things first; what it returns false for is drawn from the plain data */
export function builder(scene, level, M) {
  reseed(); const root = new THREE.Group(); scene.add(root); const live = { tick() {} };
  const add = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; root.add(o); return o; };
  const pool = new Map(), put = (m, ...gs) => { if (!pool.has(m)) pool.set(m, []); pool.get(m).push(...gs.map(strip)); };
  const bx = (x0, x1, y0, y1, z0, z1, tile = 5, r = 0.012, seg = 2) => { const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = r ? new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return boxUV(strip(g), tile, [R(), R()]); };
  const ledge = (base, g, s, color) => add(g, M.ledge(base, [V(s.x0, s.y0, s.z0), V(s.x1, s.y1, s.z1)], color));
  const P = {}; // props that need the numbers from the level

  const solids = (custom = () => false) => { for (const s of level.solids) {
    if (s.hidden || custom(s, B) || s.type === 'ball') continue;
    if (s.type === 'cyl') { (P[s.bottle || (s.faucet ? 'faucet' : 'tap')] ??= []).push(s); continue; }
    if (s.type === 'mesh') { const g = buf(s.pos, s.idx, s.nor); boxUV(g, TILE[s.mat] || 5); add(g, M[s.mat]); continue; }
    if (s.type !== 'box') {
      if (s.paste || s.hanging) { P[s.paste ? 'paste' : 'hanging'] = s; continue; }
      put(M[s.mat], prismGeo(s)); continue;
    }
    const { x0, x1, y0, y1, z0, z1 } = s;
    if (s.wall) { P[s.wall] = s; continue; } if (s.folded) { P.folded = s; continue; } if (s.phone) { P.phone = s; continue; } if (s.cap) { P.cap = s; continue; }
    if (s.bar) { (P.bars ??= []).push(s); continue; } if (s.sliver) { (P.slivers ??= []).push(s); continue; }
    if (s.floor) { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, y1, (z0 + z1) / 2); put(M.floor, boxUV(strip(g), TILE[s.mat === 'floor' ? 'hex' : s.mat])); continue; }
    if (s.front) { // walnut doors, a shadow gap round each
      const n = 6, w = (z1 - z0) / n; for (let i = 0; i < n; i++) { const a = z0 + w * i + 0.05, b = a + w - 0.1; for (let k = 0; k < 2; k++) { const lo = y0 + (y1 - y0) * (k ? 0.62 : 0) + 0.05, hi = y0 + (y1 - y0) * (k ? 1 : 0.62) - 0.05; put(M.front, bx(x0 - 0.35, x1, lo, hi, a, b, TILE.walnut, 0.04)); const zc = (a + b) / 2; put(M.knob, tube([[x0 - 0.4, hi - 0.9, zc - 1], [x0 - 0.85, hi - 0.9, zc - 1], [x0 - 0.85, hi - 0.9, zc + 1], [x0 - 0.4, hi - 0.9, zc + 1]], 0.1, 40, 10)); } } put(M.dark, bx(x0, x1, level.floor, y1, z0, z1, 5, 0)); continue; }
    if (s.end) { put(M.front, bx(x0, x1, level.floor, y1, z0, z1 - 0.02, TILE.walnut, 0.02)); continue; }
    if (s.tray) { const G = [], n = 4; for (let i = 0; i < n; i++) { const w = (x1 - x0) / n; G.push(bx(x0 + w * i + 0.03, x0 + w * (i + 1) - 0.03, y0 + 0.04, y1, z0, z1, TILE.oak, 0.03)); } for (let i = 0; i < 5; i++) { const z = z0 + 1 + (z1 - z0 - 2) * i / 4; G.push(bx(x0 + 0.05, x1 - 0.05, y0 - 0.06, y0 + 0.06, z - 0.3, z + 0.3, TILE.oak, 0.03)); } ledge('oak', mergeGeometries(G), s); continue; }
    if (s.pony) { put(M.tile, bx(x0, x1, y0, y1, z0, z1, TILE.zellige, 0)); put(M.terrazzo, bx(x0 - 0.12, x1 + 0.12, y1, y1 + 0.4, z0 - 0.12, z1, TILE.terrazzo, 0.05)); continue; }
    if (s.apron) { put(M.tile, bx(x0, x1, y0, y1, z0, z1, TILE.zellige, 0)); continue; }
    const g = bx(x0, x1, y0, y1, z0, z1, TILE[s.mat] || 5, s.surf === 'ledge' ? 0.045 : 0.03, 3); if (s.surf === 'ledge') ledge(s.mat, g, s); else put(M[s.mat], g);
  } };
  const finish = () => {
  for (const e of level.edges) if (e.name === 'cove') put(M.brass, tube(e.pts.map(p => [p[0], p[1] - 0.045, p[2]]), 0.045, 2, 12)); // a metal trim where the coving stops: coping, to him
  for (const [m, gs] of pool) add(mergeGeometries(gs), m);
  root.traverse(o => { o.matrixAutoUpdate = !!o.userData.moves; o.updateMatrix(); });
  return { root, ...live }; };
  const B = { root, live, P, M, level, add, put, bx, ledge, solids, finish }; return B;
}


// ------------------------------------------------------------------ parts every room needs
/** the wall with the window in it, and what is outside */
export function windowWall(B, wallMat, sillMat, frameMat, { sill = true, frame = true, T = TILE.zellige, y1 = 38 } = {}) {
  const { P, M, put, bx, add, root, live, level } = B, W = P.window, [hx0, hx1] = level.window.x, [hy0, hy1] = level.window.y, { cols, rows } = level.window, F = level.floor;
  for (const [a, b, c, d] of [[-53, hx0, F, y1], [hx1, 7.6, F, y1], [hx0, hx1, F, hy0], [hx0, hx1, hy1, y1]]) put(wallMat, bx(a, b, c, d, W.z0, W.z1, T, 0));
  if (sill) put(sillMat, bx(hx0 - 0.5, hx1 + 0.5, hy0 - 0.35, hy0 + 0.04, W.z0 - 0.55, W.z1, TILE.terrazzo, 0.06));
  const z = W.z1 - 0.7, t = level.window.bar; if (frame) { const G = []; for (let i = 0; i <= cols; i++) { const x = hx0 + (hx1 - hx0) * i / cols, k = i % cols ? t : t * 1.8; G.push(bx(x - k, x + k, hy0, hy1, z - 0.3, z + 0.3, 5, 0.05)); } for (let i = 0; i <= rows; i++) { const y = hy0 + (hy1 - hy0) * i / rows, k = i % rows ? t : t * 1.8; G.push(bx(hx0, hx1, y - k, y + k, z - 0.3, z + 0.3, 5, 0.05)); } add(mergeGeometries(G.map(strip)), frameMat, false); }
  const gl = add(new THREE.PlaneGeometry(hx1 - hx0, hy1 - hy0).rotateY(PI).translate((hx0 + hx1) / 2, (hy0 + hy1) / 2, z), M.glass, false); gl.receiveShadow = false;
  live.outside = makeOutside(level.light.outside, level.light.dim); root.add(live.outside);
}
export function door(B, z = 3) {
  const { M, put, bx, level } = B, F = level.floor, w = 8, t = F + 41; put(M.paint, bx(-52.1, -51.4, F, t, z - w, z + w, 5, 0.05), bx(-52.1, -51.0, F, t + 1.2, z - w - 1.3, z - w, 5, 0.1), bx(-52.1, -51.0, F, t + 1.2, z + w, z + w + 1.3, 5, 0.1), bx(-52.1, -51.0, t, t + 1.2, z - w, z + w, 5, 0.1)); for (const [a, b] of [[F + 3, F + 17], [F + 20, F + 38]]) for (const s of [-1, 1]) put(M.paint, bx(-51.5, -51.25, a, b, z + s * 3.9 - 2.7, z + s * 3.9 + 2.7, 5, 0.12));
  put(M.brass, tube([[-51.3, F + 19, z + 6.7], [-50.1, F + 19, z + 6.7], [-50.0, F + 19, z + 4.2]], 0.24, 24, 12), lathe([[0.001, 0], [0.9, 0], [0.9, 0.15], [0.3, 0.3]], 32).rotateZ(-PI / 2).translate(-51.4, F + 19, z + 6.7));
}
/** a plant on the floor, large leaves against the window light */
export function plant(B, px, pz, pot = 0xb8734f) {
  const { M, add, root, level } = B, y = level.floor, p = lathe([[0.001, 0], [2.9, 0], [3.5, 0.3], [4.1, 6.5], [4.2, 7.2], [3.8, 7.2], [3.6, 6.4], [0.001, 6.2]], 48).translate(px, y, pz); boxUV(p, 5); add(p, M.std('plaster', { color: pot })); const leafG = leaf(), stems = [], L = []; for (let i = 0; i < 22; i++) { const a = i * 2.4, h = RR(9, 25), r = RR(3, 9), tip = V(px + Math.cos(a) * r, y + 6 + h, pz + Math.sin(a) * r); stems.push(strip(tube([[px + Math.cos(a) * 0.7, y + 6, pz + Math.sin(a) * 0.7], [px + Math.cos(a) * r * 0.35, y + 6 + h * 0.65, pz + Math.sin(a) * r * 0.35], tip.toArray()], 0.16, 14, 6))); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(RR(0.5, 1.1), -a + PI / 2, RR(-0.3, 0.3), 'YXZ')); L.push(new THREE.Matrix4().compose(tip, q, V(1, 1, 1).multiplyScalar(RR(0.75, 1.25)))); }
  add(mergeGeometries(stems), M.phys(0x3f5a22, { roughness: 0.5 })); const im = new THREE.InstancedMesh(leafG, M.leaf ??= M.phys(0x2f5a24, { side: THREE.DoubleSide, roughness: 0.34, sheen: 0.2, emissive: 0x16300a, emissiveIntensity: 0.5 }), L.length); L.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color().setHSL(0.29 + RR(-0.03, 0.03), 0.5, RR(0.55, 0.8))); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; root.add(im);
}
export function sillPlant(B, sx, sz, sy, n = 46, pot = B.M.paint) {
  const { M, put, root } = B; put(pot, lathe([[0.001, 0], [0.75, 0], [0.95, 1.5], [0.98, 1.7], [0.85, 1.7], [0.8, 1.5], [0.001, 1.5]], 40).translate(sx, sy, sz)); const im = new THREE.InstancedMesh(leaf(), M.leaf ??= M.phys(0x2f5a24, { side: THREE.DoubleSide, roughness: 0.34, sheen: 0.2, emissive: 0x16300a, emissiveIntensity: 0.5 }), n), mt = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.3 + 1.3 * Math.sqrt(i / n), yy = 1.7 + 1.5 * (1 - i / n) - (i > n - 12 ? (i - n + 12) * 0.17 : 0); mt.compose(V(sx + Math.cos(a) * r, sy + yy, sz - 0.2 + Math.sin(a) * r * 0.6), new THREE.Quaternion().setFromEuler(new THREE.Euler(RR(0.5, 1.4), -a + PI / 2, 0, 'YXZ')), V(1, 1, 1).multiplyScalar(RR(0.13, 0.2))); im.setMatrixAt(i, mt); im.setColorAt(i, new THREE.Color().setHSL(0.27, 0.45, RR(0.6, 0.9))); } im.castShadow = true; im.frustumCulled = false; root.add(im);
}
/** a printed sheet lying on the curve of a prism: u runs across (left to right for someone riding up it), v along. up: which end the top of the print is at (+1 or -1) */
export function runner(s, { inset = 0, lift = 0.006, up = 1, n = 0, wave = null, from = null, to = null } = {}) {
  const px = s.type === 'prismX', a = (px ? s.z0 : s.x0) + inset, b = (px ? s.z1 : s.x1) - inset, pr = [...(from ? [from] : []), ...s.profile, ...(to ? [to] : [])], cum = [0]; for (let i = 1; i < pr.length; i++) cum.push(cum[i - 1] + Math.hypot(pr[i][0] - pr[i - 1][0], pr[i][1] - pr[i - 1][1])); const L = cum.at(-1);
  const at = (u) => { const d = u * L; let i = 1; while (i < pr.length - 1 && cum[i] < d) i++; const k = (d - cum[i - 1]) / (cum[i] - cum[i - 1]); return [pr[i - 1][0] + (pr[i][0] - pr[i - 1][0]) * k, pr[i - 1][1] + (pr[i][1] - pr[i - 1][1]) * k]; };
  const nv = wave ? 40 : 2, nu = n || (pr.length > 6 ? 110 : (pr.length - 1) * 6), flip = !px; // keep the winding facing up in both directions
  // riding up +Z his right hand is -X; up -Z it is +X; up -X it is -Z; up +X it is +Z
  const left = px ? up > 0 : up < 0; const g = sheet(nu, nv, (u, v) => { const [t, y] = at(u), w = a + (b - a) * (flip ? 1 - v : v), h = y + lift + (wave ? wave(u, v, t) : 0); return px ? [t, h, w] : [w, h, t]; }, (u, v) => { const q = flip ? 1 - v : v; return [left ? q : 1 - q, up > 0 ? u : 1 - u]; }); g.userData.L = L; return g;
}
/** a flat print. dir: which way you look to read it, 'z' | '-z' | 'x' | '-x' */
export const flatPrint = (x0, x1, z0, z1, y, dir = 'z') => sheet(1, 1, (u, v) => [x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * v], (u, v) => (dir === 'z' ? [1 - u, v] : dir === '-z' ? [u, 1 - v] : dir === 'x' ? [v, u] : [1 - v, 1 - u]));
/** a print on the +X wall, facing the room */
export const wallPrint = (x, y0, y1, z0, z1) => sheet(1, 1, (u, v) => [x, y0 + (y1 - y0) * u, z0 + (z1 - z0) * v], (u, v) => [v, u]);
/** a side view [[z, y]...] with a soft edge, extruded over x0..x1; 'x' for [[x, y]...] over z0..z1 */
export function slab(pts, a, b, bevel = 0.04, axis = 'z') {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: b - a - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 12 });
  if (axis === 'z') g.rotateY(-PI / 2).translate(b - bevel, 0, 0); else g.translate(0, 0, a + bevel); return boxUV(strip(g), 5);
}
/** a cylinder between two points */
export const rod = (a, b, r, n = 16) => { const p = V(...a), q = V(...b), g = new THREE.CylinderGeometry(r, r, p.distanceTo(q), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize())); const m = p.add(q).multiplyScalar(0.5); return g.translate(m.x, m.y, m.z); };
