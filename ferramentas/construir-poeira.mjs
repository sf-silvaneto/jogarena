// Monta o Poeira (TypeScript + three.js) com o Vite.
//   node ferramentas/construir-poeira.mjs         -> public/jogar/poeira/ (versao publicada)
//   node ferramentas/construir-poeira.mjs --dev   -> jogos/poeira/teste/ (com atalhos de teste)
import { readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { avisoDeCarga } from './aviso-de-carga.mjs';
import { comCabecalho } from './cabecalho.mjs';
import { comTelaDeCarga } from './tela-de-carga.mjs';
import { comTelas } from './telas.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), dev = process.argv.includes('--dev');
const saida = dev ? join(raiz, 'jogos', 'poeira', 'teste') : join(raiz, 'public', 'jogar', 'poeira');
await build({ root: join(raiz, 'jogos', 'poeira'), base: './', configFile: false, plugins: [comCabecalho('poeira'), comTelas('poeira'), comTelaDeCarga('poeira'), avisoDeCarga], publicDir: false, logLevel: 'warn', mode: dev ? 'teste' : 'production', build: { outDir: saida, emptyOutDir: true, target: 'safari14', chunkSizeWarningLimit: 1000, assetsInlineLimit: 0 } });
const kb = readdirSync(saida, { recursive: true }).map(f => statSync(join(saida, f))).reduce((s, f) => s + (f.isFile() ? f.size : 0), 0) / 1024;
console.log(`poeira: ${kb.toFixed(0)} KB -> ${saida}`);
