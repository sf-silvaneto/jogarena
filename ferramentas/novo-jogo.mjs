// Comeca um jogo no padrao da Jogarena, a partir de ferramentas/molde/. O passo a passo esta em docs/guias/novo-jogo.md.
//   npm run novo-jogo separa-lixo "Separe o Lixo"    cria o jogo, em construcao, com um exemplo que ja roda
//   npm run novo-jogo falta separa-lixo              diz o que falta para ele entrar no site
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IDS } from '../jogos/cadastro.ts';
import { faltaCadastrar, medido, semMelhoria } from './o-que-falta.mjs';
import { RASCUNHOS } from './rascunhos.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), molde = join(raiz, 'ferramentas', 'molde');
const parar = msg => { console.error(msg); process.exit(1); };
const [primeiro, segundo] = process.argv.slice(2);
const USO = 'Use: npm run novo-jogo <id> "Nome do Jogo"\n     npm run novo-jogo falta <id>\nO <id> tem so letras minusculas, numeros e hifen, como separa-lixo.';

function falta(id) {
  if (!IDS.includes(id) && !RASCUNHOS.includes(id)) parar(`Nao achei o jogo "${id}". Em construcao: ${RASCUNHOS.join(', ') || 'nenhum'}.`);
  const l = faltaCadastrar(id).map(({ arquivo, oQue }) => [arquivo, oQue.replaceAll('**', '').replaceAll('`', '')]);
  for (const f of [`${id}-figurinha.webp`, `${id}-arte.webp`, `${id}-arte-grande.webp`, `${id}-arte-celular.webp`, `capa-${id}-link-2.jpg`]) if (!existsSync(join(raiz, 'public/img', f))) l.push([`public/img/${f}`, `Foto do jogo: node ferramentas/imagens/fotos-${id}.mjs`]);
  if (!existsSync(join(raiz, 'public/img', `${id}-figurinha-480.webp`))) l.push([`public/img/${id}-figurinha-480.webp`, `Figurinha pequena: node ferramentas/imagens/miniaturas.mjs ${id}`]);
  if (!existsSync(join(raiz, 'public/img', `${id}-trailer.mp4`))) l.push([`public/img/${id}-trailer.mp4`, 'Trailer de 6 segundos: acrescente o jogo em ferramentas/imagens/trailers.mjs e rode']);
  if (RASCUNHOS.includes(id) || existsSync(join(raiz, 'jogos', id, 'Pagina.tsx'))) l.push([`jogos/${id}/Pagina.tsx`, 'Levar para site/src/paginas/, com uma linha em site/src/paginas.ts']);
  if (IDS.includes(id) && existsSync(join(raiz, 'jogos', id, 'rascunho.ts'))) l.push([`jogos/${id}/rascunho.ts`, 'Ja esta no cadastro: apagar']);
  const ficha = `docs/jogos/${id}.md`;
  if (!existsSync(join(raiz, ficha)) || !medido(readFileSync(join(raiz, ficha), 'utf8'))) l.push([ficha, `Medir a abertura e os quadros: npm run medir ${id} -- --anotar. Fora do alvo, siga docs/guias/otimizar.md`]);
  const melhorias = semMelhoria(id, existsSync(join(raiz, ficha)) ? readFileSync(join(raiz, ficha), 'utf8') : '');
  if (melhorias.length) l.push([ficha, `Melhorias sem peso, sem resposta na ficha: ${melhorias.join(', ')}. Siga "Melhorar sem pesar", em docs/guias/otimizar.md`]);
  if (!l.length) return console.log(`${id}: tudo cadastrado. Confira tambem a lista "Tambem precisam de atencao" em docs/guias/padrao-dos-jogos.md.`);
  console.log(`Falta para ${id} entrar no site (${l.length}):\n`);
  for (const [arquivo, oQue] of l) console.log(`- ${arquivo}\n    ${oQue}`);
  console.log('\nO texto e as imagens de exemplo tambem precisam sair. O resto esta em docs/guias/padrao-dos-jogos.md, "Onde cadastrar".');
}

