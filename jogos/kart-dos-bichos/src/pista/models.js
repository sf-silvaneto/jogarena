// Agent 4 — Art: procedural kart / driver / item models and character portraits.
// Everything is built from Three.js primitives + CanvasTextures. Static parts are merged per material
// into cached templates (one template per character), so each kart is only ~25 draw calls.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CHARACTERS } from './config.js';
import { montarCabeca, montarRabo } from './cabecas.js';

const PI = Math.PI;
const TAU = PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);

// ---------------------------------------------------------------------------------------------
// Colour helpers
// ---------------------------------------------------------------------------------------------
const _c1 = new THREE.Color();
function hexShift(hex, lightMul = 1, satMul = 1, lightAdd = 0) {
  const hsl = {};
  _c1.setHex(hex).getHSL(hsl);
  _c1.setHSL(hsl.h, clamp(hsl.s * satMul, 0, 1), clamp(hsl.l * lightMul + lightAdd, 0, 1));
  return _c1.getHex();
}
function css(hex) { return '#' + (hex >>> 0).toString(16).padStart(6, '0').slice(-6); }
function cssShift(hex, lightMul, satMul = 1, lightAdd = 0) { return css(hexShift(hex, lightMul, satMul, lightAdd)); }

// ---------------------------------------------------------------------------------------------
// Procedural environment map (so paint clearcoat + chrome read well regardless of scene env)
// ---------------------------------------------------------------------------------------------
let _envTex = null;
function envMap() {
  if (_envTex) return _envTex;
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0.0, '#3f78c9');
  grd.addColorStop(0.35, '#9cc8f2');
  grd.addColorStop(0.49, '#f4fbff');
  grd.addColorStop(0.52, '#b9b49a');
  grd.addColorStop(0.7, '#6f7d4e');
  grd.addColorStop(1.0, '#3a4428');
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 256);
  // soft "studio" highlights / sun for crisp speculars
  const blob = (x, y, rx, ry, a) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, rx);
    rg.addColorStop(0, `rgba(255,255,255,${a})`);
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y);
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, rx, 0, TAU); g.fill(); g.restore();
  };
  blob(120, 50, 60, 26, 1);
  blob(330, 70, 90, 20, 0.75);
  blob(450, 40, 40, 30, 0.8);
  blob(256, 124, 260, 10, 0.5);
  _envTex = new THREE.CanvasTexture(c);
  _envTex.mapping = THREE.EquirectangularReflectionMapping;
  _envTex.colorSpace = THREE.SRGBColorSpace;
  return _envTex;
}

// ---------------------------------------------------------------------------------------------
// Shared materials (cached by key / colour)
// ---------------------------------------------------------------------------------------------
const _mats = new Map();
function cached(key, make) {
  let m = _mats.get(key);
  if (!m) { m = make(); m.userData.shared = true; _mats.set(key, m); }
  return m;
}
function stdMat(color, rough = 0.55, metal = 0, extra = null, tag = '') {
  return cached(`std:${color}:${rough}:${metal}:${tag}`, () => new THREE.MeshStandardMaterial({
    color, roughness: rough, metalness: metal, envMap: envMap(), envMapIntensity: 0.8, ...(extra || {}),
  }));
}
function glossMat(color, tag = '') {
  return cached(`gloss:${color}:${tag}`, () => new THREE.MeshPhysicalMaterial({
    color, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, envMap: envMap(), envMapIntensity: 0.6,
  }));
}
function basicMat(color) { return cached(`basic:${color}`, () => new THREE.MeshBasicMaterial({ color })); }

const MAT = {
  get chassis() { return stdMat(0x2b2f38, 0.5, 0.2); },
  get rubber() { return stdMat(0x1c1d21, 0.8, 0); },
  get seat() { return stdMat(0x23202a, 0.45, 0.0, { envMapIntensity: 0.5 }, 'seat'); },
  get chrome() { return stdMat(0xf2f4f8, 0.12, 1.0, { envMapIntensity: 1.25 }, 'chrome'); },
  get gunmetal() { return stdMat(0x5b626e, 0.32, 0.85, { envMapIntensity: 1.0 }, 'gun'); },
  get gold() { return stdMat(0xffc630, 0.22, 1.0, { envMapIntensity: 1.3 }, 'gold'); },
  get white() { return stdMat(0xffffff, 0.45, 0); },
  get eyeWhite() { return stdMat(0xffffff, 0.2, 0, null, 'eye'); },
  get pupil() { return stdMat(0x0d0d12, 0.15, 0, null, 'pupil'); },
  get shine() { return basicMat(0xffffff); },
  get mouth() { return stdMat(0x7a1f2b, 0.5, 0); },
  get blush() { return stdMat(0xff8a9a, 0.7, 0, { transparent: true, opacity: 0.55, depthWrite: false }, 'blush'); },
  get lens() { return stdMat(0xfffbe6, 0.1, 0, { emissive: 0xfff2b0, emissiveIntensity: 0.9 }, 'lens'); },
  get ivory() { return stdMat(0xfff3d6, 0.45, 0); },
  get cream() { return stdMat(0xfff1dc, 0.6, 0); },
};

// ---------------------------------------------------------------------------------------------
// Canvas textures (cached)
// ---------------------------------------------------------------------------------------------
const _tex = new Map();
function cachedTex(key, draw, w = 256, h = 256, opts = {}) {
  let t = _tex.get(key);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  t.userData.shared = true;
  _tex.set(key, t);
  return t;
}

