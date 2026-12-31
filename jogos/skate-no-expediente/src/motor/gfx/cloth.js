// Position-based cloth on a tube grid (shirt, sleeves, trousers) plus a ribbon (the tie). Runs on the CPU, ~2k particles.
import * as THREE from 'three';

/** Quanto a roupa custa. No celular, menos voltas na conta e menos triangulos. */
export const ROUPA = { iters: 7, sub: 3, passos: 3 };
export class Tube {
  /** cols x rows grid closed around the tube; rest(r) gives ring radius in metres, len = spacing per row */
  constructor({ cols, rows, ring, rowLen, material, sub = ROUPA.sub, uvScale = 2, hem = 0, soft = null }) {
    Object.assign(this, { cols, rows }); const n = this.n = cols * rows;
    this.p = new Float32Array(n * 3); this.o = new Float32Array(n * 3); this.w = new Float32Array(n).fill(1); this.t = new Float32Array(n * 3); this.stiff = new Float32Array(n);
    const C = []; const add = (a, b, L, k) => C.push(a, b, L, k); const id = (c, r) => ((c + cols) % cols) + r * cols;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const h = 2 * ring(r) * Math.sin(Math.PI / cols), sf = soft ? soft(r) : 0; add(id(c, r), id(c + 1, r), h, 0.9); add(id(c, r), id(c + 2, r), h * 1.96, 0.10 - 0.085 * sf);
      if (r < rows - 1) { const h2 = 2 * ring(r + 1) * Math.sin(Math.PI / cols), L = rowLen(r); add(id(c, r), id(c, r + 1), L, 1); const dg = Math.hypot(L, (h + h2) / 2); add(id(c, r), id(c + 1, r + 1), dg, 0.35); add(id(c + 1, r), id(c, r + 1), dg, 0.35); }
      if (r < rows - 2) add(id(c, r), id(c, r + 2), (rowLen(r) + rowLen(r + 1)) * 0.995, 0.12);
    }
    this.ci = new Uint16Array(C.length / 2); this.cl = new Float32Array(C.length / 2); this.m = C.length / 4;
    for (let i = 0; i < this.m; i++) { this.ci[i * 2] = C[i * 4]; this.ci[i * 2 + 1] = C[i * 4 + 1]; this.cl[i * 2] = C[i * 4 + 2]; this.cl[i * 2 + 1] = C[i * 4 + 3]; }
    // render mesh: Catmull-Rom refined
    this.sub = sub; const U = this.U = cols * sub, V = this.V = (rows - 1) * sub + 1, N = (U + 1) * V;
    const g = this.geo = new THREE.BufferGeometry(); this.gp = new Float32Array(N * 3); this.gn = new Float32Array(N * 3); const uv = new Float32Array(N * 2), uv1 = new Float32Array(N * 2), ix = [];
    let len = 0; const L = [0]; for (let r = 0; r < rows - 1; r++) L.push(len += rowLen(r)); const circ = 2 * Math.PI * ring(Math.floor(rows / 2));
    for (let v = 0; v < V; v++) for (let u = 0; u <= U; u++) { const i = v * (U + 1) + u; uv[i * 2] = Math.round(circ * uvScale) * u / U; uv[i * 2 + 1] = L[Math.floor(v / sub)] * uvScale + (v % sub) / sub * (L[Math.min(rows - 1, Math.floor(v / sub) + 1)] - L[Math.floor(v / sub)]) * uvScale; uv1[i * 2] = u / U; uv1[i * 2 + 1] = v / (V - 1); if (v < V - 1 && u < U) ix.push(i, i + U + 1, i + 1, i + 1, i + U + 1, i + U + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.gp, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.gn, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aQ', new THREE.BufferAttribute(uv1, 2)); g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.hem = hem;
    this.row = new Float32Array((rows) * (U + 1) * 3);
  }
  snap() { this.p.set(this.t); this.o.set(this.t); }
  shift(x, y, z) { for (let i = 0; i < this.n; i++) { this.p[i * 3] += x; this.o[i * 3] += x; this.p[i * 3 + 1] += y; this.o[i * 3 + 1] += y; this.p[i * 3 + 2] += z; this.o[i * 3 + 2] += z; } }

  /** caps: [ax,ay,az,bx,by,bz,r]...; wind: vec3 of air relative velocity handled by caller via `air` */
  step(dt, { caps, air, iters = 7, damp = 0.985, plane, carry }) {
    iters = Math.min(iters, ROUPA.iters);
    const { p, o, t, w, stiff, n, ci, cl, m } = this, g = -9.81 * dt * dt, ratio = Math.min(2, dt / (this.pdt || dt)), sk = dt * 120; this.pdt = dt; // frame times vary, momentum must not
    for (let i = 0; i < n; i++) {
      const j = i * 3; if (w[i] === 0) { o[j] = p[j]; o[j + 1] = p[j + 1]; o[j + 2] = p[j + 2]; p[j] = t[j]; p[j + 1] = t[j + 1]; p[j + 2] = t[j + 2]; continue; }
      let vx = (p[j] - o[j]) * ratio, vy = (p[j + 1] - o[j + 1]) * ratio, vz = (p[j + 2] - o[j + 2]) * ratio;
      // drag towards the local air velocity
      const k = air.k * dt; vx += (air.x * dt - vx) * k; vy += (air.y * dt - vy) * k; vz += (air.z * dt - vz) * k;
      if (carry) { const c = carry.k; vx += (carry.x * dt - vx) * c; vy += (carry.y * dt - vy) * c; vz += (carry.z * dt - vz) * c; }
      o[j] = p[j]; o[j + 1] = p[j + 1]; o[j + 2] = p[j + 2];
      const s = Math.hypot(vx, vy, vz), mx = 24 * dt, q = s > mx ? mx / s : 1;
      p[j] += vx * damp * q; p[j + 1] += vy * damp * q + g; p[j + 2] += vz * damp * q;
      const f = stiff[i] > 0 ? 1 - Math.pow(1 - Math.min(0.999, stiff[i]), sk) : 0; if (f > 0) { p[j] += (t[j] - p[j]) * f; p[j + 1] += (t[j + 1] - p[j + 1]) * f; p[j + 2] += (t[j + 2] - p[j + 2]) * f; }
    }
    for (let it = 0; it < iters; it++) {
      for (let c = 0; c < m; c++) {
        const a = ci[c * 2] * 3, b = ci[c * 2 + 1] * 3, L = cl[c * 2], k = cl[c * 2 + 1]; let dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2]; const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const wa = w[a / 3], wb = w[b / 3], ws = wa + wb; if (ws === 0) continue; const kk = d < L ? k * (this.slack ? this.slack[a / 3 / this.cols | 0] : 0.35) : k; const f = (kk * (d - L)) / (d * ws); dx *= f; dy *= f; dz *= f;
        p[a] += dx * wa; p[a + 1] += dy * wa; p[a + 2] += dz * wa; p[b] -= dx * wb; p[b + 1] -= dy * wb; p[b + 2] -= dz * wb;
      }
      if (it % 2 === 0 || it === iters - 1) this.collide(caps, plane);
    }
  }
  collide(caps, plane) {
    const { p, o, w, n } = this;
    for (const c of caps) {
      const [ax, ay, az, bx, by, bz, r] = c, ex = bx - ax, ey = by - ay, ez = bz - az, L = 1 / (ex * ex + ey * ey + ez * ez + 1e-9), r2 = r * r;
      for (let i = 0; i < n; i++) {
        if (w[i] === 0) continue; const j = i * 3, x = p[j] - ax, y = p[j + 1] - ay, z = p[j + 2] - az; let h = (x * ex + y * ey + z * ez) * L; h = h < 0 ? 0 : h > 1 ? 1 : h;
        const dx = x - ex * h, dy = y - ey * h, dz = z - ez * h, d2 = dx * dx + dy * dy + dz * dz; if (d2 < r2 && d2 > 1e-12) { const d = Math.sqrt(d2), f = (r - d) / d; p[j] += dx * f; p[j + 1] += dy * f; p[j + 2] += dz * f; o[j] += (p[j] - o[j]) * 0.12; o[j + 1] += (p[j + 1] - o[j + 1]) * 0.12; o[j + 2] += (p[j + 2] - o[j + 2]) * 0.12; }
      }
    }
    if (plane) { const { nx, ny, nz, d } = plane; for (let i = 0; i < n; i++) { const j = i * 3, s = p[j] * nx + p[j + 1] * ny + p[j + 2] * nz - d; if (s < 0.008) { const f = 0.008 - s; p[j] += nx * f; p[j + 1] += ny * f; p[j + 2] += nz * f; o[j] += (p[j] - o[j]) * 0.5; o[j + 2] += (p[j + 2] - o[j + 2]) * 0.5; } } }
  }
  refine() {
    const { p, cols, rows, sub, U, V, gp, gn, row } = this, W = U + 1;
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let r = 0; r < rows; r++) for (let u = 0; u <= U; u++) { const c = Math.floor(u / sub) % cols, t = (u % sub) / sub, b = r * cols, i0 = (b + (c + cols - 1) % cols) * 3, i1 = (b + c) * 3, i2 = (b + (c + 1) % cols) * 3, i3 = (b + (c + 2) % cols) * 3, k = (r * W + u) * 3; for (let q = 0; q < 3; q++) row[k + q] = cr(p[i0 + q], p[i1 + q], p[i2 + q], p[i3 + q], t); }
    for (let v = 0; v < V; v++) { const r = Math.min(rows - 2, Math.floor(v / sub)), t = v / sub - r, a = Math.max(0, r - 1) * W, b = r * W, c = (r + 1) * W, d = Math.min(rows - 1, r + 2) * W; for (let u = 0; u <= U; u++) { const k = (v * W + u) * 3; for (let q = 0; q < 3; q++) gp[k + q] = cr(row[(a + u) * 3 + q], row[(b + u) * 3 + q], row[(c + u) * 3 + q], row[(d + u) * 3 + q], t); } }
    for (let v = 0; v < V; v++) for (let u = 0; u <= U; u++) { const k = (v * W + u) * 3, l = (v * W + (u === 0 ? U - 1 : u - 1)) * 3, r = (v * W + (u === U ? 1 : u + 1)) * 3, up = (Math.max(0, v - 1) * W + u) * 3, dn = (Math.min(V - 1, v + 1) * W + u) * 3; const ax = gp[r] - gp[l], ay = gp[r + 1] - gp[l + 1], az = gp[r + 2] - gp[l + 2], bx = gp[dn] - gp[up], by = gp[dn + 1] - gp[up + 1], bz = gp[dn + 2] - gp[up + 2]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; gn[k] = nx / L; gn[k + 1] = ny / L; gn[k + 2] = nz / L; }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
  }
}

