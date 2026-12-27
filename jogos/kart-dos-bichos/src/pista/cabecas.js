// As cabecas dos oito bichos. O original tinha pessoas de bone, coroa e cogumelo; aqui sao bichos do Brasil, montados com as mesmas pecas simples.
// Cabeca com centro em (0,0,0) e raio .3; +Z e a frente.
import * as THREE from 'three';
const PI = Math.PI, TAU = PI * 2;

export function montarCabeca(b, ch, f) {
  const { sphere, M, MQ, V3, dirYP, faceDir, qFromTo, Y_UP, stdMat, glossMat, MAT, addEye, R } = f;
  const pele = c => stdMat(c, .65, 0, { envMapIntensity: .35, emissive: c, emissiveIntensity: .12 }, 'pelo');
  const cor = pele(ch.skin), clara = pele(ch.clara), escura = pele(ch.escura), preto = glossMat(0x17171c, 'focinho');
  const olhos = (yaw, pitch, scale = 1, ry = R) => { for (const s of [1, -1]) addEye(b, dirYP(s * yaw, pitch), ry, { eye: ch.olho }, { side: s, roll: s * .06, scale }); };
  const mancha = (yaw, pitch, r, m, achata = .3) => { const d = dirYP(yaw, pitch); b.add(sphere(1, 12, 8), m, MQ(d.clone().multiplyScalar(R * .985), faceDir(d), [r, r * .85, r * achata])); };
  const sorriso = (y, z, r = .07) => b.add(new THREE.TorusGeometry(r, .012, 6, 18, PI * .8), MAT.mouth, M([0, y, z], [.3, 0, PI + PI * .1], [1, .6, 1]));
  const orelhas = (x, y, z, s, m, dentro) => { for (const l of [-1, 1]) { b.add(sphere(1, 16, 12), m, M([l * x, y, z], [0, 0, -l * .35], s)); if (dentro) b.add(sphere(1, 12, 10), dentro, M([l * x, y, z + s[2] * .55], [0, 0, -l * .35], [s[0] * .6, s[1] * .62, s[2] * .6])); } };
  b.add(sphere(R, 32, 24), cor); b.add(new THREE.CylinderGeometry(.1, .13, .16, 12), cor, M([0, -.27, 0]));

  switch (ch.id) {
    case 'caramelo':
      b.add(sphere(1, 24, 16), clara, M([0, -.09, .22], [.1, 0, 0], [.15, .115, .17])); b.add(sphere(1, 14, 10), preto, M([0, -.02, .385], [0, 0, 0], [.055, .042, .04])); sorriso(-.11, .355);
      for (const l of [-1, 1]) { b.add(sphere(1, 16, 14), escura, M([l * .3, .08, -.02], [.1, 0, l * .32], [.07, .2, .12])); }
      mancha(0, .75, .1, clara); olhos(.36, .12); break;
    case 'onca':
      b.add(sphere(1, 24, 16), clara, M([-.06, -.1, .22], [0, 0, 0], [.095, .085, .11])); b.add(sphere(1, 24, 16), clara, M([.06, -.1, .22], [0, 0, 0], [.095, .085, .11])); b.add(sphere(1, 14, 10), preto, M([0, -.045, .325], [0, 0, 0], [.045, .032, .03])); sorriso(-.14, .3, .055);
      orelhas(.2, .27, -.02, [.09, .09, .05], cor, preto); olhos(.36, .1);
      for (const [y, p, r] of [[0, .85, .035], [.28, .7, .032], [-.28, .7, .032], [.6, .55, .035], [-.6, .55, .035], [.95, .2, .04], [-.95, .2, .04], [1.05, -.2, .036], [-1.05, -.2, .036], [1.5, .4, .045], [-1.5, .4, .045], [1.6, 0, .045], [-1.6, 0, .045], [2.2, .3, .05], [-2.2, .3, .05], [2.6, -.1, .05], [-2.6, -.1, .05], [3.1, .5, .05], [0, 1.2, .04], [2.1, .8, .045], [-2.1, .8, .045]]) mancha(y, p, r, preto, .2);
      break;
    case 'capivara':
      b.add(sphere(1, 26, 18), cor, M([0, -.07, .2], [.12, 0, 0], [.185, .17, .24])); b.add(sphere(1, 20, 14), escura, M([0, -.04, .395], [0, 0, 0], [.12, .1, .05])); for (const l of [-1, 1]) b.add(sphere(.02, 8, 6), preto, M([l * .05, -.01, .44]));
      sorriso(-.13, .4, .06); orelhas(.2, .26, -.06, [.055, .06, .035], escura); olhos(.52, .28, .8); break;
    case 'tucano': {
      const bico = glossMat(0xff9a1f, 'bico'), g = new THREE.ConeGeometry(.135, .56, 20, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = (p.getY(i) + .28) / .56; p.setZ(i, p.getZ(i) * 1.25 - h * h * .13); } g.computeVertexNormals();
      b.add(sphere(1, 24, 16), pele(0xfff6e0), M([0, -.12, .08], [0, 0, 0], [.24, .2, .235])); b.add(g, bico, M([0, -.02, .5], [PI / 2, 0, 0], [1, 1, 1])); b.add(sphere(1, 14, 10), preto, M([0, -.145, .755], [0, 0, 0], [.045, .06, .07])); b.add(new THREE.TorusGeometry(.125, .02, 8, 22), preto, M([0, -.02, .245], [0, 0, 0], [1, 1.2, 1]));
      for (const l of [-1, 1]) mancha(l * .72, .14, .115, glossMat(0x38a9e8, 'anel'), .25); for (const s of [1, -1]) addEye(b, dirYP(s * .72, .14), R * 1.05, { eye: ch.olho }, { side: s, scale: .8 });
      for (let i = 0; i < 3; i++) b.add(new THREE.ConeGeometry(.035, .13, 8), cor, M([(i - 1) * .06, .3, -.06], [-.7, 0, -(i - 1) * .4])); break; }
    case 'jacare':
      b.add(sphere(1, 26, 16), cor, M([0, -.08, .3], [.05, 0, 0], [.17, .09, .3])); b.add(sphere(1, 26, 16), clara, M([0, -.13, .27], [.05, 0, 0], [.16, .07, .28])); for (const l of [-1, 1]) { b.add(sphere(.035, 10, 8), cor, M([l * .06, -.02, .545])); b.add(sphere(.014, 8, 6), preto, M([l * .06, 0, .57])); for (let i = 0; i < 4; i++) b.add(new THREE.ConeGeometry(.017, .045, 6), MAT.white, M([l * (.155 - i * .012), -.13, .28 + i * .075], [PI, 0, 0])); b.add(sphere(.1, 16, 12), cor, M([l * .14, .22, .1])); }
      for (const l of [1, -1]) { const o = V3(l * .14, .235, .125); b.push(M([o.x, o.y, o.z])); addEye(b, dirYP(l * .25, .1), .1, { eye: ch.olho }, { side: l, scale: .72 }); b.pop(); }
      for (let i = 0; i < 4; i++) { const th = .35 + i * .4, d = V3(0, Math.cos(th), -Math.sin(th)); b.add(new THREE.ConeGeometry(.05, .11, 8), escura, MQ(d.clone().multiplyScalar(R), qFromTo(Y_UP, d))); } break;
    case 'mico': {
      const juba = pele(ch.escura); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, d = V3(Math.cos(a), Math.sin(a), -.18).normalize(); b.add(new THREE.ConeGeometry(.11, .26, 8), i % 2 ? cor : juba, MQ(d.clone().multiplyScalar(R * .98), qFromTo(Y_UP, d))); }
      b.add(sphere(1, 24, 18), clara, M([0, -.03, .09], [0, 0, 0], [.21, .22, .235])); b.add(sphere(1, 16, 12), clara, M([0, -.12, .28], [0, 0, 0], [.09, .07, .06])); for (const l of [-1, 1]) b.add(sphere(.013, 8, 6), preto, M([l * .025, -.085, .34])); sorriso(-.125, .325, .045); olhos(.31, .08, .95, R * 1.03); break; }
    case 'tamandua': {
      const g = new THREE.CylinderGeometry(.045, .15, .5, 18, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = (p.getY(i) + .25) / .5; p.setZ(i, p.getZ(i) + h * h * .09); } g.computeVertexNormals(); b.add(g, cor, M([0, -.08, .42], [PI / 2 + .12, 0, 0])); b.add(sphere(.05, 12, 10), preto, M([0, -.2, .66]));
      for (const l of [-1, 1]) { b.add(sphere(1, 18, 12), preto, M([l * .21, -.14, -.02], [.3, 0, l * .3], [.1, .2, .16])); b.add(sphere(1, 16, 10), pele(0xf4efe4), M([l * .245, -.02, -.02], [.3, 0, l * .5], [.05, .2, .12])); }
      orelhas(.2, .25, -.06, [.05, .065, .035], escura); olhos(.5, .2, .78); break; }
    default: { // arara
      const bico = preto; b.add(sphere(1, 20, 14), pele(0xffd23c), M([0, -.13, .06], [0, 0, 0], [.255, .19, .245])); b.add(sphere(1, 18, 14), bico, M([0, -.02, .32], [.35, 0, 0], [.085, .13, .13])); b.add(new THREE.ConeGeometry(.06, .16, 12), bico, M([0, -.14, .385], [PI - .25, 0, 0])); b.add(sphere(1, 12, 10), bico, M([0, -.15, .29], [0, 0, 0], [.06, .05, .06]));
      for (const l of [-1, 1]) mancha(l * .62, .06, .13, clara, .25); for (const s of [1, -1]) addEye(b, dirYP(s * .6, .1), R * 1.04, { eye: ch.olho }, { side: s, scale: .8 });
      for (let i = 0; i < 4; i++) b.add(new THREE.ConeGeometry(.05, .2, 8), i % 2 ? cor : escura, M([0, .31 - i * .03, .02 - i * .07], [-.5 - i * .35, 0, 0])); }
  }
}

