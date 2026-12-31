// O salão do palácio: um tabuleiro de madeira em 3D, com peças torneadas em código. Os dois reis usam touca de dormir e estão caindo de sono.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface Marcas { escolhida?: number | null; alvos?: number[]; ultima?: [number, number] | null; xeque?: number | null; cursor?: number | null; dica?: [number, number] | null }

const MARFIM = '#f6ead0', VINHO = '#7a2440', OURO = '#f2b632';
const P = (pontos: [number, number][]) => new THREE.LatheGeometry(pontos.map(([x, y]) => new THREE.Vector2(x, y)), 20);
const em = (g: THREE.BufferGeometry, x: number, y: number, z: number, rz = 0, ry = 0) => { if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
const bola = (r: number, x: number, y: number, z = 0) => em(new THREE.SphereGeometry(r, 14, 10), x, y, z);
const BASE: [number, number][] = [[0, 0], [.3, 0], [.31, .06], [.24, .1], [.26, .14]];
/** O perfil de cada peça, do chão para cima. */
function corpo(t: string): THREE.BufferGeometry[] {
  if (t === 'p') return [P([...BASE, [.13, .2], [.1, .34], [.18, .37], [.08, .4], [0, .4]]), bola(.14, 0, .5)];
  if (t === 'r') return [P([...BASE, [.18, .2], [.17, .46], [.25, .5], [.25, .66], [.17, .66], [.17, .6], [0, .6]]), ...[0, 1, 2, 3].map(i => em(new THREE.BoxGeometry(.1, .1, .1), Math.cos(i * Math.PI / 2) * .2, .7, Math.sin(i * Math.PI / 2) * .2))];
  if (t === 'b') return [P([...BASE, [.14, .2], [.09, .44], [.17, .47], [.09, .5], [.16, .62], [.12, .76], [0, .86]]), bola(.055, 0, .89)];
  if (t === 'q') return [P([...BASE, [.16, .2], [.1, .55], [.19, .58], [.11, .62], [.22, .86], [.1, .82], [0, .84]]), bola(.07, 0, .93), ...[0, 1, 2, 3, 4, 5].map(i => bola(.045, Math.cos(i * Math.PI / 3) * .2, .87, Math.sin(i * Math.PI / 3) * .2))];
  if (t === 'n') {
    const s = new THREE.Shape(); s.moveTo(-.17, 0); s.lineTo(.17, 0); s.quadraticCurveTo(.2, .26, .02, .36); s.lineTo(.26, .34); s.quadraticCurveTo(.33, .44, .24, .5); s.lineTo(.06, .62); s.lineTo(.04, .76); s.lineTo(-.06, .65); s.quadraticCurveTo(-.3, .5, -.17, 0);
    const cabeca = new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 8 }); cabeca.translate(0, .14, -.07);
    return [P([...BASE, [.2, .18], [0, .18]]), cabeca];
  }
  return [P([...BASE, [.18, .2], [.14, .5], [.22, .54], [.13, .58], [.19, .66], [.2, .82], [.13, .92], [0, .94]])];
}
/** Uma geometria só por peça: as partes sem índice, para poderem ser unidas. */
const unir = (l: THREE.BufferGeometry[]) => mergeGeometries(l.map(g => { const s = g.index ? g.toNonIndexed() : g; s.deleteAttribute('uv'); return s; }))!;
/** A cara e a touca do rei, por cima do corpo. */
function enfeites() {
  const olho = (x: number) => { const g = new THREE.TorusGeometry(.045, .012, 6, 12, Math.PI); g.rotateZ(Math.PI); g.translate(x, .77, .2); return g; };
  const boca = em(new THREE.TorusGeometry(.03, .011, 6, 10), 0, .675, .2);
  const touca = new THREE.ConeGeometry(.17, .34, 18); touca.translate(0, .17, 0); touca.rotateZ(-.75); touca.translate(-.01, .9, 0);
  const aba = new THREE.TorusGeometry(.15, .04, 8, 20); aba.rotateX(Math.PI / 2); aba.translate(0, .91, 0);
  return { cara: unir([olho(-.08), olho(.08), boca]), touca, aba: unir([aba, bola(.065, .25, 1.12)]) };
}

