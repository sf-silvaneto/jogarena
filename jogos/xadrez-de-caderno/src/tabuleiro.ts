// O tabuleiro: uma folha de caderno em 3D, com as peças "Forest Friends" (Paper Generals, CC BY 4.0) em pé, como recortes de papel.
import * as THREE from 'three';
import type { Board, Piece, Side, Square } from './regras/board.ts';
import type { Variant } from './regras/variant.ts';

const ARTE = import.meta.glob('./pecas/**/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const NOMES_XIANGQI: Record<string, string> = { K: 'king', A: 'advisor', B: 'elephant', N: 'horse', R: 'chariot', C: 'cannon', P: 'pawn' };
const arte = (v: Variant, p: Piece) => ARTE[v === 'chess' ? `./pecas/xadrez/${p.side === 'r' ? 'w' : 'b'}${p.type}.svg` : `./pecas/chines/${p.side === 'r' ? 'red' : 'black'}_${NOMES_XIANGQI[p.type]}.svg`]!;
const COR: Record<Side, string> = { r: '#e8564a', b: '#3f7fd6' };
const PAPEL = '#f7f1df', LINHA = '#3d3a46';

export interface Marcas { escolhida?: Square | null; alvos?: Square[]; ultima?: [Square, Square] | null; xeque?: Square | null; cursor?: Square | null; dica?: [Square, Square] | null }

function aleatorio(n: number) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }

