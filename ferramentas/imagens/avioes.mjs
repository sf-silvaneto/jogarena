// Prepara os modelos do Voo na Costa a partir do original (Flyby, de RafalOfficial): tira as pecas que so apareciam quando o aviao quebrava e comprime.
//   node ferramentas/imagens/avioes.mjs <pasta com os .glb do original>   -> jogos/voo-na-costa/assets/<aviao>.bin
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const pasta = process.argv[2], saida = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'jogos', 'voo-na-costa', 'assets');
if (!pasta) throw new Error('Diga a pasta com os modelos do original.');
for (const id of ['kestrel', 'moth', 'finch', 'marlin', 'vector']) {
  const b = readFileSync(join(pasta, `${id}.glb`)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  if (j.bufferViews.some(v => v.buffer)) throw new Error(`${id}: esperava um arquivo de dados so`);
  // Nos que ficam, com os numeros refeitos.
  const fica = j.nodes.map(q => !/^Rupture/.test(q.extras?.fragment ?? '')), novo = new Map(); fica.forEach((f, i) => { if (f) novo.set(i, novo.size); });
  j.nodes = j.nodes.filter((_, i) => fica[i]).map(q => (q.children ? { ...q, children: q.children.filter(c => fica[c]).map(c => novo.get(c)) } : q));
  for (const c of j.scenes) c.nodes = c.nodes.filter(i => fica[i]).map(i => novo.get(i));
  const refaz = (lista, usados) => { const m = new Map([...new Set(usados)].sort((x, y) => x - y).map((v, i) => [v, i])); return [[...m.keys()].map(i => lista[i]), m]; };
  let m; [j.meshes, m] = refaz(j.meshes, j.nodes.filter(q => q.mesh !== undefined).map(q => q.mesh)); for (const q of j.nodes) if (q.mesh !== undefined) q.mesh = m.get(q.mesh);
  const partes = j.meshes.flatMap(x => x.primitives); [j.accessors, m] = refaz(j.accessors, partes.flatMap(p => [p.indices, ...Object.values(p.attributes)]));
  for (const p of partes) { p.indices = m.get(p.indices); for (const k in p.attributes) p.attributes[k] = m.get(p.attributes[k]); }
  [j.bufferViews, m] = refaz(j.bufferViews, j.accessors.map(a => a.bufferView)); for (const a of j.accessors) a.bufferView = m.get(a.bufferView);
  const dados = []; let onde = 0;
  for (const v of j.bufferViews) { const d = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength); dados.push(d, Buffer.alloc((4 - d.length % 4) % 4)); v.byteOffset = onde; onde += d.length + (4 - d.length % 4) % 4; }
  j.buffers = [{ byteLength: onde }]; let texto = Buffer.from(JSON.stringify(j)); texto = Buffer.concat([texto, Buffer.alloc((4 - texto.length % 4) % 4, ' ')]);
  const cab = Buffer.alloc(20), meio = Buffer.alloc(8); cab.write('glTF'); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(28 + texto.length + onde, 8); cab.writeUInt32LE(texto.length, 12); cab.write('JSON', 16); meio.writeUInt32LE(onde); meio.write('BIN\0', 4);
  const pronto = gzipSync(Buffer.concat([cab, texto, meio, ...dados]), { level: 9 }); writeFileSync(join(saida, `${id}.bin`), pronto);
  console.log(id, (b.length / 1024).toFixed(0), 'KB ->', (pronto.length / 1024).toFixed(0), 'KB');
}
