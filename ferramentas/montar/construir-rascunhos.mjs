// Monta os jogos em construcao (jogos/<id>/rascunho.ts), para jogar no computador e na previa do PR.
// Na publicacao da main eles ficam de fora: jogo pela metade nunca vai para o site principal.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RASCUNHOS } from '../rascunhos.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const rodar = (...args) => { const { status } = spawnSync(process.execPath, args, { cwd: raiz, stdio: 'inherit' }); if (status) process.exit(status); };
if (process.env.CF_PAGES_BRANCH === 'main') { if (RASCUNHOS.length) console.log(`em construcao, fora do site principal: ${RASCUNHOS.join(', ')}`); }
else for (const id of RASCUNHOS) { rodar('node_modules/typescript/bin/tsc', '-p', `jogos/${id}`); rodar(`ferramentas/montar/construir-${id}.mjs`, ...process.argv.slice(2)); }
