import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function graphic() { // the bottom of the deck: the thing you only see when it flips
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d'), F = '"Avenir Next","Helvetica Neue",Arial,sans-serif';
  g.fillStyle = '#f0b429'; g.fillRect(0, 0, 2048, 512); g.fillStyle = '#e4572e'; g.beginPath(); g.arc(1024, 256, 200, 0, 7); g.fill(); g.fillStyle = '#f0b429'; for (let i = 0; i < 5; i++) g.fillRect(1024 + 18 + i * 38, 0, 7 + i * 4, 512);
  const word = (t, x, px, col) => { g.save(); g.translate(x, 256); g.rotate(-Math.PI / 2); g.font = `900 ${px}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.letterSpacing = '-4px'; g.fillText(t, 0, 0); g.restore(); };
  word('FORA', 420, 214, '#17324a'); word('DO', 618, 214, '#17324a'); word('ESCRITÓRIO', 1500, 134, '#17324a'); word('Respondo quando aterrissar.', 1640, 34, '#17324a'); word('RESPOSTA AUTOMÁTICA', 288, 34, '#17324a');
  { g.save(); g.translate(1024, 256); g.rotate(-Math.PI / 2); g.strokeStyle = '#17324a'; g.lineWidth = 15; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(-96, 70); g.lineTo(-34, 6); g.lineTo(18, 40); g.lineTo(88, -52); g.stroke(); g.fillStyle = '#17324a'; g.beginPath(); g.arc(-8, -86, 25, 0, 7); g.fill(); g.lineWidth = 19; g.beginPath(); g.moveTo(-12, -54); g.lineTo(-20, -8); g.lineTo(22, 18); g.moveTo(-14, -40); g.lineTo(36, -52); g.stroke(); g.restore(); }
  for (let i = 0; i < 560; i++) { const x = 1024 + (Math.random() - 0.5) * 900 * (Math.random() < 0.7 ? 1 : 2.1), y = Math.random() * 512; g.strokeStyle = `rgba(${190 + Math.random() * 50},${150 + Math.random() * 40},${96 + Math.random() * 30},${Math.random() * 0.5})`; g.lineWidth = Math.random() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 210); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}
function plies() { const c = document.createElement('canvas'); c.width = 8; c.height = 64; const g = c.getContext('2d'); ['#141210', '#b98d5a', '#8e2a1c', '#c79c68', '#b0834f', '#33453d', '#c79c68', '#a87a48'].forEach((k, i) => { g.fillStyle = k; g.fillRect(0, i * 8, 8, 8); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; }

export function makeBoard(M) {
  const root = new THREE.Group(), L = 0.405, W = 0.104, T = 0.0055, nz = 72, nx = 14;
  const hw = (z) => { const a = Math.max(0, Math.abs(z) - 0.29) / (L - 0.29); return W * Math.pow(Math.max(0, 1 - Math.pow(a, 2.4)), 0.5); };
  const yy = (x, z) => { const a = Math.max(0, Math.abs(z) - 0.245), k = a * a / (a + 0.035) * 0.42, c = Math.min(1, Math.max(0, (0.27 - Math.abs(z)) / 0.05)); return k + 0.0065 * (x / W) ** 2 * (0.4 + 0.6 * c); };
  const surf = (side) => { const p = [], uv = [], ix = []; for (let i = 0; i <= nz; i++) { const s = i / nz * 2 - 1, z = L * Math.sin(s * Math.PI / 2) * 0.35 + L * s * 0.65, w = Math.max(0.0005, hw(z)); for (let j = 0; j <= nx; j++) { const x = (j / nx * 2 - 1) * w; p.push(x, yy(x, z) + side * T, z); uv.push((z / L) * 0.5 + 0.5, x / (2 * W) + 0.5); if (i < nz && j < nx) { const a = i * (nx + 1) + j, b = a + nx + 1; side > 0 ? ix.push(a, b, a + 1, a + 1, b, b + 1) : ix.push(a, a + 1, b, a + 1, b + 1, b); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const edge = () => { const p = [], uv = [], ix = [], N = 160; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, s = Math.sin(a), z0 = L * Math.sign(s) * Math.pow(Math.abs(s), 0.9), z = Math.max(-L, Math.min(L, z0)), x = Math.sign(Math.cos(a)) * hw(z); p.push(x, yy(x, z) + T, z, x, yy(x, z) - T, z); uv.push(i * 0.1, 1, i * 0.1, 0); if (i < N) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; root.add(o); return o; };
  const grip = new THREE.MeshStandardMaterial({ map: M.tex.grip.map, normalMap: M.tex.grip.normalMap, roughnessMap: M.tex.grip.ormMap });
  const topG = surf(1); { const u = topG.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 3.2, u.getY(i) * 0.82); }
  add(topG, grip); add(surf(-1), new THREE.MeshPhysicalMaterial({ map: graphic(), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 })); add(edge(), new THREE.MeshStandardMaterial({ map: plies(), roughness: 0.6, side: THREE.DoubleSide }));
  // trucks
  const steel = new THREE.MeshStandardMaterial({ color: 0x9a9793, metalness: 1, roughness: 0.34, normalMap: M.tex.steel.normalMap }), dark = new THREE.MeshStandardMaterial({ color: 0x18181a, metalness: 0.2, roughness: 0.6 }), red = new THREE.MeshStandardMaterial({ color: 0x1d6f8a, roughness: 0.45 });
  const ur = new THREE.MeshPhysicalMaterial({ color: 0xd9cdb2, roughness: 0.42, clearcoat: 0.15 });
  const cyl = (r, l, ax = 'x', r2 = r, s = 24) => { const g = new THREE.CylinderGeometry(r2, r, l, s); if (ax === 'x') g.rotateZ(Math.PI / 2); if (ax === 'z') g.rotateX(Math.PI / 2); return g; };
  const wheel = new THREE.LatheGeometry([[0.009, -0.014], [0.0165, -0.0145], [0.0225, -0.0165], [0.0262, -0.0135], [0.0272, -0.008], [0.0272, 0.008], [0.0262, 0.0135], [0.0225, 0.0165], [0.0165, 0.0145], [0.009, 0.014]].map(p => new THREE.Vector2(...p)), 36).rotateZ(Math.PI / 2);
  const wheels = [];
  for (const s of [1, -1]) {
    const g = [new THREE.BoxGeometry(0.056, 0.006, 0.082).translate(0, -0.0085, 0.2 * s), cyl(0.0125, 0.02, 'y', 0.02).translate(0, -0.02, 0.187 * s)];
    const hang = new THREE.CylinderGeometry(0.012, 0.0085, 0.066, 20).rotateZ(Math.PI / 2).translate(0, -0.055, 0.2 * s), hang2 = cyl(0.0085, 0.13).translate(0, -0.057, 0.2 * s), axle = cyl(0.004, 0.214).translate(0, -0.058, 0.2 * s), yoke = new THREE.BoxGeometry(0.036, 0.034, 0.018).translate(0, -0.038, 0.197 * s);
    add(mergeGeometries([...g, hang, hang2, axle, yoke].map(q => q.toNonIndexed())), steel);
    add(mergeGeometries([cyl(0.0135, 0.011, 'y').translate(0, -0.031, 0.18 * s), cyl(0.012, 0.009, 'y').translate(0, -0.044, 0.18 * s)]), red);
    const bolts = []; for (const x of [-0.021, 0.021]) for (const z of [-0.027, 0.027]) bolts.push(cyl(0.0042, 0.0022, 'y').translate(x, T + 0.0018, 0.2 * s + z)); add(mergeGeometries(bolts), steel);
    for (const x of [-1, 1]) { const w = new THREE.Group(); w.position.set(0.087 * x, -0.058, 0.2 * s); const m = new THREE.Mesh(wheel, ur); m.castShadow = true; const b = new THREE.Mesh(cyl(0.0105, 0.031), dark); const nut = new THREE.Mesh(cyl(0.0055, 0.037, 'x', 0.0055, 6), steel); w.add(m, b, nut); root.add(w); wheels.push(w); }
  }
  root.userData.wheels = wheels; return root;
}

/** the briefcase. Origin in the middle of the handle, +X along it, the case hangs below; the lid opens towards +Z */
export function makeCase(M) {
  const root = new THREE.Group(), W = 0.41, H = 0.295, D = 0.092, top = -0.052, T = M.tex.leather; const mat = new THREE.MeshPhysicalMaterial({ color: 0x8a4a22, map: T.map, normalMap: T.normalMap, roughnessMap: T.ormMap, roughness: 1, clearcoat: 0.25, clearcoatRoughness: 0.4 }), lin = new THREE.MeshPhysicalMaterial({ color: 0x3c4a3f, roughness: 0.95, side: THREE.DoubleSide }), br = new THREE.MeshStandardMaterial({ color: 0xc9a464, metalness: 1, roughness: 0.28 });
  const add = (p, g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; p.add(o); return o; }, box = (w, h, d, x, y, z, r = 0.006) => { const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, d / 2.1, h / 2.1)); g.translate(x, y, z); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 4 + p.getZ(i) * 4, p.getY(i) * 4); return g; };
  const half = (p, s, y0) => { const z = s * D / 2, t = 0.006; add(p, mergeGeometries([box(W, H, t, 0, y0 + H / 2, z, 0.003), box(W, t, D / 2, 0, y0 + H - t / 2, z / 2), box(W, t, D / 2, 0, y0 + t / 2, z / 2), box(t, H, D / 2, W / 2 - t / 2, y0 + H / 2, z / 2), box(t, H, D / 2, -W / 2 + t / 2, y0 + H / 2, z / 2)]), mat); add(p, new THREE.PlaneGeometry(W - 0.012, H - 0.012).translate(0, y0 + H / 2, z - s * 0.0045), lin); const C = []; for (const x of [-1, 1]) for (const y of [0, 1]) C.push(box(0.034, 0.034, 0.016, x * (W / 2 - 0.0155), y0 + (y ? H - 0.0155 : 0.0155), z - s * 0.0055, 0.004)); add(p, mergeGeometries(C), br); };
  half(root, -1, top - H); const lid = new THREE.Group(); lid.position.y = top - H; root.add(lid); half(lid, 1, 0);
  const L = []; for (const x of [-0.12, 0.12]) L.push(box(0.036, 0.024, 0.006, x, H - 0.03, D / 2 + 0.004, 0.002), box(0.012, 0.03, 0.005, x, H - 0.012, D / 2 + 0.006, 0.002)); add(lid, mergeGeometries(L), br);
  const h = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.066, top, 0], [-0.063, -0.016, 0], [-0.045, 0, 0], [0, 0.003, 0], [0.045, 0, 0], [0.063, -0.016, 0], [0.066, top, 0]].map(p => new THREE.Vector3(...p))), 50, 0.0105, 12); add(root, h, mat); const R = []; for (const x of [-0.066, 0.066]) R.push(box(0.03, 0.012, 0.03, x, top + 0.004, 0, 0.004)); add(root, mergeGeometries(R), br);
  root.userData.lid = lid; root.userData.centre = new THREE.Vector3(0, top - H / 2, 0); root.userData.half = [W / 2, H / 2, D / 2]; return root;
}