function criar(id, nome) {
  if (!id || !nome) parar(USO);
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id) || id.length < 3 || id.length > 40) parar(`"${id}" nao serve de id.\n${USO}`);
  // O nome entra dentro de textos do codigo: aspas e sinais de programacao ficam de fora.
  if (!/^[\p{L}\p{N}][\p{L}\p{N} !?,.:-]{1,39}$/u.test(nome)) parar('O nome pode ter ate 40 letras, numeros, espacos e ! ? , . : -');
  const antigos = [...readFileSync(join(raiz, 'public/_redirects'), 'utf8').matchAll(/^\/jogar\/([a-z0-9-]+)/gm)].map(m => m[1]);
  if (['comum', 'falta', 'teste', ...antigos].includes(id)) parar(`"${id}" ja tem outro uso no projeto. Escolha outro.`);
  const palavras = id.split('-').map(p => p[0].toUpperCase() + p.slice(1)), componente = palavras.join('');
  const trocar = t => t.replaceAll('NomeDoMolde', componente).replaceAll('moldeId', componente[0].toLowerCase() + componente.slice(1)).replaceAll('molde-id', id).replaceAll('Nome do Molde', nome);
  const novos = [['ferramentas/construir.mjs', `ferramentas/montar/construir-${id}.mjs`], ['ferramentas/fotos.mjs', `ferramentas/imagens/fotos-${id}.mjs`], ['ferramentas/testar.mjs', `ferramentas/testar/testar-${id}.mjs`]];
  const repetido = [`jogos/${id}`, ...novos.map(n => n[1])].find(f => existsSync(join(raiz, f)));
  if (repetido) parar(`${repetido} ja existe. Nada foi mudado.`);
  for (const f of readdirSync(join(molde, 'jogo'), { recursive: true, withFileTypes: true }).filter(f => f.isFile())) novos.push([`jogo${join(f.parentPath, f.name).slice(join(molde, 'jogo').length)}`, `jogos/${id}${join(f.parentPath, f.name).slice(join(molde, 'jogo').length)}`]);
  for (const [de, para] of novos) {
    const onde = join(raiz, para); mkdirSync(dirname(onde), { recursive: true });
    if (/\.(webp|png|jpg|woff2)$/.test(de)) cpSync(join(molde, de), onde); else writeFileSync(onde, trocar(readFileSync(join(molde, de), 'utf8')));
  }
  // A ficha pode ter nascido na fase 0: nesse caso, fica como esta.
  const ficha = `docs/jogos/${id}.md`, tinha = existsSync(join(raiz, ficha));
  if (!tinha) writeFileSync(join(raiz, ficha), readFileSync(join(raiz, 'docs/jogos/_modelo.md'), 'utf8').replace('# Nome do jogo', `# ${nome}`).replace(/^> Copie.*\r?\n\r?\n/m, '').replaceAll('<id>', id).replace('Fase atual, de', 'Em construção, na fase 0 de'));
  console.log(`Pronto: ${nome} (${id}) esta em construcao, com um jogo de exemplo que ja roda.

  jogos/${id}/src/partida.ts     as regras: comece por aqui
  jogos/${id}/src/desenho.ts     o que aparece na tela
  jogos/${id}/rascunho.ts        nome, cor, metas e textos
  ${ficha}     a ficha${tinha ? ' (ja existia, nao mexi)' : ''}

Para jogar:   npm run abrir   e abra /jogar/${id}/
Para medir:   npm run medir ${id}   (abertura e quadros; docs/guias/otimizar.md)
Para testar:  node ferramentas/montar/construir-${id}.mjs --dev && node ferramentas/testar/testar-${id}.mjs
O que falta:  npm run novo-jogo falta ${id}

Ele aparece no endereco de previa do PR, e nunca no site principal, ate entrar em jogos/cadastro.ts.
Siga docs/guias/novo-jogo.md, da fase 0 em diante.`);
}
if (primeiro === 'falta') { if (!segundo) parar(USO); falta(segundo); } else criar(primeiro, segundo);
