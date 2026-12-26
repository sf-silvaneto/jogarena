// Regras de docs/guias/fluxo-git.md. Uso: "commit <arquivo da mensagem>" (.githooks) ou "pr" (GitHub).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const BRANCH = /^(funcionalidade|correcao|limpeza|dependencias|docs|processo)\/([1-9]\d*)-[a-z0-9]+(-[a-z0-9]+)*$/;
const LIMITE = 72;

/** Devolve a mensagem com o número da tarefa na primeira linha, ou o motivo da recusa. */
export function ajustarMensagem(texto, branch) {
  const linhas = texto.split('\n'), i = linhas.findIndex(l => l.trim() && !l.startsWith('#'));
  if (i < 0) return { texto }; // vazia: o proprio Git cancela
  let titulo = linhas[i].trim();
  if (/^(Merge|Revert|fixup!|squash!|amend!)/.test(titulo)) return { texto };
  if (!/#[1-9]\d*/.test(titulo)) {
    const numero = branch.match(BRANCH)?.[2];
    if (!numero) return { erro: `Falta o número da tarefa. Use uma branch como funcionalidade/12-assunto ou termine a mensagem com (#12).` };
    titulo += ` (#${numero})`;
  }
  const tamanho = [...titulo.replace(/\s*\(#\d+\)$/, '')].length;
  if (tamanho > LIMITE) return { erro: `A primeira linha tem ${tamanho} letras; o limite é ${LIMITE}. Deixe o resto para o corpo.` };
  linhas[i] = titulo;
  return { texto: linhas.join('\n') };
}

export function conferirPr(branch, descricao) {
  const erros = [], numero = branch.match(BRANCH)?.[2];
  if (!numero) erros.push(`Branch "${branch}" fora do padrão. Exemplo: funcionalidade/12-assunto-curto.`);
  const citadas = [...descricao.replace(/<!--[\s\S]*?-->/g, '').matchAll(/\b(?:closes|fixes|resolves|refs) #([1-9]\d*)\b/gi)].map(m => m[1]);
  if (!citadas.length) erros.push('A descrição precisa ter "Closes #N" ou "Refs #N".');
  else if (numero && !citadas.includes(numero)) erros.push(`A branch é da tarefa #${numero}, mas a descrição cita ${citadas.map(n => '#' + n).join(', ')}.`);
  return erros;
}

function principal([modo, arquivo]) {
  let erros = [];
  if (modo === 'commit') {
    let branch = '';
    try { branch = execFileSync('git', ['symbolic-ref', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
    catch { /* rebase ou commit solto: vale so o numero escrito na mensagem */ }
    const r = ajustarMensagem(readFileSync(arquivo, 'utf8'), branch);
    if (r.erro) erros = [r.erro]; else writeFileSync(arquivo, r.texto);
  } else if (modo === 'pr') erros = conferirPr(process.env.BRANCH ?? '', process.env.DESCRICAO ?? '');
  else erros = ['Uso: conferir-fluxo.mjs commit <arquivo> | pr'];
  if (!erros.length) return;
  for (const e of erros) console.error('Fluxo: ' + e);
  console.error('Regras em docs/guias/fluxo-git.md.');
  process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal(process.argv.slice(2));