function roundRectPath(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function tireTexture() {
  return cachedTex('tire', (g, w, h) => {
    g.fillStyle = '#8a8a8a';
    g.fillRect(0, 0, w, h);
    // sidewall bands (darker, smoother)
    g.fillStyle = '#6e6e6e';
    g.fillRect(0, 0, w, h * 0.2);
    g.fillRect(0, h * 0.8, w, h * 0.2);
    // chunky chevron tread
    g.strokeStyle = '#1a1a1a';
    g.lineWidth = 9;
    g.lineCap = 'round';
    const n = 22;
    for (let i = 0; i < n + 1; i++) {
      const x = (i / n) * w;
      g.beginPath();
      g.moveTo(x - 10, h * 0.24);
      g.lineTo(x + 8, h * 0.5);
      g.lineTo(x - 10, h * 0.76);
      g.stroke();
    }
    g.fillStyle = '#2a2a2a';
    g.fillRect(0, h * 0.47, w, h * 0.06);
  }, 512, 128, { linear: false });
}

function numberDecalTex(num, color, accent) {
  return cachedTex(`num:${num}:${color}:${accent}`, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, TAU);
    g.fillStyle = '#ffffff'; g.fill();
    g.lineWidth = 12; g.strokeStyle = css(accent === 0xffffff ? 0x222831 : accent); g.stroke();
    g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 16, 0, TAU);
    g.lineWidth = 4; g.strokeStyle = css(color); g.stroke();
    g.fillStyle = css(hexShift(color, 0.8));
    g.font = `900 ${Math.round(w * 0.62)}px "Arial Black", Rubik, Arial, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(num), w / 2, h / 2 + w * 0.04);
  }, 128, 128);
}

function nameDecalTex(name, color, accent) {
  return cachedTex(`name:${name}:${color}:${accent}`, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const txt = String(name || '').toUpperCase();
    g.font = `italic 900 ${Math.round(h * 0.7)}px "Arial Black", Rubik, Arial, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 10; g.strokeStyle = 'rgba(15,15,25,0.9)';
    g.strokeText(txt, w / 2, h / 2 + 3);
    const lum = new THREE.Color(accent).getHSL({}).l;
    g.fillStyle = css(accent);
    if (Math.abs(lum - new THREE.Color(color).getHSL({}).l) < 0.12) g.fillStyle = '#ffffff';
    g.fillText(txt, w / 2, h / 2 + 3);
    // speed streaks
    g.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 3; i++) g.fillRect(6, h * 0.3 + i * h * 0.16, 22 - i * 6, 4);
  }, 256, 64);
}

function decalMat(tex) {
  return cached(`decal:${tex.uuid}`, () => new THREE.MeshStandardMaterial({
    map: tex, alphaTest: 0.5, roughness: 0.3, metalness: 0, envMap: envMap(), envMapIntensity: 0.6,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
}

// ---------------------------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------------------------
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Y_UP = V3(0, 1, 0);
const Z_FWD = V3(0, 0, 1);
function M(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  const sv = typeof s === 'number' ? V3(s, s, s) : V3(s[0], s[1], s[2]);
  return new THREE.Matrix4().compose(V3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], r[3] || 'XYZ')), sv);
}
function MQ(p, q, s = 1) {
  const sv = typeof s === 'number' ? V3(s, s, s) : V3(s[0], s[1], s[2]);
  return new THREE.Matrix4().compose(p.isVector3 ? p : V3(p[0], p[1], p[2]), q, sv);
}
function qFromTo(a, b) { return new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize()); }
// Oriented so +Z points along dir (for things sitting on a surface facing outward).
function faceDir(dir, extraRollZ = 0) {
  const q = qFromTo(Z_FWD, dir);
  if (extraRollZ) q.multiply(new THREE.Quaternion().setFromAxisAngle(Z_FWD, extraRollZ));
  return q;
}
function dirYP(yaw, pitch) { return V3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); }

function roundedShape(points, radius) {
  const s = new THREE.Shape();
  const n = points.length;
  const P = points.map((p) => new THREE.Vector2(p[0], p[1]));
  for (let i = 0; i < n; i++) {
    const prev = P[(i - 1 + n) % n], cur = P[i], next = P[(i + 1) % n];
    const r = Array.isArray(radius) ? radius[i] : radius;
    const d1 = prev.clone().sub(cur), d2 = next.clone().sub(cur);
    const rr = Math.min(r, d1.length() * 0.45, d2.length() * 0.45);
    const a = cur.clone().add(d1.normalize().multiplyScalar(rr));
    const b = cur.clone().add(d2.normalize().multiplyScalar(rr));
    if (i === 0) s.moveTo(a.x, a.y); else s.lineTo(a.x, a.y);
    s.quadraticCurveTo(cur.x, cur.y, b.x, b.y);
  }
  s.closePath();
  return s;
}

class Builder {
  constructor() { this.parts = new Map(); this.stack = [new THREE.Matrix4()]; }
  top() { return this.stack[this.stack.length - 1]; }
  push(m) { this.stack.push(this.top().clone().multiply(m)); return this; }
  pop() { if (this.stack.length > 1) this.stack.pop(); return this; }
  add(geo, material, m = null) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    geo.dispose();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.morphAttributes = {};
    g.clearGroups();
    g.applyMatrix4(m ? this.top().clone().multiply(m) : this.top());
    const key = typeof material === 'string' ? 'slot:' + material : material.uuid;
    let e = this.parts.get(key);
    if (!e) { e = { material, geos: [] }; this.parts.set(key, e); }
    e.geos.push(g);
    return this;
  }
  build() {
    const out = [];
    for (const e of this.parts.values()) {
      const merged = mergeGeometries(e.geos, false);
      e.geos.forEach((g) => g.dispose());
      if (merged) { merged.computeBoundingSphere(); merged.userData.shared = true; out.push({ material: e.material, geometry: merged }); }
    }
    this.parts.clear();
    return out;
  }
}

