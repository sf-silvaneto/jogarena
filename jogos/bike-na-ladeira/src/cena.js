// A imagem: a cidade, a bicicleta e a camera do Cota Cero, sem as telas, os fantasmas e o replay dele. As estrelas sao da Jogarena.
import * as T from 'three';
import { createBike } from './mundo/bike.js';
import { createLens, pose } from './mundo/camera.js';
import { createCity } from './mundo/city.js';
import { startPaint } from './mundo/city/swatches.js';
import { createCoast } from './mundo/coast.js';
import { debris } from './mundo/debris.js';
import { createEvent } from './mundo/event.js';
import { createGuide } from './mundo/guide.js';
import { setLight } from './mundo/light.js';
import { height, point } from './mundo/route.js';
import { bakeSun, createSun } from './mundo/sun.js';

/** O primeiro e do computador; o celular comeca no segundo. Ao pesar, sai primeiro o detalhe e so depois a nitidez. pixels: teto de pontos desenhados. teto: nitidez maxima em relacao a tela. */
export const NIVEIS = [{ nome: 'balanced', pixels: 2100000, teto: 1.5, amostras: 2 }, { nome: 'low', pixels: 1300000, teto: 2, amostras: 2 }, { nome: 'low', pixels: 950000, teto: 1.6, amostras: 2 }, { nome: 'low', pixels: 650000, teto: 1.25, amostras: 0 }, { nome: 'low', pixels: 420000, teto: 1, amostras: 0 }, { nome: 'low', pixels: 240000, teto: .8, amostras: 0 }];

