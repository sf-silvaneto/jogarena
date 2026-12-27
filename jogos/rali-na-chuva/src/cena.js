// A imagem: junta a estrada, o interior do carro, o para-brisa e a camera. A nitidez muda em degraus, e quem decide e criarNitidez (jogos/comum/nitidez.ts).
import * as THREE from 'three';
import { clamp, lerp, damp, noise2 } from './estrada/math.js';
import { bakeTiles } from './estrada/textures.js';
import { createWorldKit, buildWorld } from './estrada/world.js';
import { createGlass } from './estrada/glass.js';
import { createCabin } from './estrada/cabin.js';
import { createPipeline } from './estrada/pipeline.js';

// pixels: teto da imagem; ms: suavizacao; ssr e borrao: quantas amostras do reflexo e do borrao; longe, perto, miudo e capim: ate onde vai a mata.
export const NIVEIS = [
  { pixels: 2600000, teto: 1.5, ms: 4, ssr: 3, borrao: 14, longe: 470, perto: 110, miudo: 200, capim: 1 }, { pixels: 1300000, teto: 2, ms: 2, ssr: 2, borrao: 8, longe: 380, perto: 75, miudo: 140, capim: .7 },
  { pixels: 900000, teto: 1.6, ms: 2, ssr: 1, borrao: 6, longe: 320, perto: 55, miudo: 110, capim: .5 }, { pixels: 560000, teto: 1.2, ms: 0, ssr: 1, borrao: 5, longe: 260, perto: 45, miudo: 80, capim: .35 },
  { pixels: 340000, teto: 1, ms: 0, ssr: 1, borrao: 0, longe: 220, perto: 32, miudo: 55, capim: .22 },
];
export const CAMERAS = [{ nome: 'Do lado do piloto', jeito: 'mostra o carro por dentro' }, { nome: 'No volante', jeito: 'a vista de quem dirige' }, { nome: 'Na frente do carro', jeito: 'só a estrada, sem painel' }];