function instantiate(parts, slots, cast = true) {
  const g = new THREE.Group();
  for (const p of parts) {
    const mat = typeof p.material === 'string' ? slots[p.material] : p.material;
    const mesh = new THREE.Mesh(p.geometry, mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = false;
    g.add(mesh);
  }
  return g;
}

const sphere = (r = 1, w = 24, h = 16, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest);

// ---------------------------------------------------------------------------------------------
// Kart dimensions
// ---------------------------------------------------------------------------------------------
const K = {
  rearR: 0.33, rearW: 0.3, rearX: 0.66, rearZ: -0.7,
  frontR: 0.28, frontW: 0.25, frontX: 0.64, frontZ: 0.74,
  wheelC: V3(0, 0.92, 0.28), wheelTilt: 0.75, wheelRad: 0.17,
  hip: V3(0, 0.5, -0.36),
  neck: V3(0, 0.55, 0.02),
  headR: 0.3,
  exhaustTilt: 0.35,
};

// ---------------------------------------------------------------------------------------------
// Wheels
// ---------------------------------------------------------------------------------------------
function tireGeometry(R, W) {
  const ri = R * 0.6, c = Math.min(0.085, W * 0.32);
  const pts = [];
  pts.push(new THREE.Vector2(ri, -W * 0.44));
  pts.push(new THREE.Vector2(R - c, -W / 2));
  for (let i = 1; i < 5; i++) { const a = -PI / 2 + (i / 5) * (PI / 2); pts.push(new THREE.Vector2(R - c + c * Math.cos(a), -W / 2 + c + c * Math.sin(a))); }
  for (let i = 0; i <= 4; i++) { const y = -W / 2 + c + (i / 4) * (W - 2 * c); pts.push(new THREE.Vector2(R + Math.sin((i / 4) * PI) * 0.008, y)); }
  for (let i = 1; i < 5; i++) { const a = (i / 5) * (PI / 2); pts.push(new THREE.Vector2(R - c + c * Math.cos(a), W / 2 - c + c * Math.sin(a))); }
  pts.push(new THREE.Vector2(R - c, W / 2));
  pts.push(new THREE.Vector2(ri, W * 0.44));
  const g = new THREE.LatheGeometry(pts, 36);
  g.rotateZ(PI / 2); // axis Y -> X
  return g;
}

function tireMat() {
  return cached('tire', () => {
    const t = tireTexture();
    return new THREE.MeshStandardMaterial({ color: 0x3a3a3e, map: t, bumpMap: t, bumpScale: 3, roughness: 0.88, metalness: 0, envMap: envMap(), envMapIntensity: 0.4 });
  });
}

const _wheelTpl = new Map();
function wheelTemplate(R, W, rimColor, spokeColor) {
  const key = `${R}:${W}:${rimColor}:${spokeColor}`;
  let t = _wheelTpl.get(key);
  if (t) return t;
  const b = new Builder();
  b.add(tireGeometry(R, W), tireMat());
  const ri = R * 0.6;
  // rim barrel
  b.add(new THREE.CylinderGeometry(ri * 1.01, ri * 1.01, W * 0.86, 28, 1, false), glossMat(rimColor, 'rim'), M([0, 0, 0], [0, 0, PI / 2]));
  // dark recess ring on outer face
  b.add(new THREE.TorusGeometry(ri * 0.82, ri * 0.1, 8, 28), MAT.chassis, M([W * 0.43, 0, 0], [0, PI / 2, 0]));
  // 5-spoke star
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + PI / 2; const r = i % 2 ? ri * 0.36 : ri * 0.86; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const spoke = new THREE.ExtrudeGeometry(roundedShape(pts, 0.02), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 4 });
  b.add(spoke, glossMat(spokeColor, 'spoke'), M([W * 0.4, 0, 0], [0, PI / 2, 0]));
  // chrome hub + lug nuts
  b.add(sphere(ri * 0.32, 16, 10), MAT.chrome, M([W * 0.46, 0, 0], [0, 0, 0], [0.55, 1, 1]));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    b.add(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), MAT.chrome, M([W * 0.45, Math.cos(a) * ri * 0.52, Math.sin(a) * ri * 0.52], [0, 0, PI / 2]));
  }
  // inner hub face
  b.add(new THREE.CircleGeometry(ri, 20), MAT.chassis, M([-W * 0.43, 0, 0], [0, -PI / 2, 0]));
  t = b.build();
  _wheelTpl.set(key, t);
  return t;
}

