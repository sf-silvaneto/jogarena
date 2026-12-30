// Os jogos originais de onde partimos (docs/originais/).
//   npm run originais            mostra o que o dono mudou desde a ultima conferencia
//   npm run originais -- baixar  baixa ou atualiza o codigo deles em docs/originais/codigo/, fora do Git
//   npm run originais -- avisar  abre uma tarefa no GitHub para cada novidade; roda sozinho toda semana (.github/workflows/originais.yml)
// Nenhum deles aplica mudanca nos nossos jogos.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marca, montarAviso, soDoArquivo } from './aviso-de-originais.mjs';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'originais');
const lista = JSON.parse(readFileSync(join(pasta, 'originais.json'), 'utf8')), modo = process.argv[2] ?? 'ver';
if (!['ver', 'baixar', 'avisar'].includes(modo)) { console.error('Use: npm run originais, npm run originais -- baixar ou npm run originais -- avisar'); process.exit(1); }
const rodar = (programa, args, entrada) => {
  const r = spawnSync(programa, args, { encoding: 'utf8', input: entrada, stdio: ['pipe', 'pipe', 'inherit'] });
  if (r.status !== 0) throw new Error(`o ${programa} nao terminou`);
  return r.stdout;
};
const chave = process.env.GH_TOKEN;
const github = async endereco => {
  const r = await fetch(`https://api.github.com/repos/${endereco}`, { headers: { accept: 'application/vnd.github+json', ...(chave ? { authorization: `Bearer ${chave}` } : {}) }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`o GitHub respondeu ${r.status}`); return r.json();
};
/** O que mudou. Em repositorio com muitos jogos, `arquivo` diz qual interessa, e o resto nao avisa. */
const novidade = async o => o.arquivo ? soDoArquivo(o, await github(`${o.repo}/commits?per_page=30&path=${encodeURIComponent(o.arquivo)}`)) : github(`${o.repo}/compare/${o.conferido}...HEAD`);
/** Uma tarefa por versao nova, mesmo que a anterior ja tenha sido fechada. */
function abrirTarefa(o, aviso) {
  const tarefas = JSON.parse(rodar('gh', ['issue', 'list', '--state', 'all', '--label', 'decisão do dono', '--limit', '200', '--json', 'number,body']));
  const ja = tarefas.find(t => t.body.includes(marca(o, aviso.cabeca)));
  if (ja) { console.log(`      ja avisado na tarefa #${ja.number}`); return; }
  const dono = process.env.GITHUB_REPOSITORY_OWNER;
  console.log('      ' + rodar('gh', ['issue', 'create', '--title', aviso.titulo, '--label', 'decisão do dono', ...(dono ? ['--assignee', dono] : []), '--body-file', '-'], aviso.texto).trim());
}

let falhas = 0;
for (const o of lista) {
  const nossos = o.jogos.map(j => `jogos/${j}`).join(' e ');
  try {
    if (modo === 'baixar') {
      const destino = join(pasta, 'codigo', o.id);
      if (!existsSync(destino)) rodar('git', ['clone', '--quiet', '--depth', '1', `https://github.com/${o.repo}.git`, destino]);
      else { rodar('git', ['-C', destino, 'fetch', '--quiet', '--depth', '1', 'origin', 'HEAD']); rodar('git', ['-C', destino, 'checkout', '--quiet', '--detach', 'FETCH_HEAD']); }
      console.log(`ok  ${o.id}: docs/originais/codigo/${o.id}, ao lado de ${nossos}`); continue;
    }
    const aviso = montarAviso(o, await novidade(o));
    if (!aviso) { console.log(`ok  ${o.id} (${nossos}): nada novo desde ${o.conferido}, conferido em ${o.em}`); continue; }
    console.log(`NOVO  ${o.id} (${nossos}): ${aviso.titulo}\n\n${aviso.texto}\n`);
    if (modo === 'avisar') abrirTarefa(o, aviso);
  } catch (e) { falhas++; console.error(`FALHOU  ${o.id}: ${e.message}`); }
}
process.exitCode = falhas ? 1 : 0;
