// A imagem: a montanha, o praticante e a camera do Rimefall, sem as telas, os juizes e o replay dele. Os baloes sao da Jogarena.
import * as T from 'three';
import { cameraTick, frameCamera } from './mundo/cameras.js';
import { createCrags } from './mundo/crags.js';
import { createLens } from './mundo/lens.js';
import { STEP } from './mundo/physics.js';
import { createRanges, prepareRanges } from './mundo/ranges.js';
import { createRider } from './mundo/rider.js';
import { createSnowfield } from './mundo/snowfield.js';
import { createSpray } from './mundo/snowfx.js';
import { height, sample, smooth } from './mundo/terrain.js';
import { createTracks } from './mundo/tracks.js';
import { createTreeline } from './mundo/treeline.js';
import { createVenue } from './mundo/venue.js';
import { createWeather } from './mundo/weather.js';

/** O primeiro e do computador; o celular comeca no segundo. Ao pesar, sai primeiro o detalhe e so depois a nitidez. fina: neve, mata e sombra com mais detalhe. pixels: teto de pontos desenhados. teto: nitidez maxima em relacao a tela. */
export const NIVEIS = [{ fina: true, pixels: 2100000, teto: 1.5, amostras: 4 }, { fina: false, pixels: 1300000, teto: 2, amostras: 2 }, { fina: false, pixels: 950000, teto: 1.6, amostras: 2 }, { fina: false, pixels: 650000, teto: 1.25, amostras: 0 }, { fina: false, pixels: 420000, teto: 1, amostras: 0 }, { fina: false, pixels: 240000, teto: .8, amostras: 0 }];
const CORES = [[.86, .03, .03], [1, .5, .01], [.02, .3, .85], [.03, .5, .12], [.72, .04, .42]];

