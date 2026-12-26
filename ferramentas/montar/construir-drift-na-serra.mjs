// Monta o Drift na Serra (TypeScript + three.js) com o Vite.
//   node ferramentas/montar/construir-drift-na-serra.mjs         -> public/jogar/drift-na-serra/ (versao publicada)
//   node ferramentas/montar/construir-drift-na-serra.mjs --dev   -> jogos/drift-na-serra/teste/ (com atalhos de teste)
import { readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { avisoDeCarga } from './aviso-de-carga.mjs';
import { comCabecalho } from './cabecalho.mjs';
import { comTelaDeCarga } from './tela-de-carga.mjs';
import { comTelas } from './telas.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), dev = process.argv.includes('--dev');
const saida = dev ? join(raiz, 'jogos', 'drift-na-serra', 'teste') : join(raiz, 'public', 'jogar', 'drift-na-serra');
await build({ root: join(raiz, 'jogos', 'drift-na-serra'), base: './', configFile: false, plugins: [comCabecalho('drift-na-serra'), comTelas('drift-na-serra'), comTelaDeCarga('drift-na-serra'), avisoDeCarga], publicDir: false, logLevel: 'warn', mode: dev ? 'teste' : 'production', build: { outDir: saida, emptyOutDir: true, target: 'safari14', chunkSizeWarningLimit: 1000, assetsInlineLimit: 0 } });
const kb = readdirSync(saida, { recursive: true }).map(f => statSync(join(saida, f))).reduce((s, f) => s + (f.isFile() ? f.size : 0), 0) / 1024;
console.log(`drift-na-serra: ${kb.toFixed(0)} KB -> ${saida}`);
