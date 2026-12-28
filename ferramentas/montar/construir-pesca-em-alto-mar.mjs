// Monta o jogo Pesca em Alto-Mar com o Vite.
//   node ferramentas/montar/construir-pesca-em-alto-mar.mjs         -> public/jogar/pesca-em-alto-mar/ (versao publicada)
//   node ferramentas/montar/construir-pesca-em-alto-mar.mjs --dev   -> jogos/pesca-em-alto-mar/teste/ (com atalhos de teste)
import { gzipSync } from 'node:zlib';
import { montarJogo } from './montar-jogo.mjs';

// A Cloudflare nao comprime modelos nem dados. Vao em gzip, e src/mar/core/arquivos.js abre. As nuvens ja sao comprimidas.
const emGzip = { name: 'modelos-em-gzip', generateBundle(_, b) { for (const a of Object.values(b)) if (a.type === 'asset' && /\.(glb|bin|json)$/.test(a.fileName) && !(a.source[0] === 0x1f && a.source[1] === 0x8b)) a.source = gzipSync(a.source, { level: 9 }); } };
// So abre em navegador com WebGPU, que ja entende o JavaScript mais novo.
await montarJogo('pesca-em-alto-mar', undefined, { certa: true }, { plugins: [emGzip], alvo: 'es2022' });
