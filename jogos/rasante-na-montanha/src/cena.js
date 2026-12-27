// A imagem: a montanha, o piloto e a camera do Lowtrace, sem as telas, os companheiros e o replay dele. Os aros sao da Jogarena.
import * as T from 'three';
import { createSky, skies } from './mundo/atmosphere.js';
import { frameCamera } from './mundo/camera.js';
import { createDrift } from './mundo/drift.js';
import { createForest } from './mundo/forest.js';
import { createGeology } from './mundo/geology.js';
import { createGuide } from './mundo/guide.js';
import { createHerd } from './mundo/herd.js';
import { createIllumination } from './mundo/illumination.js';
import { createLandscape } from './mundo/landscape.js';
import { createLens } from './mundo/lens.js';
import { smooth } from './mundo/math.js';
import { RAIO_DO_ARO } from './partida.ts';
import { createPilot } from './mundo/pilot.js';
import { createScenery } from './mundo/scenery.js';
import { fixedCamera } from './mundo/tripod.js';
import { createUndergrowth } from './mundo/undergrowth.js';
import { createWater } from './mundo/water.js';

/** O primeiro e do computador; o celular comeca no segundo. Ao pesar, sai primeiro o detalhe e so depois a nitidez. qualidade: o detalhe do cenario. pixels: teto de pontos desenhados. teto: nitidez maxima em relacao a tela. */
export const NIVEIS = [{ qualidade: 1, pixels: 2100000, teto: 1.5 }, { qualidade: 0, pixels: 1300000, teto: 2 }, { qualidade: 0, pixels: 950000, teto: 1.6 }, { qualidade: 0, pixels: 650000, teto: 1.25 }, { qualidade: 0, pixels: 420000, teto: 1 }, { qualidade: 0, pixels: 240000, teto: .8 }];
const CORES = [[.82, .02, .015], [1, .42, .004], [.01, .16, .9], [.02, .42, .06], [.62, .03, .4]];

/** Um aro para voar por dentro: a faixa colorida entre duas bordas claras. */
function aro() {
  const v = [], c = [], N = 56, faixas = [[-.62, -.38, 1.15], [-.38, .38, .92], [.38, .62, 1.15]];
  for (let i = 0; i < N; i++) for (const [a, b, luz] of faixas) {
    const p = (k, r) => { const g = k * Math.PI * 2 / N; return [Math.cos(g) * (RAIO_DO_ARO + r), Math.sin(g) * (RAIO_DO_ARO + r), 0]; }, l = [p(i, a), p(i, b), p(i + 1, b), p(i, a), p(i + 1, b), p(i + 1, a)], claro = luz > 1 ? 1 : 0;
    for (const q of l) { v.push(...q); c.push(luz, luz, luz, claro); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c.filter((_, i) => i % 4 < 3), 3)); return g;
}

