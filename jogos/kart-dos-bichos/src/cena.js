// A imagem: luz, percurso, efeitos e camera. A nitidez muda em degraus, e quem decide e criarNitidez (jogos/comum/nitidez.ts).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ChaseCamera } from './pista/camera.js';
import { Effects } from './pista/effects.js';
import { createTrack } from './pista/track.js';
import { TRACADOS } from './pista/tracados.js';

export const NIVEIS = [{ brilho: true, pixels: 2100000, teto: 1.5, amostras: 4, sombra: 2048 }, { brilho: false, pixels: 1300000, teto: 2, amostras: 2, sombra: 1024 }, { brilho: false, pixels: 950000, teto: 1.6, amostras: 2, sombra: 1024 }, { brilho: false, pixels: 650000, teto: 1.25, amostras: 0, sombra: 1024 }, { brilho: false, pixels: 420000, teto: 1, amostras: 0, sombra: 0 }];

/** leve: celular. balanco: funcao que diz se a tela pode tremer e girar. */
export function criarCena(tela, gl, leve, balanco) {
  const renderer = new THREE.WebGLRenderer({ canvas: tela, context: gl, antialias: leve }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setPixelRatio(1);
  const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .1, 3000), alvo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), lente = leve ? null : new EffectComposer(renderer, alvo);
  let brilho = null; if (lente) { lente.addPass(new RenderPass(cena, camera)); brilho = new UnrealBloomPass(new THREE.Vector2(4, 4), .26, .45, .9); lente.addPass(brilho); lente.addPass(new OutputPass()); }
  let nivel = leve ? 1 : 0, extra = 1, desvio = 0, recorte = null, pista = null, qual = '', efeitos = null, perseguir = new ChaseCamera(camera), giro = 0;
  function medir() {
    const q = NIVEIS[nivel], w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), e = Math.min(Math.sqrt(q.pixels / (w * h)), q.teto, devicePixelRatio || 1) * extra, W = Math.round(w * e), H = Math.round(h * e);
    renderer.setSize(W, H, false); camera.aspect = w / h; camera.zoom = w < h ? .74 : 1;
    if (lente) { brilho.enabled = q.brilho; for (const t of [lente.renderTarget1, lente.renderTarget2]) if (t.samples !== q.amostras) { t.samples = q.amostras; t.dispose(); } lente.setSize(W, H); }
    sombra(); camera.updateProjectionMatrix();
  }
  function sombra() { const s = pista?.sunLight?.shadow, r = NIVEIS[nivel].sombra; if (!s) return; pista.sunLight.castShadow = r > 0; if (r && s.mapSize.x !== r) { s.map?.dispose(); s.map = null; s.mapSize.setScalar(r); } }
  function deslocar() {
    const w = innerWidth, h = innerHeight, r = recorte;
    if (r) camera.setViewOffset(w, h, w * (.5 - .5 / r.zoom + r.dx), h * (.5 - .5 / r.zoom + r.dy), w / r.zoom, h / r.zoom);
    else if (desvio && w > h) camera.setViewOffset(w, h, -w * .2 * desvio, 0, w, h); else if (desvio) camera.setViewOffset(w, h, 0, h * .29 * desvio, w, h); else if (camera.view?.enabled) camera.clearViewOffset();
  }
  medir();
  return {
    cena, camera, renderer, medir,
    /** Monta o percurso, se ele mudou. */
    percurso(n, ceu) { const k = n + ceu; if (k !== qual) { efeitos?.dispose(); efeitos = null; pista?.dispose(); pista = createTrack(cena, renderer, TRACADOS[n], ceu); qual = k; efeitos = new Effects(cena, camera); sombra(); } return pista; },
    get pista() { return pista; },
    grudar(k) { perseguir.snap(k); },
    /** Efeitos, agua e bandeiras: so aparencia. */
    andar(dt, t, karts) { efeitos.update(dt, karts); pista.update(dt, t); },
    /** vista: 'race', 'countdown', 'finish' ou 'vitrine', que roda devagar em volta do carro. */
    olhar(dt, k, vista, atras) {
      if (vista === 'vitrine') {
        giro += balanco() ? dt * .22 : 0; const a = k.heading + Math.PI * .22 + Math.sin(giro) * .55, r = innerWidth < innerHeight ? 6.2 : 6.6, p = k.position; camera.position.set(p.x + Math.sin(a) * r, p.y + 2.1, p.z + Math.cos(a) * r); camera.up.set(0, 1, 0); camera.lookAt(p.x, p.y + 1, p.z); camera.fov = 48;
      } else { if (!balanco()) { perseguir.shake = 0; perseguir.maxFov = 66; } else perseguir.maxFov = 84; perseguir.update(dt, k, { mode: vista, lookBack: atras }); }
      pista.setShadowFocus(k.position);
    },
    /** Para as fotos: de fora do carro, no angulo `a` (0 = de frente), a `r` metros e `alt` de altura, olhando para `mira`. */
    filmar(k, a, r, alt = 1.6, mira = 1, abre = 48) { const p = k.position, g = k.heading + a; camera.position.set(p.x + Math.sin(g) * r, p.y + alt, p.z + Math.cos(g) * r); camera.up.set(0, 1, 0); camera.lookAt(p.x, p.y + mira, p.z); camera.fov = abre; },
    desenhar() { deslocar(); camera.updateProjectionMatrix(); if (lente) lente.render(); else renderer.render(cena, camera); },
    recuar(x) { desvio = Number(x); }, enquadrar(r) { recorte = r; },
    get nivel() { return nivel; }, set nivel(n) { nivel = n; medir(); },
    /** So para as fotos: mais pontos por pixel. */
    nitidez(x) { extra = x; medir(); },
  };
}
