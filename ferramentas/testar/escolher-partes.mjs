// Diz ao GitHub que partes rodar.
//   node ferramentas/testar/escolher-partes.mjs pr      as que os arquivos mudados pedem
//   node ferramentas/testar/escolher-partes.mjs main    so a base, se o PR ja testou este mesmo conteudo; se nao, as que a mudanca pede
//   node ferramentas/testar/escolher-partes.mjs         todas (uma vez por semana, ou a mao)
import { execFileSync } from 'node:child_process';
import { PARTES, jogosNovos, partesDe } from './partes.mjs';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 2 ** 26, stdio: ['ignore', 'pipe', 'pipe'] });
/** A juncao tem o mesmo conteudo da branch do PR, que so chega aqui com os testes passando. */
const jaTestado = () => { try { return git('rev-parse', 'HEAD^{tree}') === git('rev-parse', 'HEAD^2^{tree}'); } catch { return false; } };
const quando = process.argv[2];
let partes = Object.keys(PARTES);
if (quando === 'main' && jaTestado()) partes = ['base'];
else if (quando) {
  try { const linhas = git('-c', 'core.quotePath=false', 'diff', '--name-status', '--no-renames', 'HEAD^1', 'HEAD').split('\n').filter(Boolean); partes = partesDe(linhas.map(l => l.split('\t')[1]), jogosNovos(linhas)); }
  catch (e) { console.error(`Nao deu para comparar, entao roda tudo: ${e.message}`); }
}
console.log(`partes=${JSON.stringify(partes)}`);
