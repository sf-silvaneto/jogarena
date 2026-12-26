// Confere a documentacao: todo jogo pronto tem ficha completa, e os links entre documentos funcionam.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { FICHAS, IDS, REGRAS } from '../jogos/cadastro.ts';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), ler = p => readFileSync(join(raiz, p), 'utf8'), erros = [];
let pesados = 0;
const titulos = t => [...t.matchAll(/^## (.+?)\r?$/gm)].map(m => m[1]);
// O nome das pastas, e nao o codigo guardado nos aparelhos.
const prontos = IDS, pastaDe = id => REGRAS[id].pasta;
const pedidos = titulos(ler('docs/jogos/_modelo.md')), painel = ler('docs/jogos/README.md');
// Resumos no mesmo molde: duas frases sobre o jogo, sem falar de aparelho nem de peso, que tem lugar proprio.
for (const id of prontos) {
  const { resumo } = FICHAS[id];
  const frases = resumo.split(/(?<=[.!?])\s+/).length;
  if (frases !== 2 || resumo.length < 70 || resumo.length > 120 || /\b(MB|computador|celular|controle|baixa)\b/i.test(resumo)) erros.push(`resumo de ${id} fora do padrao de docs/novo-jogo.md (${frases} frases, ${resumo.length} letras)`);
}
for (const id of prontos) {
  const ficha = `docs/jogos/${pastaDe(id)}.md`;
  if (!existsSync(join(raiz, ficha))) { erros.push(`falta a ficha ${ficha}; copie docs/jogos/_modelo.md`); continue; }
  const tem = titulos(ler(ficha));
  for (const t of pedidos) if (!tem.includes(t)) erros.push(`${ficha}: falta a parte "${t}"`);
  if (!painel.includes(`(${pastaDe(id)}.md)`)) erros.push(`docs/jogos/README.md nao cita ${id}`);
}
// Todo jogo pronto esta em cada arquivo da tabela "Onde cadastrar" de docs/padrao-dos-jogos.md.
const cadastro = ler('docs/padrao-dos-jogos.md').split('<!-- cadastro:')[1]?.split(/\r?\n## /)[0] ?? '';
const lugares = cadastro.split(/\r?\n\r?\nTamb/)[0].match(/^\| `[^`]+`/gm)?.map(l => l.slice(3, -1)) ?? [];
if (lugares.length < 15) erros.push('docs/padrao-dos-jogos.md: a tabela de cadastro nao foi lida');
const FORA = { brasa: ['ferramentas/fotos-<id>.mjs'] }; // nao tem gerador de fotos so dele
for (const id of prontos) for (const l of lugares.filter(l => !FORA[id]?.includes(l))) {
  const f = l.replace('<id>', pastaDe(id));
  if (!existsSync(join(raiz, f))) erros.push(`${id}: falta o arquivo ${f}`);
  else if (!l.includes('<id>') && !new RegExp(`(?<![a-z])(${id}|${pastaDe(id)})(?![a-z])`).test(ler(f))) erros.push(`${id} nao esta em ${f} (docs/padrao-dos-jogos.md, "Onde cadastrar")`);
}
// O peso anunciado acompanha os arquivos montados, compactados como na internet. Precisa de npm run construir antes.
for (const id of prontos) {
  const pasta = join(raiz, 'public/jogar', pastaDe(id)), dito = FICHAS[id].peso;
  if (!existsSync(join(pasta, 'index.html'))) { erros.push(`${id} nao foi montado: rode npm run construir`); continue; }
  const real = readdirSync(pasta, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).reduce((t, f) => t + gzipSync(readFileSync(join(f.parentPath, f.name)), { level: 1 }).length, 0) / 1e6;
  pesados++; if (Math.abs(dito - real) > Math.max(.15, real * .15)) erros.push(`peso de ${id}: o site diz ${dito} MB, mas sao ${real.toFixed(2)} MB`);
}
if (pesados !== prontos.length) erros.push(`${prontos.length - pesados} jogo(s) sem peso conferido`);
// O endereco antigo de cada jogo continua abrindo, e nenhum documento volta a chamar um jogo pelo nome antigo.
const desvios = ler('public/_redirects');
for (const id of prontos) if (id !== pastaDe(id)) for (const d of ['jogar', 'jogos']) if (!desvios.includes(`/${d}/${id}/* /${d}/${pastaDe(id)}/:splat 301`)) erros.push(`public/_redirects: falta desviar /${d}/${id}/`);
for (const d of ['/jogos/', '/jogar/']) if (!desvios.includes(`\n${d} /#jogos 302`)) erros.push(`public/_redirects: ${d} deveria levar a lista de jogos`);
// So o que esta no Git: rascunho local nao conta. Documento novo entra depois do git add.
const arquivos = ['README.md', ...execFileSync('git', ['ls-files', 'docs'], { cwd: raiz, encoding: 'utf8' }).split('\n').filter(f => f.endsWith('.md'))];
for (const f of arquivos) for (const [, alvo] of ler(f).matchAll(/\]\(([^)\s]+)\)/g)) {
  if (/^(https?:|mailto:|#)/.test(alvo)) continue;
  if (!existsSync(join(raiz, dirname(f), decodeURI(alvo.split('#')[0])))) erros.push(`${f}: o link ${alvo} nao existe`);
}
const indice = ler('docs/README.md');
for (const f of arquivos) { const m = f.match(/^docs\/([a-z-]+\.md)$/); if (m && !indice.includes(`(${m[1]})`)) erros.push(`docs/README.md nao cita ${m[1]}`); }
if (erros.length) { for (const e of erros) console.error('FALHOU: documentos: ' + e); process.exitCode = 1; }
else console.log(`ok  documentos: ${prontos.length} fichas e links`);
