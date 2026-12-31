// Os modelos do Skate no Expediente (o funcionario, o pato, as toalhas e o vaso), esculpidos a partir de formulas, e a luz dos comodos, comprimida.
// Vem de tools/sculpt.mjs, de Big Butt Skateboarding, Copyright (c) 2026 Vladyslav Khrystych, licenca MIT. Mudou: o quadril menor, a malha menos densa e a compressao.
//   node ferramentas/modelos-do-skate.mjs [nome,nome]    -> jogos/skate-no-expediente/assets/
// Nothing here is downloaded or hand-modelled: change a number, run `npm run sculpt`, get a new nose.
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
const OUT = new URL('../jogos/skate-no-expediente/assets/', import.meta.url); fs.mkdirSync(OUT, { recursive: true });

// ------------------------------------------------------------------ sdf kit
const { hypot, abs, max, min, sin, cos, PI, exp, floor, sqrt, atan2 } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const su = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const sd = (a, b, k) => -su(-a, b, k); // a minus b
const si = (a, b, k) => -su(-a, -b, k);
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const X = (x - cx) / rx, Y = (y - cy) / ry, Z = (z - cz) / rz, k0 = hypot(X, Y, Z), k1 = hypot(X / rx, Y / ry, Z / rz); return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1; };
const cap = (x, y, z, a, b, ra, rb = ra) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return hypot(px - bx * h, py - by * h, pz - bz * h) - mix(ra, rb, h); };
const rbox = (x, y, z, hx, hy, hz, r) => { const X = abs(x) - hx + r, Y = abs(y) - hy + r, Z = abs(z) - hz + r; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r; };
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, z) => { const X = floor(x), Y = floor(y), Z = floor(z), f = x - X, g = y - Y, h = z - Z, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h); const H = (a, b, c) => hash(X + a, Y + b, Z + c); return mix(mix(mix(H(0, 0, 0), H(1, 0, 0), u), mix(H(0, 1, 0), H(1, 1, 0), u), v), mix(mix(H(0, 0, 1), H(1, 0, 1), u), mix(H(0, 1, 1), H(1, 1, 1), u), v), w) * 2 - 1; };
const fbm = (x, y, z, o = 4) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 5.3; a *= 0.5; } return s; };

