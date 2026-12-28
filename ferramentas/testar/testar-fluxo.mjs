// Confere as regras de docs/guias/fluxo-git.md.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { IDS } from '../../jogos/cadastro.ts';
import { NO_SITE, PARTES, TUTORIAIS, jogosNovos, partesDe } from './partes.mjs';
import { escolhe } from './provas.mjs';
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
assert.equal(new Set(nomes).size, nomes.length, 'o mesmo teste em duas partes');
// Teste dividido: cada prova roda uma vez, e so uma, inclusive as que ainda vao ser escritas.
for (const t of new Set(nomes.map(n => n.split(' ')[0]))) {
  const l = nomes.filter(n => n.split(' ')[0] === t).map(n => n.split(' ')[1]);
  for (let i = 0; i < 60; i++) assert.equal(l.filter(p => escolhe(p, i)).length, 1, `a prova ${i} de ${t} nao roda exatamente uma vez`);
}
const rotina = readFileSync('.github/workflows/testes.yml', 'utf8');
assert.ok(rotina.includes('escolher-partes.mjs') && rotina.includes('fromJSON(needs.escolher.outputs.partes)'), 'o GitHub nao usa as partes de partes.mjs');
assert.match(rotina, /schedule:\n\s+- cron: '\d+ \d+ \* \* \d'/, 'falta a semana com todos os testes');
// Que partes cada mudanca pede. Na duvida, todas.
const TODAS = Object.keys(PARTES), pede = (...f) => partesDe(f).join();
for (const f of ['jogos/cadastro.ts', 'jogos/comum/pausa.ts', 'jogos/tutoriais.json', 'package.json', 'package-lock.json', '.node-version', '.github/workflows/testes.yml', 'ferramentas/montar/telas.mjs', 'ferramentas/testar/jogo-de-teste.mjs', 'ferramentas/servidor.mjs', 'pasta-nova/x.ts', 'jogos/jogo-que-nao-existe/x.ts']) assert.deepEqual(partesDe(['docs/README.md', f]), TODAS, `${f} precisa rodar tudo`);
assert.deepEqual(partesDe([]), TODAS);
assert.equal(pede('docs/progresso.md', 'README.md', 'ferramentas/imagens/artes.mjs'), 'base');
// Mexer nas regras das partes so pede a base: o proprio fluxo confere as regras.
assert.equal(pede('ferramentas/testar/partes.mjs'), 'base'); assert.equal(pede('ferramentas/testar/testar.mjs'), 'base');
assert.equal(pede('site/src/site.css', 'servidor/ranking.ts', 'public/img/logo.svg'), 'base,site');
assert.equal(pede('jogos/samurai-saltador/src/jogo.ts', 'docs/jogos/samurai-saltador.md'), 'base,site,publicados-1,tutorial-1,samurai');
assert.equal(pede('ferramentas/testar/testar-tutorial.mjs'), 'base,tutorial-1,tutorial-2,tutorial-3,tutorial-4,tutorial-5,tutorial-6');
for (const id of IDS) { const l = partesDe([`jogos/${id}/src/x.ts`]); assert.ok(l.length > 3 && l.length < TODAS.length && Object.keys(PARTES).every(k => l.includes(k) === (['base', 'site'].includes(k) || PARTES[k].some(n => n.split(' ')[0] === 'tutorial' && escolhe(n.split(' ')[1], TUTORIAIS.indexOf(id))) || PARTES[k].some(n => n.split(' ')[0] === 'publicados' && !NO_SITE.includes(id) && escolhe(n.split(' ')[1], IDS.filter(j => !NO_SITE.includes(j)).indexOf(id))) || PARTES[k].some(n => n.split(' ')[0] === id))), `partes erradas para ${id}`); }
assert.deepEqual([...TUTORIAIS].sort(), [...IDS].sort(), 'jogo sem prova de tutorial em partes.mjs');
// Jogo novo: so ele, o site e o Defenda o Fogo. Se tambem mexe no que os jogos usam para rodar, tudo.
const entrada = ['A\tjogos/manobras-na-neve/index.html', 'A\tjogos/manobras-na-neve/src/jogo.ts', 'M\tjogos/cadastro.ts', 'M\tjogos/comum/album.ts', 'M\tpackage.json', 'M\tferramentas/testar/testar-tutorial.mjs', 'M\tpublic/jogar/defenda-o-fogo/index.html', 'M\tsite/src/jogos.ts'], nomesDe = l => l.map(x => x.split('\t')[1]);
assert.deepEqual(jogosNovos(entrada), ['manobras-na-neve']); assert.deepEqual(jogosNovos(['D\tjogos/samurai-saltador/rascunho.ts', 'M\tjogos/voo-na-costa/index.html']), ['samurai-saltador']);
assert.equal(partesDe(nomesDe(entrada), jogosNovos(entrada)).join(), 'base,site,publicados-2,tutorial-3,fogo,neve');
for (const f of ['jogos/comum/menu-de-pausa.ts', 'package-lock.json', 'ferramentas/montar/telas.mjs']) assert.deepEqual(partesDe([...nomesDe(entrada), f], jogosNovos(entrada)), TODAS, f);
// A escolha so vale porque um jogo nao usa codigo de outro, nem do portal ou do servidor. Se isso mudar, reveja partes.mjs.
const codigo = pasta => readdirSync(pasta, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && /\.(ts|tsx|js|mjs)$/.test(f.name) && !/[\\/](teste|assets|fotos)([\\/]|$)/.test(f.parentPath)).map(f => `${f.parentPath}/${f.name}`.replaceAll('\\', '/'));
const importa = f => [...readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)].map(m => new URL(m[1], `file:///${f}`).pathname.slice(1));
for (const pasta of [...IDS.map(id => `jogos/${id}`), 'jogos/comum']) if (existsSync(pasta)) for (const f of codigo(pasta)) for (const alvo of importa(f)) assert.ok(alvo.startsWith(pasta + '/') || alvo.startsWith('jogos/comum/') || /^jogos\/[^/]+$/.test(alvo), `${f} importa ${alvo}: um jogo so pode usar a pasta dele e jogos/comum`);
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
