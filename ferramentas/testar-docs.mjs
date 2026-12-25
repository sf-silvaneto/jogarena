// Confere a documentacao: todo jogo pronto tem ficha completa, e os links entre documentos funcionam.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), ler = p => readFileSync(join(raiz, p), 'utf8'), erros = [];
const titulos = t => [...t.matchAll(/^## (.+?)\r?$/gm)].map(m => m[1]);
const prontos = [...ler('site/src/jogos.ts').matchAll(/situacao: 'pronto',\s*id: '([a-z0-9-]+)'/g)].map(m => m[1]);
if (!prontos.length) erros.push('nenhum jogo pronto encontrado em site/src/jogos.ts');
const pedidos = titulos(ler('docs/jogos/_modelo.md')), painel = ler('docs/jogos/README.md');
// Resumos no mesmo molde: duas frases sobre o jogo, sem falar de aparelho nem de peso, que tem lugar proprio.
for (const [, id, resumo] of ler('site/src/jogos.ts').matchAll(/situacao: 'pronto',\s*id: '([a-z0-9-]+)'[^}]*?resumo: '([^']+)'/g)) {
  const frases = resumo.split(/(?<=[.!?])\s+/).length;
  if (frases !== 2 || resumo.length < 70 || resumo.length > 120 || /\b(MB|computador|celular|controle|baixa)\b/i.test(resumo)) erros.push(`resumo de ${id} fora do padrao de docs/novo-jogo.md (${frases} frases, ${resumo.length} letras)`);
}
for (const id of prontos) {
  const ficha = `docs/jogos/${id}.md`;
  if (!existsSync(join(raiz, ficha))) { erros.push(`falta a ficha ${ficha}; copie docs/jogos/_modelo.md`); continue; }
  const tem = titulos(ler(ficha));
  for (const t of pedidos) if (!tem.includes(t)) erros.push(`${ficha}: falta a parte "${t}"`);
  if (!painel.includes(`(${id}.md)`)) erros.push(`docs/jogos/README.md nao cita ${id}`);
}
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