// ------------------------------------------------------------------ surface nets
function mesh(name, f, bmin, bmax, cell, tagFn, aoS = 0.004) {
  const t0 = Date.now(), n = [0, 1, 2].map(i => Math.ceil((bmax[i] - bmin[i]) / cell) + 1), [nx, ny, nz] = n;
  const g = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[I(i, j, k)] = f(bmin[0] + i * cell, bmin[1] + j * cell, bmin[2] + k * cell);
  const vid = new Int32Array(nx * ny * nz).fill(-1), P = [], idx = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = C.map(c => g[I(i + c[0], j + c[1], k + c[2])]); let m = 0; for (const q of v) if (q < 0) m++; if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, c = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += mix(C[a][0], C[b][0], t); y += mix(C[a][1], C[b][1], t); z += mix(C[a][2], C[b][2], t); c++; }
    vid[I(i, j, k)] = P.length / 3; P.push(bmin[0] + (i + x / c) * cell, bmin[1] + (j + y / c) * cell, bmin[2] + (k + z / c) * cell);
  }
  const q = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = g[I(i, j, k)] < 0;
    if (a !== g[I(i + 1, j, k)] < 0) q(vid[I(i, j - 1, k - 1)], vid[I(i, j, k - 1)], vid[I(i, j, k)], vid[I(i, j - 1, k)], !a);
    if (a !== g[I(i, j + 1, k)] < 0) q(vid[I(i - 1, j, k - 1)], vid[I(i - 1, j, k)], vid[I(i, j, k)], vid[I(i, j, k - 1)], !a);
    if (a !== g[I(i, j, k + 1)] < 0) q(vid[I(i - 1, j - 1, k)], vid[I(i, j - 1, k)], vid[I(i, j, k)], vid[I(i - 1, j, k)], !a);
  }
  const N = P.length / 3, e = cell * 0.6, nor = new Int8Array(N * 4), ext = max(...[0, 1, 2].map(i => max(abs(bmin[i]), abs(bmax[i])))), pos = new Int16Array(N * 4), col = new Uint8Array(N * 4);
  for (let v = 0; v < N; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    let gx, gy, gz; for (let it = 0; it < 2; it++) { gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; const d = clamp(f(x, y, z), -cell * 0.5, cell * 0.5); x -= gx * d; y -= gy * d; z -= gz * d; }
    let ao = 0, w = 0; for (const h of [1, 2.5, 5.5, 10].map(k => k * aoS)) { const d = f(x + gx * h, y + gy * h, z + gz * h); ao += clamp(d / h, 0, 1); w++; } ao /= w;
    const h = 0.875 * aoS, cv = clamp(0.5 + (f(x - gx * h, y - gy * h, z - gz * h) + h) / h * 0.9, 0, 1); // edge wear
    pos.set([x, y, z].map(c => Math.round(clamp(c / ext, -1, 1) * 32767)), v * 4); nor.set([gx, gy, gz].map(c => Math.round(c * 127)), v * 4);
    col.set([Math.round(ao * 255), Math.round(cv * 255), tagFn ? Math.round(tagFn(x, y, z) * 255) : 0, 255], v * 4);
  }
  const head = Buffer.alloc(16); head.writeUInt32LE(N, 0); head.writeUInt32LE(idx.length, 4); head.writeFloatLE(ext, 8);
  fs.writeFileSync(new URL(name + '.malha', OUT), gzipSync(Buffer.concat([head, Buffer.from(pos.buffer), Buffer.from(nor.buffer), Buffer.from(col.buffer), Buffer.from(new Uint32Array(idx).buffer)]), { level: 9 }));
  console.log(name.padEnd(10), N, 'verts', idx.length / 3, 'tris', Date.now() - t0, 'ms');
}


