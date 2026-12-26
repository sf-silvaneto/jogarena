// Monta o Mar Bravo (TypeScript + three.js) com o Vite.
//   node ferramentas/construir-mar-bravo.mjs         -> public/jogar/mar-bravo/ (versao publicada)
//   node ferramentas/construir-mar-bravo.mjs --dev   -> jogos/mar-bravo/teste/ (com atalhos de teste)
import { readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { avisoDeCarga } from './aviso-de-carga.mjs';
import { comCabecalho } from './cabecalho.mjs';
import { comTelaDeCarga } from './tela-de-carga.mjs';
import { comTelas } from './telas.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), dev = process.argv.includes('--dev');
const saida = dev ? join(raiz, 'jogos', 'mar-bravo', 'teste') : join(raiz, 'public', 'jogar', 'mar-bravo');
await build({ root: join(raiz, 'jogos', 'mar-bravo'), base: './', configFile: false, plugins: [comCabecalho('mar-bravo'), comTelas('mar-bravo'), comTelaDeCarga('mar-bravo'), avisoDeCarga], publicDir: false, logLevel: 'warn', mode: dev ? 'teste' : 'production', build: { outDir: saida, emptyOutDir: true, target: 'safari14', minify: !process.env.LEGIVEL, chunkSizeWarningLimit: 1000, assetsInlineLimit: 0 } });
const kb = readdirSync(saida, { recursive: true }).map(f => statSync(join(saida, f))).reduce((s, f) => s + (f.isFile() ? f.size : 0), 0) / 1024;
console.log(`mar-bravo: ${kb.toFixed(0)} KB -> ${saida}`);
