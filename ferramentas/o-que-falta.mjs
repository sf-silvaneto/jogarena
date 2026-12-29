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
/** Entraram antes de o guia pedir as melhorias sem peso (#294): a ficha deles nao tem a tabela. Jogo novo nao entra aqui. */
const ANTES = 'defenda-o-fogo drift-na-serra drift-no-lago resgate-no-temporal desenhe-e-corra samurai-saltador voo-na-costa axolote-na-tinta bike-na-ladeira rasante-na-montanha manobras-na-neve kart-dos-bichos rali-na-chuva robos-no-subsolo do-lago-ao-farol saltos-no-canion duelo-de-dragoes vida-na-ilha pesca-em-alto-mar moto-a-mil monstro-guloso'.split(' ');
export const MELHORIAS = ['Imagem', 'Comandos', 'Resposta', 'Fluidez'];
/** As melhorias sem peso que ainda nao tem resposta na ficha: o que foi feito, ou por que nao. */
export const semMelhoria = (id, ficha) => ANTES.includes(id) ? [] : MELHORIAS.filter(m => !new RegExp(`^\\| ${m} \\| [^|\\n]*\\| *[^|\\s][^|\\n]*\\|`, 'm').test(ficha));
/** A ficha tem as medidas que npm run medir <id> -- --anotar escreve. */
export const medido = ficha => /^\| Medido em \d{4}-\d\d-\d\d \|[^\n]*\n\|[ |-]+\r?\n\| Computador \|/m.test(ficha);