// ------------------------------------------------------------------ head: a man who has read all the emails. Origin at ear level, +Z is his nose
const cran = (x, y, z, g = 0) => su(ell(x, y, z, 0, 0.036, -0.014, 0.0765 + g, 0.086 + g, 0.094 + g), ell(x, y, z, 0, 0.044, 0.026, 0.066 + g, 0.066 + g, 0.062 + g), 0.03);
const EYE = [0.0315, 0.0025, 0.0705], ER = 0.0136;
const head = (x, y, z) => {
  const X = abs(x);
  let d = cran(x, y, z);
  d = su(d, ell(x, y, z, 0, -0.024, 0.026, 0.0635, 0.075, 0.064), 0.03);
  d = su(d, ell(x, y, z, 0, -0.07, 0.027, 0.053, 0.04, 0.052), 0.03);                 // jaw
  d = su(d, ell(X, y, z, 0.041, -0.069, 0.034, 0.0235, 0.026, 0.029), 0.022);           // jowls
  d = su(d, ell(x, y, z, 0, -0.1, 0.06, 0.021, 0.0155, 0.018), 0.018);                  // chin
  d = su(d, ell(x, y, z, 0, -0.108, 0.018, 0.04, 0.02, 0.04), 0.03);                    // and the other one
  d = su(d, ell(X, y, z, 0.0385, -0.034, 0.057, 0.0255, 0.0235, 0.025), 0.02);          // cheeks
  d = su(d, cap(X, y, z, [0.012, 0.0215, 0.0835], [0.05, 0.0195, 0.0655], 0.0105, 0.0085), 0.016); // brow
  d = sd(d, ell(X, y, z, EYE[0], EYE[1] - 0.001, 0.0965, 0.0215, 0.0155, 0.02), 0.012);    // sockets
  { const q = hypot(X - EYE[0], y - EYE[1], z - EYE[2]), lidU = 0.0062 - 6 * (X - 0.0315) ** 2 + 0.05 * (X - 0.0315), lidL = -0.0066 + 5 * (X - 0.0315) ** 2;
    const up = si(q - (ER + 0.0017), -(y - EYE[1] - lidU), 0.0012), lo = si(q - (ER + 0.0014), y - EYE[1] - lidL, 0.0012); d = su(d, up, 0.0055); d = su(d, lo, 0.0055); d = max(d, -(q - ER + 0.0002)); }
  d = su(d, ell(X, y, z, 0.0325, -0.0135, 0.0775, 0.0145, 0.0048, 0.0075), 0.006);        // bags, packed
  d = d + 0.0011 * exp(-(((y + 0.0205 + 0.25 * abs(X - 0.03)) / 0.0016) ** 2)) * (z > 0.05 && X > 0.014 && X < 0.05 ? 1 : 0);
  d = su(d, cap(x, y, z, [0, 0.013, 0.0815], [0, -0.02, 0.1035], 0.0082, 0.0118), 0.011);  // nose
  d = su(d, ell(x, y, z, 0, -0.0245, 0.107, 0.0142, 0.0128, 0.0138), 0.008);
  d = su(d, ell(X, y, z, 0.0128, -0.0285, 0.0955, 0.0085, 0.0082, 0.011), 0.005);
  d = sd(d, ell(X, y, z, 0.0066, -0.0375, 0.101, 0.0036, 0.005, 0.0058), 0.003);
  d = su(d, ell(x, y, z, 0, -0.0555, 0.0625, 0.033, 0.026, 0.0275), 0.014);                // muzzle
  d += 0.0024 * exp(-(((X - 0.021 - (-(y + 0.03)) * 0.42) / 0.0032) ** 2)) * ss(-0.068, -0.05, y) * ss(-0.016, -0.03, y) * (z > 0.05 ? 1 : 0); // nasolabial fold
  d = su(d, cap(X, y, z, [0, -0.0585, 0.0885], [0.0195, -0.0635, 0.0785], 0.0046, 0.0028), 0.005);
  d = su(d, cap(X, y, z, [0, -0.0685, 0.0875], [0.0175, -0.066, 0.0785], 0.0054, 0.003), 0.005);
  d = sd(d, cap(X, y, z, [0, -0.0634, 0.0955], [0.0235, -0.0662, 0.081], 0.0011, 0.0009), 0.0024);
  d = sd(d, ell(x, y, z, 0, -0.0795, 0.0935, 0.018, 0.0045, 0.008), 0.008);
  { const a = 0.22, c = cos(a), s = sin(a), u = X - 0.0755, w = c * (z + 0.006) + s * (y + 0.004), v = -s * (z + 0.006) + c * (y + 0.004), k = u * 0.86 - w * -0.42, m = w * 0.86 + u * -0.42; // ears
    let e = ell(k, v, m, 0.004, 0, 0, 0.0085, 0.0315, 0.0195); e = sd(e, ell(k, v, m, 0.0125, 0.003, 0.002, 0.0085, 0.0225, 0.0125), 0.004); e = su(e, ell(k, v, m, 0.004, -0.002, 0.011, 0.005, 0.0065, 0.004), 0.004); d = su(d, e, 0.006); }
  d = su(d, cap(x, y, z, [0, -0.055, -0.022], [0, -0.21, -0.036], 0.0515, 0.056), 0.022);    // neck
  d = su(d, ell(x, y, z, 0, -0.137, 0.018, 0.011, 0.014, 0.01), 0.014);
  for (const [fy, k] of [[0.058, 1], [0.069, 0.8], [0.0475, 0.7]]) if (z > 0.03) d += 0.0009 * k * exp(-(((y - fy - 0.004 * cos(x * 60)) / 0.0017) ** 2)) * ss(0.05, 0.02, X); // worry
  return d + 0.0005 * fbm(x * 120, y * 120, z * 120, 3);
};
const headTag = (x, y, z) => { const X = abs(x), lip = cap(X, y, z, [0, -0.0685, 0.0885], [0.0185, -0.0665, 0.080], 0.0062, 0.0040); return lip < 0.0032 ? 1 : 0.5 * ss(0.03, 0.0, ell(X, y, z, 0.034, -0.03, 0.075, 0.02, 0.016, 0.02)) * 0.5 + 0.3 * ss(0.012, 0, ell(x, y, z, 0, -0.025, 0.108, 0.013, 0.012, 0.012)); };

