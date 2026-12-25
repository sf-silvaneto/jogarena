// Roda as verificacoes ao mesmo tempo; elas nao dependem uma da outra.
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const rodar = args => new Promise(ok => spawn(process.execPath, args, { cwd: raiz, stdio: 'inherit' }).on('exit', c => ok(c === 0)));
// Sem placa de video (GitHub), as partidas ocupam o processador inteiro: as paginas esperam a vez.
const brasa = rodar(['ferramentas/testar-brasa.mjs']);
const poeira = (process.env.SEM_GPU ? brasa : Promise.resolve()).then(() => rodar(['ferramentas/testar-poeira.mjs']));
// O Cerejeira Drift e o mais pesado: espera os outros dois.
const cerejeira = Promise.all([brasa, poeira]).then(() => rodar(['ferramentas/testar-cerejeira.mjs']));
const tutorial = cerejeira.then(() => rodar(['ferramentas/testar-tutorial.mjs'])), mar = tutorial.then(() => rodar(['ferramentas/testar-mar-bravo.mjs']));
const partidas = Promise.all([brasa, poeira, cerejeira, tutorial, mar]).then(r => r.every(Boolean));
const paginas = (process.env.SEM_GPU ? partidas : Promise.resolve()).then(() => rodar(['ferramentas/testar-site.mjs']));
const r = await Promise.all([
  Promise.all(['site', 'servidor', 'jogos/poeira', 'jogos/cerejeira', 'jogos/mar-bravo'].map(p => rodar(['node_modules/typescript/bin/tsc', '-p', p]))).then(r => r.every(Boolean)).then(ok => { console.log(ok ? 'ok  tipos' : 'FALHOU: tipos'); return ok; }),
  rodar(['--disable-warning=ExperimentalWarning', 'ferramentas/testar-api.mjs']),
  rodar(['--disable-warning=ExperimentalWarning', 'ferramentas/testar-progresso.mjs']),
  rodar(['ferramentas/testar-fluxo.mjs']),
  rodar(['ferramentas/testar-docs.mjs']),
  rodar(['ferramentas/testar-album.mjs']),
  partidas,
  paginas,
]);
process.exit(r.every(Boolean) ? 0 : 1);
