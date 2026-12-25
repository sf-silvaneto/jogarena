// Confere as regras de docs/fluxo-git.md.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { PARTES } from './partes.mjs';
import { ajustarMensagem, conferirPr } from './conferir-fluxo.mjs';

const b = 'funcionalidade/12-medir-visitas';
assert.equal(ajustarMensagem('Conta partidas\n\nMotivo', b).texto, 'Conta partidas (#12)\n\nMotivo');
assert.equal(ajustarMensagem('Conta partidas (#9)', b).texto, 'Conta partidas (#9)');
assert.equal(ajustarMensagem('Merge branch x', 'main').texto, 'Merge branch x');
assert.equal(ajustarMensagem('# comentario do Git\nConta partidas', b).texto, '# comentario do Git\nConta partidas (#12)');
assert.equal(ajustarMensagem('ã'.repeat(72), b).erro, undefined);
assert.match(ajustarMensagem('a'.repeat(73), b).erro, /73 letras/);
for (const ruim of ['main', 'funcionalidade/medir', 'Funcionalidade/12-medir', 'outra/12-medir', '']) assert.match(ajustarMensagem('Conta', ruim).erro, /número/);
assert.deepEqual(conferirPr(b, 'Resumo\nCloses #12'), []);
assert.deepEqual(conferirPr(b, 'Refs #12 e closes #3'), []);
assert.equal(conferirPr(b, 'Closes #13').length, 1);
assert.equal(conferirPr(b, '<!-- Closes #12 -->').length, 1);
assert.equal(conferirPr('teste', '').length, 2);
// Nenhum teste fica de fora do GitHub, e a rotina de la usa as mesmas partes.
const nomes = Object.values(PARTES).flat(), arquivos = readdirSync('ferramentas').flatMap(f => f.match(/^testar-(.+)\.mjs$/)?.[1] ?? []);
assert.deepEqual([...new Set(nomes.map(n => n.split(' ')[0]))].sort(), arquivos.sort(), 'teste fora de ferramentas/partes.mjs');
assert.deepEqual(nomes.filter(n => n.startsWith('mar-bravo')).sort(), ['mar-bravo 1', 'mar-bravo 2']);
assert.deepEqual(readFileSync('.github/workflows/testes.yml', 'utf8').match(/parte: \[(.+)\]/)[1].split(', '), Object.keys(PARTES), 'as partes do GitHub nao batem');
console.log('ok  fluxo do Git');