/** Rabos: o que se ve por tras durante a corrida. Pivo no quadril. */
export function montarRabo(b, ch, f) {
  const { sphere, M, V3, stdMat } = f, cor = stdMat(ch.skin, .65), escura = stdMat(ch.escura, .65);
  const tubo = (pts, r0, r1, m) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), g = new THREE.TubeGeometry(c, 16, 1, 10, false), pos = g.attributes.position; for (let i = 0; i <= 16; i++) { const P = c.getPointAt(i / 16), s = r0 + (r1 - r0) * i / 16; for (let j = 0; j <= 10; j++) { const k = i * 11 + j; pos.setXYZ(k, P.x + (pos.getX(k) - P.x) * s, P.y + (pos.getY(k) - P.y) * s, P.z + (pos.getZ(k) - P.z) * s); } } g.computeVertexNormals(); b.add(g, m); const F = c.getPointAt(1); b.add(sphere(r1 * 1.02, 10, 8), m, M([F.x, F.y, F.z])); };
  switch (ch.id) {
    case 'caramelo': tubo([[0, .12, -.22], [.05, .3, -.42], [.02, .52, -.44], [-.06, .62, -.34]], .055, .035, cor); break;
    case 'onca': tubo([[.12, .06, -.2], [.4, .1, -.4], [.55, .32, -.46], [.5, .52, -.42]], .05, .045, cor); b.add(sphere(.06, 12, 10), escura, M([.5, .54, -.42])); break;
    case 'jacare': tubo([[.12, .05, -.2], [.38, .06, -.42], [.6, .2, -.5], [.68, .42, -.48]], .11, .025, cor); break;
    case 'mico': tubo([[.1, .06, -.2], [.36, .12, -.42], [.46, .42, -.48], [.32, .6, -.44], [.24, .46, -.42]], .045, .035, stdMat(ch.escura, .7)); break;
    case 'tamandua': for (let i = 0; i < 5; i++) b.add(sphere(1, 14, 10), i % 2 ? escura : cor, M([.16 + i * .11, .08 + i * i * .035, -.3 - i * .05], [0, 0, .5], [.12, .15 - i * .01, .12])); break;
    case 'tucano': case 'arara': for (const x of [-1, 0, 1]) b.add(sphere(1, 14, 8), x ? cor : stdMat(ch.accent, .6), M([x * .07, .12, -.42], [-.45, x * .25, 0], [.06, .025, .26])); break;
    default: b.add(sphere(.06, 10, 8), cor, M([0, .14, -.26]));
  }
}