// ---------------------------------------------------------------------------------------------
// Kart chassis template (per character)
// ---------------------------------------------------------------------------------------------
function buildChassis(ch) {
  const b = new Builder();
  const ext = (shape, depth, bev) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 10 });

  // Floor pan (top-view outline extruded downward)
  {
    const s = roundedShape([[-0.42, -1.02], [0.42, -1.02], [0.45, -0.2], [0.45, 0.5], [0.34, 1.08], [-0.34, 1.08], [-0.45, 0.5], [-0.45, -0.2]], 0.14);
    const g = ext(s, 0.1, 0.045);
    g.rotateX(PI / 2);
    b.add(g, 'paint', M([0, 0.38, 0]));
    // skid plate
    const s2 = roundedShape([[-0.36, -0.95], [0.36, -0.95], [0.38, 0.5], [0.28, 1.0], [-0.28, 1.0], [-0.38, 0.5]], 0.1);
    const g2 = ext(s2, 0.05, 0.02);
    g2.rotateX(PI / 2);
    b.add(g2, MAT.chassis, M([0, 0.25, 0]));
  }
  // Nose cowl (side-profile extruded across width)
  {
    const s = roundedShape([[0.18, 0.36], [1.16, 0.36], [1.2, 0.47], [1.02, 0.6], [0.56, 0.74], [0.18, 0.77]], [0.05, 0.08, 0.1, 0.18, 0.2, 0.06]);
    const depth = 0.72;
    const g = ext(s, depth, 0.07);
    g.rotateY(-PI / 2);
    g.translate(depth / 2, 0, 0);
    b.add(g, 'paint');
    // dashboard cowl lip
    b.add(new RoundedBoxGeometry(0.62, 0.1, 0.22, 2, 0.045), MAT.chassis, M([0, 0.83, 0.3], [0.2, 0, 0]));
    // accent racing stripe along the nose top
    const st = roundedShape([[0.2, 0.0], [1.02, 0.0], [1.02, 0.001], [0.2, 0.001]], 0);
    void st;
  }
  // Accent stripes over the hood (thin raised strips following the profile)
  for (const x of [-0.14, 0.14]) {
    const path = new THREE.CatmullRomCurve3([V3(x, 0.842, 0.2), V3(x, 0.84, 0.45), V3(x, 0.8, 0.66), V3(x, 0.74, 0.86), V3(x, 0.675, 1.02), V3(x, 0.57, 1.18)]);
    b.add(new THREE.TubeGeometry(path, 24, 0.035, 6, false), 'accent', M([0, 0, 0], [0, 0, 0], [1.6, 0.35, 1]));
  }
  // Front bumper (accent), with rubber end caps
  b.add(new THREE.CapsuleGeometry(0.075, 0.9, 6, 14), 'accent', M([0, 0.3, 1.26], [0, 0, PI / 2]));
  for (const x of [-0.46, 0.46]) b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 8), MAT.chassis, M([x * 0.7, 0.3, 1.17], [PI / 2, 0, 0]));
  // Headlights
  for (const x of [-0.24, 0.24]) {
    b.add(new THREE.TorusGeometry(0.075, 0.022, 8, 20), MAT.chrome, M([x, 0.5, 1.235], [0.35, 0, 0]));
    b.add(sphere(0.07, 16, 10), MAT.lens, M([x, 0.5, 1.225], [0.35, 0, 0], [1, 1, 0.55]));
  }
  // Side pods (paint) with accent stripe + air intakes
  for (const sx of [-1, 1]) {
    b.add(new THREE.CapsuleGeometry(0.16, 0.43, 8, 18), 'paint', M([sx * 0.55, 0.43, 0.05], [PI / 2, 0, 0], [1.1, 1, 1]));
    b.add(new THREE.CapsuleGeometry(0.045, 0.5, 4, 10), 'accent', M([sx * 0.6, 0.555, 0.05], [PI / 2, 0, 0]));
    b.add(new RoundedBoxGeometry(0.06, 0.12, 0.08, 2, 0.02), MAT.chassis, M([sx * 0.7, 0.42, 0.44]));
  }
  // Seat (bucket)
  b.add(new RoundedBoxGeometry(0.66, 0.62, 0.15, 3, 0.07), MAT.seat, M([0, 0.76, -0.62], [-0.28, 0, 0]));
  b.add(new RoundedBoxGeometry(0.62, 0.13, 0.52, 3, 0.05), MAT.seat, M([0, 0.47, -0.32]));
  for (const sx of [-1, 1]) b.add(new RoundedBoxGeometry(0.1, 0.4, 0.5, 2, 0.045), MAT.seat, M([sx * 0.33, 0.62, -0.42], [-0.15, 0, 0]));
  // headrest accent piping
  b.add(new THREE.CapsuleGeometry(0.04, 0.5, 4, 10), 'accent', M([0, 1.06, -0.71], [-0.28, 0, PI / 2]));
  // Rear engine block
  b.add(new RoundedBoxGeometry(0.74, 0.34, 0.44, 3, 0.06), MAT.gunmetal, M([0, 0.55, -0.88]));
  for (let i = 0; i < 4; i++) b.add(new RoundedBoxGeometry(0.66, 0.025, 0.4, 1, 0.01), MAT.chassis, M([0, 0.43 + i * 0.07, -0.89]));
  for (const x of [-0.18, 0.18]) {
    b.add(new THREE.CylinderGeometry(0.1, 0.11, 0.12, 16), MAT.chrome, M([x, 0.77, -0.86]));
    b.add(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 16), MAT.chassis, M([x, 0.835, -0.86]));
  }
  b.add(new THREE.TorusGeometry(0.1, 0.03, 8, 20), MAT.chrome, M([0, 0.8, -0.72], [PI / 2 - 0.2, 0, 0]));
  // Twin exhausts
  const a = K.exhaustTilt;
  const dir = V3(0, Math.sin(a), -Math.cos(a));
  for (const x of [-0.22, 0.22]) {
    const start = V3(x, 0.52, -0.98);
    const L = 0.36;
    const mid = start.clone().addScaledVector(dir, L / 2);
    const q = qFromTo(Y_UP, dir);
    b.add(new THREE.CylinderGeometry(0.065, 0.065, L, 16, 1, true), MAT.chrome, MQ(mid, q));
    const tip = start.clone().addScaledVector(dir, L);
    b.add(new THREE.CylinderGeometry(0.09, 0.07, 0.08, 16, 1, true), MAT.chrome, MQ(tip.clone().addScaledVector(dir, -0.03), q));
    b.add(new THREE.TorusGeometry(0.08, 0.014, 6, 16), MAT.chrome, MQ(tip.clone().addScaledVector(dir, 0.01), qFromTo(Z_FWD, dir)));
    b.add(new THREE.CircleGeometry(0.068, 16), MAT.rubber, MQ(tip.clone().addScaledVector(dir, -0.02), qFromTo(Z_FWD, dir)));
  }
  // Spoiler
  {
    const wing = roundedShape([[-0.18, -0.02], [0.18, -0.03], [0.2, 0.02], [-0.16, 0.05]], 0.02);
    const wg = new THREE.ExtrudeGeometry(wing, { depth: 1.26, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 6 });
    wg.translate(0, 0, -0.63);
    wg.rotateY(-PI / 2); // shape x (chord) -> z, depth -> x
    b.add(wg, 'paint', M([0, 1.02, -1.08], [0.1, 0, 0]));
    for (const sx of [-1, 1]) {
      b.add(new RoundedBoxGeometry(0.05, 0.3, 0.44, 2, 0.02), 'accent', M([sx * 0.66, 1.0, -1.08]));
      b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 8), MAT.chassis, M([sx * 0.26, 0.86, -1.02], [-0.25, 0, 0]));
    }
  }
  // Rear fenders over the rear wheels (paint) + accent trim
  for (const sx of [-1, 1]) {
    const fr = K.rearR + 0.07;
    b.add(new THREE.CylinderGeometry(fr, fr, K.rearW + 0.08, 24, 1, true, 0.25, 2.35), 'paint', M([sx * K.rearX, K.rearR, K.rearZ], [0, 0, PI / 2]));
    b.add(new THREE.TorusGeometry(fr, 0.022, 6, 24, 2.35), 'accent', M([sx * (K.rearX + sx * (K.rearW / 2 + 0.04)), K.rearR, K.rearZ], [0, -PI / 2, 0.25, 'YXZ']));
  }
  // Rear bumper
  b.add(new THREE.CapsuleGeometry(0.065, 0.62, 4, 12), MAT.chassis, M([0, 0.3, -1.13], [0, 0, PI / 2]));
  // Steering column + wheel base
  {
    const top = K.wheelC, base = V3(0, 0.6, 0.62);
    const d = top.clone().sub(base);
    b.add(new THREE.CylinderGeometry(0.03, 0.035, d.length(), 10), MAT.chassis, MQ(base.clone().add(top).multiplyScalar(0.5), qFromTo(Y_UP, d)));
  }
  return b.build();
}

