// A serra: terreno, estrada de terra, pontes, represa, mata, casas e ceu. Tudo gerado em codigo.
import '../../comum/normal-plana.ts';
import * as T from 'three';
import { bridges, clamp, frame, gravelFade, ground, length, moisture, nearby, rails, retainingWalls, river, roadProfile, shore, smooth, surface, vergeFade, water, width, wrap } from './nucleo/map.ts';
import { trafficLine } from './nucleo/ruts.ts';
import { caixa, juntar, pintar, sombrear, sorteador, tela, torrao } from './formas.ts';
import { REGRAS } from '../../cadastro.ts';

const cor = (h: number) => new T.Color(h);
const GRAMA = cor(0x7f9a35), GRAMA_ESCURA = cor(0x4d7a2e), SECO = cor(0xc3a34a), TERRA = cor(0xa9502b), BARRO = cor(0x7c3820), PO = cor(0xcf7a48), ASFALTO = cor(0x55525a), CIMENTO = cor(0xa49c91), AREIA = cor(0xd8b98a), PEDRA = cor(0x93705a);
export const HORIZONTE = cor(0xf6cfa2);
export const SOL = new T.Vector3(-.55, .5, .42).normalize();

const mistura = (a: T.Color, b: T.Color, t: number) => a.clone().lerp(b, clamp(t, 0, 1));
const mancha = (x: number, z: number) => .5 + .27 * Math.sin(x * .021 + 1.7 * Math.sin(z * .013)) + .23 * Math.cos(z * .031 - x * .017);

