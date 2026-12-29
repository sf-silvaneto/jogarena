// Monta o Drift no Lago (TypeScript + three.js) com o Vite.
//   node ferramentas/montar/construir-drift-no-lago.mjs         -> public/jogar/drift-no-lago/ (versao publicada)
//   node ferramentas/montar/construir-drift-no-lago.mjs --dev   -> jogos/drift-no-lago/teste/ (com atalhos de teste)
import { readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { avisoDeCarga } from './aviso-de-carga.mjs';
import { comCabecalho } from './cabecalho.mjs';
import { comTelaDeCarga } from './tela-de-carga.mjs';
import { comTelas } from './telas.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), dev = process.argv.includes('--dev');
const saida = dev ? join(raiz, 'jogos', 'drift-no-lago', 'teste') : join(raiz, 'public', 'jogar', 'drift-no-lago');
// A Cloudflare nao comprime modelos. Vao em gzip, e assetBlob (sceneAssets.ts) abre.
const modelosEmGzip = { name: 'modelos-em-gzip', generateBundle(_, b) { for (const a of Object.values(b)) if (a.type === 'asset' && /\.(glb|bin)$/.test(a.fileName)) a.source = gzipSync(a.source, { level: 9 }); } };
await build({ root: join(raiz, 'jogos', 'drift-no-lago'), base: './', worker: { format: 'es' }, configFile: false, plugins: [comCabecalho('drift-no-lago'), comTelas('drift-no-lago'), comTelaDeCarga('drift-no-lago', { id: 'loading', certa: true, fechada: true }), avisoDeCarga, modelosEmGzip], publicDir: false, logLevel: 'warn', mode: dev ? 'teste' : 'production', build: { outDir: saida, emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 1500, assetsInlineLimit: 0 } });
const arquivos = readdirSync(saida, { recursive: true }).map(f => ({ f, s: statSync(join(saida, f)) })).filter(a => a.s.isFile());
// A Cloudflare recusa arquivo com mais de 25 MiB.
for (const { f, s } of arquivos) if (s.size > 24 * 1048576) throw new Error(`${f} passa do limite da Cloudflare`);
console.log(`drift-no-lago: ${arquivos.length} arquivos, ${(arquivos.reduce((t, a) => t + a.s.size, 0) / 1048576).toFixed(0)} MB -> ${saida}`);
