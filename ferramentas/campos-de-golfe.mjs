// Grava os campos de Golfe das Capivaras. O gerador e do Fairway Golf Simulator, de Dustin Oberloh (MIT), e leva mais de um minuto em alguns celulares:
// por isso ele roda aqui, uma vez, e o jogo so le o resultado. O original nao fica no projeto; baixe Fairway-source.zip da versao anotada em docs/originais/.
//   node ferramentas/campos-de-golfe.mjs <pasta do original>              -> todas as paisagens, algumas por vez
//   node ferramentas/campos-de-golfe.mjs <pasta do original> <paisagem>   -> so uma
// Saem em jogos/golfe-das-capivaras/assets/: <paisagem>-<n>.campo, <paisagem>.arvores e, em src/, campos.json.
import { registerHooks } from 'node:module';
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';

const eu = fileURLToPath(import.meta.url), raiz = join(dirname(eu), '..'), jogo = join(raiz, 'jogos', 'golfe-das-capivaras'), assets = join(jogo, 'assets');
const [, , original, so] = process.argv;
/** id nosso: paisagem do original, nome na tela e sementes. */
const PAISAGENS = {
  bosque: { de: 'parkland', nome: 'Bosque', semente: 'jogarena-3' },
  palmeiras: { de: 'flpalms', nome: 'Palmeiral', semente: 'jogarena-2' },
  ilha: { de: 'hiresort', nome: 'Ilha', semente: 'jogarena-1' },
  cactos: { de: 'dmountain', nome: 'Vale dos Cactos', semente: 'jogarena-1' },
  floresta: { de: 'redwood', nome: 'Floresta Alta', semente: 'jogarena-2' },
  montanha: { de: 'mountains', nome: 'Montanha', semente: 'jogarena-1' },
  campina: { de: 'prairie', nome: 'Campina', semente: 'jogarena-1' },
};
export const PASSO = 2, CHAO = .5, LADO = 110, ATRAS = 60, DEPOIS = 80, LONGE = 25, RAIO = 750, PERTO = 4200, DISTANTE = 460, MATA = 330;
if (!original) throw Error('Diga a pasta do original.');

if (!so) {
  mkdirSync(assets, { recursive: true }); const rodar = promisify(execFile), ids = Object.keys(PAISAGENS), saida = {};
  await Promise.all([0, 1, 2, 3].map(async () => { for (let id; (id = ids.shift());) { const r = await rodar(process.execPath, ['--disable-warning=ExperimentalWarning', eu, original, id], { maxBuffer: 1e8 }); const l = r.stdout.trim().split('\n'); saida[id] = JSON.parse(l.pop()); console.log(l.join('\n')); } }));
  await grama();
  writeFileSync(join(jogo, 'src', 'campos.json'), JSON.stringify(Object.fromEntries(Object.keys(PAISAGENS).map(id => [id, saida[id]])), null, 1) + '\n');
} else await gravar(so);

/** A textura de grama do original guarda quatro desenhos em um PNG de quase 1 MB. Aqui eles ficam lado a lado, em cinza e com metade do lado. */
async function grama() {
  const { TURF_DETAIL } = await import(pathToFileURL(join(original, 'src', 'turf-detail.js')).href), { chromium } = await import('playwright-core'), nav = await chromium.launch({ channel: 'chrome' });
  try {
    const p = await nav.newPage(), u = await p.evaluate(async png => {
      const b = await (await fetch(png)).blob(), im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), g = new OffscreenCanvas(1, 1).getContext('webgl2'); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.bindFramebuffer(g.FRAMEBUFFER, g.createFramebuffer()); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, g.getParameter(g.TEXTURE_BINDING_2D), 0);
      const l = im.width, d = new Uint8Array(l * l * 4), n = 256, k = l / n; g.readPixels(0, 0, l, l, g.RGBA, g.UNSIGNED_BYTE, d); const c = document.createElement('canvas'); c.width = n * 4; c.height = n; const x = c.getContext('2d'), o = x.createImageData(n * 4, n);
      for (let q = 0; q < 4; q++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0; for (let a = 0; a < k; a++) for (let e = 0; e < k; e++) v += d[((j * k + a) * l + i * k + e) * 4 + q]; v /= k * k; o.data.set([v, v, v, 255], (j * n * 4 + q * n + i) * 4); }
      x.putImageData(o, 0, 0); return c.toDataURL('image/webp', .72);
    }, TURF_DETAIL); const b = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(join(assets, 'grama.webp'), b); console.log(`grama.webp: ${(b.length / 1024).toFixed(0)} KB`);
  } finally { await nav.close(); }
}