export function criarCena(canvas, gl, leve, balanco, mundo, pronto) {
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: false }), cena = new T.Scene(), camera = new T.PerspectiveCamera(76, 1, .04, 34000), sol = new T.DirectionalLight(), ambiente = new T.HemisphereLight();
  renderer.info.autoReset = false; cena.add(camera, sol, sol.target, ambiente);
  const tripe = fixedCamera(mundo), lente = createLens(renderer), guia = createGuide(cena), ceu = createSky(cena, sol, ambiente), serra = createIllumination(mundo, renderer, pronto?.maps), geologia = createGeology(serra, mundo, pronto?.tiles);
  const vento = createDrift(cena, serra, mundo.trees), mata = createForest(cena, mundo.trees, serra), agua = createWater(cena, serra, geologia, mundo.forms), relva = createUndergrowth(cena, serra, (x, d) => mundo.roadDistance(x, d) > 0 ? 1 : 0), vila = createScenery(cena, mundo, serra, geologia), rebanho = createHerd(cena, mundo, serra);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; sol.castShadow = true;
  Object.assign(sol.shadow.camera, { left: -78, right: 78, top: 78, bottom: -78, near: 1, far: 575 }); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.bias = -.000042; sol.shadow.normalBias = .043;
  const piloto = createPilot({ ridge: serra, suit: 0 }); cena.add(piloto.root);
  const aros = new T.InstancedMesh(aro(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }), 40), o = new T.Object3D(), cor = new T.Color(); aros.frustumCulled = false; aros.count = 0; cena.add(aros);
  let nivel = leve ? 1 : 0, luz = -1, qualidade = -1, terreno, desvio = 0, recorte = null, extra = 1;

  function medir() {
    const q = NIVEIS[nivel], w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), escala = Math.min(Math.sqrt(q.pixels / (w * h)), q.teto, devicePixelRatio || 1) * extra;
    renderer.setSize(Math.round(w * escala), Math.round(h * escala), false); lente.resize(q.qualidade); camera.aspect = w / h; deslocar();
  }
  /** Leva a imagem para o lado do menu, no computador, ou para cima dele, no celular em pe. */
  function deslocar() {
    const w = innerWidth, h = innerHeight, r = recorte;
    if (r) camera.setViewOffset(w, h, w * (.5 - .5 / r.zoom + r.dx), h * (.5 - .5 / r.zoom + r.dy), w / r.zoom, h / r.zoom);
    else if (desvio && w > h) camera.setViewOffset(w, h, -w * .2 * desvio, 0, w, h); else if (desvio) camera.setViewOffset(w, h, 0, h * .38 * desvio, w, h); else camera.clearViewOffset();
  }
  function detalhe() {
    const q = NIVEIS[nivel].qualidade; if (q === qualidade) return; qualidade = q; terreno?.dispose(); terreno = createLandscape(cena, q, geologia, serra.sample);
    if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } sol.shadow.mapSize.setScalar([768, 1280, 2048][q]);
  }
  /** Troca o ceu e a direcao da luz. A montanha e a mesma: e rapido. */
  function iluminar(n) { if (n === luz) return; luz = n; ceu.set(n); serra.set(ceu.direction, n); serra.cast.set(ceu.direction, NIVEIS[nivel].qualidade); }
  function porAros(lista, s, t) {
    let n = 0;
    for (let i = 0; i < lista.length; i++) {
      const q = lista[i], longe = q.d - s.d; if (q.pega || longe < -12 || longe > 620) continue; const b = balanco() ? 1 : 0;
      o.position.set(q.x, q.y, -q.d); o.rotation.set(0, b * .1 * Math.sin(t * 1.3 + i), 0); o.scale.setScalar((1 + Math.max(0, longe - 40) * .006) * smooth(620, 540, longe)); o.updateMatrix(); aros.setMatrixAt(n, o.matrix); aros.setColorAt(n++, cor.setRGB(...CORES[i % CORES.length]));
    }
    aros.count = n; aros.instanceMatrix.needsUpdate = true; if (aros.instanceColor) aros.instanceColor.needsUpdate = true;
  }
  detalhe(); medir();
  return {
    iluminar, medir, renderer, camera, ceus: skies.length,
    /** s: o voo. vista: chase, pole, hero, drone... ver mundo/camera.js. */
    desenhar(s, caminho, lista, t, vista = 'chase', comGuia = true) {
      const q = NIVEIS[nivel].qualidade, b = balanco(), look = { light: luz, quality: q, suit: 0, steady: !b, distortion: b ? .5 : 0, shake: b ? .55 : 0, cameraRoll: b ? .7 : 0, clouds: 1, occlusion: 1 };
      serra.uniforms.squall.value.y = s.t; if (s.brushBank && s.t - s.lastBrush < .15) s = { ...s, bank: s.bank + s.brushBank * smooth(.15, 0, s.t - s.lastBrush) };
      renderer.info.reset(); frameCamera(camera, piloto, s, vista, look, tripe); guia.update(s, caminho, comGuia); porAros(lista, s, t);
      sol.target.position.copy(piloto.root.position); sol.position.copy(sol.target.position).addScaledVector(ceu.direction, 272);
      terreno.update(s.x, s.d); vila.update(s, q, luz, camera.position, camera, canvas.height); rebanho.update(s, q, luz, camera.position); agua.update(s); mata.update(s, q, luz, camera.position, camera); relva.update(s, q, luz); vento.update(s, q, luz, camera);
      lente.render(cena, camera, s, look, ceu.direction, vista);
    },
    recuar(x) { desvio = Number(x); deslocar(); },
    enquadrar(r) { recorte = r; deslocar(); },
    /** O degrau de nitidez e detalhe. Quem decide e criarNitidez, em jogos/comum/nitidez.ts. */
    get nivel() { return nivel; }, set nivel(n) { const outro = NIVEIS[n].qualidade !== NIVEIS[nivel].qualidade; nivel = n; detalhe(); if (outro && luz >= 0) serra.cast.set(ceu.direction, NIVEIS[n].qualidade); medir(); },
    /** So para as fotos: mais pontos por pixel. */
    nitidez(x) { extra = x; medir(); },
  };
}