const strand = (a, b, k) => { const n = noise(a * k, b * k * 0.12, 3.1), m = noise(a * k * 2.7, b * k * 0.2, 9.2); return n * 0.7 + m * 0.45; };
const hairPart = (x, y, z) => {
  const X = abs(x), side = x + 0.028; // parted on one side, combed over to the other
  const flow = side > 0 ? y * 0.4 + z * 0.9 : z, across = side > 0 ? z + 0.25 * x : z + 0.7 * y;
  let g = 0.0085 + 0.0045 * ss(0.03, 0.1, y) + 0.0026 * strand(across, flow, 260) + 0.0035 * noise(x * 26, y * 26, z * 26) - 0.004 * exp(-((side / 0.004) ** 2)) * ss(0.06, 0.09, y);
  let d = cran(x, y, z, g);
  // the hairline has been in slow retreat since the merger
  const front = 0.079 + 0.016 * ss(0.02, 0.05, X) * ss(0.075, 0.03, X) - 0.03 * ss(0.05, 0.075, X), sidey = z > 0.018 ? 0.05 : z > -0.03 ? 0.026 - 0.035 * ss(0.03, 0.012, z) * ss(-0.014, 0.008, z) : mix(0.026, -0.052, ss(-0.03, -0.06, z)), low = mix(sidey, front, ss(0.012, 0.05, z));
  return si(d, -(y - low + 0.004 * noise(x * 190, z * 190, 2)), 0.008);
};
const TUFT = [[[-0.02, 0.118, -0.03], [-0.034, 0.145, -0.052]], [[-0.005, 0.122, -0.045], [0.004, 0.148, -0.07]], [[0.05, 0.095, 0.005], [0.083, 0.104, 0.012]], [[0.03, 0.113, 0.035], [0.052, 0.118, 0.07]], [[0.01, 0.112, 0.045], [0.034, 0.107, 0.084]], [[-0.062, 0.06, -0.045], [-0.087, 0.062, -0.06]], [[0.064, 0.05, -0.05], [0.089, 0.045, -0.062]]];
const hair = (x, y, z) => {
  const X = abs(x); let d = hairPart(x, y, z);
  for (const [a, b] of TUFT) d = su(d, cap(x, y, z, a, b, 0.011, 0.0012) + 0.0016 * noise(x * 330, y * 330, z * 330), 0.012);
  d = min(d, cap(X, y, z, [0.0125, 0.0250, 0.0975], [0.0315, 0.0305, 0.0895], 0.0042, 0.0045) + 0.0016 * strand(y + X * 0.3, X, 420) + 0.0006, cap(X, y, z, [0.0315, 0.0305, 0.0895], [0.051, 0.0235, 0.0725], 0.0045, 0.002) + 0.0016 * strand(y, X, 420) + 0.0006); // brows
  const mo = su(cap(X, y, z, [0.002, -0.0500, 0.0960], [0.0195, -0.0560, 0.0890], 0.0078, 0.0074), cap(X, y, z, [0.0195, -0.0560, 0.0890], [0.0335, -0.0690, 0.0750], 0.0074, 0.0028), 0.006); // a serious moustache
  return min(d, mo + 0.0021 * strand(X - 0.35 * y, y, 430) + 0.0012 * ss(0.004, 0, X));
};
const hairTag = (x, y, z) => (y < 0.04 && z > 0.05 ? 1 : 0);