async function gravar(id) {
  const { de, nome, semente } = PAISAGENS[id];
  registerHooks({ resolve: (s, c, n) => s === 'three' || s.startsWith('three/') ? { url: pathToFileURL(join(raiz, 'node_modules/three', s === 'three' ? 'build/three.module.js' : s.replace('three/addons', 'examples/jsm'))).href, shortCircuit: true } : n(s, c) });
  const src = f => import(pathToFileURL(join(original, 'src', f)).href);
  const { generateWorld, choosePin } = await src('course.js'), { NO_TRUNK, GROUND_PLANTS } = await src('species.js'), { modelParts, familyModels, FAMILY_OF, farParts, modelRadius } = await src('mesh-assets.js'), T = await import('three');
  const w = generateWorld({ seed: semente, biome: de, holes: 9, trees: 100, homes: false });
  const cor = tabela => Object.fromEntries([...readFileSync(join(original, 'src', 'vegetation.js'), 'utf8').match(new RegExp(`const ${tabela}=\\{([^}]*)\\}`))[1].matchAll(/(\w+):'(#[0-9a-f]{6})'/g)].map(m => [m[1], m[2]]));
  const folhas = cor('shades'), cascas = cor('barks'), detalhes = cor('accents');

  // Dois buracos de par 3 e dois de par 4: os mais curtos, e de preferencia com agua.
  const nota = h => h.length - (h.ponds.length ? 45 : 0) + Math.max(0, Math.abs(h.doglegAngle || 0) - 30) * 3;
  const pegar = par => w.holes.filter(h => h.par === par).sort((a, b) => nota(a) - nota(b)).slice(0, 2), escolhidos = [...pegar(3), ...pegar(4)];
  if (escolhidos.length !== 4) throw Error(`${id}: a semente nao tem dois buracos de cada par`);

  // --- arvores e moitas que aparecem nos quatro buracos
  const especies = new Map(), fichas = [];
  const especie = kind => {
    if (especies.has(kind)) return especies.get(kind);
    const modelos = familyModels(FAMILY_OF[kind]).slice(0, 2); if (!modelos.length) { especies.set(kind, -1); return -1; }
    const n = fichas.length; especies.set(kind, n); fichas.push({ kind, modelos, tronco: !NO_TRUNK.has(kind), rasteira: GROUND_PLANTS.has(kind) }); return n;
  };
  const resumo = [];
  escolhidos.forEach((h, n) => {
    const L = h.length, x0 = -LADO, z0 = -ATRAS, nx = 2 * LADO / PASSO + 1, nz = Math.ceil((L + ATRAS + DEPOIS) / PASSO) + 1, alt = new Int16Array(nx * nz);
    // Curva do buraco: a caixa acompanha a linha do meio, para um buraco torto caber sem alargar tudo.
    const meio = z => h.center(Math.max(0, Math.min(L, z))), altura = (x, z) => { const p = h.toWorld({ x, z }); return w.height(p.x, p.z); }, chao = (x, z) => { const p = h.toWorld({ x, z }); return w.surface(p.x, p.z); };
    const base = Math.round(altura(h.tee.x, h.tee.z));
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) alt[j * nx + i] = Math.round((altura(x0 + i * PASSO, z0 + j * PASSO) - base) * 100);
    const cx = (nx - 1) * PASSO / CHAO, cz = (nz - 1) * PASSO / CHAO, nomes = ['rough'], ids = new Uint8Array(cx * cz);
    for (let j = 0; j < cz; j++) for (let i = 0; i < cx; i++) { const s = chao(x0 + (i + .5) * CHAO, z0 + (j + .5) * CHAO); let k = nomes.indexOf(s); if (k < 0) k = nomes.push(s) - 1; ids[j * cx + i] = k; }
    // A saida: o original tem varias areas; vale o ponto mais folgado da que esta mais perto do zero.
    const tee = nomes.indexOf('tee'), eTee = (i, j) => i >= 0 && j >= 0 && i < cx && j < cz && ids[j * cx + i] === tee; let saida = [h.tee.x, h.tee.z], melhor = -Infinity;
    for (let j = 0; j < cz; j++) for (let i = 0; i < cx; i++) { if (!eTee(i, j)) continue; const x = x0 + (i + .5) * CHAO, z = z0 + (j + .5) * CHAO, d = Math.hypot(x, z); if (d > 30) continue; let folga = 0; for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) if (eTee(i + a, j + b)) folga++; if (folga - d * 1.5 > melhor) { melhor = folga - d * 1.5; saida = [x, z]; } }
    // O nivel de cada lago: o do lago do original que cobre o ponto; no mar, o do mar.
    const lagos = []; for (const o of w.holes) for (const p of o.ponds) { const q = h.toLocal(o.toWorld(p)); if (Math.abs(q.x) < LADO + 80 && q.z > z0 - 80 && q.z < L + DEPOIS + 80) lagos.push([+q.x.toFixed(1), +q.z.toFixed(1), +(p.level - base).toFixed(2), +Math.max(p.rx, p.rz, p.reachX || 0).toFixed(1)]); }
    for (const g of w.largeLakes) { const q = h.toLocal(g); lagos.push([+q.x.toFixed(1), +q.z.toFixed(1), +((g.level ?? 0) - base).toFixed(2), 200]); }
    // Os morros em volta, bem mais grossos.
    const m = 2 * RAIO / LONGE + 1, longe = new Int16Array(m * m), longeChao = new Uint8Array(m * m), centro = L / 2;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const x = i * LONGE - RAIO, z = centro + j * LONGE - RAIO; longe[j * m + i] = Math.round((altura(x, z) - base) * 20); const s = chao(x, z); let k = nomes.indexOf(s); if (k < 0) k = nomes.push(s) - 1; longeChao[j * m + i] = k; }
    // Plantas: todas perto; so as altas, e cada vez menos, ao longe.
    const plantas = []; let sorte = 7;
    for (const t of w.trees) {
      const q = h.toLocal(t), fora = Math.max(Math.abs(q.x) - LADO, z0 - q.z, q.z - (L + DEPOIS), 0), k = (sorte = sorte * 16807 % 2147483647) / 2147483647;
      if (fora > MATA || (fora > 0 && t.h < 4) || (fora > 180 && k < (fora - 180) / 400) || (t.h < 1.1 && k < .25)) continue;
      const e = especie(t.kind); if (e < 0) continue; plantas.push([e, q.x, q.z, t.h, t.shade ?? 0, t.r]);
    }
    plantas.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
    const pedras = (w.rocks || []).map(r => ({ r, q: h.toLocal(r) })).filter(({ q }) => Math.abs(q.x) < LADO && q.z > z0 && q.z < L + DEPOIS).map(({ r, q }) => [q.x, q.z, r.sx, r.sy, r.sz, r.reach, r.top - base].map(v => +v.toFixed(2)));
    // Quatro bandeiras por buraco: frente, meio, fundo e mais uma.
    let s2 = n * 977 + 13; const rng = () => (s2 = s2 * 16807 % 2147483647) / 2147483647, bandeiras = [0, 1, 2, 1].map(b => { const p = choosePin(h, b, rng); return [+p.x.toFixed(2), +p.z.toFixed(2)]; });
    const linha = []; for (let z = 0; z <= L; z += 10) linha.push(+h.center(z).toFixed(1));
    const cab = { par: h.par, comprimento: +L.toFixed(1), tee: saida.map(v => +v.toFixed(2)), green: [+h.green.x.toFixed(2), +h.green.z.toFixed(2), +h.greenSize.toFixed(1)], bandeiras, linha, base, nx, nz, cx, cz, m, x0, z0, centro, chaos: nomes, lagos, mar: w.bio.coastal || w.bio.sea ? +(w.waterLevel - base).toFixed(2) : null, plantas: plantas.length, pedras };
    // Colunas juntas e so a diferenca para o vizinho: e o que mais encolhe no gzip.
    const dif = (v, larg) => { const o = new Int16Array(v.length); for (let i = 0; i < v.length; i++) { const a = i % larg ? v[i - 1] : 0, b = i >= larg ? v[i - larg] : 0, c = i % larg && i >= larg ? v[i - larg - 1] : 0; o[i] = v[i] - (a + b - c); } const u = new Uint8Array(o.buffer), r = new Uint8Array(u.length); for (let i = 0; i < o.length; i++) { r[i] = u[2 * i]; r[o.length + i] = u[2 * i + 1]; } return r; };
    const col = f => Uint8Array.from(plantas, f), dezesseis = f => { const v = Int16Array.from(plantas, f), u = new Uint8Array(v.buffer), r = new Uint8Array(u.length); for (let i = 0; i < v.length; i++) { r[i] = u[2 * i]; r[v.length + i] = u[2 * i + 1]; } return r; };
    const corpo = [dif(alt, nx), ids, dif(longe, m), longeChao, col(p => p[0]), dezesseis(p => p[1] * 20), dezesseis(p => p[2] * 20), col(p => Math.min(255, p[3] * 4)), col(p => Math.min(255, p[5] * 10)), col(p => p[4] * 255)];
    const j = Buffer.from(JSON.stringify(cab)), t = Buffer.alloc(4); t.writeUInt32LE(j.length); const gz = gzipSync(Buffer.concat([t, j, ...corpo]), { level: 9 });
    writeFileSync(join(assets, `${id}-${n}.campo`), gz); resumo.push({ par: h.par, comprimento: Math.round(L) });
    console.log(`${id}-${n}: par ${h.par}, ${Math.round(L)} m, ${plantas.length} plantas, ${pedras.length} pedras, ${lagos.length} lagos, ${nomes.join(' ')}, ${(gz.length / 1024).toFixed(0)} KB`);
  });

  // --- modelos: a pintura do original ja misturada na cor de cada parte, e so a quantidade de triangulos que um celular aguenta
  const { MeshoptSimplifier: S } = await import(pathToFileURL(join(raiz, 'node_modules/meshoptimizer/meshopt_simplifier.js')).href).then(async m => (await m.MeshoptSimplifier.ready, m));
  const bio = w.bio, partes = [], pecas = [];
  const juntar = (lista, kind) => {
    const pos = [], nor = [], tinta = [], ind = []; const papel = { leaf: folhas[kind] || '#5b7f44', bark: cascas[kind] || '#6b5942', stone: bio.rock || '#8a8577', dirt: bio.rough || '#7e8a5a', accent: detalhes[kind] || folhas[kind] || '#5b7f44' };
    for (const p of lista) {
      const g = p.geometry, a = g.attributes, c = new T.Color(papel[p.role] || papel.leaf), b = pos.length / 3, tem = a.color, r = { r: 0, g: 0, b: 0 }, t = new T.Color();
      for (let i = 0; i < a.position.count; i++) { pos.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); nor.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); t.setRGB(Math.min(1, c.r * (tem ? tem.getX(i) : 1)), Math.min(1, c.g * (tem ? tem.getY(i) : 1)), Math.min(1, c.b * (tem ? tem.getZ(i) : 1))).getRGB(r, T.SRGBColorSpace); tinta.push(Math.round(r.r * 255), Math.round(r.g * 255), Math.round(r.b * 255), (p.role === 'leaf' ? 128 : 0) + Math.round(Math.min(1, Math.max(0, a.flex ? a.flex.getX(i) : p.role === 'leaf' ? 1 : 0)) * 127)); }
      const x = g.index ? g.index.array : Uint32Array.from({ length: a.position.count }, (_, i) => i); for (const i of x) ind.push(b + i);
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), tinta: new Uint8Array(tinta), ind: new Uint32Array(ind) };
  };
  const enxugar = (g, alvo) => {
    let ind = g.ind; if (ind.length / 3 > alvo * 1.15) { [ind] = S.simplify(g.ind, g.pos, 3, Math.floor(alvo) * 3, .12, ['Permissive', 'Prune']); if (ind.length / 3 > alvo * 1.4) [ind] = S.simplifySloppy(g.ind, g.pos, 3, null, Math.floor(alvo) * 3, 1); }
    const de = new Map(), pos = [], nor = [], tinta = [], novo = new Uint16Array(ind.length); ind.forEach((v, i) => { let k = de.get(v); if (k === undefined) { k = de.size; de.set(v, k); pos.push(...[0, 1, 2].map(j => Math.max(-32767, Math.min(32767, Math.round(g.pos[v * 3 + j] * 8192))))); nor.push(...[0, 1, 2].map(j => Math.round(g.nor[v * 3 + j] * 127))); tinta.push(...g.tinta.subarray(v * 4, v * 4 + 4)); } novo[i] = k; }); return { n: de.size, ind: novo, pos: Int16Array.from(pos), nor: Int8Array.from(nor), tinta: Uint8Array.from(tinta) };
  };
  const guardar = g => { const planos = (u, passo) => { const l = u.length / passo, r = new Uint8Array(u.length); for (let c = 0; c < passo; c++) for (let i = 0; i < l; i++) r[c * l + i] = u[i * passo + c]; return r; }, b = v => new Uint8Array(v.buffer, v.byteOffset, v.byteLength); pecas.push(planos(b(g.pos), 6), planos(b(g.nor), 3), planos(g.tinta, 4), planos(b(g.ind), 2)); return [g.n, g.ind.length]; };
  for (const f of fichas) partes.push({ tronco: f.tronco, rasteira: f.rasteira, porRaio: false, raio: +modelRadius(f.modelos[0]).toFixed(3), modelos: f.modelos.map(m => { const cheio = juntar(modelParts(m), f.kind), pequeno = f.rasteira || /shrub|bush/.test(f.kind); const longe = farParts(m); return { perto: guardar(enxugar(cheio, pequeno ? 900 : PERTO)), longe: guardar(enxugar(longe?.length && longe[0].geometry ? juntar(longe, f.kind) : cheio, pequeno ? 220 : DISTANTE)) }; }) });
  const cores = Object.fromEntries(['rough', 'semi', 'fairway', 'fringe', 'green', 'sky', 'sand', 'water', 'rock', 'waterTint', 'tree', 'sunColor', 'sun'].map(k => [k, bio[k]]));
  // O que da o jeito do original: a paleta ja graduada, os outros chaos, a sombra tingida, a luz e a mata pintada ao longe.
  const { turfPalette } = await src('textures.js'), { groundTints } = await src('ground.js'), hex = v => '#' + new T.Color(v).getHexString();
  Object.assign(cores, Object.fromEntries(Object.entries(turfPalette(bio)).map(([k, v]) => [k, hex(v)])), { chaos: Object.fromEntries(Object.entries(groundTints(bio)).map(([k, v]) => [k, hex(v)])), sombra: bio.light?.shade ?? '#8494bc', volta: bio.light?.bounce ?? bio.rough, exposicao: bio.light?.exposure ?? 1, mata: bio.farForest?.colors ?? null });
  const j = Buffer.from(JSON.stringify({ cores, especies: partes })), t = Buffer.alloc(4); t.writeUInt32LE(j.length);
  const gz = gzipSync(Buffer.concat([t, j, ...pecas]), { level: 9 }); writeFileSync(join(assets, `${id}.arvores`), gz);
  console.log(`${id}: ${fichas.map(f => f.kind).join(' ')}; modelos ${(gz.length / 1024).toFixed(0)} KB`);
  console.log(JSON.stringify({ nome, buracos: resumo }));
}