/** a flat strip hanging from one end */
export class Ribbon {
  constructor(n, L, width, material) {
    this.n = n; this.L = L / (n - 1); this.p = Array.from({ length: n }, () => new THREE.Vector3()); this.o = this.p.map(v => v.clone()); this.width = width; const R = this.R = (n - 1) * 4 + 1, S = this.S = 6, uv = [], ix = [];
    for (let i = 0; i < R; i++) for (let j = 0; j <= S; j++) { const t = i / (R - 1); uv.push((j / S - 0.5) * width(t) / 0.045 + 0.5, t * 1.6); if (i < R - 1 && j < S) { const a = i * (S + 1) + j; ix.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2); } }
    const g = this.geo = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(R * (S + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); this.mesh = new THREE.Mesh(g, material); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.side = new THREE.Vector3(1, 0, 0);
  }
  snap(a, d) { this.p.forEach((v, i) => { v.copy(a).addScaledVector(d, Math.min(i, 1) * this.L); v.y -= Math.max(0, i - 1) * this.L; this.o[i].copy(v); }); }
  shift(x, y, z) { for (const a of [this.p, this.o]) for (const v of a) { v.x += x; v.y += y; v.z += z; } }
  step(dt, root, dir, air, carry, collide) {
    const { p, o, n, L } = this, t = Ribbon.t ??= new THREE.Vector3(), g = dt * dt, k = Math.min(1, air.k * dt);
    for (let i = 1; i < n; i++) { t.copy(p[i]).sub(o[i]); o[i].copy(p[i]); const w = k * (0.4 + 0.6 * i / n); t.x += (air.x * dt - t.x) * w; t.y += (air.y * dt - t.y) * w; t.z += (air.z * dt - t.z) * w; t.multiplyScalar(0.992); if (t.length() > 24 * dt) t.setLength(24 * dt); p[i].add(t); p[i].x += carry.x * g; p[i].y += (carry.y - 9.81) * g; p[i].z += carry.z * g; }
    for (let it = 0; it < 7; it++) { p[0].copy(root); p[1].lerp(t.copy(root).addScaledVector(dir, L), 0.6); for (let i = 1; i < n; i++) { t.copy(p[i]).sub(p[i - 1]); const d = t.length() || 1e-6, f = (d - L) / d; if (i === 1) p[1].addScaledVector(t, -f); else { p[i].addScaledVector(t, -f * 0.5); p[i - 1].addScaledVector(t, f * 0.5); } if (i > 1) { t.copy(p[i]).sub(p[i - 2]); const e = t.length() || 1e-6, q = Math.min(0, (e - 1.8 * L) / e) * 0.25; p[i].addScaledVector(t, -q); p[i - 2].addScaledVector(t, i > 2 ? q : 0); } } for (let i = 1; i < n; i++) collide(p[i], o[i]); }
  }
  refine(side) {
    const P = this.geo.attributes.position, N = this.geo.attributes.normal, v = (k) => (Ribbon[k] ??= new THREE.Vector3()), a = v('a'), b = v('b'), c = v('c'), s = v('s'), m = v('m'), S = this.S; this.curve ??= new THREE.CatmullRomCurve3(this.p); s.copy(side);
    for (let i = 0; i < this.R; i++) { const t = i / (this.R - 1); this.curve.getPoint(t, a); this.curve.getPoint(Math.min(1, t + 0.02), b); this.curve.getPoint(Math.max(0, t - 0.02), c); b.sub(c).normalize(); s.addScaledVector(b, -s.dot(b)).normalize(); m.crossVectors(s, b).normalize(); const w = this.width(t); for (let j = 0; j <= S; j++) { const x = j / S * 2 - 1, k = i * (S + 1) + j, e = 0.0045 * (1 - x * x); P.setXYZ(k, a.x + s.x * w * x + m.x * e, a.y + s.y * w * x + m.y * e, a.z + s.z * w * x + m.z * e); const q = 0.28 * x; N.setXYZ(k, m.x + s.x * q, m.y + s.y * q, m.z + s.z * q); } }
    P.needsUpdate = N.needsUpdate = true;
  }
}