/** A sombra das cristas altas, que passa do alcance do mapa de sombra: vem do original. */
function sombraDaCrista(corpo) {
  const luz = { value: 1 }, materiais = new Set();
  corpo.traverse(o => { if (o.isMesh && (o.material.isMeshLambertMaterial || o.material.isMeshPhongMaterial)) materiais.add(o.material); });
  for (const m of materiais) {
    const base = m.onBeforeCompile, chave = m.customProgramCacheKey(); m.customProgramCacheKey = () => chave + '-crista';
    m.onBeforeCompile = shader => {
      base.call(m, shader); shader.uniforms.ridgeLight = luz;
      shader.fragmentShader = 'uniform float ridgeLight;\n' + shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse*=ridgeLight;reflectedLight.directSpecular*=ridgeLight;reflectedLight.indirectDiffuse*=mix(vec3(.88,.97,1.12),vec3(1.),ridgeLight);`);
    };
  }
  return (s, sol, nevando) => { let livre = 1; if (!nevando) for (let k = 1; k < 490 && livre > -.88; k += .66 + k * .024) livre = Math.min(livre, s.y + 1 + k * sol.y - height(s.x + k * sol.x, s.d - k * sol.z)); luz.value = smooth(-.88, .79, livre); };
}

/** Um balao de festa: a bola, o no e o fio preso na neve. */
function balao() {
  const bola = new T.SphereGeometry(.42, 14, 10); bola.scale(1, 1.18, 1); const no = new T.ConeGeometry(.08, .12, 6); no.translate(0, -.54, 0); const fio = new T.CylinderGeometry(.012, .012, 1, 3); fio.translate(0, -1.08, 0);
  const v = [], c = [], n = [];
  for (const [g, t] of [[bola, 1], [no, .7], [fio, .16]]) { const q = g.toNonIndexed(), p = q.attributes.position, m = q.attributes.normal; for (let i = 0; i < p.count; i++) { v.push(p.getX(i), p.getY(i), p.getZ(i)); n.push(m.getX(i), m.getY(i), m.getZ(i)); const claro = t === 1 ? .74 + .34 * Math.max(0, m.getY(i) * .7 - m.getX(i) * .5) : t; c.push(claro, claro, claro); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
}

export async function criarCena(canvas, gl, leve, balanco, total) {
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: false }), cena = new T.Scene(), camera = new T.PerspectiveCamera(65, 1, .09, 35000), sol = new T.DirectionalLight(0xfff5dd, 2.85), ceu = new T.HemisphereLight(0xc4deff, 0xa6b6d0, 1.66), luz = new T.Vector3();
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; cena.background = new T.Color(0x437eb5);
  Object.assign(sol.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 120 }); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.bias = -.0001; sol.shadow.normalBias = .012; sol.castShadow = true; cena.add(ceu, sol, sol.target);
  const preparo = prepareRanges(); await preparo.started;
  const lente = createLens(renderer), rastros = createTracks(), neve = createSnowfield(cena, rastros), vento = createWeather(cena, neve.uniforms), pedras = createCrags(cena, neve.uniforms), pessoa = createRider(cena), prova = createVenue(cena, renderer, neve.uniforms), poeira = createSpray(cena, neve), crista = sombraDaCrista(pessoa.root), mata = createTreeline(cena, neve.uniforms.mountainAir), serra = createRanges(cena, neve.uniforms, await preparo.ready);
  const baloes = new T.InstancedMesh(balao(), new T.MeshBasicMaterial({ vertexColors: true, fog: false }), total), o = new T.Object3D(), cor = new T.Color(); baloes.frustumCulled = false; baloes.count = 0; cena.add(baloes);
  let nivel = leve ? 1 : 0, desvio = 0, recorte = null, extra = 1, tempo = 'day';

  function medir() {
    const q = NIVEIS[nivel], w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), escala = Math.min(Math.sqrt(q.pixels / (w * h)), q.teto, devicePixelRatio || 1) * extra, r = q.fina ? 2048 : 1024;
    renderer.setSize(Math.round(w * escala), Math.round(h * escala), false); camera.aspect = w / h; if (sol.shadow.mapSize.x !== r) { sol.shadow.map?.dispose(); sol.shadow.map = null; sol.shadow.mapSize.setScalar(r); }
  }
  /** Leva a imagem para o lado do menu, no computador, ou para cima dele, no celular em pe. A camera zera isso a cada quadro. */
  function deslocar() {
    const w = innerWidth, h = innerHeight, r = recorte;
    if (r) camera.setViewOffset(w, h, w * (.5 - .5 / r.zoom + r.dx), h * (.5 - .5 / r.zoom + r.dy), w / r.zoom, h / r.zoom);
    else if (desvio && w > h) camera.setViewOffset(w, h, -w * .2 * desvio, 0, w, h); else if (desvio) camera.setViewOffset(w, h, 0, h * .3 * desvio, w, h);
  }
  function porBaloes(lista, s, t) {
    let n = 0; const b = balanco() ? 1 : 0;
    for (let i = 0; i < lista.length; i++) { const q = lista[i], longe = q.d - s.d; if (q.pego || longe < -8 || longe > 230) continue; o.position.set(q.x + b * .07 * Math.sin(t * 1.7 + i), q.y + .2, -q.d); o.rotation.set(0, i, b * .1 * Math.sin(t * 1.9 + i * 2)); o.scale.setScalar((1 + Math.max(0, longe) * .008) * smooth(230, 190, longe)); o.updateMatrix(); baloes.setMatrixAt(n, o.matrix); baloes.setColorAt(n++, cor.setRGB(...CORES[Math.floor(i / 5) % CORES.length])); }
    baloes.count = n; baloes.instanceMatrix.needsUpdate = true; if (baloes.instanceColor) baloes.instanceColor.needsUpdate = true;
  }
  medir();
  return {
    medir, renderer, camera,
    /** Limpa os rastros da descida anterior. */
    limpar(t) { tempo = t; rastros.reset(); poeira.reset(); },
    /** Um passo da fisica na imagem: rastro, neve no ar e o olhar da camera. */
    tique(s) { cameraTick(s, STEP); rastros.mark(s); poeira.tick(s, STEP); },
    desenhar(s, descida, lista, t, vista = 'chase', comGuia = true) {
      const b = balanco(), fina = NIVEIS[nivel].fina ? 'high' : 'low', nevando = tempo === 'storm', cedo = tempo === 'dawn', opts = { quality: fina, amostras: NIVEIS[nivel].amostras, weather: tempo, clock: t, motion: b ? .6 : 0, distortion: b ? .4 : 0, yaw: 0, pitch: 0, orbit: .82, kit: 0, bib: 17, trickCam: false, goggles: false, photo: null };
      if (cedo) luz.set(-.83, .36, -.06); else luz.set(-.8, .56, .285); luz.normalize();
      const modo = frameCamera(camera, s, vista, opts); deslocar(); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      pessoa.update(s, false, sample, opts.kit, opts.bib, undefined, camera); crista(s, luz, nevando);
      sol.color.setHex(cedo ? 0xffc097 : 0xfff5dd); sol.intensity = nevando ? .59 : cedo ? 2.47 : 2.85; ceu.intensity = nevando ? 2.26 : cedo ? 1.5 : 1.72; sol.target.position.set(s.x, s.y, -s.d); sol.position.copy(sol.target.position).addScaledVector(luz, 60);
      neve.update(camera, s, luz, tempo, fina, comGuia ? descida : -1); pedras.update(camera, neve.uniforms.riderPos.value, fina); serra.update(camera, t, tempo, fina); prova.update(s, t, tempo, fina, luz, camera, false); mata.update(s, t, tempo, fina, luz, camera); poeira.update(s, lente, modo, tempo, fina); vento.update(camera, s, opts, modo); porBaloes(lista, s, t);
      lente.render(cena, camera, modo, opts, s);
    },
    recuar(x) { desvio = Number(x); }, enquadrar(r) { recorte = r; },
    /** O degrau de nitidez e detalhe. Quem decide e criarNitidez, em jogos/comum/nitidez.ts. */
    get nivel() { return nivel; }, set nivel(n) { nivel = n; medir(); },
    /** So para as fotos: mais pontos por pixel. */
    nitidez(x) { extra = x; medir(); },
  };
}