// ------------------------------------------------------------------ hands with the meat still on. Wrist at 0, fingers along +Z, palm faces -Y, thumb on +X
const FING = [{ x: 0.0265, m: 0.081, p: [0.041, 0.026, 0.021], r: 0.0092, sp: 0.1 }, { x: 0.0085, m: 0.085, p: [0.046, 0.03, 0.022], r: 0.0096, sp: 0.02 }, { x: -0.0095, m: 0.08, p: [0.042, 0.028, 0.021], r: 0.0091, sp: -0.07 }, { x: -0.0265, m: 0.071, p: [0.033, 0.021, 0.019], r: 0.0081, sp: -0.17 }];
const fleshHand = (curl, thumb, spread) => {
  const B = [], P = [];
  FING.forEach((f, i) => {
    let p = [f.x, 0.003 - 0.004 * abs(i - 1.2), f.m]; P.push([[f.x * 0.62, 0, 0.014], p, 0.0135, 0.0112]); let pitch = 0; const F = [];
    f.p.forEach((L, j) => { pitch += curl[i][j]; const n = [p[0] + sin(f.sp * spread) * cos(pitch) * L, p[1] - sin(pitch) * L, p[2] + cos(pitch) * cos(f.sp * spread) * L]; F.push([p, n, f.r * (1 - j * 0.1), f.r * (0.92 - j * 0.1)]); p = n; }); B.push(F);
  });
  const T = []; { let p = [0.021, -0.006, 0.02]; thumb.forEach((t, i) => { const L = [0.04, 0.034, 0.027][i], n = [p[0] + t[0] * L, p[1] + t[1] * L, p[2] + t[2] * L]; T.push([p, n, [0.0155, 0.0112, 0.0102][i], [0.0115, 0.0102, 0.008][i]]); p = n; }); }
  return (x, y, z) => {
    let d = cap(x, y * 1.12, z, [0, 0.0, -0.03], [0, 0.001, 0.012], 0.0245, 0.0265); for (const p of P) d = su(d, cap(x, y, z, ...p), 0.018);
    d = su(d, ell(x, y, z, 0.02, -0.011, 0.034, 0.014, 0.011, 0.024), 0.014); d = su(d, ell(x, y, z, -0.022, -0.009, 0.036, 0.0115, 0.011, 0.03), 0.014);
    let t = 1; for (const s of T) t = su(t, cap(x, y, z, ...s), 0.004); d = su(d, t, 0.012);
    for (const F of B) { let f = 1; F.forEach((s, j) => { f = su(f, cap(x, y, z, ...s), 0.0035); if (j) f += 0.0007 * exp(-(((hypot(x - s[0][0], y - s[0][1], z - s[0][2]) - s[2]) / 0.0025) ** 2)); }); d = su(d, f, 0.006); }
    return d + 0.0004 * fbm(x * 200, y * 200, z * 200, 3);
  };
};
const nrm = (v) => { const l = hypot(...v); return v.map(c => c / l); };
const handGrip = fleshHand([[1.1, 1.35, 0.75], [1.15, 1.4, 0.8], [1.2, 1.4, 0.8], [1.25, 1.35, 0.8]], [nrm([0.6, -0.55, 0.6]), nrm([0.05, -0.75, 0.66]), nrm([-0.7, -0.4, 0.5])], 0.3);
const handOpen = fleshHand([[0.12, 0.28, 0.2], [0.2, 0.32, 0.22], [0.28, 0.38, 0.25], [0.36, 0.42, 0.3]], [nrm([0.8, -0.3, 0.5]), nrm([0.6, -0.25, 0.75]), nrm([0.45, -0.2, 0.88])], 1.2);
const forearm = (x, y, z) => { const t = clamp(y / 0.27, 0, 1), r = mix(0.041, 0.0265, ss(0.1, 0.95, t)) + 0.004 * exp(-(((t - 0.22) / 0.16) ** 2)); return max(hypot(x * mix(1, 0.86, t), z * mix(1, 1.1, t)) - r, abs(y - 0.13) - 0.15) + 0.0005 * fbm(x * 100, y * 50, z * 100, 3); };