// Steering wheel (rotating part)
function buildSteeringWheel(ch) {
  const b = new Builder();
  b.add(new THREE.TorusGeometry(K.wheelRad, 0.028, 10, 28), MAT.rubber);
  for (let i = 0; i < 3; i++) {
    const a = PI / 2 + (i / 3) * TAU + PI;
    b.add(new THREE.BoxGeometry(K.wheelRad, 0.035, 0.02), MAT.chassis, M([Math.cos(a) * K.wheelRad * 0.5, Math.sin(a) * K.wheelRad * 0.5, 0], [0, 0, a]));
  }
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), 'accent', M([0, 0, -0.005], [PI / 2, 0, 0]));
  // gloves / hands
  const handMat = stdMat(ch.escura, 0.6);
  for (const ph of [0.35, PI - 0.35]) {
    const p = V3(Math.cos(ph) * K.wheelRad, Math.sin(ph) * K.wheelRad, -0.03);
    b.add(sphere(0.064, 16, 12), handMat, M([p.x, p.y, p.z], [0, 0, 0], [1, 1, 0.85]));
    b.add(sphere(0.03, 10, 8), handMat, M([p.x * 0.8, p.y + 0.045, p.z - 0.035]));
  }
  return b.build();
}

// Corpo do bicho, sentado (pivo no quadril)
function buildTorso(ch) {
  const b = new Builder(), pelo = stdMat(ch.skin, 0.65), barriga = stdMat(ch.clara, 0.65);
  b.add(sphere(0.27, 28, 20), pelo, M([0, 0.3, 0], [0, 0, 0], [1.05, 1.12, 0.92]));
  b.add(sphere(0.2, 20, 14), barriga, M([0, 0.27, 0.1], [0, 0, 0], [0.9, 1.05, 0.72]));
  // colete da cor do carro, aberto na frente, e lenco no pescoco
  b.add(sphere(0.285, 26, 16, PI * 0.72, PI * 1.56, 0.25, PI * 0.5), 'paint', M([0, 0.3, 0], [0, 0, 0], [1.05, 1.12, 0.94]));
  b.add(new THREE.TorusGeometry(0.13, 0.05, 8, 20), 'accent', M([0, 0.55, 0.0], [PI / 2 - 0.15, 0, 0]));
  for (const sx of [-1, 1]) b.add(sphere(0.1, 14, 10), 'paint', M([sx * 0.25, 0.44, 0.02]));
  for (const sx of [-1, 1]) {
    const hipP = V3(sx * 0.13, 0.08, 0.05), knee = V3(sx * 0.16, 0.2, 0.45), foot = V3(sx * 0.14, 0.02, 0.8);
    const seg = (a0, a1, r) => { const d = a1.clone().sub(a0); b.add(new THREE.CapsuleGeometry(r, d.length(), 4, 10), pelo, MQ(a0.clone().add(a1).multiplyScalar(0.5), qFromTo(Y_UP, d))); };
    seg(hipP, knee, 0.095); seg(knee, foot, 0.08);
    b.add(sphere(0.09, 12, 8), stdMat(ch.escura, 0.6), M([foot.x, foot.y + 0.02, foot.z + 0.04], [0, 0, 0], [1, 0.8, 1.3]));
  }
  montarRabo(b, ch, { sphere, M, V3, stdMat });
  return b.build();
}

function addEye(b, dir, R, st, opts = {}) {
  const pos = dir.clone().multiplyScalar(R * 0.93);
  const s = opts.scale || 1;
  b.push(MQ(pos, faceDir(dir, opts.roll || 0), s));
  b.add(sphere(1, 20, 14), MAT.eyeWhite, M([0, 0, 0], [0, 0, 0], [0.078, 0.1, 0.045]));
  b.add(sphere(1, 16, 12), stdMat(st.eye, 0.25, 0, null, 'iris'), M([0, -0.008, 0.024], [0, 0, 0], [0.056, 0.07, 0.03]));
  b.add(sphere(1, 12, 10), MAT.pupil, M([0, -0.01, 0.037], [0, 0, 0], [0.03, 0.042, 0.02]));
  b.add(sphere(0.016, 8, 6), MAT.shine, M([0.018, 0.022, 0.05]));
  b.add(sphere(0.008, 6, 4), MAT.shine, M([-0.016, -0.03, 0.05]));
  if (st.lashes) {
    const side = opts.side || 1;
    for (let i = 0; i < 2; i++) {
      const a = PI / 2 - side * (0.55 + i * 0.4);
      b.add(new THREE.CapsuleGeometry(0.008, 0.028, 2, 6), MAT.pupil, M([Math.cos(a) * 0.088, Math.sin(a) * 0.108, 0.012], [0, 0, a - PI / 2]));
    }
  }
  b.pop();
}

// Cabeca (pivo no pescoco); as formas de cada bicho estao em cabecas.js
function buildHead(ch) {
  const b = new Builder();
  b.push(M([0, 0.28, 0]));
  montarCabeca(b, ch, { sphere, M, MQ, V3, dirYP, faceDir, qFromTo, Y_UP, stdMat, glossMat, MAT, addEye, R: K.headR });
  b.pop();
  return b.build();
}

const _kartTpl = new Map();
function kartTemplate(ch) {
  const key = ch.id;
  let t = _kartTpl.get(key);
  if (t) return t;
  t = {
    chassis: buildChassis(ch),
    steer: buildSteeringWheel(ch),
    torso: buildTorso(ch),
    head: buildHead(ch),
  };
  _kartTpl.set(key, t);
  return t;
}

let _armGeo = null;
function armGeo() {
  if (!_armGeo) { _armGeo = new THREE.CapsuleGeometry(0.068, 0.46, 4, 12); _armGeo.userData.shared = true; }
  return _armGeo;
}
const ARM_LEN = 0.46 + 0.068 * 2;

function charIndex(ch) { return CHARACTERS.indexOf(ch) + 1; }

