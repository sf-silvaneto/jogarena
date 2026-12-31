// Someone from accounts receivable. No clips: every joint is solved from what the board and the body are doing,
// then the shirt, the trousers, the tie and the briefcase are simulated around the result.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Tube, Ribbon } from './cloth.js';
import { ROUPA } from './cloth.js';
import { triplanar } from './materials.js';
import { makeBoard, makeCase } from './board.js';
import { DECK_H } from '../core/skater.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const m4 = new THREE.Matrix4(), a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), q1 = Q();
const THIGH = 0.44, SHIN = 0.42, UARM = 0.29, FARM = 0.265;

/** rotation whose +Z is `z` and +Y is as close to `y` as it can be */
const look = (q, z, y) => { a1.copy(z).normalize(); a2.crossVectors(y, a1); if (a2.lengthSq() < 1e-8) a2.set(1, 0, 0); a2.normalize(); a3.crossVectors(a1, a2); return q.setFromRotationMatrix(m4.makeBasis(a2, a3, a1)); };
/** rotation whose +Y runs from a to b and +Z faces `hint` */
const along = (q, a, b, hint) => { a3.copy(b).sub(a).normalize(); a1.copy(hint).addScaledVector(a3, -hint.dot(a3)); if (a1.lengthSq() < 1e-8) a1.set(0, 0, 1); a1.normalize(); a2.crossVectors(a3, a1); return q.setFromRotationMatrix(m4.makeBasis(a2, a3, a1)); };
const ik = (out, a, t, l1, l2, pole) => { // returns the middle joint, pulls the target in if it is out of reach
  a4.copy(t).sub(a); let d = a4.length(); const mx = (l1 + l2) * 0.997; if (d > mx) { t.copy(a).addScaledVector(a4, mx / d); d = mx; a4.copy(t).sub(a); } a4.divideScalar(d || 1);
  const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1); a5.copy(pole).addScaledVector(a4, -pole.dot(a4)).normalize(); return out.copy(a).addScaledVector(a4, l1 * c).addScaledVector(a5, l1 * Math.sqrt(1 - c * c));
};
class Spring { constructor(x, f = 3, z = 1) { this.x = x.clone ? x.clone() : x; this.v = x.clone ? x.clone().set(0, 0, 0) : 0; this.f = f; this.z = z; }
  to(t, dt, f = this.f, z = this.z) { const w = f * 6.2832, n = Math.max(1, Math.ceil(Math.min(dt, 0.1) * 180)), h = Math.min(dt, 0.1) / n; for (let i = 0; i < n; i++) { if (this.x.clone) { a1.copy(t).sub(this.x).multiplyScalar(w * w).addScaledVector(this.v, -2 * z * w); this.v.addScaledVector(a1, h); this.x.addScaledVector(this.v, h); } else { this.v += ((t - this.x) * w * w - 2 * z * w * this.v) * h; this.x += this.v * h; } } return this.x; } }


// the shirt, ring by ring: height under the collar, half width, half depth, how far forward it sits. The middle rows are lunch at the desk, the last ones are tucked in.
const SHIRT = [[0.020, 0.064, 0.063, 0.013], [-0.004, 0.084, 0.071, 0.012], [-0.025, 0.122, 0.082, 0.008], [-0.047, 0.158, 0.094, 0.006], [-0.078, 0.187, 0.106, 0.004], [-0.115, 0.192, 0.116, 0.010], [-0.155, 0.187, 0.122, 0.014], [-0.195, 0.180, 0.125, 0.018], [-0.235, 0.174, 0.128, 0.023], [-0.275, 0.171, 0.133, 0.028], [-0.315, 0.170, 0.138, 0.032], [-0.355, 0.171, 0.142, 0.033], [-0.395, 0.172, 0.144, 0.030], [-0.420, 0.169, 0.141, 0.024], [-0.440, 0.164, 0.138, 0.018], [-0.458, 0.160, 0.135, 0.015], [-0.476, 0.158, 0.133, 0.014], [-0.494, 0.156, 0.131, 0.014], [-0.512, 0.154, 0.129, 0.014]];
const TORSO = 0.525, peri = (a, b) => (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) / 2;
const EYE = new THREE.Vector3(0.0315, 0.0025, 0.0705), ER = 0.0136;

// what eleven years of sitting did: where the two of them hang on the hips, and how they swing
const RUMP = { at: [0.082, -0.088, -0.068], r: 0.115, f: [4.2, 4.6], z: 0.2, max: 0.018 };