// ------------------------------------------------------------------ black oxford: heel at z=-0.085, toe at z=0.2, sole bottom y=0
const outline = (x, z, g) => { const cx = 0.006 * ss(0.02, 0.17, z); const h = clamp((z + 0.047) / 0.155, 0, 1), body = hypot(x + 0.002 - 0.004 * h, z + 0.047 - 0.155 * h) - (0.0325 + 0.0125 * ss(0.25, 0.9, h)); return su(body, hypot((x - cx + 0.004) * 1.12, z - 0.158) - 0.035, 0.05) - g; };
const shoeParts = (x, y, z) => {
  const sole = si(outline(x, z, 0.0042), abs(y - 0.0115) - 0.0045, 0.002), heel = max(si(outline(x, z, 0.001), abs(y - 0.007) - 0.007, 0.002), z + 0.004 + 0.02 * x), pad = si(outline(x, z, 0.0), abs(y - 0.005) - 0.005, 0.002), fore = max(pad, -(z - 0.055));
  const h = z > 0.02 ? mix(0.086, 0.046, ss(0.02, 0.15, z)) : 0.083 + 0.012 * ss(-0.03, -0.075, z), up0 = outline(x * (1 + 0.2 * ss(0.03, 0.1, y)), z + 0.026 * ss(0.035, 0.09, y) * (z > 0.05 ? 1 : 0), -0.0025 - 0.004 * ss(0.02, 0.1, y));
  let up = si(up0, y - h, 0.028); up = max(up, -(y - 0.012)); up = sd(up, ell(x, y, z, -0.001, 0.104, -0.022, 0.0255, 0.036, 0.041), 0.006);
  const cap2 = abs(z - 0.128 - 1.6 * x * x), quarter = abs(z - 0.052 + y * 0.35) + (y > 0.066 ? 1 : 0), heelc = abs(z + 0.045 - y * 0.35); up += 0.0011 * exp(-((min(cap2, quarter, heelc) / 0.0013) ** 2)); up -= 0.0007 * ss(0, 0.004, z - 0.128 - 1.6 * x * x);
  const crease = abs(z - 0.108 - 0.004 * sin(x * 120)); up += 0.0011 * exp(-((crease / 0.0022) ** 2)) + 0.0008 * exp(-(((crease - 0.009) / 0.002) ** 2));
  up = su(up, si(ell(x, y, z, 0, 0.083, 0.036, 0.019, 0.028, 0.032), -(ell(x, y, z, 0, 0.076, 0.02, 0.019, 0.034, 0.028)), 0.006), 0.004);
  let lace = 1; for (let i = 0; i < 4; i++) { const t = i / 3, lz = mix(0.036, 0.077, t), ly = mix(0.0885, 0.0685, t), w = 0.015; lace = min(lace, cap(x, y, z, [-w, ly - 0.004, lz], [w, ly - 0.004, lz + 0.002], 0.0019)); } for (const s of [-1, 1]) lace = min(lace, cap(x, y, z, [0, 0.092, 0.034], [s * 0.022, 0.084, 0.042], 0.0016), cap(x, y, z, [s * 0.022, 0.084, 0.042], [s * 0.008, 0.088, 0.05], 0.0014));
  return [min(sole, heel, fore), up, lace];
};
const shoe = (x, y, z) => { const [a, b, c] = shoeParts(x, y, z); return min(su(a, b, 0.0014), c) + 0.00025 * fbm(x * 240, y * 240, z * 240, 2); };
const shoeTag = (x, y, z) => { const [a, b, c] = shoeParts(x, y, z); return c < min(a, b) + 0.0006 ? 1 : a < b ? 0.5 : 0; };