// ---------------------------------------------------------------------------------------------
// createKartModel
// ---------------------------------------------------------------------------------------------
export function createKartModel(character) {
  const ch = character;
  const tpl = kartTemplate(ch);

  // per-kart materials (so star mode emissive does not leak to other karts)
  const paint = new THREE.MeshPhysicalMaterial({
    color: ch.color, roughness: 0.32, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06,
    envMap: envMap(), envMapIntensity: 0.55, emissive: 0x000000, side: THREE.DoubleSide,
  });
  const accent = new THREE.MeshPhysicalMaterial({
    color: ch.accent, roughness: 0.35, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.1,
    envMap: envMap(), envMapIntensity: 0.55, emissive: 0x000000,
  });
  const slots = { paint, accent };
  const ownMats = [paint, accent];

  const root = new THREE.Group();
  root.name = `kartModel-${ch.id}`;
  const visual = new THREE.Group();   // shrink scale lives here? (root is scaled by setShrunk)
  root.add(visual);
  const body = new THREE.Group();     // suspended body (bob / roll / pitch)
  visual.add(body);

  body.add(instantiate(tpl.chassis, slots));

  // decals
  const num = charIndex(ch);
  const numMat = decalMat(numberDecalTex(num, ch.color, ch.accent));
  const decalGeo = cachedGeo('decalCircle', () => new THREE.CircleGeometry(0.15, 28));
  const hoodDecal = new THREE.Mesh(decalGeo, numMat);
  hoodDecal.position.set(0, 0.748, 0.8);
  hoodDecal.rotation.set(-PI / 2 + 0.29, 0, PI);
  body.add(hoodDecal);
  for (const sx of [-1, 1]) {
    const d = new THREE.Mesh(decalGeo, numMat);
    d.scale.setScalar(0.9);
    d.position.set(sx * 0.432, 0.56, 0.62);
    d.rotation.set(0, sx * PI / 2, 0);
    body.add(d);
  }
  const nameMat = decalMat(nameDecalTex(ch.name, ch.color, ch.accent));
  const nameDecal = new THREE.Mesh(cachedGeo('decalName', () => new THREE.PlaneGeometry(1.1, 0.275)), nameMat);
  // wing top: wing centre y=1.02, rotated x=0.1, top surface ~ +0.05
  nameDecal.position.set(0, 1.02 + 0.058, -1.08 + 0.005);
  nameDecal.rotation.set(-PI / 2 + 0.1, 0, PI, 'XYZ');
  body.add(nameDecal);

  // Steering wheel
  const steerBase = new THREE.Group();
  steerBase.position.copy(K.wheelC);
  steerBase.rotation.x = K.wheelTilt;
  const steerSpin = new THREE.Group();
  steerBase.add(steerSpin);
  steerSpin.add(instantiate(tpl.steer, slots));
  body.add(steerBase);

  // Driver
  const driver = new THREE.Group();
  driver.position.copy(K.hip);
  body.add(driver);
  driver.add(instantiate(tpl.torso, slots));
  const head = new THREE.Group();
  head.position.copy(K.neck);
  driver.add(head);
  head.add(instantiate(tpl.head, slots));
  // Arms (dynamic: shoulder -> hand on the steering wheel)
  const arms = [];
  for (const sx of [1, -1]) {
    const mesh = new THREE.Mesh(armGeo(), stdMat(ch.skin, 0.65));
    mesh.castShadow = true;
    body.add(mesh);
    arms.push({ mesh, sx, shoulder: V3(sx * 0.25, 0.44, 0.02), hand: V3(Math.cos(sx > 0 ? 0.35 : PI - 0.35) * K.wheelRad * 0.95, Math.sin(0.35) * K.wheelRad - 0.02, -0.06) });
  }

  // Wheels
  const wheels = [];
  const makeWheel = (name, x, z, R, W, front) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, R, z);
    const flip = new THREE.Group();
    if (x < 0) flip.rotation.y = PI; // outer face toward -X on the right side
    const spin = new THREE.Group();
    pivot.add(flip); flip.add(spin);
    spin.add(instantiate(wheelTemplate(R, W, ch.accent, ch.color), slots));
    visual.add(pivot);
    wheels.push({ pivot, spin, R, front, dirSign: x < 0 ? -1 : 1, baseY: R });
    const a = new THREE.Object3D();
    a.name = name;
    a.position.set(x, 0, z);
    root.add(a);
    return a;
  };
  const anchors = {
    wheelRL: makeWheel('wheelRL', K.rearX, K.rearZ, K.rearR, K.rearW, false),
    wheelRR: makeWheel('wheelRR', -K.rearX, K.rearZ, K.rearR, K.rearW, false),
    wheelFL: makeWheel('wheelFL', K.frontX, K.frontZ, K.frontR, K.frontW, true),
    wheelFR: makeWheel('wheelFR', -K.frontX, K.frontZ, K.frontR, K.frontW, true),
  };
  {
    const a = K.exhaustTilt;
    const dir = V3(0, Math.sin(a), -Math.cos(a));
    for (const [name, x] of [['exhaustL', 0.22], ['exhaustR', -0.22]]) {
      const o = new THREE.Object3D();
      o.name = name;
      o.position.copy(V3(x, 0.52, -0.98).addScaledVector(dir, 0.4));
      root.add(o);
      anchors[name] = o;
    }
    const ih = new THREE.Object3D();
    ih.name = 'itemHold';
    ih.position.set(0, 0.6, -1.6);
    root.add(ih);
    anchors.itemHold = ih;
  }

  // ---- animation state
  const S = {
    wheelRot: 0, steer: 0, prevSpeed: 0, accel: 0,
    pitch: 0, pitchV: 0, roll: 0, rollV: 0, bob: 0, bobV: 0,
    lean: 0, headYaw: 0, headRoll: 0, wasAir: false, starOn: false,
    lookTimer: 4 + Math.random() * 8, lookPhase: 0, lookSide: 1, dizzy: 0, time: 0,
  };
  const _v = V3(), _h = V3(), _d = V3(), _m = new THREE.Matrix4();
  const starCol = new THREE.Color();

  function updateArms() {
    driver.updateMatrix();
    steerBase.updateMatrix();
    steerSpin.updateMatrix();
    _m.multiplyMatrices(steerBase.matrix, steerSpin.matrix);
    for (const arm of arms) {
      _v.copy(arm.shoulder).applyMatrix4(driver.matrix);
      _h.copy(arm.hand).applyMatrix4(_m);
      _d.subVectors(_h, _v);
      const len = _d.length();
      if (len < 1e-4) continue;
      arm.mesh.position.addVectors(_v, _h).multiplyScalar(0.5);
      arm.mesh.quaternion.setFromUnitVectors(Y_UP, _d.multiplyScalar(1 / len));
      const s = len / ARM_LEN;
      arm.mesh.scale.set(1, s, 1);
    }
  }
  updateArms();

  function animate(o = {}) {
    try {
      const dt = clamp(fin(o.dt, 1 / 60), 0, 0.1);
      const speed = fin(o.speed, 0);
      const steer = clamp(fin(o.steer, 0), -1, 1);
      const drifting = !!o.drifting;
      const driftDir = fin(o.driftDir, 0) >= 0 ? 1 : -1;
      const airborne = !!o.airborne;
      const spin = clamp(fin(o.spin, 0), 0, 1);
      const time = fin(o.time, S.time + dt);
      S.time = time;
      const sf = clamp(Math.abs(speed) / 38, 0, 1.6);

      S.steer = damp(S.steer, steer, 14, dt);

      // wheels
      S.wheelRot = (S.wheelRot + (speed * dt) / K.rearR) % (TAU * 1000);
      const steerAng = -S.steer * 0.42 * (drifting ? 0.6 : 1);
      for (const w of wheels) {
        const ang = S.wheelRot * (K.rearR / w.R);
        w.spin.rotation.x = ang * w.dirSign;
        if (w.front) w.pivot.rotation.y = steerAng;
      }

      // longitudinal accel for pitch
      const acc = dt > 0 ? (speed - S.prevSpeed) / dt : 0;
      S.prevSpeed = speed;
      S.accel = damp(S.accel, clamp(acc, -80, 80), 6, dt);

      let tPitch = -clamp(S.accel * 0.0018, -0.05, 0.05);
      if (o.boosting) tPitch -= 0.06;
      if (airborne) tPitch -= 0.04;
      let tRoll = -S.steer * sf * 0.05;
      if (drifting) tRoll = -driftDir * 0.06 * Math.min(1, sf + 0.3);

      // springs (slightly underdamped for a bouncy, toy-like feel)
      const k = 140, c = 13;
      S.pitchV += ((tPitch - S.pitch) * k - S.pitchV * c) * dt; S.pitch += S.pitchV * dt;
      S.rollV += ((tRoll - S.roll) * k - S.rollV * c) * dt; S.roll += S.rollV * dt;

      // suspension bob: road buzz + landing compression
      if (S.wasAir && !airborne) S.bobV -= 1.4 + Math.min(1.5, sf);
      S.wasAir = airborne;
      const buzz = airborne ? 0.03 : (Math.sin(time * 23.0) * 0.5 + Math.sin(time * 37.0) * 0.5) * 0.006 * Math.min(1, sf * 1.5);
      S.bobV += ((buzz - S.bob) * 220 - S.bobV * 14) * dt; S.bob += S.bobV * dt;
      S.bob = clamp(S.bob, -0.12, 0.08);

      body.position.y = S.bob;
      body.rotation.set(S.pitch, 0, S.roll);

      // driver lean + head
      const tLean = drifting ? driftDir * 0.22 : S.steer * 0.14 * Math.min(1, sf + 0.35);
      S.lean = damp(S.lean, tLean, 8, dt);

      // dizzy wobble while spun out (the Kart rotates the body group itself)
      S.dizzy = damp(S.dizzy, spin > 0 && spin < 1 ? 1 : 0, spin > 0 ? 12 : 3, dt);
      const dz = S.dizzy;
      driver.rotation.set(Math.sin(time * 9) * 0.06 * dz, Math.sin(time * 7) * 0.15 * dz, S.lean + Math.sin(time * 12) * 0.12 * dz);

      // occasional glance back over the shoulder (charm)
      S.lookTimer -= dt;
      let lookYaw = 0;
      if (S.lookTimer <= 0 && S.lookPhase <= 0) {
        if (Math.abs(steer) < 0.25 && !drifting && sf > 0.3 && !airborne) { S.lookPhase = 1.1; S.lookSide = Math.random() < 0.5 ? -1 : 1; }
        S.lookTimer = 7 + Math.random() * 10;
      }
      if (S.lookPhase > 0) {
        S.lookPhase -= dt;
        const p = 1 - S.lookPhase / 1.1;
        lookYaw = Math.sin(clamp(p, 0, 1) * PI) * 1.5 * S.lookSide;
        if (drifting || Math.abs(steer) > 0.6) S.lookPhase = 0;
      }
      S.headYaw = damp(S.headYaw, -S.steer * 0.38 + lookYaw + Math.sin(time * 10) * 0.5 * dz, 10, dt);
      S.headRoll = damp(S.headRoll, S.steer * 0.1 + (drifting ? driftDir * 0.1 : 0), 8, dt);
      head.rotation.set(-0.04 + (airborne ? -0.1 : 0) + (o.boosting ? -0.06 : 0), S.headYaw, S.headRoll, 'YXZ');

      // steering wheel
      steerSpin.rotation.z = S.steer * 1.0;
      updateArms();

      // star: rainbow emissive cycling
      const star = !!o.star;
      if (star) {
        const hue = (time * 1.6) % 1;
        starCol.setHSL(hue, 1, 0.5);
        paint.color.copy(starCol);
        paint.emissive.copy(starCol);
        paint.emissiveIntensity = 0.35 + Math.sin(time * 20) * 0.1;
        starCol.setHSL((hue + 0.5) % 1, 1, 0.5);
        accent.color.copy(starCol);
        accent.emissive.copy(starCol);
        accent.emissiveIntensity = 0.35;
        S.starOn = true;
      } else if (S.starOn) {
        paint.emissive.setHex(0); accent.emissive.setHex(0);
        paint.color.setHex(ch.color); accent.color.setHex(ch.accent);
        paint.emissiveIntensity = 1; accent.emissiveIntensity = 1;
        S.starOn = false;
      }
    } catch (err) {
      if (!S.warned) { console.warn('[models] animate failed', err); S.warned = true; }
    }
  }

  function setShrunk(scale) {
    const s = fin(scale, 1);
    root.scale.setScalar(s > 0 ? s : 1);
  }

  function dispose() {
    try { root.parent?.remove(root); } catch { /* ignore */ }
    for (const m of ownMats) m.dispose();
    ownMats.length = 0;
  }

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  // decals are thin; no need to cast
  hoodDecal.castShadow = false; nameDecal.castShadow = false;

  return { root, anchors, animate, setShrunk, dispose, character: ch, parts: { body, driver, head, wheels: wheels.map((w) => w.pivot) } };
}

