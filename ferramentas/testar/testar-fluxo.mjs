// Confere as regras de docs/guias/fluxo-git.md.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { PARTES } from './partes.mjs';
import { ajustarMensagem, conferirPr } from '../conferir-fluxo.mjs';
import { comNovaTentativa } from './tutorial-visto.mjs';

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
const nomes = Object.values(PARTES).flat(), arquivos = readdirSync('ferramentas/testar').flatMap(f => f.match(/^testar-(.+)\.mjs$/)?.[1] ?? []);
assert.deepEqual([...new Set(nomes.map(n => n.split(' ')[0]))].sort(), arquivos.sort(), 'teste fora de ferramentas/testar/partes.mjs');
assert.deepEqual(nomes.filter(n => n.startsWith('resgate-no-temporal')).sort(), ['resgate-no-temporal 1', 'resgate-no-temporal 2']);
assert.deepEqual(readFileSync('.github/workflows/testes.yml', 'utf8').match(/parte: \[(.+)\]/)[1].split(', '), Object.keys(PARTES), 'as partes do GitHub nao batem');
// A foto que o Chrome do GitHub nao entrega ganha outra chance; erro de verdade derruba na hora.
const falhar = (vezes, msg) => { let n = 0; return { tirar: async () => { if (n++ < vezes) throw new Error(msg); return 'foto'; }, quantas: () => n }; };
const chrome = 'Protocol error (Page.captureScreenshot): Unable to capture screenshot', falar = console.log;
console.log = () => {};
try {
  const passa = falhar(2, chrome), insiste = falhar(9, chrome), outro = falhar(1, 'Timeout 30000ms exceeded');
  assert.equal(await comNovaTentativa(passa.tirar, 0), 'foto');
  await assert.rejects(comNovaTentativa(insiste.tirar, 0), /Unable to capture/); assert.equal(insiste.quantas(), 3);
  await assert.rejects(comNovaTentativa(outro.tirar, 0), /Timeout/); assert.equal(outro.quantas(), 1);
} finally { console.log = falar; }
console.log('ok  fluxo do Git');
