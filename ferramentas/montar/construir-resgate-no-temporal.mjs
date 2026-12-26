// Monta o Resgate no Temporal (TypeScript + three.js) com o Vite.
//   node ferramentas/montar/construir-resgate-no-temporal.mjs         -> public/jogar/resgate-no-temporal/ (versao publicada)
//   node ferramentas/montar/construir-resgate-no-temporal.mjs --dev   -> jogos/resgate-no-temporal/teste/ (com atalhos de teste)
import { readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { avisoDeCarga } from './aviso-de-carga.mjs';
import { comCabecalho } from './cabecalho.mjs';
import { comTelaDeCarga } from './tela-de-carga.mjs';
import { comTelas } from './telas.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), dev = process.argv.includes('--dev');
const saida = dev ? join(raiz, 'jogos', 'resgate-no-temporal', 'teste') : join(raiz, 'public', 'jogar', 'resgate-no-temporal');
await build({ root: join(raiz, 'jogos', 'resgate-no-temporal'), base: './', configFile: false, plugins: [comCabecalho('resgate-no-temporal'), comTelas('resgate-no-temporal'), comTelaDeCarga('resgate-no-temporal'), avisoDeCarga], publicDir: false, logLevel: 'warn', mode: dev ? 'teste' : 'production', build: { outDir: saida, emptyOutDir: true, target: 'safari14', minify: !process.env.LEGIVEL, chunkSizeWarningLimit: 1000, assetsInlineLimit: 0 } });
const kb = readdirSync(saida, { recursive: true }).map(f => statSync(join(saida, f))).reduce((s, f) => s + (f.isFile() ? f.size : 0), 0) / 1024;
console.log(`resgate-no-temporal: ${kb.toFixed(0)} KB -> ${saida}`);