const _geos = new Map();
function cachedGeo(key, make) {
  let g = _geos.get(key);
  if (!g) { g = make(); g.userData.shared = true; _geos.set(key, g); }
  return g;
}

// ---------------------------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------------------------
const _itemTpl = new Map();
function itemTemplate(type, make) {
  let t = _itemTpl.get(type);
  if (!t) { t = make(); _itemTpl.set(type, t); }
  return t;
}

// A caixa da pista e um presente de festa: papel colorido, fita e laco, girando no ar.
function buildItemBox() {
  const root = instantiate(itemTemplate('presente', () => {
    const b = new Builder(), papel = glossMat(0x7a45d8, 'papel'), tampa = glossMat(0x8f5cf0, 'tampa'), fita = cached('fita', () => new THREE.MeshPhysicalMaterial({ color: 0xffc933, emissive: 0xffa000, emissiveIntensity: 0.35, roughness: 0.3, clearcoat: 1, envMap: envMap(), envMapIntensity: 0.7 }));
    b.add(new RoundedBoxGeometry(1.3, 1.1, 1.3, 3, 0.07), papel, M([0, -0.1, 0])); b.add(new RoundedBoxGeometry(1.42, 0.3, 1.42, 3, 0.07), tampa, M([0, 0.46, 0]));
    b.add(new THREE.BoxGeometry(0.26, 1.16, 1.345), fita, M([0, -0.1, 0])); b.add(new THREE.BoxGeometry(1.345, 1.16, 0.26), fita, M([0, -0.1, 0])); b.add(new THREE.BoxGeometry(0.28, 0.33, 1.46), fita, M([0, 0.46, 0])); b.add(new THREE.BoxGeometry(1.46, 0.33, 0.28), fita, M([0, 0.46, 0]));
    for (const l of [-1, 1]) b.add(new THREE.TorusGeometry(0.2, 0.07, 10, 22), fita, M([l * 0.23, 0.76, 0], [0, 0, l * 0.5], [1.15, 0.8, 1])); b.add(sphere(0.12, 12, 10), fita, M([0, 0.68, 0]));
    return b.build();
  }), {});
  root.name = 'item_box'; return root;
}

