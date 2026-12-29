// Roda as verificacoes. Sem argumento, todas; com o nome de uma parte (partes.mjs), so as dela, como faz o GitHub. Quais partes uma mudanca pede: escolher-partes.mjs.
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { RASCUNHOS } from '../rascunhos.mjs';
import { IDS } from '../../jogos/cadastro.ts';
import { PARTES, RAPIDOS } from './partes.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const rodar = args => new Promise(ok => spawn(process.execPath, args, { cwd: raiz, stdio: 'inherit' }).on('exit', c => ok(c === 0)));
const testar = nome => { const [arquivo, ...args] = nome.split(' '); return rodar(['--disable-warning=ExperimentalWarning', `ferramentas/testar/testar-${arquivo}.mjs`, ...args]); };
const emFila = async nomes => { let bom = true; for (const n of nomes) bom = await testar(n) && bom; return bom; };
// A lista sai do cadastro (IDS): jogo novo no cadastro ja entra sozinho. So os jogos com tsconfig.json (todos menos o Defenda o Fogo) passam pelo tsc.
const TIPOS = ['site', 'servidor', ...IDS.filter(id => existsSync(join(raiz, 'jogos', id, 'tsconfig.json'))).map(id => `jogos/${id}`), ...RASCUNHOS.map(id => `jogos/${id}`)];
const tipos = () => Promise.all(TIPOS.map(p => rodar(['node_modules/typescript/bin/tsc', '-p', p]))).then(r => r.every(Boolean)).then(ok => { console.log(ok ? 'ok  tipos' : 'FALHOU: tipos'); return ok; });

const parte = process.argv[2];
if (parte && !Object.hasOwn(PARTES, parte)) { console.error(`FALHOU: a parte "${parte}" nao existe. Use: ${Object.keys(PARTES).join(', ')}`); process.exit(1); }
// Sem nome de parte (rodar tudo), os jogos tambem saem do cadastro. Os que nao sao jogo vem escritos aqui.
const nomes = parte ? PARTES[parte] : [...RAPIDOS, ...IDS, 'tutorial', 'molde', ...RASCUNHOS, 'publicados', 'painel', 'controle', 'site'], tem = n => nomes.includes(n);
const pesados = nomes.filter(n => !RAPIDOS.includes(n));
// Sem placa de video (GitHub), as partidas ocupam o processador inteiro e vao em fila.
// Com ela, Defenda o Fogo e Drift na Serra andam juntos, os mais pesados vem depois e as paginas nao esperam ninguem.
const partidas = process.env.SEM_GPU ? [emFila(pesados)] : [
  Promise.all(pesados.filter(n => n === 'defenda-o-fogo' || n === 'drift-na-serra').map(testar)).then(async r => await emFila(pesados.filter(n => !['defenda-o-fogo', 'drift-na-serra', 'site'].includes(n))) && r.every(Boolean)),
  tem('site') ? testar('site') : true,
];
const r = await Promise.all([!parte || parte === 'base' ? tipos() : true, ...nomes.filter(n => RAPIDOS.includes(n)).map(testar), ...partidas]);
process.exit(r.every(Boolean) ? 0 : 1);
