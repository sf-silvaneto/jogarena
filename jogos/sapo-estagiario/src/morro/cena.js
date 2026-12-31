// De Gary vs. Gravity, de AIHubMix (MIT, Copyright (c) 2026 UESTC-NAD). Textos em português e ligação com a Jogarena por nós.
// A cena em 3D do original: montanha, céu, sapo, pombos, poeira e o anel da mira.
import * as THREE from 'three';
import { buildMountain, buildProps, buildSky, ready, SUN, HAZE, clamp } from './montanha.js';
import { Sapo } from './sapo.js';
import { BOCA, REACH } from './escalada.js';

// Do mais bonito ao mais leve: pontos de tela por ponto e tamanho da sombra (0: sem sombra).
export const DEGRAUS = [[1.75, 2048], [1.5, 2048], [1.25, 1024], [1, 1024], [.75, 512], [.6, 0]];

export async function criarCena(tela, escalada, calmo) {
  const R = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .92; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), C = new THREE.PerspectiveCamera(38, 1, .5, 1800); scene.fog = new THREE.FogExp2(HAZE, .0034);
  const sky = buildSky(), sol = new THREE.DirectionalLight(0xffe2b8, 4.2); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 90 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .05; scene.add(sol, sol.target);
  await ready(); buildMountain(scene); buildProps(scene);
  const pm = new THREE.PMREMGenerator(R), es = new THREE.Scene(); es.add(sky); scene.environment = pm.fromScene(es, 0, 1, 2000).texture; scene.environmentIntensity = .62; scene.add(sky);
  const sapo = new Sapo(scene);
  const pombo = () => {
    const g = new THREE.Group(), m = c => new THREE.MeshStandardMaterial({ color: c, roughness: .7 }), a = (geo, c, x, y, z, par = g) => { const o = new THREE.Mesh(geo, m(c)); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
    a(new THREE.SphereGeometry(1, 20, 14).scale(.34, .19, .18), 0x767d86, 0, 0, 0); a(new THREE.SphereGeometry(.13, 14, 10), 0x3d5a52, .27, .13, 0); a(new THREE.SphereGeometry(.1, 14, 10), 0x5b626b, .35, .24, 0); a(new THREE.ConeGeometry(.03, .12, 8).rotateZ(-Math.PI / 2), 0x2b2622, .48, .23, 0); a(new THREE.SphereGeometry(.028, 8, 6), 0xff5a14, .39, .27, .085); a(new THREE.BoxGeometry(.3, .02, .18), 0x4b5159, -.42, .02, 0);
    g.asas = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(0, .08, s * .1); g.add(w); a(new THREE.SphereGeometry(1, 14, 8).scale(.2, .018, .34), 0x8b929b, -.03, 0, s * .3, w); w.s = s; return w; });
    scene.add(g); return g;
  };
  const pombos = escalada.passaros.map(pombo);
  const pontos = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(360), 3)), new THREE.PointsMaterial({ color: 0x9a8f7e, size: .16, transparent: true, opacity: .7 })); pontos.frustumCulled = false;
  const anel = new THREE.Mesh(new THREE.RingGeometry(.13, .2, 28), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, fog: false, toneMapped: false })); anel.renderOrder = 9; scene.add(pontos, anel);

  let W = 0, H = 0, escala = 1.75, tempo = 0, tremor = 0, poeira = [];
  const cam = { x: 0, y: 2.5 }, raio = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), tmp = new THREE.Vector3();
  function tamanho() { const w = tela.clientWidth || innerWidth, h = tela.clientHeight || innerHeight; if (w === W && h === H) return; W = w; H = h; R.setPixelRatio(Math.min(devicePixelRatio || 1, escala)); R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix(); }

  return {
    medir(degrau) { const [dpr, sombra] = DEGRAUS[degrau]; escala = dpr; sol.castShadow = !!sombra; if (sombra && sol.shadow.mapSize.x !== sombra) { sol.shadow.mapSize.set(sombra, sombra); sol.shadow.map?.dispose(); sol.shadow.map = null; } W = 0; tamanho(); },
    recomecar() { cam.x = 0; cam.y = 2.5; poeira = []; tremor = 0; },
    tremer(f) { if (!calmo) tremor = Math.max(tremor, f); },
    poeira(x, y, n) { for (let i = 0; i < n; i++) poeira.push({ x, y, z: Math.random(), vx: (Math.random() - .5) * 5, vy: Math.random() * 3, t: 1 }); if (poeira.length > 120) poeira.splice(0, poeira.length - 120); },
    /** O ponto do mundo debaixo do dedo ou do mouse; x e y vão de -1 a 1. */
    noMundo(x, y, saida) { raio.setFromCamera({ x, y }, C); if (raio.ray.intersectPlane(plano, tmp)) { saida.x = tmp.x; saida.y = tmp.y; } },
    atualizar(dt, comMira) {
      tamanho(); tempo += dt; const p = escalada.p, lingua = escalada.lingua, cur = escalada.cur;
      const tan = Math.tan(C.fov * Math.PI / 360), D = Math.max(15.5, 6.2 / (tan * C.aspect)) + clamp(-p.vy - 10, 0, 8) * .25, k = 1 - Math.exp(-(p.vy < -12 ? 12 : 4.5) * dt);
      cam.x += (p.x * .55 - cam.x) * k; cam.y += (p.y + 1.1 - cam.y) * k; tremor *= Math.exp(-6 * dt); const j = () => (Math.random() - .5) * tremor * .5;
      C.position.set(cam.x + j(), cam.y + 1.5 + j(), D); C.lookAt(cam.x, cam.y, 0); C.updateMatrixWorld();
      const sx = Math.round(cam.x), sy = Math.round(cam.y); sol.target.position.set(sx, sy, -2); sol.position.copy(SUN).multiplyScalar(45).add(sol.target.position); sky.position.copy(C.position); sky.material.uniforms.t.value = tempo;
      const l = [cur.x - p.x, cur.y - p.y];
      sapo.update({ x: p.x, y: p.y + .02, rot: p.rot, vx: p.vx, vy: p.vy, ground: p.ground, mood: escalada.humor(), look: l, tip: lingua ? tmp.set(lingua.x, lingua.y, .12).clone() : null, squash: p.squash }, Math.max(dt, .001), tempo);
      escalada.passaros.forEach((b, i) => { const o = pombos[i]; o.position.set(b.x, b.y, 0); o.rotation.y = b.d > 0 ? 0 : Math.PI; for (const w of o.asas) w.rotation.x = w.s * Math.sin(b.t * (b.held > 0 ? 30 : 12)) * .9; });
      const a = pontos.geometry.attributes.position; for (let i = 0; i < 120; i++) { const q = poeira[i]; if (q) { q.t -= dt; q.vy -= 5 * dt; q.x += q.vx * dt; q.y += q.vy * dt; a.setXYZ(i, q.x, q.y, q.z); } else a.setXYZ(i, 0, -99, 0); } a.needsUpdate = true; poeira = poeira.filter(q => q.t > 0);
      const mostrar = comMira && !lingua && p.flat <= 0; anel.visible = mostrar;
      if (mostrar) { const m = escalada.mira(false); anel.position.set(p.x + m.dx * m.d, p.y + BOCA + m.dy * m.d, .7); anel.material.color.set(m.pedra ? 0xffd23c : 0xffffff); anel.material.opacity = m.pedra ? 1 : .35; anel.scale.setScalar(m.pedra ? 1 : .6); }
    },
    desenhar() { R.render(scene, C); },
    /** Um quadrado em volta do sapo, para o cartão do resultado. */
    foto() {
      R.render(scene, C);
      const o = document.createElement('canvas'); o.width = o.height = 560; const p = escalada.p, v = tmp.set(p.x, p.y, 0).project(C), r = Math.min(tela.width / 2, tela.height * .24), x = (v.x * .5 + .5) * tela.width, y = (.5 - v.y * .5) * tela.height;
      o.getContext('2d').drawImage(tela, clamp(x - r, 0, tela.width - 2 * r), clamp(y - r, 0, tela.height - 2 * r), 2 * r, 2 * r, 0, 0, 560, 560); return o;
    },
    /** Pede à placa de vídeo os programas de imagem antes do primeiro quadro. */
    async preparar() { await Promise.race([R.compileAsync(scene, C), new Promise(ok => setTimeout(ok, 4000))]); },
    alcance: REACH,
  };
}
