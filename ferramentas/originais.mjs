// Os jogos originais de onde partimos (docs/originais/).
//   npm run originais            mostra o que o dono mudou desde a ultima conferencia
//   npm run originais -- baixar  baixa ou atualiza o codigo deles em docs/originais/codigo/, fora do Git
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'originais');
const lista = JSON.parse(readFileSync(join(pasta, 'originais.json'), 'utf8')), baixar = process.argv[2] === 'baixar';
if (process.argv[2] && !baixar) { console.error('Use: npm run originais, ou npm run originais -- baixar'); process.exit(1); }
const git = (...args) => { if (spawnSync('git', args, { stdio: 'inherit' }).status) throw new Error('o git nao terminou'); };
let falhas = 0;
for (const o of lista) {
  const nossos = o.jogos.map(j => `jogos/${j}`).join(' e ');
  try {
    if (baixar) {
      const destino = join(pasta, 'codigo', o.id);
      if (!existsSync(destino)) git('clone', '--quiet', '--depth', '1', `https://github.com/${o.repo}.git`, destino);
      else { git('-C', destino, 'fetch', '--quiet', '--depth', '1', 'origin', 'HEAD'); git('-C', destino, 'checkout', '--quiet', '--detach', 'FETCH_HEAD'); }
      console.log(`ok  ${o.id}: docs/originais/codigo/${o.id}, ao lado de ${nossos}`); continue;
    }
    const r = await fetch(`https://api.github.com/repos/${o.repo}/compare/${o.conferido}...HEAD`, { headers: { accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`o GitHub respondeu ${r.status}`);
    const { commits, total_commits: n } = await r.json();
    if (!n) { console.log(`ok  ${o.id} (${nossos}): nada novo desde ${o.conferido}, conferido em ${o.em}`); continue; }
    console.log(`NOVO  ${o.id} (${nossos}): ${n} ${n === 1 ? 'mudanca' : 'mudancas'} desde ${o.conferido}`);
    for (const c of commits) console.log(`      ${c.sha.slice(0, 7)} ${c.commit.committer.date.slice(0, 10)} ${c.commit.message.split('\n')[0].replace(/[^\x20-\x7e\u00a0-\uffff]/g, '')}`);
    console.log(`      https://github.com/${o.repo}/compare/${o.conferido}...HEAD\n      Veja o que serve, anote em docs/originais/${o.id}.md e atualize "conferido" em originais.json.`);
  } catch (e) { falhas++; console.error(`FALHOU  ${o.id}: ${e.message}`); }
}
process.exitCode = falhas ? 1 : 0;