/** A folha: quadriculado claro, o tabuleiro riscado à mão e, no xadrez chinês, o rio e os palácios. */
function folha(v: Variant, colunas: number, linhas: number) {
  const C = 128, borda = v === 'chess' ? .6 : .9, largura = (v === 'chess' ? colunas : colunas - 1) + borda * 2, altura = (v === 'chess' ? linhas : linhas - 1) + borda * 2;
  const c = document.createElement('canvas'); c.width = Math.round(largura * C); c.height = Math.round(altura * C);
  const g = c.getContext('2d')!; g.fillStyle = PAPEL; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#9dbbd655'; g.lineWidth = 2;
  for (let x = 0; x < c.width; x += C / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, c.height); g.stroke(); }
  for (let y = 0; y < c.height; y += C / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(c.width, y); g.stroke(); }
  g.strokeStyle = '#e8564a88'; g.lineWidth = 4; g.beginPath(); g.moveTo(C * borda * .45, 0); g.lineTo(C * borda * .45, c.height); g.stroke();
  let n = 0; const risco = (x1: number, y1: number, x2: number, y2: number, w = 6) => {
    g.strokeStyle = LINHA; g.lineWidth = w; g.lineCap = 'round';
    for (let k = 0; k < 2; k++) { const j = () => (aleatorio(++n) - .5) * 6; g.globalAlpha = k ? .35 : .85; g.beginPath(); g.moveTo(x1 + j(), y1 + j()); g.quadraticCurveTo((x1 + x2) / 2 + j(), (y1 + y2) / 2 + j(), x2 + j(), y2 + j()); g.stroke(); } g.globalAlpha = 1;
  };
  const P = borda * C;
  if (v === 'chess') {
    // Casas escuras: hachura de lápis de cor.
    for (let y = 0; y < linhas; y++) for (let x = 0; x < colunas; x++) if ((x + y) % 2) {
      const X = P + x * C, Y = P + y * C; g.save(); g.beginPath(); g.rect(X, Y, C, C); g.clip(); g.fillStyle = '#9ccf8a55'; g.fillRect(X, Y, C, C); g.strokeStyle = '#4f9a5a99'; g.lineWidth = 5;
      for (let d = -C; d < C; d += 15) { const j = (aleatorio(++n) - .5) * 7; g.beginPath(); g.moveTo(X + d + j, Y + C + 6); g.lineTo(X + d + C - j, Y - 6); g.stroke(); } g.restore();
    }
    for (let i = 0; i <= 8; i++) { const w = i === 0 || i === 8 ? 9 : 3; risco(P + i * C, P, P + i * C, P + 8 * C, w); risco(P, P + i * C, P + 8 * C, P + i * C, w); }
  } else {
    const L = P + 8 * C, A = P + 9 * C;
    for (let i = 0; i < 10; i++) risco(P, P + i * C, L, P + i * C, 5);
    for (let i = 0; i < 9; i++) { if (i === 0 || i === 8) risco(P + i * C, P, P + i * C, A, 7); else { risco(P + i * C, P, P + i * C, P + 4 * C, 5); risco(P + i * C, P + 5 * C, P + i * C, A, 5); } }
    for (const y of [0, 7]) { risco(P + 3 * C, P + y * C, P + 5 * C, P + (y + 2) * C, 4); risco(P + 5 * C, P + y * C, P + 3 * C, P + (y + 2) * C, 4); }
    g.fillStyle = '#7fc4ec55'; g.fillRect(P + 4, P + 4 * C + 6, 8 * C - 8, C - 12);
    g.fillStyle = '#2f7fb0'; g.font = `800 ${C * .55}px Rubik, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [2, 6]) g.fillText('~ RIO ~', P + x * C, P + 4.5 * C);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { textura: t, largura, altura };
}

const texturas = new Map<string, THREE.Texture>(), esperando: Promise<void>[] = [];
function texturaDe(url: string, aoChegar: () => void) {
  let t = texturas.get(url);
  if (!t) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const nova = new THREE.CanvasTexture(c); nova.colorSpace = THREE.SRGBColorSpace; nova.anisotropy = 4; t = nova; texturas.set(url, t);
    const img = new Image(); esperando.push(new Promise<void>(ok => { img.onload = () => { c.getContext('2d')!.drawImage(img, 0, 0, 256, 256); nova.needsUpdate = true; aoChegar(); ok(); }; img.onerror = () => ok(); })); img.src = url;
  }
  return t;
}

export function criarTabuleiro(tela: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true }); renderer.setClearColor('#2b4a63');
  const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 100), raio = new THREE.Raycaster();
  let v: Variant = 'chess', colunas = 8, linhas = 8, virado = false, largura = 9.2, altura = 9.2, sujo = true, W = 1, H = 1, topo = 0, pe = 0;
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial()); chao.rotation.x = -Math.PI / 2; cena.add(chao);
  const sombraMesa = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .25 })); sombraMesa.rotation.x = -Math.PI / 2; sombraMesa.position.set(.18, -.02, .22); cena.add(sombraMesa);
  const grupoPecas = new THREE.Group(), grupoMarcas = new THREE.Group(); cena.add(grupoMarcas, grupoPecas);
  const planoPeca = new THREE.PlaneGeometry(1, 1); planoPeca.translate(0, .46, 0);
  const disco = new THREE.CircleGeometry(.37, 28), anel = new THREE.RingGeometry(.37, .47, 32), ponto = new THREE.CircleGeometry(.14, 20), quadro = new THREE.PlaneGeometry(.96, .96);
  const lisos = new Map<string, THREE.MeshBasicMaterial>(), liso = (cor: string, opacidade = 1) => { const k = cor + opacidade; let m = lisos.get(k); if (!m) lisos.set(k, m = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: opacidade, depthWrite: false, side: THREE.DoubleSide })); return m; };
  const materiais = new Map<string, THREE.MeshBasicMaterial>();
  const material = (url: string) => { let m = materiais.get(url); if (!m) materiais.set(url, m = new THREE.MeshBasicMaterial({ map: texturaDe(url, () => { sujo = true; }), alphaTest: .4, side: THREE.DoubleSide })); return m; };

  // Todas as peças chegam junto com a abertura: trocar de xadrez não mostra disco vazio.
  for (const url of Object.values(ARTE)) material(url);

  /** Onde fica o meio da casa (ou o cruzamento) no mundo. */
  function lugar([x, y]: Square) {
    const cx = virado ? colunas - 1 - x : x, cy = virado ? linhas - 1 - y : y;
    return new THREE.Vector3(cx - (colunas - 1) / 2, 0, (linhas - 1) / 2 - cy);
  }
  interface Peca { grupo: THREE.Group; peca: Piece; casa: Square }
  let pecas: Peca[] = [];
  function nova(peca: Piece, casa: Square): Peca {
    const g = new THREE.Group(), base = new THREE.Mesh(disco, liso(COR[peca.side], .9)); base.rotation.x = -Math.PI / 2; base.position.y = .012;
    const sombra = new THREE.Mesh(disco, liso('#000000', .2)); sombra.rotation.x = -Math.PI / 2; sombra.position.set(.06, .006, .07); sombra.scale.setScalar(1.05);
    const corpo = new THREE.Mesh(planoPeca, material(arte(v, peca))); corpo.rotation.x = -.55; corpo.scale.setScalar(v === 'chess' ? 1.2 : 1.12);
    g.add(sombra, base, corpo); g.position.copy(lugar(casa)); grupoPecas.add(g); return { grupo: g, peca, casa };
  }
  interface Anim { alvo: Peca; de: THREE.Vector3; ate: THREE.Vector3; t: number; dur: number; some?: boolean }
  let anims: Anim[] = [];

  function enquadrar() {
    const proporcao = W / H, livre = Math.max(.3, (H - topo - pe) / H), inclina = 1.02, fov = camera.fov * Math.PI / 180;
    // A distância em que a folha cabe de lado e de pé (a de pé encolhe com a inclinação).
    const emPe = (altura * Math.sin(inclina) + 1.1) / livre / (2 * Math.tan(fov / 2)), deLado = largura / proporcao / (2 * Math.tan(fov / 2)) + altura / 2 * Math.cos(inclina);
    const d = Math.max(emPe, deLado) * 1.02;
    camera.aspect = proporcao; camera.position.set(0, Math.sin(inclina) * d, Math.cos(inclina) * d); camera.lookAt(0, 0, 0);
    // A folha fica no meio do espaço que sobra entre o placar e os botões.
    camera.setViewOffset(W, H, 0, (pe - topo) / 2, W, H); camera.updateProjectionMatrix(); sujo = true;
  }

  function posicionar(variante: Variant, tabuleiro: Board, invertido: boolean) {
    const mudou = variante !== v || !chao.material.map;
    v = variante; virado = invertido; linhas = tabuleiro.length; colunas = tabuleiro[0]!.length;
    if (mudou) { const f = folha(v, colunas, linhas); chao.material.map?.dispose(); chao.material.map = f.textura; chao.material.needsUpdate = true; largura = f.largura; altura = f.altura; chao.scale.set(largura, altura, 1); sombraMesa.scale.set(largura, altura, 1); enquadrar(); }
    grupoPecas.clear(); anims = []; pecas = [];
    tabuleiro.forEach((linha, y) => linha.forEach((p, x) => { if (p) pecas.push(nova(p, [x, y])); })); sujo = true;
  }
  /** Leva as peças até a posição nova, com um pulinho; quem saiu some. */
  function mover(de: Square, para: Square, depois: Board, devagar = false) {
    for (const a of anims) a.t = a.dur; passo(0);
    const igual = (a: Square, b: Square) => a[0] === b[0] && a[1] === b[1], andou = pecas.find(p => igual(p.casa, de));
    if (!andou) { posicionar(v, depois, virado); return; }
    const dur = devagar ? .5 : .28, comida = pecas.find(p => p !== andou && igual(p.casa, para));
    if (comida) anims.push({ alvo: comida, de: comida.grupo.position.clone(), ate: comida.grupo.position.clone(), t: -dur * .6, dur: .25, some: true });
    anims.push({ alvo: andou, de: andou.grupo.position.clone(), ate: lugar(para), t: 0, dur });
    andou.casa = para;
    // Roque, passagem e promoção: o resto é conferido contra o tabuleiro novo.
    for (const p of [...pecas]) {
      if (p === andou || p === comida) continue;
      const q = depois[p.casa[1]]![p.casa[0]];
      if (!q) { const novaCasa = depois.flatMap((l, y) => l.map((c, x) => ({ c, casa: [x, y] as Square }))).find(o => o.c && o.c.type === p.peca.type && o.c.side === p.peca.side && !pecas.some(s => igual(s.casa, o.casa))); if (novaCasa) { anims.push({ alvo: p, de: p.grupo.position.clone(), ate: lugar(novaCasa.casa), t: 0, dur }); p.casa = novaCasa.casa; } else { grupoPecas.remove(p.grupo); pecas.splice(pecas.indexOf(p), 1); } }
    }
    const fim = depois[para[1]]![para[0]];
    if (fim && fim.type !== andou.peca.type) { andou.peca = fim; (andou.grupo.children[2] as THREE.Mesh).material = material(arte(v, fim)); }
    sujo = true;
  }
  function passo(dt: number) {
    if (!anims.length) return false;
    for (const a of anims) {
      a.t = Math.min(a.dur, a.t + dt); const k = Math.max(0, a.t / a.dur), s = k * k * (3 - 2 * k);
      if (a.some) { a.alvo.grupo.scale.setScalar(1 - s); a.alvo.grupo.position.y = s * .8; a.alvo.grupo.rotation.y = s * 4; }
      else { a.alvo.grupo.position.lerpVectors(a.de, a.ate, s); a.alvo.grupo.position.y = Math.sin(Math.PI * s) * .45; }
    }
    for (const a of anims) if (a.some && a.t >= a.dur) { grupoPecas.remove(a.alvo.grupo); const i = pecas.indexOf(a.alvo); if (i >= 0) pecas.splice(i, 1); }
    anims = anims.filter(a => a.t < a.dur); sujo = true; return true;
  }

  function marcar(m: Marcas) {
    grupoMarcas.clear();
    const por = (g: THREE.BufferGeometry, casa: Square, cor: string, opacidade: number, y: number) => { const o = new THREE.Mesh(g, liso(cor, opacidade)); o.rotation.x = -Math.PI / 2; o.position.copy(lugar(casa)); o.position.y = y; o.renderOrder = y * 1000; grupoMarcas.add(o); return o; };
    for (const c of m.ultima ?? []) por(quadro, c, '#ffc933', .38, .002);
    for (const c of m.dica ?? []) por(quadro, c, '#2fbf71', .55, .003);
    if (m.xeque) por(anel, m.xeque, '#e11d48', .95, .03).scale.setScalar(1.15);
    if (m.escolhida) { por(quadro, m.escolhida, '#ffc933', .75, .004); }
    for (const c of m.alvos ?? []) { const tem = pecas.some(p => p.casa[0] === c[0] && p.casa[1] === c[1]); por(tem ? anel : ponto, c, '#1f8f5f', .9, .032); }
    if (m.cursor) por(anel, m.cursor, '#211337', 1, .034).scale.setScalar(1.08);
    sujo = true;
  }
  /** A casa embaixo de um toque, ou nulo se caiu fora. */
  function casaEm(x: number, y: number): Square | null {
    const caixa = tela.getBoundingClientRect(); raio.setFromCamera(new THREE.Vector2((x - caixa.left) / caixa.width * 2 - 1, 1 - (y - caixa.top) / caixa.height * 2), camera);
    // As peças ficam em pé: primeiro vale quem está desenhado embaixo do dedo, depois o chão.
    const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.2), p = new THREE.Vector3(); if (!raio.ray.intersectPlane(plano, p)) return null;
    let cx = Math.round(p.x + (colunas - 1) / 2), cy = Math.round((linhas - 1) / 2 - p.z);
    if (cx < 0 || cy < 0 || cx >= colunas || cy >= linhas) return null;
    if (virado) { cx = colunas - 1 - cx; cy = linhas - 1 - cy; }
    return [cx, cy];
  }
  /** Onde a casa aparece na tela, para os testes e o tutorial. */
  function naTela(casa: Square) { const p = lugar(casa); p.y = .2; p.project(camera); const caixa = tela.getBoundingClientRect(); return [caixa.left + (p.x + 1) / 2 * caixa.width, caixa.top + (1 - p.y) / 2 * caixa.height] as const; }

  return {
    posicionar, mover, marcar, casaEm, naTela,
    get virado() { return virado; },
    get animando() { return anims.length > 0; },
    pronto: () => Promise.all(esperando).then(() => {}),
    medir(l: number, a: number, pontos: number, margemTopo: number, margemPe: number) { W = l; H = a; topo = margemTopo; pe = margemPe; renderer.setPixelRatio(pontos); renderer.setSize(l, a, false); enquadrar(); },
    passo,
    desenhar(forcar = false) { if (!sujo && !forcar) return false; sujo = false; renderer.render(cena, camera); return true; },
  };
}