function buildCoco() {
  const b = new Builder(), casca = stdMat(0x6b4526, 0.85), fibra = stdMat(0x8a5f38, 0.9), R = 0.46;
  b.add(new THREE.IcosahedronGeometry(R, 3), casca, M([0, R, 0], [0, 0, 0], [1, 1.05, 1]));
  for (let i = 0; i < 9; i++) b.add(new THREE.TorusGeometry(R * 1.0, 0.014, 5, 30), fibra, M([0, R, 0], [0.12 * (i % 3 - 1), i / 9 * PI, 0], [1, 1.05, 1]));
  for (const a of [0, 1, 2]) b.add(sphere(1, 10, 8), stdMat(0x2e1c0e, 0.8), M([Math.cos(a * 2.1) * 0.13, R * 1.98, Math.sin(a * 2.1) * 0.13], [0, 0, 0], [0.06, 0.03, 0.06]));
  return b.build();
}

function buildPiao() {
  const b = new Builder(), v = (x, y) => new THREE.Vector2(x, y), faixa = (pts, m) => b.add(new THREE.LatheGeometry(pts, 32), m);
  faixa([v(0, 0), v(0.05, 0.1), v(0.07, 0.17)], MAT.chrome); faixa([v(0.07, 0.17), v(0.24, 0.34), v(0.37, 0.5)], glossMat(0xe5383b, 'piao')); faixa([v(0.37, 0.5), v(0.46, 0.64), v(0.47, 0.72)], glossMat(0xffc933, 'piao')); faixa([v(0.47, 0.72), v(0.42, 0.82), v(0.26, 0.9), v(0.1, 0.93)], glossMat(0x2a7de1, 'piao')); faixa([v(0.1, 0.93), v(0.08, 1.0), v(0.085, 1.1), v(0, 1.12)], MAT.cream);
  return b.build();
}

function buildJaca() {
  const b = new Builder(), casca = stdMat(0x9db03a, 0.8), ponta = stdMat(0xc4cc58, 0.75), rx = 0.36, ry = 0.5;
  b.add(sphere(1, 24, 18), casca, M([0, 0.4, 0], [0, 0, 1.2], [rx, ry, rx]));
  b.push(M([0, 0.4, 0], [0, 0, 1.2]));
  for (let i = 0; i < 90; i++) { const y = 1 - (i + 0.5) / 45, r = Math.sqrt(1 - y * y), a = i * 2.39996, p = V3(Math.cos(a) * r * rx, y * ry, Math.sin(a) * r * rx), n = V3(p.x / rx / rx, p.y / ry / ry, p.z / rx / rx).normalize(); b.add(new THREE.ConeGeometry(0.042, 0.07, 5), ponta, MQ(p, qFromTo(Y_UP, n))); }
  b.add(new THREE.CylinderGeometry(0.035, 0.045, 0.2, 8), stdMat(0x6b4a1e, 0.7), M([0, ry + 0.08, 0])); b.pop();
  return b.build();
}

function buildCana() {
  const b = new Builder(), copo = glossMat(0xf6f3e6, 'copo'), caldo = glossMat(0xb7d64a, 'caldo'), v = (x, y) => new THREE.Vector2(x, y);
  b.add(new THREE.LatheGeometry([v(0, 0), v(0.24, 0), v(0.33, 0.66), v(0.3, 0.66)], 28), copo); b.add(new THREE.LatheGeometry([v(0.262, 0.16), v(0.318, 0.5)], 28), caldo, M([0, 0, 0], [0, 0, 0], [1.03, 1, 1.03])); b.add(new THREE.CircleGeometry(0.31, 26), caldo, M([0, 0.62, 0], [-PI / 2, 0, 0]));
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 10), glossMat(0xe5383b, 'canudo'), M([0.1, 0.78, 0], [0, 0, -0.25])); b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 10), stdMat(0x8fb84a, 0.6), M([-0.13, 0.74, 0.04], [0.1, 0, 0.22]));
  return b.build();
}

export function createItemModel(type) {
  const feito = { coco: buildCoco, piao: buildPiao, jaca: buildJaca, cana: buildCana }[type];
  if (!feito) return buildItemBox();
  const r = instantiate(itemTemplate(type, feito), {}); r.name = type; return r;
}
