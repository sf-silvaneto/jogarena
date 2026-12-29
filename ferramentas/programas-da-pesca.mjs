// Grava a lista dos programas da placa de video da Pesca em Alto-Mar, em jogos/pesca-em-alto-mar/assets/programas.json.
// O jogo pede todos logo que a placa abre (src/mar/engine/gpu/Programas.js), e a abertura fica mais curta. Lista velha nao muda a
// imagem, so atrasa a abertura. Rode com `node ferramentas/programas-da-pesca.mjs` quando mudar texto WGSL do jogo; precisa do
// Chrome com WebGPU. `testar.mjs mar` avisa quando o texto mudou e a lista nao.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), JOGO = join(raiz, 'jogos/pesca-em-alto-mar'), PARTES = ['vertex', 'fragment', 'compute'];
export const ARQUIVO = join(JOGO, 'assets/programas.json');
/** Resumo de todo arquivo do jogo que tem texto de programa. Muda quando algum deles muda. */
export function origemDosProgramas() {
  const h = createHash('sha256'), pasta = join(JOGO, 'src/mar');
  for (const f of readdirSync(pasta, { recursive: true }).map(f => f.replaceAll('\\', '/')).sort()) if (f.endsWith('.js')) for (const b of readFileSync(join(pasta, f), 'utf8').replaceAll('\r', '').match(/\/\* wgsl \*\/\s*`[^`]*`/g) ?? []) h.update(b);
  return h.digest('hex').slice(0, 16);
}

/** Guarda cada programa pedido, com o texto e os layouts no lugar dos objetos da placa. Roda dentro da pagina. */
function espiar() {
  const lista = window.__programas = [], D = GPUDevice.prototype, de = new WeakMap(), troca = (n, guardar) => { const o = D[n]; D[n] = function (x) { const r = o.call(this, x); de.set(r, guardar(x)); return r; }; };
  troca('createShaderModule', x => x.code); troca('createBindGroupLayout', x => JSON.parse(JSON.stringify(x.entries))); troca('createPipelineLayout', x => x.bindGroupLayouts.map(l => de.get(l)));
  for (const n of ['createRenderPipeline', 'createComputePipeline', 'createRenderPipelineAsync', 'createComputePipelineAsync']) {
    const o = D[n]; D[n] = function (x) { if (x.layout !== 'auto') { const p = { ...x, layout: de.get(x.layout) }; for (const k of ['vertex', 'fragment', 'compute']) if (x[k]) p[k] = { ...x[k], module: de.get(x[k].module) }; lista.push(JSON.parse(JSON.stringify(p))); } return o.call(this, x); };
  }
}

/** Os textos repetem quase tudo: guarda as linhas uma vez e, para cada texto, de onde ate onde copiar. */
export function semRepetir(textos) {
  const linhas = [], onde = new Map();
  const codigos = textos.map(texto => {
    const l = texto.split('\n'), c = []; let novas = -1;
    for (let i = 0; i < l.length;) {
      let melhor = 0, de = 0; for (const p of onde.get(l[i]) ?? []) { let n = 1; while (i + n < l.length && p + n < linhas.length && linhas[p + n] === l[i + n]) n++; if (n > melhor) { melhor = n; de = p; } }
      if (melhor) { c.push(de, melhor); i += melhor; novas = -1; continue; }
      if (novas < 0) { c.push(linhas.length, 0); novas = c.length - 1; }
      c[novas]++; onde.set(l[i], [...onde.get(l[i]) ?? [], linhas.length]); linhas.push(l[i++]);
    }
    return c;
  });
  return { linhas, codigos };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { abrirTeste } = await import('./testar/jogo-de-teste.mjs'), t = await abrirTeste('pesca-em-alto-mar');
  try {
    const p = await (await t.nav.newContext({ viewport: { width: 1366, height: 768 } })).newPage(); await p.addInitScript(espiar);
    await p.route('**/programas*.json', r => r.fulfill({ body: '{}' })); // sem a lista velha, para gravar so o que o jogo pede
    await p.goto(t.base + '#livre=1&direto=1'); await p.waitForFunction(() => document.getElementById('carga')?.hidden, null, { timeout: 90000 }); await p.waitForTimeout(4000);
    const { vistos, marca } = await p.evaluate(async () => ({ vistos: window.__programas, marca: window.__app.gpu.marca }));
    const unicos = [...new Map(vistos.map(({ label, ...x }) => [JSON.stringify(x), { label, ...x }])).values()], texto = x => (x.fragment ?? x.vertex ?? x.compute).module;
    // A agua e a mais demorada e vai na frente; os outros, do texto maior ao menor.
    const peso = x => (x.label.startsWith('water') ? 1e9 : 0) + texto(x).length; unicos.sort((a, b) => peso(b) - peso(a));
    const textos = [], grupos = [], indice = (l, v) => { const i = l.indexOf(v); return i < 0 ? l.push(v) - 1 : i; };
    const programas = unicos.map(x => { const r = { ...x, layout: x.layout.map(g => indice(grupos, JSON.stringify(g))) }; for (const k of PARTES) if (x[k]) r[k] = { ...x[k], module: indice(textos, x[k].module) }; return r; });
    const { linhas, codigos } = semRepetir(textos);
    writeFileSync(ARQUIVO, JSON.stringify({ origem: origemDosProgramas(), marca, linhas, codigos, grupos: grupos.map(g => JSON.parse(g)), programas }) + '\n');
    console.log(`${programas.length} programas, ${textos.length} textos em ${linhas.length} linhas. Placa: ${marca}`);
  } finally { await t.fechar(); }
}