/** leve: celular. balanco: funcao que diz se a tela pode tremer. */
export function criarCena(tela, gl, leve, balanco) {
  const renderer = new THREE.WebGLRenderer({ canvas: tela, context: gl, antialias: false }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setClearColor(0, 1); renderer.setPixelRatio(1);
  const tiles = bakeTiles(renderer), kit = createWorldKit(renderer, tiles), U = kit.U, val = value => ({ value });
  const comum = { tWorld: val(null), uRes: val(new THREE.Vector2(1, 1)), uNoise: val(tiles.noise), uLampI: U.uLamp, uClay: val(0), uTime: U.uTime, uVP: val(new THREE.Matrix4()), uC2W: val(new THREE.Matrix3()), uSky: val(new THREE.Color()), uForest: val(1), uDist: val(0), uCamL: val(new THREE.Vector3()) };
  const vidro = createGlass(comum), cabine = createCabin(renderer, tiles, vidro, comum), lente = createPipeline(renderer, comum, U), fora = new THREE.PerspectiveCamera(42, 1, .35, 2600), dentro = new THREE.PerspectiveCamera(42, 1, .03, 12);
  let nivel = leve ? 1 : 0, extra = 1, desvio = 0, recorte = null, mundo = null, estrada = null, chave = '', qual = 0, relogio = 0, treme = 0, luz = 1, livre = null, ultimo = 0; const lag = { x: 0, y: 0, z: 0, yaw: 0 };
  const olho = new THREE.Vector3(), rot = new THREE.Euler(0, 0, 0, 'YXZ'), giro = new THREE.Quaternion(), onde = new THREE.Vector3(), mCarro = new THREE.Matrix4(), m1 = new THREE.Matrix4(), UM = new THREE.Vector3(1, 1, 1);
  function medir() {
    const q = NIVEIS[nivel], w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), e = Math.min(Math.sqrt(q.pixels / (w * h)), q.teto, devicePixelRatio || 1) * extra, W = Math.max(2, Math.round(w * e)), H = Math.max(2, Math.round(h * e));
    renderer.setSize(W, H, false); lente.resize(W, H, q.ms); lente.ssr.uN.value = q.ssr; lente.mb.uB.value = Math.max(1, q.borrao); fora.aspect = dentro.aspect = w / h;
  }
  /** O olho da pessoa, preso ao carro, com um balanco leve. */
  function mirar(dt, c) {
    const b = balanco() ? 1 : 0; treme = Math.max(0, treme - dt * 2.4); const sp = clamp(c.speed / 40), n = (a, f) => noise2(relogio * f, a), aspero = (.35 + Math.abs(c.bump) * 4) * sp * b, bate = treme * b;
    lag.x = damp(lag.x, clamp(-c.ay * -.0016, -.02, .02) * b, 7, dt); lag.z = damp(lag.z, clamp(-c.ax * .0018, -.02, .02) * b, 7, dt); lag.y = damp(lag.y, -c.heave * .3 * b, 9, dt); lag.yaw = damp(lag.yaw, clamp(c.r * .16, -.11, .11), 3, dt);
    const asp = fora.aspect, jx = n(1, 11) * .0016 * aspero + n(4, 24) * .02 * bate, jy = n(2, 13) * .0022 * aspero + n(5, 27) * .02 * bate, em_pe = asp < 1; let abre;
    if (livre) { olho.set(livre[0], livre[1], livre[2]); rot.set(livre[3], livre[4], 0); abre = livre[5]; }
    else if (qual === 0) { olho.set(.17 + lag.x + jx, 1.225 + lag.y + jy, .60 + lag.z); rot.set(-.098 + jy * .6, .150 + lag.yaw * .22, 0); abre = asp < 1.5 ? Math.min(2 * Math.atan(.735 / asp) * 57.3, em_pe ? 66 : 72) : 44; if (em_pe) { olho.x = -.02; olho.z = .34; rot.y = .05; rot.x = -.13; } }
    else if (qual === 1) { olho.set(-.365 + lag.x + jx, 1.225 + lag.y + jy, .13 + lag.z); rot.set(-.125 + jy, lag.yaw * 1.1, clamp(c.ay * -.003, -.03, .03) * b); abre = em_pe ? 74 : 60; }
    else { olho.set(0, .98 + jy, -1.9); rot.set((em_pe ? -.12 : -.05) + jy, lag.yaw * .3, 0); abre = em_pe ? 74 : 62; }
    onde.set(c.x, c.y + c.heave * b + .02, c.z); giro.setFromEuler(new THREE.Euler(c.pitch, c.psi, -c.roll, 'YXZ')); mCarro.compose(onde, giro, UM);
    dentro.position.copy(olho); dentro.rotation.copy(rot); dentro.fov = fora.fov = abre;
    const w = innerWidth, h = innerHeight, r = recorte; for (const k of [dentro, fora]) {
      if (r) k.setViewOffset(w, h, w * (.5 - .5 / r.zoom + r.dx), h * (.5 - .5 / r.zoom + r.dy), w / r.zoom, h / r.zoom); else if (desvio && w > h) k.setViewOffset(w, h, -w * .16 * desvio, 0, w, h); else if (desvio) k.setViewOffset(w, h, 0, h * .22 * desvio, w, h); else if (k.view?.enabled) k.clearViewOffset();
      k.updateProjectionMatrix();
    }
    dentro.updateMatrixWorld(); m1.multiplyMatrices(mCarro, dentro.matrixWorld); m1.decompose(fora.position, fora.quaternion, fora.scale); fora.updateMatrixWorld();
    U.uCam.value.copy(fora.position); comum.uCamL.value.copy(olho); comum.uC2W.value.setFromMatrix4(mCarro); U.uLampP.value.set(0, .85, -1.9).applyMatrix4(mCarro); U.uLampD.value.set(0, -.045, -1).transformDirection(mCarro);
  }
  medir();
  return {
    renderer, medir, kit, vidro,
    /** Monta o cenario da estrada, se ela mudou. */
    montar(w, k) {
      if (k === chave) return; mundo?.dispose(); chave = k; estrada = w; mundo = buildWorld(kit, w); const D = w.st.dusk;
      U.uSkyT.value.set(...(D ? [.055, .085, .135] : [.46, .55, .62])); U.uSkyH.value.set(...(D ? [.20, .215, .245] : [1.12, 1.17, 1.18])); U.uFogC.value.set(...(D ? [.085, .108, .132] : [.72, .79, .81])); U.uFogD.value = w.st.fog; U.uLamp.value = D ? 1 : 0; U.uSunAz.value = w.at(900).psi * -1 + .3;
      comum.uSky.value.copy(U.uSkyH.value); lente.fin.uE.value = D ? 1.9 : 1.05; lente.rm.uA.value = clamp(w.st.rain, .3, 1.4); vidro.reset(); lente.cut();
    },
    troncos: s => mundo.trunksNear(s),
    grudar() { lag.x = lag.y = lag.z = lag.yaw = treme = 0; lente.cut(); },
    bater(x) { treme = Math.max(treme, clamp(x)); },
    /** Anda o tempo da imagem: gotas, limpador, piloto e luz da mata. */
    olhar(dt, c) {
      relogio += dt; ultimo = dt; U.uTime.value = relogio; U.uMode.value = 0; comum.uClay.value = 0; mirar(dt, c); const D = estrada.st.dusk, F = (estrada.forest(c.s + 12, 1) + estrada.forest(c.s + 12, -1)) / 2;
      luz = damp(luz, lerp(1.12, .72, F) + .10 * noise2(c.s / 9, 3) * F, 4, dt || .016); comum.uForest.value = F; comum.uDist.value = c.s; const q = NIVEIS[nivel]; mundo.update(c.s, { view: q.longe, lod: q.perto, small: q.miudo, grass: q.capim });
      if (qual < 2 || livre) { vidro.update(renderer, dt || .001, c.speed || 0, estrada.st.rain); const olha = -(-estrada.at(c.s + 14 + c.speed * .75).psi + c.psi); cabine.update(dt, c, olha, luz * (D ? .17 : 1), 0, U.uSkyH.value.clone().multiplyScalar(D ? 2.6 : .85)); cabine.setDriver(livre ? !!livre[6] : qual === 0); }
      lente.rm.uVel.value.set(-Math.sin(c.psi) * c.u, c.vy, -Math.cos(c.psi) * c.u); const o = lente.rm.uOff.value, p = fora.position; o.set(((p.x - relogio * 1.2) % 22 + 22) % 22, ((p.y + relogio * 9) % 12 + 12) % 12, ((p.z - relogio * .4) % 22 + 22) % 22); lente.fin.uHit.value = balanco() ? treme : 0;
    },
    desenhar() { lente.render(mundo.scene, fora, cabine, dentro, ultimo || .016, qual < 2 || !!livre, balanco() && NIVEIS[nivel].borrao ? 1 : 0); },
    recuar(x) { desvio = Number(x); }, enquadrar(r) { recorte = r; }, get velLimpador() { return vidro.vel || 0; },
    get camera() { return qual; }, set camera(n) { qual = n; lente.cut(); },
    /** Para as fotos: olho livre dentro do carro [x, y, z, inclina, vira, abertura, piloto]. */
    filmar(v) { livre = v; lente.cut(); },
    get nivel() { return nivel; }, set nivel(n) { nivel = n; medir(); },
    /** So para as fotos: mais pontos por pixel. */
    nitidez(x) { extra = x; medir(); },
  };
}
