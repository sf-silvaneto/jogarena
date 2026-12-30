// O texto da tarefa que a conferencia semanal abre quando o dono de um original muda algo. So avisa: nada e aplicado.
// Nome de arquivo e mensagem de commit vem de outra pessoa: entram como texto puro, sem marcar ninguem nem virar link.
const limpo = t => String(t).split('\n')[0].replace(/[^\x20-\x7e\u00a0-\uffff]/g, '').replace(/`/g, "'").slice(0, 160);
const bloco = linhas => '```text\n' + linhas.join('\n') + '\n```';
export const marca = (o, cabeca) => `<!-- original:${o.id}:${cabeca} -->`;

/** Do historico de um arquivo so (/commits?path=, o mais novo primeiro) para o formato de /compare. `conferido` e o ultimo commit do arquivo que ja vimos. */
export function soDoArquivo(o, historico) {
  const visto = historico.findIndex(c => c.sha.startsWith(o.conferido)), novos = (visto < 0 ? historico : historico.slice(0, visto)).reverse();
  return { total_commits: novos.length, commits: novos, files: [{ filename: o.arquivo }] };
}

/** `novo` e a resposta de /compare do GitHub. Sem mudanca, nao ha aviso. */
export function montarAviso(o, novo) {
  if (!novo.total_commits) return null;
  const commits = novo.commits.slice(-30).reverse(), arquivos = novo.files ?? [], cabeca = novo.commits.at(-1).sha.slice(0, 7), codigo = arquivos.filter(f => /^src\//.test(f.filename)).length;
  const jogos = o.jogos.map(j => `\`${j}\``).join(' e '), n = novo.total_commits;
  return {
    cabeca,
    titulo: `Analisar novidade do ${o.id} (${cabeca})`,
    texto: [
      `O dono do **${o.id}** fez ${n} ${n === 1 ? 'mudança' : 'mudanças'} desde a nossa última conferência. Interessa a ${jogos}.`, '',
      '**Nada foi aplicado nos nossos jogos.** Esta tarefa é para analisar se vale a pena.', '',
      '## O que mudou', bloco(commits.map(c => `${c.sha.slice(0, 7)} ${c.commit.committer.date.slice(0, 10)} ${limpo(c.commit.message)}`)), '',
      `${arquivos.length}${arquivos.length >= 300 ? ' ou mais' : ''} arquivos, ${codigo} deles de código em \`src/\`:`, bloco(arquivos.slice(0, 40).map(f => `${limpo(f.filename)} (+${f.additions ?? '?'} -${f.deletions ?? '?'})`).concat(arquivos.length > 40 ? [`e mais ${arquivos.length - 40}`] : [])), '',
      `[Ver a comparação no GitHub](https://github.com/${o.repo}/compare/${o.conferido}...${cabeca})`, '',
      '## Para decidir', '- [ ] O que a mudança faz e se melhora o nosso jogo', '- [ ] A licença continua a mesma', '- [ ] Trazer, adaptar ou dispensar: decisão do dono',
      `- [ ] Anotar em \`docs/originais/${o.id}.md\` e atualizar \`conferido\` em \`originais.json\` para \`${cabeca}\``, '', marca(o, cabeca),
    ].join('\n'),
  };
}