function estrela() {
  const f = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .15 : .33, a = i * Math.PI / 5; f[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const g = new T.ExtrudeGeometry(f, { depth: .07, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }); g.translate(0, 0, -.035); return g;
}
/** Solta tudo o que uma ladeira ocupa na placa de video, antes de montar a outra. */
function esvaziar(cena) {
  const l = new Set(), por = x => x?.dispose && l.add(x);
  const material = m => { if (!m || l.has(m)) return; if (Array.isArray(m)) { m.forEach(material); return; } por(m); for (const v of Object.values(m)) if (v?.isTexture) por(v); for (const { value } of Object.values(m.uniforms ?? {})) if (value?.isTexture) por(value); };
  cena.traverse(o => { por(o.geometry); if (o.isInstancedMesh) por(o); material(o.material); material(o.customDepthMaterial); por(o.shadow?.map); });
  for (const x of l) x.dispose(); cena.clear();
}

/** A cidade parada so precisa estar na placa de video. Depois de enviada, a copia na memoria sai: em celular simples, ela sozinha fecharia a pagina. */
function soltarCopias(cena) {
  const vistos = new Set();
  cena.traverse(o => {
    const g = o.geometry; if (!g || o.isInstancedMesh || o.isPoints || vistos.has(g) || (g.attributes.position?.count ?? 0) < 3000) return; vistos.add(g);
    if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox();
    for (const a of [...Object.values(g.attributes), g.index]) if (a?.isBufferAttribute && a.version === 0) a.onUpload(function () { this.array = new this.array.constructor(0); });
  });
}

export async function criarCena(canvas, gl, leve, balanco) {
  const renderer = new T.WebGLRenderer({ canvas, context: gl }); renderer.info.autoReset = false; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const lente = createLens(renderer), camera = new T.PerspectiveCamera(90, 1, .063, 8000), matriz = new T.Matrix4(), giro = new T.Matrix4();
  let nivel = leve ? 1 : 0, luz = 'day', linha = -1, cena, sol, luzes, cidade, costa, festa, bike, poeira, guia, estrelas, quente = false, desvio = 0, recorte = null, extra = 1;
  await startPaint();

  function medir() {
    const q = NIVEIS[nivel], w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), escala = Math.min(Math.sqrt(q.pixels / (w * h)), q.teto, devicePixelRatio || 1) * extra;
    renderer.setSize(Math.round(w * escala), Math.round(h * escala), false); lente.resize(canvas.width, canvas.height, q.amostras); camera.aspect = w / h; deslocar();
  }
  /** Leva a imagem para o lado do menu, no computador, ou para cima dele, no celular em pe. */
  function deslocar() {
    const w = innerWidth, h = innerHeight, r = recorte;
    if (r) camera.setViewOffset(w, h, w * (.5 - .5 / r.zoom + r.dx), h * (.5 - .5 / r.zoom + r.dy), w / r.zoom, h / r.zoom);
    else if (desvio && w > h) camera.setViewOffset(w, h, -w * .2 * desvio, 0, w, h); else if (desvio) camera.setViewOffset(w, h, 0, h * .24 * desvio, w, h); else camera.clearViewOffset();
  }
  /** Monta uma ladeira. Demora de um a alguns segundos: mostre a tela de carregamento antes. */
  function carregar(line, novaLuz) {
    const outra = line !== linha;
    if (outra) {
      if (cena) { luzes.dispose(); esvaziar(cena); renderer.renderLists.dispose(); } quente = false;
      cena = new T.Scene(); cena.background = new T.Color(); cena.fog = new T.FogExp2(0xadc6e8, .00024);
    }
    if (outra || novaLuz !== luz) {
      luz = novaLuz; setLight(luz); cena.background.set(luz === 'dusk' ? 0xff9466 : 0x5b9cee); if (luz === 'dusk') cena.fog.color.setRGB(.54, .268, .195); else cena.fog.color.set(0xadc6e8);
      if (!outra) { sol.refresh(); luzes.detail(NIVEIS[nivel].nome); }
    }
    if (!outra) return;
    linha = line; sol = createSun(cena); cidade = createCity(cena, line); festa = createEvent(cena, line, cidade.stands); bike = createBike();
    soltarCopias(cena);
    luzes = bakeSun(renderer, cena, NIVEIS[nivel].nome, bike.root, line, festa.shade, cidade.lamps); costa = createCoast(cena, line); cena.add(bike.root); poeira = debris(cena); guia = createGuide(cena, line); bike.kit(0);
    estrelas = new T.InstancedMesh(estrela(), [new T.MeshBasicMaterial({ color: new T.Color(1.9, .92, .04) }), new T.MeshBasicMaterial({ color: new T.Color(.95, .36, .01) })], 100); estrelas.frustumCulled = false; estrelas.castShadow = false; cena.add(estrelas);
    sol.detail(NIVEIS[nivel].nome); medir(); if (!quente) { lente.warm(cena, camera); quente = true; }
  }
  /** Poe as estrelas na rua. `t` gira; as pegas somem. */
  function porNaRua(lista, s, t) {
    let n = 0;
    for (const e of lista) { if (e.pega || e.s < s - 4 || e.s > s + 75) continue; const p = point(linha, e.s, e.x), y = height(linha, e.s, e.x) + .95 + (balanco() ? .06 * Math.sin(t * 3 + e.s) : 0); matriz.makeTranslation(p.x, y, p.z).multiply(giro.makeRotationY(balanco() ? t * 2.4 + e.s * .3 : -p.angle)); estrelas.setMatrixAt(n++, matriz); }
    estrelas.count = n; estrelas.instanceMatrix.needsUpdate = true;
  }
  return {
    carregar, medir, renderer, camera,
    /** b: a bicicleta. vista: chase ou helmet. */
    desenhar(b, lista, t, dt, vista = 'chase', comGuia = true) {
      const q = NIVEIS[nivel].nome, entorta = pose(camera, bike, b, vista, balanco() ? .6 : 0, balanco());
      poeira(b, bike, vista); guia(b, comGuia, false); cidade.update(b, dt, camera, q); costa.update(b, dt, camera, q); festa.update(b, dt, camera, q); porNaRua(lista, b.s, t); sol.follow(bike.root);
      renderer.info.reset(); lente.render(cena, camera, b, entorta, vista === 'helmet');
    },
    recuar(x) { desvio = Number(x); deslocar(); },
    enquadrar(r) { recorte = r; deslocar(); },
    /** O degrau de nitidez e sombra. Quem decide e criarNitidez, em jogos/comum/nitidez.ts. */
    get nivel() { return nivel; }, set nivel(n) { const antes = NIVEIS[nivel].nome, novo = NIVEIS[n].nome; nivel = n; if (novo !== antes && cena) { sol.detail(novo); luzes.detail(novo); } if (cena) medir(); },
    /** So para as fotos: mais pontos por pixel. */
    nitidez(x) { extra = x; medir(); },
  };
}
