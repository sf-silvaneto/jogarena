// Confere a documentacao: todo jogo pronto tem ficha completa, e os links entre documentos funcionam.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { FICHAS, IDS } from '../../jogos/cadastro.ts';
import { ARQUIVO, documento } from '../documento-de-desempenho.mjs';
import { faltaCadastrar, lugares, medido, semMelhoria } from '../o-que-falta.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), ler = p => readFileSync(join(raiz, p), 'utf8'), erros = [];
let pesados = 0;
const titulos = t => [...t.matchAll(/^## (.+?)\r?$/gm)].map(m => m[1]);
const prontos = IDS;
// "Melhorias sem peso" so e cobrada de jogo novo, por semMelhoria.
const pedidos = titulos(ler('docs/jogos/_modelo.md')).filter(t => t !== 'Melhorias sem peso'), painel = ler('docs/jogos/README.md');
// Resumos no mesmo molde: duas frases sobre o jogo, sem falar de aparelho nem de peso, que tem lugar proprio.
for (const id of prontos) {
  const { resumo } = FICHAS[id];
  const frases = resumo.split(/(?<=[.!?])\s+/).length;
  if (frases !== 3 || resumo.length < 140 || resumo.length > 190 || /\b(MB|computador|celular|controle|baixa)\b/i.test(resumo)) erros.push(`resumo de ${id} fora do padrao, tres frases de 140 a 190 letras, de docs/guias/novo-jogo.md (${frases} frases, ${resumo.length} letras)`);
}
for (const id of prontos) {
  const ficha = `docs/jogos/${id}.md`;
  if (!existsSync(join(raiz, ficha))) { erros.push(`falta a ficha ${ficha}; copie docs/jogos/_modelo.md`); continue; }
  const tem = titulos(ler(ficha));
  for (const t of pedidos) if (!tem.includes(t)) erros.push(`${ficha}: falta a parte "${t}"`);
  if (!medido(ler(ficha))) erros.push(`${ficha}: falta medir o desempenho; rode npm run medir ${id} -- --anotar (docs/guias/otimizar.md)`);
  for (const m of semMelhoria(id, ler(ficha))) erros.push(`${ficha}: "${m}" sem resposta em "Melhorias sem peso" (docs/guias/otimizar.md, "Melhorar sem pesar")`);
  if (!painel.includes(`(${id}.md)`)) erros.push(`docs/jogos/README.md nao cita ${id}`);
}
// O resumo do desempenho sai das fichas e do cadastro: jogo novo ou medida nova precisa aparecer nele.
if (prontos.every(id => existsSync(join(raiz, `docs/jogos/${id}.md`))) && (!existsSync(join(raiz, ARQUIVO)) || ler(ARQUIVO).replaceAll('\r\n', '\n') !== documento())) erros.push(`${ARQUIVO} esta velho: rode node ferramentas/documento-de-desempenho.mjs`);
// Todo jogo pronto esta em cada arquivo da tabela "Onde cadastrar" de docs/guias/padrao-dos-jogos.md.
if (lugares().length < 15) erros.push('docs/guias/padrao-dos-jogos.md: a tabela de cadastro nao foi lida');
for (const id of prontos) for (const { arquivo, existe } of faltaCadastrar(id)) erros.push(`${id} ${existe ? 'nao esta em' : 'nao tem o arquivo'} ${arquivo} (docs/guias/padrao-dos-jogos.md, "Onde cadastrar")`);
// O que so baixa quando a pessoa escolhe nao entra na conta do peso.
const DEPOIS = { 'voo-na-costa': /^(finch|marlin|moth|vector)-/ };
// Golfe das Capivaras baixa so a paisagem da partida e tres dos quatro buracos dela: conta a mais pesada.
// Robos no Subsolo baixa cada zona quando a pessoa chega nela, e a imagem pela metade so no celular. Conta so ate o segundo andar.
const ZONAS_DEPOIS = { 'golfe-das-capivaras': /^(bosque|palmeiras|ilha|cactos|montanha|campina)[-.]|-3\.campo$/, 'do-lago-ao-farol': /-meia\.|musicas\/highline/, 'robos-no-subsolo': /-meia\.|^tex\/(hydro|core|servers|labs)\/|^audio\/music\/(hydro|core|servers|labs|boss|market)\./ };
const pesoDe = (pasta, serve) => readdirSync(pasta, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && serve(f)).reduce((t, f) => t + gzipSync(readFileSync(join(f.parentPath, f.name)), { level: 1 }).length, 0) / 1e6;
// O peso anunciado acompanha os arquivos montados, compactados como na internet. Precisa de npm run construir antes.
for (const id of prontos) {
  const pasta = join(raiz, 'public/jogar', id), dito = FICHAS[id].peso;
  if (!existsSync(join(pasta, 'index.html'))) { erros.push(`${id} nao foi montado: rode npm run construir`); continue; }
  // public/_headers manda o aparelho guardar assets/ por um ano: todo nome ali precisa mudar com o conteudo.
  if (existsSync(join(pasta, 'assets'))) for (const f of readdirSync(join(pasta, 'assets'), { recursive: true, withFileTypes: true })) if (f.isFile() && !/-[\w-]{8}\.\w+$/.test(f.name)) erros.push(`${id}: assets/${f.name} nao tem o codigo no nome, e ficaria velho no aparelho de quem joga`);
  const fontes = join(raiz, 'jogos', id, 'assets'), real = pesoDe(pasta, f => !DEPOIS[id]?.test(f.name)) - (ZONAS_DEPOIS[id] ? pesoDe(fontes, f => ZONAS_DEPOIS[id].test(join(f.parentPath, f.name).slice(fontes.length + 1).replaceAll('\\', '/'))) : 0);
  pesados++; if (Math.abs(dito - real) > Math.max(.15, real * .15)) erros.push(`peso de ${id}: o site diz ${dito} MB, mas sao ${real.toFixed(2)} MB`);
}
if (pesados !== prontos.length) erros.push(`${prontos.length - pesados} jogo(s) sem peso conferido`);
// O endereco antigo de cada jogo continua abrindo, e nenhum documento volta a chamar um jogo pelo nome antigo.
const desvios = ler('public/_redirects');
for (const [velho, id] of [['brasa', 'defenda-o-fogo'], ['poeira', 'drift-na-serra'], ['cerejeira', 'drift-no-lago'], ['mar-bravo', 'resgate-no-temporal']]) for (const d of ['jogar', 'jogos']) if (!desvios.includes(`/${d}/${velho}/* /${d}/${id}/:splat 301`)) erros.push(`public/_redirects: falta desviar /${d}/${velho}/`);
for (const d of ['/jogos/', '/jogar/']) if (!desvios.includes(`\n${d} /#jogos 302`)) erros.push(`public/_redirects: ${d} deveria levar a lista de jogos`);
// So o que esta no Git: rascunho local nao conta. Documento novo entra depois do git add.
const arquivos = ['README.md', ...execFileSync('git', ['ls-files', 'docs'], { cwd: raiz, encoding: 'utf8' }).split('\n').filter(f => f.endsWith('.md'))];
for (const f of arquivos) for (const [, alvo] of ler(f).matchAll(/\]\(([^)\s]+)\)/g)) {
  if (/^(https?:|mailto:|#)/.test(alvo)) continue;
  if (!existsSync(join(raiz, dirname(f), decodeURI(alvo.split('#')[0])))) erros.push(`${f}: o link ${alvo} nao existe`);
}
const indice = ler('docs/README.md');
for (const f of arquivos) { const m = f.match(/^docs\/((?:guias\/|marca\/|sistema\/|arquivo\/)?[a-z0-9-]+\.md)$/i); if (m && m[1] !== 'README.md' && !indice.includes(`(${m[1]})`)) erros.push(`docs/README.md nao cita ${m[1]}`); }
// As artes de docs/marca sao as mesmas do site.
for (const [copia, dono] of [['logo-fundo-escuro', 'public/img/logo.svg'], ['icone', 'public/icone.svg'], ['mascote', 'public/img/caramelo.svg']]) if (ler(`docs/marca/${copia}.svg`).trim() !== ler(dono).trim()) erros.push(`docs/marca/${copia}.svg esta velho: rode node ferramentas/imagens/marca.mjs`);
if (erros.length) { for (const e of erros) console.error('FALHOU: documentos: ' + e); process.exitCode = 1; }
else console.log(`ok  documentos: ${prontos.length} fichas e links`);