function folha() {
  const C = 96, b = .55, c = document.createElement('canvas'); c.width = c.height = Math.round((8 + 2 * b) * C);
  const g = c.getContext('2d')!; g.fillStyle = '#5b3420'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = OURO; g.lineWidth = 6; g.strokeRect(C * b * .45, C * b * .45, c.width - C * b * .9, c.height - C * b * .9);
  let n = 1; const r = () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const X = (b + x) * C, Y = (b + y) * C; g.fillStyle = (x + y) % 2 ? '#a9683c' : '#e9c891'; g.fillRect(X, Y, C, C);
    g.save(); g.beginPath(); g.rect(X, Y, C, C); g.clip(); g.strokeStyle = (x + y) % 2 ? '#6e3f22' : '#c49a62'; g.lineWidth = 2; g.globalAlpha = .45;
    for (let k = 0; k < 9; k++) { const q = Y + r() * C; g.beginPath(); g.moveTo(X, q); g.bezierCurveTo(X + C * .3, q + r() * 10 - 5, X + C * .7, q + r() * 10 - 5, X + C, q + r() * 8 - 4); g.stroke(); }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { textura: t, lado: 8 + 2 * b };
}

export function criarTabuleiro(tela: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true }); renderer.setClearColor('#2d1b33');
  const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 100), raio = new THREE.Raycaster();
  cena.add(new THREE.HemisphereLight('#fff6e6', '#5a3a66', 2.1)); const sol = new THREE.DirectionalLight('#ffffff', 1.5); sol.position.set(-3, 7, 5); cena.add(sol);
  const { textura, lado } = folha();
  const topoMesa = new THREE.MeshBasicMaterial({ map: textura }), borda = new THREE.MeshBasicMaterial({ color: '#4a2817' });
  const mesa = new THREE.Mesh(new THREE.BoxGeometry(lado, .4, lado), [borda, borda, topoMesa, borda, borda, borda]); mesa.position.y = -.2; cena.add(mesa);
  const grupoPecas = new THREE.Group(), grupoMarcas = new THREE.Group(); cena.add(grupoMarcas, grupoPecas);
  const geo = Object.fromEntries(['p', 'r', 'n', 'b', 'q', 'k'].map(t => [t, unir(corpo(t))])), extra = enfeites();
  const mat = (cor: string) => new THREE.MeshLambertMaterial({ color: cor });
  const claro = mat(MARFIM), escuro = mat(VINHO), ouro = mat(OURO), tinta = new THREE.MeshBasicMaterial({ color: '#2a1420' }), tintaClara = new THREE.MeshBasicMaterial({ color: '#ffe9d0' });
  const toucaClara = mat('#3f8fc4'), toucaEscura = mat('#2f9e78'), branco = mat('#ffffff');
  const disco = new THREE.CircleGeometry(.36, 24), anel = new THREE.RingGeometry(.38, .48, 32), ponto = new THREE.CircleGeometry(.15, 20), quadro = new THREE.PlaneGeometry(.98, .98);
  const lisos = new Map<string, THREE.MeshBasicMaterial>(), liso = (cor: string, opacidade = 1) => { const k = cor + opacidade; let m = lisos.get(k); if (!m) lisos.set(k, m = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: opacidade, depthWrite: false })); return m; };
  let virado = false, sujo = true, W = 1, H = 1, topo = 0, pe = 0;

  function lugar(i: number) { const x = virado ? 7 - i % 8 : i % 8, y = virado ? 7 - (i >> 3) : i >> 3; return new THREE.Vector3(x - 3.5, 0, 3.5 - y); }
  interface Peca { grupo: THREE.Group; letra: string; casa: number }
  let pecas: Peca[] = [];
  function vestir(g: THREE.Group, letra: string) {
    g.clear(); const t = letra.toLowerCase(), branca = letra < 'a';
    const sombra = new THREE.Mesh(disco, liso('#000000', .28)); sombra.rotation.x = -Math.PI / 2; sombra.position.set(.07, .004, .06); g.add(sombra, new THREE.Mesh(geo[t], branca ? claro : escuro));
    if (t === 'k') g.add(new THREE.Mesh(extra.cara, branca ? tinta : tintaClara), new THREE.Mesh(extra.touca, branca ? toucaClara : toucaEscura), new THREE.Mesh(extra.aba, branco));
    if (t === 'q') { const c = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), ouro); c.position.y = .99; g.add(c); }
    g.scale.setScalar(t === 'p' ? .95 : 1.05);
  }
  function nova(letra: string, casa: number) { const g = new THREE.Group(); vestir(g, letra); g.position.copy(lugar(casa)); grupoPecas.add(g); return { grupo: g, letra, casa }; }
  interface Anim { alvo: Peca; de: THREE.Vector3; ate: THREE.Vector3; t: number; dur: number; some?: boolean }
  let anims: Anim[] = [], casasAtuais: string[] = [];

  function enquadrar() {
    const proporcao = W / H, livre = Math.max(.3, (H - topo - pe) / H), inclina = .93, fov = camera.fov * Math.PI / 180;
    const emPe = (lado * Math.sin(inclina) + 1) / livre / (2 * Math.tan(fov / 2)), deLado = lado * 1.01 / proporcao / (2 * Math.tan(fov / 2)) + lado / 2 * Math.cos(inclina);
    const d = Math.max(emPe, deLado) * 1.02;
    camera.aspect = proporcao; camera.position.set(0, Math.sin(inclina) * d, Math.cos(inclina) * d); camera.lookAt(0, 0, 0);
    camera.setViewOffset(W, H, 0, (pe - topo) / 2, W, H); camera.updateProjectionMatrix(); sujo = true;
  }
  function posicionar(casas: string[], invertido: boolean) {
    virado = invertido; casasAtuais = casas; grupoPecas.clear(); anims = []; pecas = [];
    casas.forEach((l, i) => { if (l) pecas.push(nova(l, i)); }); sujo = true;
  }
  /** Leva a peça até a casa nova, com um pulinho; quem foi capturado some. */
  function mover(de: number, para: number, depois: string[], devagar = false) {
    for (const a of anims) a.t = a.dur; passo(0);
    const andou = pecas.find(p => p.casa === de);
    if (!andou) { posicionar(depois, virado); return; }
    const dur = devagar ? .55 : .3;
    // Quem sai: a peça da casa de chegada ou, na captura de passagem, o peão que ficou para trás.
    for (const p of pecas) if (p !== andou && (p.casa === para || (!depois[p.casa] && casasAtuais[p.casa]?.toLowerCase() === 'p'))) anims.push({ alvo: p, de: p.grupo.position.clone(), ate: p.grupo.position.clone(), t: -dur * .6, dur: .28, some: true });
    anims.push({ alvo: andou, de: andou.grupo.position.clone(), ate: lugar(para), t: 0, dur }); andou.casa = para;
    // No roque, a torre também anda.
    if (andou.letra.toLowerCase() === 'k' && Math.abs(para - de) === 2) { const curto = para > de, t = pecas.find(p => p.casa === (curto ? para + 1 : para - 2)); if (t) { const nova2 = curto ? para - 1 : para + 1; anims.push({ alvo: t, de: t.grupo.position.clone(), ate: lugar(nova2), t: 0, dur }); t.casa = nova2; } }
    if (depois[para] !== andou.letra) { andou.letra = depois[para]!; vestir(andou.grupo, andou.letra); }
    casasAtuais = depois; sujo = true;
  }
  function passo(dt: number) {
    if (!anims.length) return false;
    for (const a of anims) {
      a.t = Math.min(a.dur, a.t + dt); const k = Math.max(0, a.t / a.dur), s = k * k * (3 - 2 * k);
      if (a.some) { a.alvo.grupo.rotation.z = s * 1.5; a.alvo.grupo.position.y = Math.sin(Math.PI * s) * .5; a.alvo.grupo.scale.setScalar(1 - s); }
      else { a.alvo.grupo.position.lerpVectors(a.de, a.ate, s); a.alvo.grupo.position.y = Math.sin(Math.PI * s) * .5; }
    }
    for (const a of anims) if (a.some && a.t >= a.dur) { grupoPecas.remove(a.alvo.grupo); const i = pecas.indexOf(a.alvo); if (i >= 0) pecas.splice(i, 1); }
    anims = anims.filter(a => a.t < a.dur); sujo = true; return true;
  }
  function marcar(m: Marcas) {
    grupoMarcas.clear();
    const por = (g: THREE.BufferGeometry, casa: number, cor: string, opacidade: number, y: number) => { const o = new THREE.Mesh(g, liso(cor, opacidade)); o.rotation.x = -Math.PI / 2; o.position.copy(lugar(casa)); o.position.y = y; o.renderOrder = y * 1000; grupoMarcas.add(o); return o; };
    for (const c of m.ultima ?? []) por(quadro, c, '#ffd23f', .34, .006);
    for (const c of m.dica ?? []) por(quadro, c, '#2fbf71', .6, .008);
    if (m.xeque != null) por(anel, m.xeque, '#ff2e55', .95, .02).scale.setScalar(1.1);
    if (m.escolhida != null) por(quadro, m.escolhida, '#ffd23f', .75, .01);
    for (const c of m.alvos ?? []) por(pecas.some(p => p.casa === c) ? anel : ponto, c, '#0f7a4a', .9, .022);
    if (m.cursor != null) por(anel, m.cursor, '#ffffff', 1, .024).scale.setScalar(1.05);
    sujo = true;
  }
  /** A casa embaixo de um toque, ou nulo se caiu fora. */
  function casaEm(px: number, py: number): number | null {
    const caixa = tela.getBoundingClientRect(); raio.setFromCamera(new THREE.Vector2((px - caixa.left) / caixa.width * 2 - 1, 1 - (py - caixa.top) / caixa.height * 2), camera);
    const p = new THREE.Vector3(); if (!raio.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -.25), p)) return null;
    let x = Math.round(p.x + 3.5), y = Math.round(3.5 - p.z); if (x < 0 || y < 0 || x > 7 || y > 7) return null;
    if (virado) { x = 7 - x; y = 7 - y; }
    return y * 8 + x;
  }
  /** Onde a casa aparece na tela, para os testes. */
  function naTela(casa: number) { const p = lugar(casa); p.y = .25; p.project(camera); const caixa = tela.getBoundingClientRect(); return [caixa.left + (p.x + 1) / 2 * caixa.width, caixa.top + (1 - p.y) / 2 * caixa.height] as const; }

  return {
    posicionar, mover, marcar, casaEm, naTela, passo,
    get virado() { return virado; },
    get animando() { return anims.length > 0; },
    /** Monta os programas de imagem com a tela de carregamento ainda na frente. */
    preparar: () => renderer.compileAsync(cena, camera).then(() => {}),
    medir(l: number, a: number, pontos: number, margemTopo: number, margemPe: number) { W = l; H = a; topo = margemTopo; pe = margemPe; renderer.setPixelRatio(pontos); renderer.setSize(l, a, false); enquadrar(); },
    desenhar(forcar = false) { if (!sujo && !forcar) return false; sujo = false; renderer.render(cena, camera); return true; },
  };
}
