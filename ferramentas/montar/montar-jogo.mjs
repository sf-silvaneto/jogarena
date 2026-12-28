// A montagem dos jogos em TypeScript que usam as telas comuns sem nada de especial. Cada construir-<id>.mjs chama esta.
// O Drift no Lago, que comprime e parte os arquivos dele, tem a propria montagem.
import { readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { carregarRascunho, comRascunho } from '../rascunhos.mjs';
import { avisoDeCarga } from './aviso-de-carga.mjs';
import { comCabecalho } from './cabecalho.mjs';
import { comTelaDeCarga } from './tela-de-carga.mjs';
import { comTelas } from './telas.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** `plugins` e `alvo`: para o jogo que comprime os arquivos ou so abre em navegador novo.
 * `carga` vai para tela-de-carga.mjs: { certa: true } para o jogo que informa quanto ja baixou. Com --dev na linha de comando, sai em jogos/<id>/teste/, com os atalhos de teste. Sem ele, em public/jogar/<id>/. */
export async function montarJogo(id, dev = process.argv.includes('--dev'), carga = {}, { plugins = [], alvo = 'safari14' } = {}) {
  const rascunho = await carregarRascunho(id), saida = dev ? join(raiz, 'jogos', id, 'teste') : join(raiz, 'public', 'jogar', id);
  await build({
    root: join(raiz, 'jogos', id), base: './', worker: { format: 'es' }, configFile: false, publicDir: false, logLevel: 'warn', mode: dev ? 'teste' : 'production',
    plugins: [rascunho && comRascunho(id), comCabecalho(id), comTelas(id), comTelaDeCarga(id, carga), avisoDeCarga, ...plugins],
    build: { outDir: saida, emptyOutDir: true, target: alvo, minify: !process.env.LEGIVEL, chunkSizeWarningLimit: 1000, assetsInlineLimit: 0 },
  });
  const kb = readdirSync(saida, { recursive: true }).map(f => statSync(join(saida, f))).reduce((s, f) => s + (f.isFile() ? f.size : 0), 0) / 1024;
  console.log(`${id}${rascunho ? ' (em construcao)' : ''}: ${kb.toFixed(0)} KB -> ${saida}`);
}