export class Worker {
  constructor(scene, models, M) {
    this.scene = scene; const T = M.tex, all = this.all = []; const see = (o) => { all.push(o); return o; };
    const skinP = { color: 0xffffff, roughness: 1, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.5, 0.16, 0.09), specularIntensity: 0.55 };
    const skin = triplanar(new THREE.MeshPhysicalMaterial(skinP), T.skin, 7, { bump: 0.45, tint: 'vec3 k=a; k=mix(k,vec3(.52,.205,.165)*(.7+.5*a.g),smoothstep(.62,.98,vTag.z)); k=mix(k,k*vec3(1.05,.70,.62),clamp(vTag.z*1.7,0.,1.)*step(vTag.z,.7)); float beard=smoothstep(-.028,-.05,vOp.y)*smoothstep(-.115,-.09,vOp.y)*smoothstep(-.02,.02,vOp.z)*smoothstep(.016,.034,abs(vOp.x)+max(0.,-vOp.y-.070)*1.4); k*=mix(vec3(1.),vec3(.80,.82,.86),.55*beard*step(vTag.z,.7)); diffuseColor.rgb*=k*mix(vec3(.50,.30,.24),vec3(1.),smoothstep(.15,.85,ao))*1.02;' });
    // the head turns, the bottom of the neck stays in the collar
    const nk = this.neckU = { value: V() }, NK = (s) => { s.uniforms.uNk = nk; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uNk;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed+=uNk*smoothstep(-.080,-.165,position.y)*smoothstep(.065,.035,position.z);'); }, skinTp = skin.onBeforeCompile; skin.onBeforeCompile = (s) => { skinTp(s); NK(s); }; const skinKey = skin.customProgramCacheKey; skin.customProgramCacheKey = () => skinKey() + 'neck'; const neckDepth = new THREE.MeshDepthMaterial(); neckDepth.onBeforeCompile = NK;
    const handSkin = triplanar(new THREE.MeshPhysicalMaterial(skinP), T.skin, 7, { bump: 0.5, tint: 'diffuseColor.rgb*=a*mix(vec3(.48,.28,.22),vec3(1.02),smoothstep(.1,.8,ao));' });
    const hairMat = triplanar(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, sheen: 0.5, sheenRoughness: 0.35, sheenColor: new THREE.Color(0.35, 0.22, 0.13) }), T.leather, 9, { bump: 0.15, rough: 'roughnessFactor=.52;', tint: 'float st=wf(vec2(vOp.z*420.+vOp.x*60.,vOp.y*30.+vOp.x*20.)); vec3 k=mix(vec3(.035,.020,.012),vec3(.125,.073,.042),st); float grey=smoothstep(.055,.075,abs(vOp.x))*smoothstep(.075,.03,vOp.y); k=mix(k,vec3(.30,.27,.24)*(.6+.8*st),grey*.6); k*=mix(1.,.8,vTag.z); diffuseColor.rgb*=k*mix(.35,1.,ao);' });
    const shoeMat = triplanar(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, clearcoat: 0.55, clearcoatRoughness: 0.18 }), T.leather, 9, { bump: 0.35, tint: 'float sole=step(.3,vTag.z)*step(vTag.z,.75), lac=step(.75,vTag.z); vec3 k=mix(a*vec3(.17,.066,.030),vec3(.05,.035,.026),sole); k=mix(k,vec3(.10,.05,.03),lac); diffuseColor.rgb*=k*mix(.3,1.,ao)*(.8+.45*cv);', rough: 'roughnessFactor=mix(.42,.75,step(.3,vTag.z));' });
    const woolMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(2.7, 2.85, 3.15), map: T.wool.map, normalMap: T.wool.normalMap, roughnessMap: T.wool.ormMap, roughness: 1, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.12, 0.125, 0.145), side: THREE.DoubleSide }), hips = triplanar(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.12, 0.125, 0.145) }), T.wool, 3, { bump: 0.8, tint: 'float bk=smoothstep(-.07,-.11,vOp.z), sx=abs(vOp.x), seam=bk*smoothstep(.0035,.0012,sx); vec2 pk=vec2(sx-.085,vOp.y+.010-.10*(sx-.085)); float welt=bk*smoothstep(.0045,.0025,abs(abs(pk.y)-.0065))*step(abs(pk.x),.042)+bk*smoothstep(.003,.0015,abs(abs(pk.x)-.042))*step(abs(pk.y),.0075), btn=bk*smoothstep(.0095,.0080,length(pk+vec2(0.,.026))); diffuseColor.rgb*=vec3(2.7,2.85,3.15)*a*mix(.32,1.,ao)*(1.-.55*seam)*(1.-.6*min(1.,welt)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.011,.010),btn);' });
    // the wobble: each side is pushed about by its own spring, the waistband stays where it is
    const wob = this.wobU = { uL: { value: V() }, uR: { value: V() }, uS: { value: new THREE.Vector2() } }, WOB = (s) => { Object.assign(s.uniforms, wob); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uL,uR; uniform vec2 uS;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float hi=smoothstep(.0,.08,position.y), bk=1.-smoothstep(mix(-.07,-.11,hi),mix(.04,-.03,hi),position.z), l=smoothstep(-.05,.05,position.x); vec3 c=vec3(sign(position.x)*${RUMP.at[0]},${RUMP.at[1]},${RUMP.at[2]}), d=position-c; float q=mix(uS.y,uS.x,l); transformed+=bk*(mix(uR,uL,l)+d*vec3(q*.5,-q,q*.5)); }`); }, hipsTp = hips.onBeforeCompile, hipsKey = hips.customProgramCacheKey(); hips.onBeforeCompile = (s) => { hipsTp(s); WOB(s); }; hips.customProgramCacheKey = () => hipsKey + 'wob'; const hipsDepth = new THREE.MeshDepthMaterial(); hipsDepth.onBeforeCompile = WOB;
    const mk = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false; scene.add(o); return see(o); };
    const mirror = (g) => { const h = g.clone(); h.scale(-1, 1, 1); const ix = h.index.array.slice(); for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } h.setIndex(new THREE.BufferAttribute(ix, 1)); return h; };
    const m = this.m = {};
    // head: skin, hair, eyes with lids that blink, and glasses
    const H = this.headG = new THREE.Group(); H.matrixAutoUpdate = false; scene.add(H); see(H); const on = (g, mt, cast = true) => { const o = new THREE.Mesh(g, mt); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; H.add(o); return o; };
    on(models.head, skin).customDepthMaterial = neckDepth; on(models.hair, hairMat);
    const iris = this.iris(), eyeMat = new THREE.MeshPhysicalMaterial({ map: iris, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 }), eyeG = new THREE.SphereGeometry(ER, 40, 28).rotateX(Math.PI / 2), lidG = new THREE.SphereGeometry(ER + 0.0011, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidM = new THREE.MeshPhysicalMaterial({ color: 0xa9745a, roughness: 0.6 });
    this.eyes = [1, -1].map(s => { const e = on(eyeG, eyeMat, false); e.position.set(EYE.x * s, EYE.y, EYE.z); return e; }); this.lids = [1, -1].map(s => { const e = on(lidG, lidM, false); e.position.set(EYE.x * s, EYE.y, EYE.z); return e; });
    { const fr = new THREE.MeshPhysicalMaterial({ color: 0x1a0f0a, roughness: 0.22, clearcoat: 0.8 }), G = [], z = (x) => 0.0965 - 5.5 * x * x, P = (x, y) => new THREE.Vector3(x, y, z(x)); // tortoiseshell, company insurance
      for (const s of [1, -1]) { const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), n = 0.52; pts.push(P(s * 0.0335 + 0.0235 * Math.sign(c) * Math.abs(c) ** n, 0.0005 + 0.0175 * Math.sign(q) * Math.abs(q) ** n)); } G.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 90, 0.0019, 8, true)); G.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.0565, 0.009, z(0.0565)], [0.069, 0.010, 0.07], [0.0745, 0.009, 0.03], [0.0765, 0.006, -0.002], [0.0785, -0.012, -0.022]].map(p => new THREE.Vector3(p[0] * s, p[1], p[2]))), 40, 0.0019, 8)); }
      G.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([P(-0.0105, 0.004), new THREE.Vector3(0, 0.0065, 0.0985), P(0.0105, 0.004)]), 16, 0.0019, 8)); on(mergeGeometries(G), fr);
      const lens = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.10, depthWrite: false, clearcoat: 1 }); for (const s of [1, -1]) { const g = new THREE.PlaneGeometry(0.046, 0.034, 8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + s * 0.0335, p.getY(i) + 0.0005, z(p.getX(i) + s * 0.0335)); g.computeVertexNormals(); on(g, lens, false).receiveShadow = false; } }
    const shirtMat = this.shirtMat(T, true), sleeveMat = this.shirtMat(T, false);
    m.collar = mk(models.collar, triplanar(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, side: THREE.DoubleSide }), T.poplin, 3.3, { bump: 0.25, tint: 'diffuseColor.rgb*=mix(vec3(.46,.555,.67),a,.5)*mix(.5,1.,ao);' })); m.pel = mk(models.pelvis, hips); m.pel.customDepthMaterial = hipsDepth;
    { const band = new THREE.CylinderGeometry(1, 1, 0.036, 96, 1, true).scale(0.1875, 1, 0.1625).translate(0, 0.074, 0.014), g = []; for (const [w, h, x, y] of [[0.054, 0.007, 0, 0.0205], [0.054, 0.007, 0, -0.0205], [0.007, 0.048, 0.0235, 0], [0.007, 0.048, -0.0235, 0], [0.026, 0.005, 0.012, 0]]) g.push(new RoundedBoxGeometry(w, h, 0.007, 2, 0.002).translate(x, y + 0.074, 0.1805));
      m.belt = mk(band, new THREE.MeshPhysicalMaterial({ color: 0x3a1c0e, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3, side: THREE.DoubleSide, normalMap: T.leather.normalMap })); m.buckle = mk(mergeGeometries(g), M.brass); }
    const sockG = new THREE.CylinderGeometry(0.043, 0.0345, 0.2, 28, 12, true).translate(0, 0.1, 0), sockM = new THREE.MeshPhysicalMaterial({ color: 0xd99a1c, roughness: 0.95, sheen: 0.6, sheenColor: 0x6b4a10, normalMap: T.wool.normalMap, normalScale: new THREE.Vector2(1.4, 1.4) });
    for (const s of ['L', 'R']) { m['fa' + s] = mk(models.forearm, handSkin); m['so' + s] = mk(sockG, sockM); m['ft' + s] = mk(s === 'L' ? models.shoe : mirror(models.shoe), shoeMat); }
    m.haL = mk(mirror(models.hand_open), handSkin); m.haR = mk(models.hand_grip, handSkin); m.haRo = mk(models.hand_open, handSkin); m.haRo.visible = false;
    { const w = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: 0xc9c4b8, metalness: 1, roughness: 0.3 }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0305, 0.0305, 0.018, 36, 1, true).scale(1, 1, 0.86), new THREE.MeshStandardMaterial({ color: 0x2a1710, roughness: 0.6, side: THREE.DoubleSide })), f = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0195, 0.009, 36).rotateX(Math.PI / 2).translate(0, 0, 0.0295), st), d = new THREE.Mesh(new THREE.CircleGeometry(0.0165, 32).translate(0, 0, 0.0342), new THREE.MeshPhysicalMaterial({ map: this.dial(), roughness: 0.2, clearcoat: 1 })); w.add(b, f, d); w.traverse(o => { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; }); w.matrixAutoUpdate = false; scene.add(w); this.watch = see(w); }

    // clothes
    const ring = (r) => peri(SHIRT[r][1], SHIRT[r][2]), dist = (r) => Math.hypot(SHIRT[r + 1][0] - SHIRT[r][0], (SHIRT[r + 1][1] - SHIRT[r][1] + SHIRT[r + 1][2] - SHIRT[r][2]) * 0.5), R = SHIRT.length, C = 44;
    this.shirt = new Tube({ cols: C, rows: R, ring, rowLen: dist, material: shirtMat, uvScale: 3.3 }); this.shirt.slack = Float32Array.from({ length: R }, (_, r) => 0.05);
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const i = r * C + c; this.shirt.w[i] = r < 2 || r > 14 ? 0 : 1; this.shirt.stiff[i] = r < 2 || r > 14 ? 1 : r < 5 ? 0.7 : r < 13 ? 0.5 : 0.8; } scene.add(see(this.shirt.mesh));
    const limb = (cols, rows, rad, len, stiff, mat, uv) => { const t = new Tube({ cols, rows, ring: rad, rowLen: () => len, material: mat, uvScale: uv }); t.rad = rad; t.len = len; t.slack = new Float32Array(rows).fill(0.12); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { t.w[r * cols + c] = r < 1 ? 0 : 1; t.stiff[r * cols + c] = r < 1 ? 1 : stiff(r); } scene.add(see(t.mesh)); return t; };
    this.sleeves = [0, 1].map(() => limb(18, 12, (r) => [0.046, 0.053, 0.059, 0.062, 0.062, 0.061, 0.060, 0.057, 0.054, 0.052, 0.057, 0.0555][r], 0.0365, (r) => (r > 9 ? 0.6 : lerp(0.5, 0.26, r / 9)), sleeveMat, 3.3));
    this.legs = [0, 1].map(() => limb(20, 21, (r) => (r < 4 ? lerp(0.106, 0.114, r / 4) : r < 11 ? lerp(0.114, 0.076, (r - 4) / 7) : lerp(0.074, 0.070, (r - 11) / 9)), 0.0425, (r) => lerp(0.5, 0.17, ss(2, 14, r)), woolMat, 3));
    const tieMat = new THREE.MeshPhysicalMaterial({ map: this.silk(), roughness: 0.42, sheen: 0.7, sheenRoughness: 0.3, sheenColor: new THREE.Color(0.5, 0.12, 0.08), side: THREE.DoubleSide, normalMap: T.poplin.normalMap, normalScale: new THREE.Vector2(0.35, 0.35) }); this.tie = new Ribbon(12, 0.50, (t) => (t > 0.93 ? 0.0405 * (1 - t) / 0.07 : lerp(0.0165, 0.0405, Math.pow(t / 0.93, 0.8))), tieMat); scene.add(see(this.tie.mesh));
    { const g = new THREE.CylinderGeometry(0.0205, 0.0135, 0.034, 20, 4).scale(1, 1, 0.62); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 1.4, u.getY(i) * 0.12); m.knot = mk(g, tieMat); }

    this.board = makeBoard(M); scene.add(see(this.board)); this.case = makeCase(M); scene.add(see(this.case));
    this.J = {}; for (const k of ['pel', 'chest', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'haL', 'haR', 'hiL', 'hiR', 'knL', 'knR', 'anL', 'anR']) this.J[k] = V();
    this.Jq = { pel: Q(), chest: Q(), head: Q(), ftL: Q(), ftR: Q() };
    this.s = { h: new Spring(0.8, 3.1, 0.62), yaw: new Spring(0.4, 2.2, 0.9), bend: new Spring(0.3, 2.6, 0.8), handL: new Spring(V().set(0.3, -0.2, 0.1), 2.6, 0.62), handR: new Spring(V().set(-0.3, -0.3, 0.1), 2.6, 0.7), tx: new Spring(0, 2.7, 0.72), tf: new Spring(0, 2.4, 0.8), air: new Spring(0, 5, 1), hang: new Spring(V(), 2.2, 0.5), pit: new Spring(-0.1, 2.6, 0.9), look: new Spring(0, 2.6, 0.9), open: new Spring(0, 2.2, 0.35) };
    this.bob = V(); this.bobO = V(); this.caseF = V().set(1, 0, 0); this.pv = V(); this.pp = V(); this.acc = V(); this.first = true; this.T = 0; this.kick = 0; this.spinW = 0; this.blink = 2;
  }

  iris() { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#e9e1d8'; g.fillRect(0, 0, 1024, 512); let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; // pole at the top of the picture is the pupil
    const gr = g.createLinearGradient(0, 100, 0, 512); gr.addColorStop(0, 'rgba(214,150,130,0)'); gr.addColorStop(1, 'rgba(206,120,104,.8)'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512); g.strokeStyle = 'rgba(190,70,60,.35)'; for (let i = 0; i < 90; i++) { let x = R() * 1024, y = 300; g.lineWidth = 0.6 + R() * 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 30; y -= 14 + R() * 18; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = '#2d2a20'; g.fillRect(0, 0, 1024, 82); for (let i = 0; i < 900; i++) { g.strokeStyle = `hsla(${28 + R() * 60},${20 + R() * 25}%,${22 + R() * 26}%,.55)`; g.lineWidth = 1 + R() * 2; const x = R() * 1024; g.beginPath(); g.moveTo(x, 30); g.lineTo(x + (R() - 0.5) * 14, 76); g.stroke(); } g.fillStyle = '#060505'; g.fillRect(0, 0, 1024, 36); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  dial() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#f2eee4'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.fillStyle = '#1c1a18'; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillRect(-4, -116, 8, i % 3 ? 16 : 28); g.restore(); } g.lineCap = 'round'; g.strokeStyle = '#1c1a18'; for (const [a, l, w] of [[-1.52, 62, 11], [0.55, 92, 7]]) { g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * l, -Math.cos(a) * l); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  silk() { const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#8d1b1e'; g.fillRect(0, 0, 256, 1024); g.save(); g.transform(1, 0.62, 0, 1, 0, 0); for (let y = -400; y < 1300; y += 74) { g.fillStyle = '#e4b04a'; g.fillRect(0, y, 256, 9); g.fillStyle = '#23262e'; g.fillRect(0, y + 14, 256, 20); } g.restore(); g.globalAlpha = 0.07; for (let i = 0; i < 1024; i += 2) { g.fillStyle = i % 4 ? '#000' : '#fff'; g.fillRect(0, i, 256, 1); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
  shirtMat(T, front) { const m = new THREE.MeshPhysicalMaterial({ map: T.poplin.map, normalMap: T.poplin.normalMap, roughnessMap: T.poplin.ormMap, roughness: 1, side: THREE.DoubleSide, normalScale: new THREE.Vector2(0.9, 0.9), sheen: 0.25, sheenColor: 0xffffff, sheenRoughness: 0.6 });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aQ; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ=aQ;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; float gBtn=0.;').replace('#include <map_fragment>', '#include <map_fragment>\n' + (front ? `{ float x=(fract(vQ.x+.5)-.5)*1.02, y=vQ.y*.70; float ax=abs(x); diffuseColor.rgb*=1.-.30*exp(-pow((ax-.0165)/.0011,2.))-.16*exp(-pow((ax-.0125)/.0007,2.)); float k=(y-.115)/.088, b=length(vec2(x,(fract(k)-.5)*.088)); if(k>0.&&k<6.){ float d=smoothstep(.0062,.0055,b); diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*smoothstep(.0095,.006,b)),vec3(.80,.78,.73)*(1.-.75*smoothstep(.0011,.0007,abs(length(vec2(x,(fract(k)-.5)*.088)-.0)-.0016))),d); gBtn=d; } diffuseColor.rgb*=1.-.22*exp(-pow((vQ.y-.972)/.0016,2.)); if(!gl_FrontFacing) diffuseColor.rgb*=.75; }` : 'diffuseColor.rgb*=1.-.35*exp(-pow((vQ.y-.865)/.008,2.))-.15*exp(-pow((vQ.y-.985)/.004,2.)); if(!gl_FrontFacing) diffuseColor.rgb*=.6;')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.25,gBtn);'); }; m.customProgramCacheKey = () => 'shirt' + front; return m; }

  /** the knocks: things that happen in one instant and throw him about for the next half second */
  event(e) {
    const S = this.s; if (e.type === 'pop') { S.h.v += 2.6; S.bend.v -= 2.2; S.handL.v.y += 2.6; S.handR.v.y += 1.5; }
    else if (e.type === 'land') { const k = Math.min(7, e.impact); S.h.v -= 0.62 * k; S.bend.v += 0.42 * k; S.handL.v.y -= 0.5 * k; S.handR.v.y -= 0.7 * k; }
    else if (e.type === 'grind') { S.h.v -= 1.2; S.handL.v.y += 0.8; }
    else if (e.type === 'revert') { S.h.v += 0.7; S.handL.v.y += 0.9; } else if (e.type === 'grindEnd' && e.hop) { S.h.v += 1.2; S.handL.v.y += 1.6; S.handR.v.y += 0.8; } else if (e.type === 'grindEnd' && e.roll) { S.bend.v += 1.4; S.handL.v.y += 1.8; } else if (e.type === 'bump') { S.bend.v += 2; S.handL.v.z += 1; }
  }

  /** Solves joints from the skater. All directions in world space. */
  pose(dt, sk, inp) {
    const J = this.J, S = this.s, u = sk.u, f = sk.f, F = sk.feel, gnd = sk.state === 'ground', chest0 = a1.copy(sk.x).negate().clone(), st = sk.state, air = st === 'air', gr = st === 'grind', vel = sk.vel, sp = vel.length();
    const fak = vel.dot(f) < -0.4, b = sk.board; this.T += dt;
    // height of the hips above the deck
    let h = 0.765 - 0.02 * Math.min(1, sp / 6) + (sp < 0.4 && st === 'ground' ? 0.045 : 0), bend = 0.32, yaw = 0.42;
    const push = st === 'ground' && sk.pushT >= 0 ? sk.pushT : -1, in1 = this.step1 = push >= 0 ? Math.min(1, (this.step1 || 0) + dt * 9) : 0, pw = push >= 0 ? Math.min(in1, ss(0, 0.2, push)) * (1 - ss(0.72, 1, push)) : 0; // from a standstill the cycle starts with the foot already down: step there, do not appear there
    h = lerp(h, 0.71, pw); bend = lerp(bend, 0.62, pw); yaw = lerp(yaw, sk.pushSign < 0 ? -1.15 : 1.2, pw);
    if (!pw && fak) yaw = -0.42;
    // legs carry the load: deep in a transition, long over the top of a pump. A slide sits him down over the wheels.
    const load = clamp(Math.max(sk.compress, gnd ? (F.g - 1) * 0.36 : -0.2), -0.35, 1.05), ride = gnd ? ss(0.03, 0.3, 1 - u.y) * clamp(vel.y / 5, -1, 1) : 0, sl = Math.sign(F.slip) * ss(0.2, 0.9, Math.abs(F.slip)), asl = Math.abs(sl);
    h -= 0.27 * sk.crouchAmt + 0.21 * load - 0.07 * ride; bend += 0.5 * sk.crouchAmt + 0.36 * Math.max(0, load) - 0.10 * ride; h -= 0.02 * clamp((sp - 6) / 6, 0, 1); bend += 0.10 * clamp((sp - 5) / 7, 0, 1);
    if (air) { const land = sk.pred ? sk.pred.t : 1, tuck = ss(0.02, 0.2, sk.airT) * ss(0.05, 0.32, land); h = lerp(0.84, 0.56, tuck); bend = lerp(0.28, 0.58, tuck); yaw += clamp(sk.spin * 0.13, -0.6, 0.6); }
    const wb = gr ? Math.sign(sk.bal) * clamp(sk.balAmt ?? Math.abs(sk.bal) / 0.58, 0, 1) : 0, wob = wb * wb; // how close he is to losing the rail
    if (gr) { h = 0.66 - 0.10 * wob; bend = 0.42 + 0.22 * wob + 0.16 * wob * Math.sin(this.T * 14); } if (sk.manual) { h = 0.70; bend = 0.36; yaw = 0.2; }
    if (asl) { h = lerp(h, 0.60, asl); bend = lerp(bend, 0.58, asl); const tw = F.twist, a = Math.abs(tw), y0 = (vel.dot(f) < 0) !== (a > Math.PI / 2) ? -0.36 : 0.42; yaw = lerp(yaw, lerp(y0 - clamp(tw, -1.57, 1.57) * 0.6, -y0, ss(1.4, 3, a)), asl); } // shoulders stay with the line of travel; a revert unwinds into fakie
    if (sk.sketch > 0.1) { h -= 0.12 * sk.sketch; bend += 0.3 * sk.sketch * Math.sin(this.T * 17); }
    h = clamp(S.h.to(clamp(h, 0.4, 0.86), dt, air ? 4.2 : 3.4, 0.68), 0.36, 0.87); bend = clamp(S.bend.to(Math.min(bend, 1.02), dt), -0.05, 1.1); yaw = S.yaw.to(yaw, dt);
    // he stands along the push of the ground, whatever it is made of: into a carve, back from a slide, square to the wall of a basin
    const D = a2.copy(vel).addScaledVector(u, -vel.dot(u)); if (D.lengthSq() < 0.2) D.copy(f); D.normalize(); const dir = D.clone();
    const held = Math.max(6, F.u), tx = S.tx.to(gnd ? clamp(Math.atan2(F.x, held) * (0.9 + 0.35 * asl), -0.62, 0.62) : gr ? sk.bal * 0.5 : 0, dt), tf = S.tf.to(gnd ? clamp(Math.atan2(F.f, held) * 0.7, -0.4, 0.4) : 0, dt);
    const bu = u.clone().addScaledVector(sk.x, Math.tan(tx)).addScaledVector(f, Math.tan(tf)).normalize(); bu.lerp(Y, 0.16 * ss(0.45, 0.95, u.y)).normalize();
    // rolling in off a rim the board tips over in a fifth of a second: his weight follows it a moment later
    if (this.first || !this.late) this.late = bu.clone(); this.rim = sk.drop ? Math.min(1, (this.rim || 0) + dt * 12) : (this.rim || 0) * Math.exp(-7 * dt); this.late.lerp(bu, 1 - Math.exp(-13 * dt)).normalize(); if (this.rim > 0.01) bu.lerp(this.late, this.rim).normalize();

    const base = sk.pos, qf = q1.copy(sk.q).clone(); if (!b.free) qf.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -b.pitch));
    // manual: weight moves over the axle that is on the ground
    const shift = sk.manual ? -0.13 * sk.manual : gr ? 0.1 * (sk.grind.wS || 0) : 0;
    J.pel.copy(base).addScaledVector(bu, h + 0.09).addScaledVector(f, shift + 0.01).addScaledVector(chest0, -0.045 - 0.13 * Math.sin(bend) + 0.03);
    if (pw) J.pel.addScaledVector(f, 0.09 * pw * (sk.pushSign || 1)).addScaledVector(chest0, 0.03 * pw);
    const tl0 = gr ? V().crossVectors(Y, dir).normalize() : null; if (gr) J.pel.addScaledVector(tl0, -0.20 * wb * (0.35 + 0.65 * wob)); // hips go one way, shoulders the other
    const face = (a) => chest0.clone().multiplyScalar(Math.cos(a)).addScaledVector(f, Math.sin(a)).normalize();
    const fp = face(yaw * 0.7), fc = face(yaw * 1.15 + (gr ? 0.1 : 0)), Tn = bu.clone().multiplyScalar(Math.cos(bend)).addScaledVector(fc, Math.sin(bend) * 0.85).normalize(); if (gr) Tn.addScaledVector(tl0, 0.56 * wb * (0.3 + 0.7 * wob) + 0.10 * wob * Math.sin(this.T * 17)).normalize();
    look(this.Jq.pel, fp, bu.clone().lerp(Tn, 0.35).normalize()); J.chest.copy(J.pel).addScaledVector(bu, 0.10).addScaledVector(Tn, 0.21); J.neck.copy(J.chest).addScaledVector(Tn, 0.215);
    look(this.Jq.chest, fc.clone().addScaledVector(Tn, -fc.dot(Tn)), Tn);
    const up2 = Tn.clone().lerp(bu, 0.62).normalize();
    J.head.copy(J.neck).addScaledVector(up2, 0.168).addScaledVector(fc, 0.050);
    // eyes go where we are going
    { const L = dir.clone(); if (air && sk.pred) L.lerp(a3.copy(sk.pred.p).sub(J.head).normalize(), 0.55); if (b.free) L.addScaledVector(bu, -0.5); if (sp < 0.5) L.copy(fc); const lx = fc, ls = a4.crossVectors(up2, fc).clone(); let ang = Math.atan2(L.dot(ls), L.dot(lx)); ang = clamp(ang, -1.25, 1.25); ang = S.look.to(ang, dt); const pit = S.pit.to(clamp(L.dot(up2) - 0.25 * wob, -0.55, 0.3) - 0.10, dt); const d = lx.clone().multiplyScalar(Math.cos(ang)).addScaledVector(ls, Math.sin(ang)); d.addScaledVector(up2, -d.dot(up2)).normalize().addScaledVector(up2, pit); look(this.Jq.head, d, up2); }

    // feet
    const left = a5.crossVectors(bu, fp).normalize().clone(); J.hiL.copy(J.pel).addScaledVector(left, 0.095).addScaledVector(bu, -0.03); J.hiR.copy(J.pel).addScaledVector(left, -0.095).addScaledVector(bu, -0.03);
    const deckY = 0.0065, free = b.free ? 1 : 0; this.kick = free ? Math.min(1, this.kick + dt * 9) : Math.max(0, this.kick - dt * 7);
    const air0 = air ? ss(0, 0.05, sk.airT) : 0, kx = (b.dirR || this.kd || 0), pop = air && sk.popped ? 1 - ss(0.05, 0.22, sk.airT) : 0; if (b.dirR) this.kd = b.dirR;
    // local foot spots: x across, y above deck, z along
    const FL = a1.set(0.082 + 0.10 * this.kick * -kx * 0.9, deckY + 0.17 * this.kick, 0.165 + 0.07 * this.kick + 0.05 * sk.crouchAmt * -1).clone(), FR = a1.set(0.075, deckY + 0.006 + 0.15 * this.kick + 0.05 * pop, -0.262 + 0.02 * this.kick).clone();
    if (sk.manual > 0 || gr) FR.z = -0.235; void air0;
    let toeL = 0.42 + 0.2 * sk.crouchAmt, toeR = 0.08, footUpL = 0, footUpR = 0;
    // rolling backwards the other foot leads: shuffle over the bolts, and back onto the tail to load a pop
    if (st === 'ground') { const to = sk.way < 0 && !sk.manual && (push >= 0 || sk.crouchAmt < 0.25) ? 1 : 0; this.sw = (this.sw || 0) + clamp(to - (this.sw || 0), -dt * 5.5, dt * 5.5); } else if (!air) this.sw = 0;
    { const w = ss(0, 1, this.sw || 0), hop = 0.022 * Math.sin(w * Math.PI); FL.z = lerp(FL.z, 0.262, w); FR.z = lerp(FR.z, -0.165, w); FL.y += hop; FR.y += hop; toeL = lerp(toeL, -0.08, w); toeR = lerp(toeR, -0.42, w); }
    if (push >= 0) { // the pushing foot walks a loop beside the board
      const sgn = sk.pushSign || 1, p = push, F = sgn > 0 ? FR : FL, h0 = F.z * sgn; if (sgn > 0) toeL = lerp(toeL, 1.15, pw); else toeR = lerp(toeR, -1.15, pw); const G = -DECK_H + 0.004;
      const z = sgn * (p < 0.26 ? lerp(h0, 0.26, ss(0, 0.26, p)) : p < 0.56 ? lerp(0.26, -0.52, (p - 0.26) / 0.3) : lerp(-0.52, h0, ss(0.56, 0.98, p)));
      const out = ss(0.02, 0.18, p) * (1 - ss(0.72, 0.96, p)), y = p < 0.26 ? lerp(deckY + 0.08 * Math.sin(p / 0.26 * Math.PI), G, ss(0.12, 0.26, p)) : p < 0.56 ? G : lerp(G, deckY, ss(0.6, 0.96, p)) + 0.13 * Math.sin(ss(0.56, 1, p) * Math.PI);
      F.lerp(a2.set(lerp(0.075, -0.17, out), y, z), ss(0, 1, in1)); const up = p > 0.4 && p < 0.75 ? 0.5 * Math.sin((p - 0.4) / 0.35 * Math.PI) : 0; if (sgn > 0) { toeR = lerp(toeR, 1.4, out); footUpR = up; } else { toeL = lerp(toeL, -1.4, out); footUpL = up; }
    }
    const foot = (loc, toe, an, fq, tip) => { const w = loc.clone().applyQuaternion(qf).add(base), up = Y.clone().applyQuaternion(qf), fx = new THREE.Vector3(-1, 0, 0).applyQuaternion(qf), fz = new THREE.Vector3(0, 0, 1).applyQuaternion(qf); const t = fx.multiplyScalar(Math.cos(toe)).addScaledVector(fz, Math.sin(toe)); if (tip) { const ax = a1.crossVectors(up, t).normalize().clone(); t.applyAxisAngle(ax, tip); up.applyAxisAngle(ax, tip); } look(fq, t, up); an.copy(w).addScaledVector(up, 0.095).addScaledVector(t, 0.0); };
    foot(FL, toeL, J.anL, this.Jq.ftL, footUpL - 0.35 * this.kick); foot(FR, toeR, J.anR, this.Jq.ftR, footUpR);
    const kneeOut = sk.crouchAmt * 0.3 + 0.25; ik(J.knL, J.hiL, J.anL, THIGH, SHIN, a1.copy(fp).addScaledVector(left, push >= 0 && sk.pushSign < 0 ? 0 : kneeOut + 0.25).clone()); ik(J.knR, J.hiR, J.anR, THIGH, SHIN, a1.copy(fp).addScaledVector(left, push >= 0 && sk.pushSign > 0 ? 0 : -kneeOut).clone());

    // arms, in the chest frame: x = left, y = up, z = forward
    const cl = a5.crossVectors(Tn, fc).normalize().clone(); J.shL.copy(J.neck).addScaledVector(cl, 0.165).addScaledVector(Tn, -0.055); J.shR.copy(J.neck).addScaledVector(cl, -0.165).addScaledVector(Tn, -0.055);
    const sway = Math.sin(this.T * 1.3) * 0.02, un = clamp(sk.sketch, 0, 1), swing = pw ? Math.sin(push * 6.28) * 0.24 : 0;
    const idle = 1 - Math.min(1, sp / 2), tl = V().set(0.36, -0.20 + sway, 0.14).lerp(a2.set(0.13, -0.50 + sway, 0.12), st === 'ground' ? idle : 0); if (sk.crouchAmt > 0.05) tl.lerp(a2.set(0.38, -0.20, 0.20), sk.crouchAmt); if (air) tl.lerp(a2.set(0.45, 0.16, 0.10), ss(0, 0.18, sk.airT)); if (sk.manual) tl.set(0.47, 0.06 - (sk.manA - 0.24) * 1.6, 0.06); if (asl) tl.lerp(a2.set(0.50, 0.10, 0.10), asl); const side = gr ? Math.sign(cl.dot(tl0)) || 1 : 1, up = wb * side, mill = 0.05 + 0.20 * wob; if (gr) tl.set(0.47 + mill * 0.4 * Math.cos(this.T * 12), 0.08 - 0.42 * up + mill * Math.sin(this.T * 12), 0.10 + mill * Math.cos(this.T * 12)); if (pw) tl.lerp(a2.set(0.24, -0.30, 0.2 - swing), pw); tl.y += un * 0.16 * Math.sin(this.T * 13);
    const tr = V().set(-0.25, -0.44 - sway, 0.04); if (sk.crouchAmt > 0.05) tr.lerp(a2.set(-0.40, -0.17, 0.02), sk.crouchAmt); if (air) tr.lerp(a2.set(-0.44, 0.02, 0.05), ss(0, 0.2, sk.airT)); if (sk.manual) tr.set(-0.46, 0.0 + (sk.manA - 0.24) * 1.6, 0.0); if (asl) tr.lerp(a2.set(-0.46, -0.12, -0.02), asl); if (gr) tr.set(-0.46, 0.02 + 0.40 * up + mill * 0.8 * Math.sin(this.T * 12 + 2.2), 0.02 + mill * Math.cos(this.T * 12 + 2.2)); if (pw) tr.lerp(a2.set(-0.30, -0.40, 0.04 + swing * 0.6), pw); tr.y -= un * 0.10 * Math.sin(this.T * 13 + 1);
    // arms and the case are along for the ride: they lag behind every push and float when the ground lets go
    { const m = -0.012, ax = F.x, ay = air ? -7 : gr ? 0 : clamp(F.u - 9.81, -9, 26), az = F.f, A = V().copy(sk.x).multiplyScalar(ax).addScaledVector(u, ay).addScaledVector(f, az), w = S.hang.to(a2.set(A.dot(cl), A.dot(bu), A.dot(fc)).multiplyScalar(m).clampLength(0, 0.26).clone(), dt); tl.addScaledVector(w, 0.8); tr.addScaledVector(w, 1); }
    S.handL.to(tl.clone(), dt, 2.8, 0.62); S.handR.to(tr.clone(), dt, 2.8, 0.7);
    const W = (loc, o, sh) => o.copy(sh).addScaledVector(cl, loc.x).addScaledVector(bu, loc.y).addScaledVector(fc, loc.z);
    W(S.handL.x, J.haL, J.shL); W(S.handR.x, J.haR, J.shR);
    { const hi = a1.copy(J.haR).sub(base).dot(bu); if (hi < 0.50) J.haR.addScaledVector(bu, 0.50 - hi); const lo = 0.50 - (J.haR.y - base.y); if (lo > 0) J.haR.y += lo * ss(0.6, 0.95, u.y); } // the briefcase must clear the floor
    ik(J.elL, J.shL, J.haL, UARM, FARM, a1.copy(bu).multiplyScalar(-1).addScaledVector(fc, -0.5).addScaledVector(cl, 0.35).clone()); ik(J.elR, J.shR, J.haR, UARM, FARM, a1.copy(bu).multiplyScalar(-1).addScaledVector(fc, -0.5).addScaledVector(cl, -0.35).clone());
    this.fc = fc; this.bu = bu; this.cl = cl; this.wide = sk.sketch > 0.2 || wob > 0.35 || (air && sk.airT > 0.35); this.F = F;
  }

  /** joints come from a ragdoll instead */
  setRagdoll(r) { r.read(this); this.wide = true; }

  draw(sk, bail) {
    const J = this.J, m = this.m, put = (o, p, q, s = 1, sy = s) => o.matrix.compose(p, q, a5.set(s, sy, s)) && (o.matrixWorldNeedsUpdate = true), q = Q();
    this.headG.matrix.compose(J.head, this.Jq.head, a5.set(1.09, 1.09, 1.09)); this.headG.matrixWorldNeedsUpdate = true; this.neckU.value.copy(J.neck).applyMatrix4(m4.copy(this.headG.matrix).invert()).sub(a5.set(0, -0.154, -0.046)).clampLength(0, 0.1);
    { this.blink -= this.dt || 0; if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 3.5; const c = this.blink < 0 ? Math.sin(clamp(-this.blink / 0.13, 0, 1) * Math.PI) : 0; const t = this.T, ex = 0.10 * Math.sin(t * 0.7) * Math.sin(t * 0.23 + 1) + (this.s.look.x || 0) * 0.12; for (const e of this.eyes) { e.rotation.set(this.wide ? 0.16 : 0.03, ex, 0); } for (const l of this.lids) l.rotation.x = lerp(this.wide ? -0.45 : -0.15, 1.35, c); }
    const face = this.fc || a1.set(0, 0, 1).applyQuaternion(this.Jq.chest).clone();
    put(m.collar, J.neck.clone().addScaledVector(a2.set(0, 1, 0).applyQuaternion(this.Jq.chest), 0.010).addScaledVector(a2.set(0, 0, 1).applyQuaternion(this.Jq.chest), 0.013), this.Jq.chest, 1.08); for (const k of ['pel', 'belt', 'buckle']) put(m[k], J.pel, this.Jq.pel);
    for (const s of ['L', 'R']) {
      put(m['fa' + s], J['el' + s], along(q, J['el' + s], J['ha' + s], face), 1, 0.99);
      const sh = along(q, J['an' + s], J['kn' + s], face); put(m['so' + s], a2.copy(J['kn' + s]).sub(J['an' + s]).normalize().multiplyScalar(-0.02).add(J['an' + s]).clone(), sh, 1);
      const fq = this.Jq['ft' + s]; put(m['ft' + s], a2.set(0, -0.095, 0.02).applyQuaternion(fq).add(J['an' + s]).clone(), fq, 1.04);
    }
    const up = this.bu || Y; { const d = a2.copy(J.haL).sub(J.elL).normalize().clone(); const e = d.clone().addScaledVector(up, 0.10).normalize(); look(q, e, up.clone()); put(m.haL, J.haL, q, 1.04); along(q, J.elL, J.haL, up); const w = this.watch; w.matrix.compose(J.haL.clone().addScaledVector(d, -0.035), q, ONE); w.matrixWorldNeedsUpdate = true; }
    // the other hand has a briefcase in it, until it does not
    m.haR.visible = !bail; m.haRo.visible = !!bail; if (bail) { const d = a2.copy(J.haR).sub(J.elR).normalize().clone(); look(q, d, up.clone()); put(m.haRo, J.haR, q, 1.04); }
    else { const d = a2.copy(J.haR).sub(J.elR).normalize().multiplyScalar(0.75).addScaledVector(Y, -0.6).normalize().clone(), X = this.caseF.clone().addScaledVector(d, -d.dot(this.caseF)).normalize(), yy = V().crossVectors(d, X).normalize(); q.setFromRotationMatrix(m4.makeBasis(X, yy, d)); put(m.haR, J.haR, q, 1.04); this.gripP = J.haR.clone().addScaledVector(d, 0.086).addScaledVector(yy, -0.026); }
    if (!bail) { this.board.position.copy(sk.pos); this.board.quaternion.copy(sk.boardQ); this.spinW += sk.vel.dot(sk.f) * (this.dt || 0) / 0.027 * (sk.state === 'ground' ? 1 : 0.8) * (Math.cos(sk.board.yaw) > 0 ? 1 : -1); for (const w of this.board.userData.wheels) w.rotation.x = this.spinW; }
  }

  /** two heavy things on springs: they stay behind when he takes off and arrive after he has landed */
  wobble(dt, pl, pu, pf, force) {
    const W = this.rump ||= [0, 1].map(() => ({ x: V(), v: V(), a: V(), s: 0, sv: 0 })), at = a4, n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    W.forEach((w, i) => {
      at.copy(this.J.pel).addScaledVector(pl, (i ? -1 : 1) * RUMP.at[0]).addScaledVector(pu, RUMP.at[1]).addScaledVector(pf, RUMP.at[2]);
      if (force || !w.on || at.distanceTo(w.a) > 1) { w.on = true; w.a.copy(at); w.x.copy(at); w.v.set(0, 0, 0); w.s = w.sv = 0; }
      const k = RUMP.f[i] * 6.2832, va = a3.copy(at).sub(w.a).divideScalar(Math.max(dt, 1e-4)), from = a2.copy(w.a);
      if (w.v.lengthSq() === 0) w.v.copy(va);
      for (let q = 1; q <= n; q++) { a1.copy(from).lerp(at, q / n).sub(w.x).multiplyScalar(k * k).addScaledVector(a5.copy(va).sub(w.v), 2 * RUMP.z * k); a1.y -= 5; w.v.addScaledVector(a1, h); w.x.addScaledVector(w.v, h); }
      w.a.copy(at); a1.copy(w.x).sub(at); const l = a1.length(); if (l > RUMP.max) { a1.multiplyScalar(RUMP.max * (1 + 0.45 * Math.tanh((l - RUMP.max) / 0.2)) / l); if (l > 0.35) { w.x.copy(at).addScaledVector(a1, 0.35 / a1.length()); w.v.lerp(va, 0.5); } }
      const u = i ? this.wobU.uR.value : this.wobU.uL.value; u.set(a1.dot(pl), a1.dot(pu), a1.dot(pf)); if (u.z > 0) u.z *= 0.6; // no room forward: that is where he is
      const e = this.wobU.uS.value; const sq = clamp(-u.y * 2.6, -0.13, 0.17); if (i) e.y = sq; else e.x = sq; // flat when it lands, long when it is left behind
    });
  }

  /** lays the target rings of a sleeve or a trouser leg along a bent line, rounding the corners */
  lay(t, pts, hint, round = 0.05) {
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1])); const at = (d, o) => { d = clamp(d, -0.05, L.at(-1) + 0.1); let i = 1; while (i < pts.length - 1 && d > L[i]) i++; return o.copy(pts[i]).sub(pts[i - 1]).multiplyScalar((d - L[i - 1]) / (L[i] - L[i - 1] || 1)).add(pts[i - 1]); };
    const P = V(), A = V(), B = V(), d = V(), x = V(), y = V(), full = (t.rows - 1) * t.len, k = Math.min(1, (L.at(-1)) / full); // too long for the bone: it bunches up, like real trousers
    for (let r = 0; r < t.rows; r++) { const s = r * t.len * k; at(s - round, A); at(s + round, B); at(s, P); P.lerp(d.copy(A).add(B).multiplyScalar(0.5), 0.6); d.copy(B).sub(A).normalize(); x.copy(hint).addScaledVector(d, -hint.dot(d)); if (x.lengthSq() < 0.01) x.set(d.y, -d.x, 0.01); x.normalize(); y.crossVectors(d, x); const R = t.rad(r); for (let i = 0; i < t.cols; i++) { const a = -i / t.cols * Math.PI * 2, j = (r * t.cols + i) * 3, cx = Math.cos(a) * R, cy = Math.sin(a) * R; t.t[j] = P.x + x.x * cx + y.x * cy; t.t[j + 1] = P.y + x.y * cx + y.y * cy; t.t[j + 2] = P.z + x.z * cx + y.z * cy; } }
  }

  simulate(dt, vel, ground, bail, force) {
    this.dt = dt; const J = this.J, shirt = this.shirt, Pq = this.Jq.pel, Cq = this.Jq.chest, ax = (q, k) => a1.set(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0).applyQuaternion(q).clone(), pl = ax(Pq, 0), pu = ax(Pq, 1), pf = ax(Pq, 2), clx = ax(Cq, 0), cu = ax(Cq, 1), cf = ax(Cq, 2);
    const { cols, rows, t } = shirt, mid = J.chest.clone().multiplyScalar(2).addScaledVector(J.neck, -0.5).addScaledVector(J.pel, -0.5), c = V(), l = V(), f = V(), line = [];
    const spine = (y, o) => { const s = -y / TORSO; if (s <= 0) return o.copy(J.neck).addScaledVector(cu, y); if (s >= 1) return o.copy(J.pel).addScaledVector(pu, y + TORSO); return o.copy(J.neck).multiplyScalar((1 - s) ** 2).addScaledVector(mid, 2 * s * (1 - s)).addScaledVector(J.pel, s * s); };
    const frame = (y) => { const k = clamp(-y / TORSO, 0, 1); l.copy(clx).lerp(pl, k).normalize(); f.copy(cf).lerp(pf, k).normalize(); };
    for (let r = 0; r < rows; r++) { const [y, rx, rz, zo] = SHIRT[r]; spine(y, c); frame(y); c.addScaledVector(f, zo); line.push([c.clone(), l.clone(), f.clone()]); const tail = 0; for (let i = 0; i < cols; i++) { const a = i / cols * Math.PI * 2, j = (r * cols + i) * 3, X = Math.sin(a) * rx, Z = Math.cos(a) * rz, dy = tail * 0.028 * -Math.cos(a * 2); t[j] = c.x + l.x * X + f.x * Z + pu.x * dy; t[j + 1] = c.y + l.y * X + f.y * Z + pu.y * dy; t[j + 2] = c.z + l.z * X + f.z * Z + pu.z * dy; } }
    this.sleeves.forEach((s, i) => { const S = i ? 'R' : 'L', sg = i ? -1 : 1, sh = J['sh' + S], el = J['el' + S], ha = J['ha' + S]; const d = V().copy(ha).sub(el).normalize(); this.lay(s, [J.neck.clone().addScaledVector(clx, sg * 0.088).addScaledVector(cu, -0.088), sh.clone().addScaledVector(clx, sg * 0.002).addScaledVector(cu, -0.026), el, el.clone().addScaledVector(d, 0.062)], cf, 0.035); });
    this.legs.forEach((s, i) => { const S = i ? 'R' : 'L', hi = J['hi' + S], kn = J['kn' + S], an = J['an' + S], d = V().copy(kn).sub(an).normalize(); this.lay(s, [hi.clone().addScaledVector(pu, 0.03).addScaledVector(pf, -0.012), hi.clone().addScaledVector(pf, -0.008), kn, an.clone().addScaledVector(d, 0.022)], pl, 0.045); });
    const knot = J.neck.clone().addScaledVector(cu, -0.030).addScaledVector(cf, 0.097), kd = cu.clone().multiplyScalar(-1).addScaledVector(cf, 0.42).normalize(); { const q = Q(); along(q, knot, knot.clone().sub(kd), cf); this.m.knot.matrix.compose(knot, q, ONE); this.m.knot.matrixWorldNeedsUpdate = true; } const root = knot.clone().addScaledVector(kd, 0.014);
    if (this.first || force) { shirt.snap(); [...this.sleeves, ...this.legs].forEach(s => s.snap()); this.tie.snap(root, kd); this.pp.copy(J.pel); this.pv.copy(vel); this.first = false; if (this.gripP) { this.bob.copy(this.gripP); this.bob.y -= 0.2; this.bobO.copy(this.bob); } }
    this.wobble(dt, pl, pu, pf, force);
    // the cloth lives in a frame that travels with the hips; wind and inertia come in as forces
    const dx = J.pel.x - this.pp.x, dy = J.pel.y - this.pp.y, dz = J.pel.z - this.pp.z; if (Math.hypot(dx, dy, dz) > 1.5) { this.first = true; return this.simulate(dt, vel, ground, bail, true); }
    for (const s of [shirt, ...this.sleeves, ...this.legs, this.tie]) s.shift(dx, dy, dz); for (const p of [this.bob, this.bobO]) { p.x += dx; p.y += dy; p.z += dz; } this.pp.copy(J.pel);
    const acc = a1.copy(vel).sub(this.pv).divideScalar(Math.max(dt, 1e-3)); acc.clampLength(0, 26); this.acc.lerp(!bail && this.F ? a2.copy(this.F.acc).clampLength(0, 34) : acc, 1 - Math.exp(-40 * dt)); this.pv.copy(vel);
    const n = clamp(Math.round(dt * 120), 1, ROUPA.passos), h = dt / n, T = this.T, gx = Math.sin(T * 1.7) * 0.3 + Math.sin(T * 4.3) * 0.2, gz = Math.cos(T * 1.3) * 0.3 + Math.sin(T * 5.1) * 0.2;
    const air = { x: -vel.x * 0.62 + gx, y: -vel.y * 0.75, z: -vel.z * 0.62 + gz, k: 1.3 }, carry = { x: -this.acc.x, y: -this.acc.y, z: -this.acc.z }, cp = (a, b, r) => [a.x, a.y, a.z, b.x, b.y, b.z, r];
    const legC = (s) => [cp(J['hi' + s], J['kn' + s], 0.071), cp(J['kn' + s], J['an' + s], 0.050)], body = [cp(J.pel, J.chest, 0.105), cp(J.hiL, J.knL, 0.114), cp(J.hiR, J.knR, 0.114), cp(J.hiL, J.hiR, 0.138)], arm = (s) => [cp(J['sh' + s], J['el' + s], 0.045), cp(J['el' + s], J['ha' + s], 0.040)], plane = ground != null ? { nx: 0, ny: 1, nz: 0, d: ground } : null;
    const chest = (p, o) => { // keeps the tie on the outside of the shirt
      let b = 0, bd = 1e9; for (let r = 2; r < line.length; r++) { const d = (p.x - line[r][0].x) * cu.x + (p.y - line[r][0].y) * cu.y + (p.z - line[r][0].z) * cu.z; if (Math.abs(d) < bd) { bd = Math.abs(d); b = r; } } const [C, L, F] = line[b], rx = SHIRT[b][1], rz = SHIRT[b][2], qx = p.x - C.x, qy = p.y - C.y, qz = p.z - C.z, x = qx * L.x + qy * L.y + qz * L.z, z = qx * F.x + qy * F.y + qz * F.z; if (bd > 0.06 || Math.abs(x) >= rx) return; let s = rz * Math.sqrt(1 - (x / rx) ** 2); { const P = shirt.p; let far = 0; for (let r = Math.max(1, b - 2); r < Math.min(rows, b + 3); r++) for (let c = -5; c <= 5; c++) { const j = (r * cols + (c + cols) % cols) * 3, ax = P[j] - p.x, ay = P[j + 1] - p.y, az = P[j + 2] - p.z, f = ax * F.x + ay * F.y + az * F.z; if (ax * ax + ay * ay + az * az - f * f < 0.0013) far = Math.max(far, z + f); } if (far) s = Math.max(s * 0.96, far); } s += 0.011; // the cloth as it hangs right now, not as it was cut
      if (z < s && z > -0.02) { p.addScaledVector(F, s - z); o.lerp(p, 0.10); } };
    for (let i = 0; i < n; i++) {
      for (const k of [shirt, ...this.sleeves, ...this.legs]) { const { o, w } = k; const fx = carry.x * 0.5 * h * h, fy = clamp(carry.y, -9, 26) * 0.4 * h * h, fz = carry.z * 0.5 * h * h; for (let q = 0; q < k.n; q++) if (w[q]) { o[q * 3] -= fx; o[q * 3 + 1] -= fy; o[q * 3 + 2] -= fz; } }
      shirt.step(h, { caps: body, air, plane, iters: 7 }); for (const [k, s] of [[0, 'L'], [1, 'R']]) { this.sleeves[k].step(h, { caps: arm(s), air, plane, iters: 5 }); this.legs[k].step(h, { caps: legC(s), air, plane, iters: 5 }); }
      this.tie.step(h, root, kd, { x: air.x, y: air.y, z: air.z, k: 3.4 }, { x: carry.x * 0.5, y: clamp(carry.y, -9, 26) * 0.5, z: carry.z * 0.5 }, chest);
      if (!bail && this.gripP) { const b = this.bob, o = this.bobO, vx = (b.x - o.x) * 0.988, vy = (b.y - o.y) * 0.988, vz = (b.z - o.z) * 0.988; o.copy(b); b.x += vx + carry.x * 0.55 * h * h; b.y += vy + (carry.y * 0.4 - 9.81) * h * h; b.z += vz + carry.z * 0.55 * h * h; b.sub(this.gripP).setLength(0.2); if (b.y > -0.105) { b.y = -0.105; const q = Math.hypot(b.x, b.z) || 1; b.x *= 0.17 / q; b.z *= 0.17 / q; } b.add(this.gripP); }
    }
    shirt.refine(); this.sleeves.forEach(s => s.refine()); this.legs.forEach(s => s.refine()); this.tie.refine(this.cl || clx);
    if (!bail && this.gripP) { const upC = V().copy(this.gripP).sub(this.bob).normalize(), out = V().copy(this.cl || clx).multiplyScalar(-1); { const k = upC.dot(out); if (k > 0.05) upC.addScaledVector(out, 0.05 - k).normalize(); } const fw = (this.fc || cf).clone(); fw.addScaledVector(upC, -fw.dot(upC)).normalize(); this.caseF.lerp(fw, 1 - Math.exp(-dt * 9)).addScaledVector(upC, -this.caseF.dot(upC)).normalize(); const z = V().crossVectors(this.caseF, upC).normalize(); this.case.quaternion.setFromRotationMatrix(m4.makeBasis(this.caseF, upC, z)); this.case.position.copy(this.gripP); }
    this.case.userData.lid.rotation.x = this.s.open.to(bail ? 1.9 : 0, dt, bail ? 2.2 : 6, bail ? 0.35 : 1);
  }
}