// ------------------------------------------------------------------ shirt collar, undone by one button. Origin at the base of the neck, +Y up the neck
const collar = (x, y, z) => {
  const X = abs(x), a = atan2(x, z), fr = ss(1.5, 0.25, abs(a)), r = hypot(x, z * 0.93), gap = 0.22 + 1.6 * max(0, y + 0.01) + 0.0;
  const wav = 0.0012 * noise(a * 3, y * 30, 2);
  let st = max(abs(r - 0.0625 + 0.1 * y) - 0.0019, abs(y - 0.012) - 0.026); st = max(st, (gap - abs(a)) * 0.05);
  const bot = -0.006 - 0.043 * fr * ss(0.12, 0.6, abs(a)) - 0.006 * ss(2, 3.1, abs(a)), R = 0.0665 + 0.0 + 0.20 * max(0, 0.034 - y) - 0.03 * max(0, 0.034 - y) * fr + wav;
  let leaf = max(abs(r - R) - 0.0021, y - 0.038, bot - y); leaf = max(leaf, (0.24 + 7.5 * max(0, 0.036 - y) * 1.15 - abs(a)) * 0.055); const roll = max(hypot(r - 0.0632, (y - 0.0375)) - 0.0042, (0.26 - abs(a)) * 0.05);
  leaf += 0.0008 * exp(-(((y - bot - 0.006) / 0.0009) ** 2)); void X;
  return su(min(st, roll), leaf, 0.002);
};
// eleven years in an office chair: a waistband at the top, two of everything below it
const oval = (x, z, rx, rz) => (hypot(x / rx, z / rz) - 1) * min(rx, rz);
const CHEEK = [0.082, -0.088, -0.068];
const pelvis = (x, y, z) => { const X = abs(x);
  let d = max(oval(x, z - 0.014, 0.180, 0.155), abs(y - 0.03) - 0.075);                                 // waistband
  d = su(d, ell(x, y, z, 0, -0.04, 0.012, 0.172, 0.115, 0.135), 0.05);                                 // hips and front
  d = su(d, ell(X, y, z, 0.098, -0.095, -0.005, 0.112, 0.135, 0.118), 0.05);                            // where the legs come in
  const c = su(ell(X, y, z, ...CHEEK, 0.112, 0.118, 0.110), ell(X, y, z, 0.07, -0.02, -0.04, 0.10, 0.08, 0.09), 0.06);
  d = su(d, su(c, ell(-X, y, z, ...CHEEK, 0.112, 0.118, 0.110), 0.018), 0.045);              // and the rest of him
  if (z > -0.15) d = max(d, y - 0.105);                                                                   // open at the belt
  return d + 0.0022 * noise(x * 16, y * 16, z * 16); };

// ------------------------------------------------------------------ the rubber duck, one unit is one metre to him. Sits on y=0, looks along +X
const duck = (x, y, z) => {
  const Z = abs(z); let d = ell(x, y, z, 0, 0.78, 0, 1.18, 0.78, 0.9); d = su(d, ell(x, y, z, -0.15, 0.95, 0, 0.95, 0.62, 0.78), 0.4);
  d = su(d, cap(x, y, z, [-0.85, 1.05, 0], [-1.35, 1.52, 0], 0.36, 0.06), 0.4); d = su(d, cap(x, y, z, [0.5, 1.2, 0], [0.62, 1.9, 0], 0.5, 0.5), 0.35); d = su(d, ell(x, y, z, 0.62, 2.05, 0, 0.7, 0.68, 0.66), 0.12);
  d = su(d, ell(x, y - 0.18 * max(0, -x - 0.2), z, -0.22, 0.98, Z > 0 ? sign(z) * 0.78 : 0, 0.66, 0.36, 0.2), 0.08);
  const b = duckBeak(x, y, z); d = max(d, -(y - 0.0) + 0.0); d = min(su(d, b, 0.035), 9); d = max(d, 0.03 - y); return d + 0.004 * noise(x * 3, y * 3, z * 3);
};
const sign = Math.sign;
const duckBeak = (x, y, z) => { const up = ell(x, y + 0.35 * (x - 1.4) * (x > 1.4 ? -0.5 : 0), z, 1.3, 1.99, 0, 0.4, 0.105, 0.33), lo = ell(x, y, z, 1.25, 1.84, 0, 0.32, 0.085, 0.27); return su(up, lo, 0.02); };
const duckTag = (x, y, z) => { if (duckBeak(x, y, z) < 0.035) return 0.5; const Z = abs(z); return hypot(x - 1.02, y - 2.26, Z - 0.46) < 0.155 ? 1 : 0; };