/** Malha em grade ou em faixa. Recebe a posicao e a cor de cada ponto. */
function malha(n: number, m: number, ponto: (i: number, j: number) => [x: number, y: number, z: number, c: T.Color, u?: number, v?: number]) {
  const p = new Float32Array(n * m * 3), c = new Float32Array(n * m * 3), uv = new Float32Array(n * m * 2), idx: number[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const k = i * m + j, [x, y, z, q, u = 0, v = 0] = ponto(i, j);
    p.set([x, y, z], k * 3); c.set([q.r, q.g, q.b], k * 3); uv.set([u, v], k * 2);
    if (i < n - 1 && j < m - 1) idx.push(k, k + 1, k + m, k + 1, k + m + 1, k + m);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export interface Mundo { terrenos: T.Mesh[]; cena: T.Scene; sol: T.DirectionalLight; chao(x: number, z: number): number; atualizar(olho: T.Vector3, t: number, alcance: number): void }

/** vento: 0 para quem pediu menos movimento. */
export function criarMundo(vento = 1): Mundo {
  const cena = new T.Scene();
  cena.fog = new T.Fog(HORIZONTE, 170, 1350);
  const luz = new T.HemisphereLight(0xdfe8ff, 0xc48a5c, 2.1), sol = new T.DirectionalLight(0xffdca6, 3);
  sol.position.copy(SOL).multiplyScalar(100); cena.add(luz, sol, sol.target);

  const grao = tela(256, 256, c => {
    const r = sorteador(5); c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256);
    // Manchas largas e claras por baixo, repetidas nas bordas para a emenda nao aparecer; o cascalho miudo vem por cima.
    for (let i = 0; i < 46; i++) { const k = r() < .5 ? 205 : 255, q = 18 + r() * 34, x = r() * 256, y = r() * 256; for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) { const g = c.createRadialGradient(x + a, y + b, 0, x + a, y + b, q); g.addColorStop(0, `rgba(${k},${k},${k},.42)`); g.addColorStop(1, `rgba(${k},${k},${k},0)`); c.fillStyle = g; c.fillRect(x + a - q, y + b - q, q * 2, q * 2); } }
    for (let i = 0; i < 5200; i++) { const k = 165 + r() * 90 | 0; c.fillStyle = `rgba(${k},${k},${k},${.16 + r() * .34})`; const q = .7 + r() * r() * 3; c.fillRect(r() * 256, r() * 256, q, q); }
  });
  grao.wrapS = grao.wrapT = T.RepeatWrapping; grao.anisotropy = 8;
  const fosco = new T.MeshLambertMaterial({ vertexColors: true }), chapado = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const chao = new T.MeshLambertMaterial({ vertexColors: true, map: grao });
  // O vento balanca copas e capim na propria placa de video, cada pe no seu tempo.
  const brisa = { value: 0 };
  chapado.onBeforeCompile = s => {
    s.uniforms.brisa = brisa;
    s.vertexShader = 'uniform float brisa;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float alto = max(0., position.y), fase = instanceMatrix[3].x * .13 + instanceMatrix[3].z * .17;
        transformed.xz += (.055 * min(alto, 1.) + .014 * alto) * vec2(sin(brisa * 1.7 + fase) + .4 * sin(brisa * 4.3 + fase * 2.), .6 * cos(brisa * 1.3 + fase));
      #endif`);
  };
  const doisLados = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });

  // --- terreno: malha fina perto do circuito e outra larga por baixo, ate o horizonte
  const corDoChao = (x: number, z: number, y: number, d: number, inclina: number) => {
    const c = mistura(mistura(GRAMA_ESCURA, GRAMA, mancha(x, z) * 1.25), SECO, smooth(mancha(z + 90, x), .5, .95) * .75);
    c.lerp(TERRA, smooth(inclina, .55, 1.15) * .85);
    if (d < 13) c.lerp(PO, .6 * (1 - smooth(d, 7, 13)));
    c.lerp(AREIA, .8 * (1 - smooth(y, .3, 2.2)));
    return c;
  };
  const terrenos: T.Mesh[] = [];
  function terreno(x0: number, z0: number, x1: number, z1: number, passo: number, baixar: number, larga = false) {
    const nx = Math.round((x1 - x0) / passo) + 1, nz = Math.round((z1 - z0) / passo) + 1, h = new Float32Array(nx * nz), ds = new Float32Array(nx * nz);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = x0 + i * passo, z = z0 + j * passo, r = nearby(x, z), d = r.d;
      ds[i * nz + j] = d; h[i * nz + j] = ground(x, z, r) - baixar - (larga && x > -80 && x < 1456 && z > -50 && z < 934 ? 60 : 0) - .9 * (1 - smooth(d, 5.5, 8.6)) * vergeFade(r.s);
    }
    // A malha e mais larga que a estrada: entre dois pontos, o morro podia passar por cima dela. Onde encosta, desce.
    for (let volta = 0; volta < 3; volta++) for (let s = 0; s < length; s += 1.5) {
      const { p, right } = frame(s);
      for (let l = -8.4; l <= 8.5; l += 1.2) {
        const a = (p.x + right.x * l - x0) / passo, b = (p.z + right.z * l - z0) / passo, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) continue;
        const k = i * nz + j, c = u + v <= 1 ? k : k + nz + 1, y = u + v <= 1 ? h[k] + (h[k + nz] - h[k]) * u + (h[k + 1] - h[k]) * v : h[c] + (h[k + 1] - h[c]) * (1 - u) + (h[k + nz] - h[c]) * (1 - v), sobra = y - (p.y + roadProfile(wrap(s), l) - .05);
        if (sobra > 0) for (const q of [c, k + 1, k + nz]) h[q] -= sobra;
      }
    }
    const parte = 32;
    for (let a = 0; a < nx - 1; a += parte) for (let b = 0; b < nz - 1; b += parte) {
      const n = Math.min(parte, nx - 1 - a) + 1, m = Math.min(parte, nz - 1 - b) + 1;
      const o = new T.Mesh(malha(n, m, (i, j) => {
        const I = a + i, J = b + j, k = I * nz + J, x = x0 + I * passo, z = z0 + J * passo, y = h[k];
        const dx = (h[Math.min(nx - 1, I + 1) * nz + J] - h[Math.max(0, I - 1) * nz + J]) / (2 * passo), dz = (h[I * nz + Math.min(nz - 1, J + 1)] - h[I * nz + Math.max(0, J - 1)]) / (2 * passo);
        return [x, y, z, corDoChao(x, z, y, ds[k], Math.hypot(dx, dz)), x / 9, z / 9];
      }), chao);
      o.receiveShadow = true; cena.add(o); terrenos.push(o);
    }
  }
  terreno(-140, -110, 1516, 994, 6, 0);
  terreno(-1400, -1500, 2800, 980, 60, 7, true); // embaixo da malha fina ela desce mais: em vale apertado, passava por cima da estrada

  // --- estrada, em trechos para a camera pular o que nao ve
  const colunas = [-10.5, -8.4, -7, -5.9, -4.6, -3.3, -2.1, -1, 0, 1, 2.1, 3.3, 4.6, 5.9, 7, 8.4, 10.5], linhas = Math.round(length / 2), passo = length / linhas, TR = 48;
  for (let a = 0; a < linhas; a += TR) {
    const n = Math.min(TR, linhas - a) + 1;
    const o = new T.Mesh(malha(n, colunas.length, (i, j) => {
      const s = (a + i) * passo, { p, right } = frame(s), beira = vergeFade(wrap(s)), l = beira < .5 ? clamp(colunas[j], -6.2, 6.2) : colunas[j], d = Math.abs(l);
      const x = p.x + right.x * l, z = p.z + right.z * l, trilha = trafficLine(s), terra = gravelFade(wrap(s)), umido = moisture(x, z);
      const y = d > 7.5 && beira >= .5 ? (d > 9 ? ground(x, z) - .35 : p.y - .17) : p.y + roadProfile(wrap(s), l);
      const sulco = 1 - smooth(Math.abs(Math.abs(l - trilha.line) - .97), .1, 1.1);
      const c = mistura(mistura(TERRA, PO, .25 + .5 * trilha.dust - .35 * sulco), BARRO, smooth(umido, .35, .95) * .75 + sulco * .12);
      c.lerp(PO, .45 * smooth(d, 4, 7));
      const duro = mistura(surface(s) === 'Concrete' ? CIMENTO : ASFALTO, PO, .15 + .5 * smooth(d, 4.4, 6.4));
      return [x, y, z, duro.lerp(c, terra), l / 4.5, s / 4.5];
    }), chao);
    o.receiveShadow = true; cena.add(o);
  }
  // Faixa do meio do asfalto, pintada por cima e de borda firme.
  const riscos: T.BufferGeometry[] = [], seca = (s: number) => surface(wrap(s)) === 'Asphalt' && gravelFade(wrap(s)) < .05;
  for (let s = 6; s < length - 6; s += 13) if (seca(s) && seca(s + 5)) riscos.push(malha(6, 2, (i, j) => { const q = wrap(s + i), { p, right } = frame(q), l = j ? .1 : -.1; return [p.x + right.x * l, p.y + roadProfile(q, l) + .02, p.z + right.z * l, cor(0xf4cf63)]; }));
  if (riscos.length) { const o = new T.Mesh(juntar(riscos), new T.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); o.receiveShadow = true; cena.add(o); }
  // Linha de largada quadriculada, colada na pista.
  const faixa = tela(256, 32, c => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#1d1420' : '#fff'; c.fillRect(i * 16, j * 16, 16, 16); } });
  const giz = new T.MeshLambertMaterial({ map: faixa, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  cena.add(new T.Mesh(malha(3, 2, (i, j) => { const { p, right } = frame(i * 1.2 - 1.2), l = j ? 6.2 : -6.2; return [p.x + right.x * l, p.y + .035, p.z + right.z * l, cor(0xffffff), j, i / 2]; }), giz));

  // --- fitas ao longo da pista: guard-rail, muro, ponte
  type Lugar = { s: number; lado: number; y: number };
  const fita = (s0: number, corre: number, lado: (s: number) => number, alturas: (s: number) => [number, number], c: T.Color, m: T.Material, grosso = 0) => {
    const n = Math.max(2, Math.ceil(corre / 3)) + 1;
    const o = new T.Mesh(malha(n, 2, (i, j) => { const s = s0 + corre * i / (n - 1), { p, right } = frame(s), l = lado(s) + grosso * j, h = alturas(s)[j]; return [p.x + right.x * l, p.y + h, p.z + right.z * l, c, s / 3, j]; }), m);
    o.receiveShadow = true; o.castShadow = true; cena.add(o);
  };
  const postes: Lugar[] = [];
  for (const r of rails) {
    fita(r.start, r.run, () => r.side * r.offset, () => [.42, .92], cor(0xe4ddd2), doisLados);
    fita(r.start, r.run, () => r.side * (r.offset + .02), () => [.62, .72], cor(0xc9302f), doisLados);
    for (let s = 0; s <= r.run; s += 4) postes.push({ s: r.start + s, lado: r.side * (r.offset + .18), y: 0 });
  }
  for (const w of retainingWalls) {
    const alto = (s: number) => { const { offset, p } = frame(s), q = offset(w.side * 13); return clamp(ground(q.x, q.z) - p.y + .4, .9, w.height); };
    fita(w.start, w.run, () => w.side * 8.1, s => [-.6, alto(s)], PEDRA, doisLados, 0);
    fita(w.start, w.run, () => w.side * 8.1, s => [alto(s), alto(s)], mistura(PEDRA, cor(0xffffff), .3), doisLados, w.side * .8);
  }
  for (const b of bridges) for (const lado of [-1, 1]) {
    fita(b.s - b.half, 2 * b.half, () => lado * 6.25, () => [-1.5, .22], CIMENTO, doisLados);
    fita(b.s - b.half, 2 * b.half, () => lado * 6.05, () => [.22, .22], CIMENTO, doisLados, lado * .3);
    fita(b.s - b.half, 2 * b.half, () => lado * 6.15, () => [.78, 1.02], cor(0xf3efe6), doisLados);
    for (let s = -b.half; s <= b.half; s += 3) postes.push({ s: b.s + s, lado: lado * 6.15, y: .15 });
  }
  const eixo = new T.Object3D(), tinta = new T.Color();
  function instancias(g: T.BufferGeometry, m: T.Material, n: number, por: (i: number) => void, sombra = true) {
    if (!n) return null;
    const o = new T.InstancedMesh(g, m, n);
    for (let i = 0; i < n; i++) { eixo.position.set(0, 0, 0); eixo.rotation.set(0, 0, 0); eixo.scale.setScalar(1); tinta.set(0xffffff); por(i); eixo.updateMatrix(); o.setMatrixAt(i, eixo.matrix); o.setColorAt(i, tinta); }
    o.castShadow = sombra; o.computeBoundingSphere(); cena.add(o); return o;
  }
  const naPista = (s: number, l: number, y = 0) => { const { p, right, dir } = frame(s); eixo.position.set(p.x + right.x * l, p.y + y, p.z + right.z * l); eixo.rotation.y = -Math.atan2(dir.x, -dir.z); };
  instancias(caixa(.16, 1.1, .16, 0, .4, 0, 0xb9b2a8), fosco, postes.length, i => { const q = postes[i]; naPista(q.s, q.lado, q.y); }, false);
  for (const b of bridges) for (let s = -b.half + 14; s < b.half - 8; s += 22) {
    const { p, dir } = frame(b.s + s), fundo = Math.min(ground(p.x + 7, p.z), water(p.z)) - 3, alto = p.y - 1 - fundo;
    if (alto < 4) continue;
    const o = new T.Mesh(caixa(9.5, alto, 2.2, 0, -alto / 2, 0, 0xa49c91), fosco); o.position.set(p.x, p.y - 1, p.z); o.rotation.y = -Math.atan2(dir.x, -dir.z); cena.add(o);
  }

  // --- placas de curva, do lado de fora
  const seta = tela(64, 64, c => { c.fillStyle = '#ffc933'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#241026'; c.lineWidth = 15; c.beginPath(); c.moveTo(20, 8); c.lineTo(44, 32); c.lineTo(20, 56); c.stroke(); });
  const placas: { s: number; lado: number }[] = [];
  for (let s = 0; s < length; s += 11) {
    const a = frame(s - 9), b = frame(s + 9), giro = a.dir.x * b.dir.z - a.dir.z * b.dir.x;
    if (Math.abs(giro) > .42 && !bridges.some(q => Math.abs(q.s - s) < q.half + 6)) placas.push({ s, lado: giro > 0 ? -1 : 1 });
  }
  const chapa = new T.PlaneGeometry(1.7, 1.7); chapa.setAttribute('color', new T.BufferAttribute(new Float32Array(12).fill(1), 3));
  instancias(chapa, new T.MeshLambertMaterial({ map: seta, vertexColors: true, side: T.DoubleSide }), placas.length, i => { const q = placas[i]; naPista(q.s, q.lado * 9.7, 1.75); eixo.rotation.y += q.lado * -.25; eixo.scale.x = -q.lado; }, false);
  instancias(caixa(.14, 2, .14, 0, .6, -.1, 0x6b4a34), fosco, placas.length, i => { const q = placas[i]; naPista(q.s, q.lado * 9.7); }, false);

  // --- portal de largada
  const letreiro = tela(1024, 192, c => {
    c.fillStyle = '#d41f4c'; c.fillRect(0, 0, 1024, 192); c.fillStyle = '#ffc933'; c.fillRect(0, 0, 1024, 14); c.fillRect(0, 178, 1024, 14);
    c.fillStyle = '#fff6e0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 122px Rubik,system-ui,sans-serif'; c.fillText(REGRAS['drift-na-serra'].nome, 512, 100);
  });
  const largada = new T.Group(); { const { p, dir } = frame(3); largada.position.copy(p); largada.rotation.y = -Math.atan2(dir.x, -dir.z); }
  largada.add(new T.Mesh(juntar([caixa(.6, 8.4, .6, -9.4, 3.6, 0, 0x2b0f3a), caixa(.6, 8.4, .6, 9.4, 3.6, 0, 0x2b0f3a), caixa(19.4, .4, .5, 0, 7.8, 0, 0x2b0f3a)]), fosco));
  const pano = new T.Mesh(new T.PlaneGeometry(13, 2.44), new T.MeshBasicMaterial({ map: letreiro })); pano.position.set(0, 6.3, .3); largada.add(pano);
  const verso = pano.clone(); verso.rotation.y = Math.PI; verso.position.z = -.3; largada.add(verso);
  largada.traverse(o => { o.castShadow = true; }); cena.add(largada);

  // --- agua: represa e rio
  const brilho = tela(256, 256, c => { const r = sorteador(9); c.fillStyle = '#d4e2e4'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 420; i++) { c.fillStyle = r() < .45 ? 'rgba(255,255,255,.55)' : 'rgba(120,165,180,.3)'; const y = r() * 256; c.fillRect(r() * 256, y, 8 + r() * 34, 1 + r() * 2); } });
  brilho.wrapS = brilho.wrapT = T.RepeatWrapping;
  const agua = new T.MeshLambertMaterial({ color: 0x3f93a3, map: brilho, emissive: 0x0c3a48 });
  const represa = new T.PlaneGeometry(5200, 1700).rotateX(-Math.PI / 2).translate(700, 0, 1600); { const uv = represa.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 150, uv.getY(i) * 60); }
  cena.add(new T.Mesh(represa, agua));
  const rio = new T.MeshLambertMaterial({ color: 0x4f9a94, map: brilho, emissive: 0x0c3a40, vertexColors: true });
  cena.add(new T.Mesh(malha(180, 2, (i, j) => { const z = -110 + i * 6, l = width(z) + 5; return [river(z) + (j ? -l : l), water(z) - .15, z, cor(0xffffff), j * 3, z / 14]; }), rio));

  // --- plantas e coisas do lugar, em blocos: cada bloco some quando esta longe
  const BL = 150, blocos = new Map<string, { x: number; z: number; itens: Map<string, { x: number; y: number; z: number; r: number; e: number; c: number }[]>; objs: T.Object3D[]; longe: number[] }>();
  const por = (tipo: string, x: number, z: number, r: number, e: number, c = 0xffffff, y = ground(x, z)) => {
    const i = Math.floor(x / BL), j = Math.floor(z / BL), k = `${i},${j}`;
    let b = blocos.get(k); if (!b) blocos.set(k, b = { x: (i + .5) * BL, z: (j + .5) * BL, itens: new Map(), objs: [], longe: [] });
    let l = b.itens.get(tipo); if (!l) b.itens.set(tipo, l = []); l.push({ x, y, z, r, e, c });
  };
  const livre = (x: number, z: number, folga: number) => { const r = nearby(x, z); return r.d > folga && Math.abs(x - river(z)) > width(z) + 5 && shore(x) - z > 7; };
  const ipe = (flor: number) => juntar([pintar(new T.CylinderGeometry(.16, .34, 3.4, 5).translate(0, 1.5, 0), 0x6d5140), torrao(1.9, 0, 4.5, 0, flor, .78), torrao(1.4, 1.35, 3.9, .5, flor, .75), torrao(1.3, -1.2, 4.1, -.6, flor, .75), torrao(1.1, .1, 4.2, 1.4, flor, .75)]);
  const formas: Record<string, [T.BufferGeometry, T.Material, number]> = {
    araucaria: [juntar([pintar(new T.CylinderGeometry(.2, .42, 10.5, 6).translate(0, 5, 0), 0x6b4b3a), torrao(2.9, 0, 11.2, 0, 0x2f5f36, .3), torrao(2.1, .2, 9.7, .1, 0x376b39, .26), torrao(1.5, 0, 12.1, 0, 0x3d7440, .34)]), chapado, 1],
    mata: [juntar([pintar(new T.CylinderGeometry(.2, .36, 3.2, 5).translate(0, 1.3, 0), 0x5f4636), torrao(2.4, 0, 4.4, 0, 0x4a7d34, .85), torrao(1.6, 1.4, 3.6, .8, 0x5a8c3a, .85), torrao(1.5, -1.3, 3.8, -.7, 0x3f7031, .85)]), chapado, 1],
    ipe: [ipe(0xffc21f), chapado, 1], roxo: [ipe(0xc45bb4), chapado, 1],
    moita: [juntar([torrao(.95, 0, .5, 0, 0x5d8a35, .75, 0), torrao(.7, .8, .35, .3, 0x71993c, .7, 0)]), chapado, .62],
    capim: [sombrear(juntar([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * 2.4, d = .12 + .055 * i, h = 1.15 - .07 * i; return pintar(new T.ConeGeometry(.075, h, 3, 1, true).translate(0, h * .44, 0).rotateZ(-.42 * d * 2 * Math.cos(a)).rotateX(.42 * d * 2 * Math.sin(a)).translate(d * Math.cos(a), 0, d * Math.sin(a)), i % 3 ? 0xd3b862 : 0x9fae4a); })), .55, 1.15), chapado, .4],
    cupim: [torrao(.75, 0, .55, 0, 0xa8512d, 1.5, 0), fosco, .5],
    boi: [juntar([caixa(.85, .95, 2, 0, 1.3, 0, 0xf3ece0), caixa(.5, .5, .5, 0, 1.95, -.55, 0xe6dccb), caixa(.45, .55, .75, 0, 1.55, -1.3, 0xe9dfcf), caixa(1, .12, .12, 0, 1.85, -1.2, 0x5a4536), ...[-.28, .28].flatMap(x => [-.75, .75].map(z => caixa(.18, .9, .18, x, .42, z, 0xd9cdbb)))]), fosco, .6],
    cerca: [juntar([caixa(.14, 1.25, .14, 0, .5, 0, 0x7a5a42), caixa(.045, .05, 4, 0, .95, 2, 0xb9a793), caixa(.045, .05, 4, 0, .6, 2, 0xb9a793)]), fosco, .5],
    casa: [juntar([
      sombrear(caixa(8, 3.1, 6, 0, 1.4, 0, 0xffffff), .74, 1.02), caixa(8.1, .55, 6.1, 0, .1, 0, 0xb5563a),
      pintar(new T.CylinderGeometry(.01, 5.3, 2.1, 4, 1).rotateY(Math.PI / 4).scale(1.28, 1, .98).translate(0, 3.95, 0), 0xb4552f, .2),
      caixa(1.1, 2.1, .12, 0, 1.05, 3.02, 0x5b4a8a), ...[-2.6, 2.6].flatMap(x => [caixa(1.25, 1.2, .1, x, 1.75, 3.02, 0x2f6f86), caixa(.08, 1.2, .14, x, 1.75, 3.04, 0xffffff)]),
      caixa(8, .18, 2.1, 0, 2.75, 4, 0xa84e2c), ...[-3.7, 0.9, 3.7].map(x => caixa(.16, 2.7, .16, x, 1.3, 4.9, 0xf4ead6))]), fosco, 1],
    capela: [juntar([
      sombrear(caixa(6.4, 5.4, 10, 0, 2.5, 0, 0xfffaf0), .74, 1.02), pintar(new T.CylinderGeometry(3.9, 3.9, 10.4, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1.05, .55, 1).translate(0, 6, 0), 0xb4552f),
      sombrear(caixa(2.6, 9.6, 2.6, 0, 4.6, 5.6, 0xfffaf0), .74, 1.02), pintar(new T.ConeGeometry(2.1, 2.6, 4).rotateY(Math.PI / 4).translate(0, 10.6, 5.6), 0x2f6f86), caixa(.14, 1.5, .14, 0, 12.5, 5.6, 0x3a2a30), caixa(.8, .14, .14, 0, 12.7, 5.6, 0x3a2a30),
      caixa(1.5, 2.8, .1, 0, 1.4, 6.95, 0x2f6f86), caixa(.9, 1.3, .1, 0, 7.4, 6.95, 0x4a3340), caixa(2.7, .25, 2.7, 0, 6.3, 5.6, 0xe7b53c)]), fosco, 1],
  };
  const r = sorteador(20);
  for (let k = 0; k < 24000; k++) { // mata, pasto e serra
    const x = -130 + r() * 1640, z = -100 + r() * 1040; if (!livre(x, z, 13)) continue;
    const d = nearby(x, z).d, m = mancha(x * 1.4 + 200, z * 1.4), y = ground(x, z), fechada = smooth(m, .42, .72), perto = d < 60 ? 1 : .42;
    if (r() > perto * (.13 + .55 * fechada)) continue;
    const q = r(), e = .8 + r() * .65;
    if (y > 58 && q < .42) por('araucaria', x, z, r() * 7, e * 1.05, 0xffffff, y - .3);
    else if (q < .9) por('mata', x, z, r() * 7, e * 1.15, r() < .5 ? 0xffffff : 0xdfe8b8, y - .3);
    else por(r() < .7 ? 'ipe' : 'roxo', x, z, r() * 7, e, 0xffffff, y - .2);
  }
  for (let s = 0; s < length; s += 1.6) { // beira da estrada
    if (vergeFade(wrap(s)) < .5) continue;
    const { p, right } = frame(s);
    for (const lado of [-1, 1]) {
      const l = lado * (9.6 + r() * r() * 17), x = p.x + right.x * l, z = p.z + right.z * l, q = r();
      if (!livre(x, z, 9.4)) continue;
      if (q < .5) por('capim', x, z, r() * 7, .8 + r() * .8); else if (q < .66 && Math.abs(l) > 10.6) por('moita', x, z, r() * 7, .8 + r() * .9);
      else if (q < .685 && Math.abs(l) > 11) por('cupim', x, z, r() * 7, .7 + r() * .7);
    }
  }
  const alameda = (s0: number, s1: number, tipo: string, cada: number) => { for (let s = s0; s < s1; s += cada) for (const lado of [-1, 1]) { const q = frame(s + r() * 2).offset(lado * (12.2 + r())); if (livre(q.x, q.z, 11.4)) por(tipo, q.x, q.z, r() * 7, 1.15 + r() * .25); } };
  alameda(nearby(1144, 701).s, nearby(840, 770).s, 'ipe', 12); alameda(nearby(1293, 389).s, nearby(1194, 490).s, 'roxo', 15); alameda(nearby(585, 202).s, nearby(616, 210).s, 'ipe', 12);
  const cerca = (s0: number, s1: number, lado: number) => { for (let s = s0; s < s1; s += 4.64) { const a = frame(s).offset(lado * 11.3), b = frame(s + 4.64).offset(lado * 11.3); if (livre(a.x, a.z, 10.6)) por('cerca', a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), 1.16); } };
  cerca(nearby(1059, 200).s, nearby(1238, 363).s, -1); cerca(nearby(1210, 605).s, nearby(1144, 701).s, -1); cerca(nearby(720, 215).s, nearby(820, 165).s, 1); cerca(nearby(300, 712).s, nearby(200, 700).s, -1);
  for (let k = 0; k < 420; k++) { const x = 620 + r() * 760, z = 180 + r() * 520; if (livre(x, z, 17) && nearby(x, z).d < 70 && mancha(x * 1.4 + 200, z * 1.4) < .45) por('boi', x, z, r() * 7, 1.1, r() < .6 ? 0xffffff : 0xc08a63); }
  const paredes = [0xfff3dc, 0xffd98a, 0xbfe0dc, 0xf6b9a0, 0xffffff, 0xcfe3a8];
  const casa = (s: number, lado: number, tipo = 'casa', d = 19) => { const { p, right } = frame(s), x = p.x + right.x * lado * d, z = p.z + right.z * lado * d; if (!livre(x, z, d - 3)) return; por(tipo, x, z, Math.atan2(p.x - x, p.z - z), 1.12, tipo === 'casa' ? paredes[Math.floor(r() * paredes.length)] : 0xffffff, Math.max(ground(x, z), p.y - 1) - .1); };
  for (let s = 24; s < 330; s += 21) for (const lado of [-1, 1]) if (r() < .85) casa(s + r() * 5, lado, 'casa', 18 + r() * 5);
  for (const [x, z] of [[515, 762], [560, 766], [811, 777], [1238, 520], [1290, 470], [946, 220], [1180, 347], [1150, 500], [1225, 640], [480, 138]]) { const q = nearby(x, z).s; casa(q, 1); casa(q + 24, -1); }
  casa(62, 1, 'capela', 27); casa(nearby(350, 150).s, 1, 'capela', 26);
  // Tira arvore de dentro de casa.
  const casas = [...blocos.values()].flatMap(b => [...(b.itens.get('casa') ?? []), ...(b.itens.get('capela') ?? [])]);
  for (const b of blocos.values()) for (const [tipo, l] of b.itens) if (!['casa', 'capela'].includes(tipo)) b.itens.set(tipo, l.filter(q => !casas.some(c => Math.hypot(c.x - q.x, c.z - q.z) < 9)));
  for (const b of blocos.values()) for (const [tipo, l] of b.itens) {
    const [g, m, longe] = formas[tipo];
    const o = instancias(g, m, l.length, i => { const q = l[i]; eixo.position.set(q.x, q.y, q.z); eixo.rotation.y = q.r; eixo.scale.setScalar(q.e); tinta.set(q.c); }, longe >= .6);
    if (o) { b.objs.push(o); b.longe.push(longe); }
  }

  // --- horizonte: serras em camadas, sol e nuvens
  const semNevoa = (c: number) => new T.MeshBasicMaterial({ color: c, fog: false, side: T.DoubleSide });
  const longe = new T.Group(); cena.add(longe);
  [[1500, 250, 0xd99f86, 3.1], [1750, 390, 0xe6b394, 1.3], [2050, 540, 0xf0c5a0, 5.2]].forEach(([raio, alto, c, f]) => {
    const n = 220;
    longe.add(new T.Mesh(malha(n + 1, 2, (i, j) => {
      const a = i / n * Math.PI * 2, h = alto * (.38 + .22 * Math.sin(a * 5 + f) + .16 * Math.sin(a * 11 + f * 2) + .09 * Math.sin(a * 23 + f) + .05 * Math.sin(a * 41));
      return [Math.cos(a) * raio, j ? h : -120, Math.sin(a) * raio, cor(0xffffff)];
    }), semNevoa(c)));
  });
  const ceu = new T.Mesh(new T.SphereGeometry(2600, 24, 14), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { sol: { value: SOL }, baixo: { value: HORIZONTE } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 sol,baixo;void main(){vec3 n=normalize(d);float h=clamp(n.y,0.,1.);
      vec3 c=mix(baixo,vec3(.34,.62,.83),smoothstep(0.,.42,h));c=mix(c,vec3(.12,.36,.66),smoothstep(.35,1.,h));
      float s=max(dot(n,sol),0.);c+=vec3(1.,.72,.38)*(.28*pow(s,6.)+.5*pow(s,60.))+vec3(1.,.95,.8)*smoothstep(.9985,.9992,s);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  }));
  ceu.renderOrder = -1; longe.add(ceu);
  const nuvem = juntar([torrao(60, 0, 0, 0, 0xffffff, .34), torrao(42, 58, -4, 10, 0xffffff, .34), torrao(38, -55, -5, -8, 0xfff4e4, .3), torrao(30, 15, 14, 0, 0xffffff, .5)]);
  const nuvens = new T.InstancedMesh(nuvem, new T.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: 0x8a7a72 }), 16);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + r(), R = 1150 + r() * 500; eixo.position.set(Math.cos(a) * R, 430 + r() * 260, Math.sin(a) * R); eixo.rotation.set(0, r() * 6, 0); eixo.scale.setScalar(.8 + r() * 1.1); eixo.updateMatrix(); nuvens.setMatrixAt(i, eixo.matrix); }
  longe.add(nuvens);

  return {
    cena, sol, chao: ground, terrenos,
    atualizar(olho, t, alcance) {
      longe.position.set(olho.x, 0, olho.z); nuvens.rotation.y = t * .0025;
      brilho.offset.set(t * .006, t * .012); brisa.value = t * vento;
      for (const b of blocos.values()) { const d = Math.hypot(b.x - olho.x, b.z - olho.z) - BL * .72; b.objs.forEach((o, i) => { o.visible = d < alcance * b.longe[i]; }); }
    },
  };
}
