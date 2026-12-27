// Diz ao GitHub que partes rodar.
//   node ferramentas/testar/escolher-partes.mjs pr      as que os arquivos mudados pedem
//   node ferramentas/testar/escolher-partes.mjs main    so a base, se o PR ja testou este mesmo conteudo; se nao, as que a mudanca pede
//   node ferramentas/testar/escolher-partes.mjs         todas (uma vez por semana, ou a mao)
import { execFileSync } from 'node:child_process';
import { PARTES, partesDe } from './partes.mjs';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 2 ** 26, stdio: ['ignore', 'pipe', 'pipe'] });
/** A branch do PR ja tinha tudo o que estava na main: a juncao e igual ao que o PR testou. */
const jaTestado = () => { try { git('merge-base', '--is-ancestor', 'HEAD^1', 'HEAD^2'); return git('rev-parse', 'HEAD^{tree}') === git('rev-parse', 'HEAD^2^{tree}'); } catch { return false; } };
const quando = process.argv[2];
let partes = Object.keys(PARTES);
if (quando === 'main' && jaTestado()) partes = ['base'];
else if (quando) {
  try { partes = partesDe(git('-c', 'core.quotePath=false', 'diff', '--name-only', '--no-renames', 'HEAD^1', 'HEAD').split('\n').filter(Boolean)); }
  catch (e) { console.error(`Nao deu para comparar, entao roda tudo: ${e.message}`); }
}
console.log(`partes=${JSON.stringify(partes)}`);
