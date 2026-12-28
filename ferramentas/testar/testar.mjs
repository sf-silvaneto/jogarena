// Roda as verificacoes. Sem argumento, todas; com o nome de uma parte (partes.mjs), so as dela, como faz o GitHub. Quais partes uma mudanca pede: escolher-partes.mjs.
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RASCUNHOS } from '../rascunhos.mjs';
import { PARTES, RAPIDOS } from './partes.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const rodar = args => new Promise(ok => spawn(process.execPath, args, { cwd: raiz, stdio: 'inherit' }).on('exit', c => ok(c === 0)));
const testar = nome => { const [arquivo, ...args] = nome.split(' '); return rodar(['--disable-warning=ExperimentalWarning', `ferramentas/testar/testar-${arquivo}.mjs`, ...args]); };
const emFila = async nomes => { let bom = true; for (const n of nomes) bom = await testar(n) && bom; return bom; };
const tipos = () => Promise.all(['site', 'servidor', 'jogos/drift-na-serra', 'jogos/drift-no-lago', 'jogos/resgate-no-temporal', 'jogos/desenhe-e-corra', 'jogos/samurai-saltador', 'jogos/voo-na-costa', 'jogos/axolote-na-tinta', 'jogos/bike-na-ladeira', 'jogos/rasante-na-montanha', 'jogos/manobras-na-neve', 'jogos/kart-dos-bichos', 'jogos/rali-na-chuva', 'jogos/robos-no-subsolo', 'jogos/do-lago-ao-farol', 'jogos/saltos-no-canion', 'jogos/duelo-de-dragoes', 'jogos/vida-na-ilha', 'jogos/pesca-em-alto-mar', 'jogos/moto-a-mil', ...RASCUNHOS.map(id => `jogos/${id}`)].map(p => rodar(['node_modules/typescript/bin/tsc', '-p', p]))).then(r => r.every(Boolean)).then(ok => { console.log(ok ? 'ok  tipos' : 'FALHOU: tipos'); return ok; });

const parte = process.argv[2];
if (parte && !Object.hasOwn(PARTES, parte)) { console.error(`FALHOU: a parte "${parte}" nao existe. Use: ${Object.keys(PARTES).join(', ')}`); process.exit(1); }
const nomes = parte ? PARTES[parte] : [...RAPIDOS, 'defenda-o-fogo', 'drift-na-serra', 'drift-no-lago', 'tutorial', 'resgate-no-temporal', 'desenhe-e-corra', 'samurai-saltador', 'voo-na-costa', 'axolote-na-tinta', 'bike-na-ladeira', 'rasante-na-montanha', 'manobras-na-neve', 'molde', ...RASCUNHOS, 'publicados', 'site'], tem = n => nomes.includes(n);
const pesados = nomes.filter(n => !RAPIDOS.includes(n));
// Sem placa de video (GitHub), as partidas ocupam o processador inteiro e vao em fila.
// Com ela, Defenda o Fogo e Drift na Serra andam juntos, os mais pesados vem depois e as paginas nao esperam ninguem.
const partidas = process.env.SEM_GPU ? [emFila(pesados)] : [
  Promise.all(pesados.filter(n => n === 'defenda-o-fogo' || n === 'drift-na-serra').map(testar)).then(async r => await emFila(pesados.filter(n => !['defenda-o-fogo', 'drift-na-serra', 'site'].includes(n))) && r.every(Boolean)),
  tem('site') ? testar('site') : true,
];
const r = await Promise.all([!parte || parte === 'base' ? tipos() : true, ...nomes.filter(n => RAPIDOS.includes(n)).map(testar), ...partidas]);
process.exit(r.every(Boolean) ? 0 : 1);
