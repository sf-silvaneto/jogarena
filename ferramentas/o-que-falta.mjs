// Onde um jogo ainda nao esta cadastrado, pela tabela "Onde cadastrar" de docs/guias/padrao-dos-jogos.md.
// Usado por testar-docs.mjs, que cobra os jogos prontos, e por npm run novo-jogo falta <id>, para os em construcao.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), ler = p => readFileSync(join(raiz, p), 'utf8');
const FORA = { 'defenda-o-fogo': ['ferramentas/imagens/fotos-<id>.mjs'] }; // nao tem gerador de fotos so dele

/** As linhas da tabela: o arquivo e o que entra nele. */
export function lugares() {
  const tabela = ler('docs/guias/padrao-dos-jogos.md').split('<!-- cadastro:')[1]?.split(/\r?\n## /)[0].split(/\r?\n\r?\nTamb/)[0] ?? '';
  return [...tabela.matchAll(/^\| `([^`]+)`[^|]*\| (.+?) \|\r?$/gm)].map(([, arquivo, oQue]) => ({ arquivo, oQue }));
}
export const faltaCadastrar = id => lugares().filter(l => !FORA[id]?.includes(l.arquivo)).flatMap(l => {
  const arquivo = l.arquivo.replace('<id>', id), existe = existsSync(join(raiz, arquivo));
  return existe && (l.arquivo.includes('<id>') || new RegExp(`(?<![a-z])${id}(?![a-z])`).test(ler(arquivo))) ? [] : [{ arquivo, oQue: l.oQue, existe }];
});
/** A ficha tem as medidas que npm run medir <id> -- --anotar escreve. */
export const medido = ficha => /^\| Medido em \d{4}-\d\d-\d\d \|[^\n]*\n\|[ |-]+\r?\n\| Computador \|/m.test(ficha);
