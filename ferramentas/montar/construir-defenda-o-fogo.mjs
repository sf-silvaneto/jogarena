// Junta jogos/defenda-o-fogo/src em uma unica pagina.
//   node ferramentas/montar/construir-defenda-o-fogo.mjs         -> public/jogar/defenda-o-fogo/index.html (versao publicada)
//   node ferramentas/montar/construir-defenda-o-fogo.mjs --dev   -> jogos/defenda-o-fogo/dev.html (com atalhos de teste)
import { copyFileSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';

import { REGRAS } from '../../jogos/cadastro.ts';
import { porCabecalho } from './cabecalho.mjs';
import { telaDeCarga } from './tela-de-carga.mjs';
import { porTelas } from './telas.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const jogo = join(raiz, 'jogos', 'defenda-o-fogo');
const dev = process.argv.includes('--dev');
const ler = p => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };

function three() {
  const src = ler(join(jogo, 'vendor', 'three.module.min.js'));
  const i = src.lastIndexOf('export{'), j = src.lastIndexOf('}');
  const pares = src.slice(i + 7, j).split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const [local, publico] = s.includes(' as ') ? s.split(' as ') : [s, s];
    return `${publico.trim()}:${local.trim()}`;
  });
  return `var THREE=(function(){${src.slice(0, i)}\nreturn {${pares.join(',')}};})();`;
}

function codigo() {
  const pasta = join(jogo, 'src');
  let js = readdirSync(pasta).filter(f => f.endsWith('.js')).sort().map(f => ler(join(pasta, f))).join('\n');
  exigir(js.split('/*__DEV__*/false').length === 2, 'marca __DEV__ nao encontrada');
  // Pecas comuns a todos os jogos, que aqui entram no mesmo arquivo. O que uma peca importa vem na terceira coluna, no lugar do import.
  const textos = JSON.stringify({ 'defenda-o-fogo': JSON.parse(ler(join(raiz, 'jogos', 'tutoriais.json')))['defenda-o-fogo'] });
  for (const [marca, arquivo, importado = ''] of [['ALBUM', 'album.ts', `const REGRAS = ${JSON.stringify(REGRAS)}, IDS = Object.keys(REGRAS);`], ['MISSOES', 'missoes.ts', `const { desafioDe, diaDeHoje, lerValor } = ALBUM, REGRAS = ${JSON.stringify(REGRAS)};`], ['ERRO', 'erro-no-meio.ts'], ['NITIDEZ', 'nitidez.ts'], ['SOM', 'som-geral.ts'], ['CONFORTO', 'conforto.ts'], ['MENU', 'menu-de-pausa.ts'], ['TUTORIAL', 'tutorial.ts', `const { colorir, metaDaPartida } = ALBUM, tutoriais = ${textos};`]]) {
    exigir(js.split(`/*__${marca}__*/null`).length === 2, `marca __${marca}__ nao encontrada`);
    const peca = stripTypeScriptTypes(ler(join(raiz, 'jogos', 'comum', arquivo))).replace(/^import .*$/gm, ''), nomes = [...peca.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]);
    js = js.replace(`/*__${marca}__*/null`, () => `(() => {\n${importado}\n${peca.replace(/^export /gm, '')}\nreturn { ${nomes.join(', ')} };\n})()`);
  }
  if (dev) js = js.replace('/*__DEV__*/false', 'true');
  return `(function(){\n'use strict';\n${js}\n})();`;
}

const a = three(), b = codigo();
exigir(!a.includes('</script') && !b.includes('</script'), 'o codigo nao pode conter </script');
// Confere a sintaxe: sem isto, um erro de digitacao iria ao ar sem aviso.
new Script(a, { filename: 'three' }); new Script(b, { filename: 'defenda-o-fogo' });
const pagina = porTelas(porCabecalho(ler(join(jogo, 'src', 'shell.html')), 'defenda-o-fogo'), 'defenda-o-fogo');
for (const m of ['/*__THREE__*/', '/*__GAME__*/', '/*__TELAS__*/', '<!--CARGA-->']) exigir(pagina.split(m).length === 2, `marca ${m} nao encontrada no shell.html`);
const html = pagina.replace('<!--CARGA-->', () => telaDeCarga('defenda-o-fogo', { id: 'load' })).replace('/*__TELAS__*/', () => ler(join(raiz, 'jogos', 'comum', 'telas.css')).trim()).replace('/*__THREE__*/', () => a).replace('/*__GAME__*/', () => b);
const saida = dev ? join(jogo, 'dev.html') : join(raiz, 'public', 'jogar', 'defenda-o-fogo', 'index.html');
mkdirSync(dirname(saida), { recursive: true });
writeFileSync(saida, html);
if (!dev) for (const f of ['carga.webp', 'carga-celular.webp']) copyFileSync(join(jogo, f), join(dirname(saida), f));
copyFileSync(join(raiz, 'node_modules/@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2'), join(dirname(saida), 'rubik.woff2'));
console.log(`${(html.length / 1024).toFixed(0)} KB -> ${saida}`);