// ------------------------------------------------------------------ three folded towels, 3.0 x 1.5 x 3.6
const towels = (x, y, z) => {
  let d = 9; for (let i = 0; i < 3; i++) { const cy = 0.25 + i * 0.5, ox = [0.02, -0.03, 0.01][i], oz = [0, -0.05, -0.02][i], X = x - ox, Z = z - oz, sag = 0.025 * sin(X * 2 + i) + 0.02 * noise(X * 1.7, i * 3, Z * 1.7);
    let t = rbox(X, y - cy - sag * 0.6, Z, 1.47, 0.246, 1.77, 0.13); // folded in four: grooves everywhere but at the fold (front, -z)
    for (const [k, dep] of [[0, 0.3], [-0.12, 0.2], [0.12, 0.2]]) { const g = abs(y - cy - k - sag * 0.6 - 0.012 * noise(X * 4, k * 30, Z * 4)); t += 0.075 * exp(-((g / 0.022) ** 2)) * ss(-1.6, -1.35, Z) * dep * 3; }
    d = min(d, t); } return max(d + 0.006 * noise(x * 9, y * 9, z * 9), y - 1.497);
};
const towelTag = (x, y) => (y < 0.5 ? 0 : y < 1.0 ? 0.5 : 1);

// ------------------------------------------------------------------ a toilet, for scale. Faces +X, floor at y=0, in units (20 to the metre)
const loo = (x, y, z) => {
  const bowlR = (t) => mix(2.1, 3.7, ss(0, 7, t)), e = hypot((x - 1.2) / 1.32, z) - bowlR(y); let d = si(e, abs(y - 3.8) - 3.8, 0.8); d = sd(d, ell(x, y, z, 1.7, 8.2, 0, 3.7, 4.8, 2.7), 0.4);
  d = su(d, rbox(x + 3.6, y - 4, z, 1.4, 4, 2.2, 0.6), 1.6); const seat = si(hypot((x - 1.2) / 1.32, z) - 3.85, abs(y - 7.95) - 0.28, 0.25), hole = hypot((x - 1.6) / 1.35, z) - 2.4; d = min(d, sd(seat, hole, 0.3));
  d = min(d, rbox(x + 4.1, y - 11.2, z, 1.75, 3.4, 3.9, 0.7)); d = min(d, rbox(x + 4.1, y - 14.75, z, 1.95, 0.35, 4.1, 0.3)); { const a = 0.13, c = cos(a), s = sin(a), u = c * (x + 2.2) + s * (y - 8.3), v = -s * (x + 2.2) + c * (y - 8.3); d = min(d, si(max(abs(u) - 0.22, hypot((v - 4.6) / 1.28, z) - 3.7), 1, 0.1)); }
  return d;
};

const only = process.argv[2]; const go = (n, ...a) => { if (!only || only.split(',').includes(n)) mesh(n, ...a); };
go('head', head, [-0.105, -0.205, -0.125], [0.105, 0.14, 0.135], 0.00257, headTag);
go('hair', hair, [-0.108, -0.085, -0.13], [0.108, 0.16, 0.12], 0.00266, hairTag);
go('hand_grip', handGrip, [-0.06, -0.1, -0.065], [0.08, 0.035, 0.16], 0.0025);
go('hand_open', handOpen, [-0.085, -0.12, -0.065], [0.12, 0.035, 0.205], 0.00262);
go('forearm', forearm, [-0.055, -0.03, -0.055], [0.055, 0.29, 0.055], 0.004);
go('shoe', shoe, [-0.07, -0.006, -0.1], [0.07, 0.125, 0.21], 0.00257, shoeTag);
go('collar', collar, [-0.1, -0.07, -0.1], [0.1, 0.055, 0.1], 0.00261);
go('pelvis', pelvis, [-0.43, -0.36, -0.50], [0.43, 0.18, 0.20], 0.009, null, 0.014);
go('duck', duck, [-1.6, -0.06, -1.15], [1.85, 2.95, 1.15], 0.0416, duckTag, 0.05);
go('towels', towels, [-1.65, -0.08, -1.95], [1.65, 1.6, 1.95], 0.048, towelTag, 0.03);
go('loo', loo, [-6.6, -0.3, -4.8], [6.8, 18.5, 4.8], 0.21, null, 0.3);
