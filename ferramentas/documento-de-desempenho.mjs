// Monta docs/desempenho.md com as medidas de cada ficha e o cadastro. npm run medir <id> -- --anotar ja chama; sozinho: node ferramentas/documento-de-desempenho.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FICHAS, IDS, REGRAS } from '../jogos/cadastro.ts';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
/** abre: segundos ate dar para jogar. quadros: por segundo, na partida. */
export const ALVOS = { 'Computador': { abre: 5, quadros: 55 }, 'Celular': { abre: 5, quadros: 55 }, 'Celular simples': { abre: 15, quadros: 30 } };
/** Internet de exemplo para a conta do download, em megabits por segundo. */
const REDE = 20;

const texto = n => String(n).replace('.', ','), dia = d => d.split('-').reverse().join('/');
function medidas(id) {
  const ficha = readFileSync(join(raiz, 'docs/jogos', `${id}.md`), 'utf8'), m = { data: ficha.match(/^\| Medido em (\d{4}-\d\d-\d\d) \|/m)?.[1] };
  for (const caso of Object.keys(ALVOS)) {
    const l = ficha.match(new RegExp(`^\\| ${caso} \\| ([\\d,]+) s \\| (\\d+) \\|`, 'm'));
    if (l) m[caso] = { abre: l[1], quadros: +l[2] };
  }
  return m;
}
/** Um asterisco marca o numero fora do alvo. */
const celulas = (m, caso) => {
  if (!m[caso]) return ['não abre', '-'];
  const { abre, quadros } = m[caso], alvo = ALVOS[caso];
  return [`${abre} s${+abre.replace(',', '.') > alvo.abre ? '*' : ''}`, `${quadros}${quadros < alvo.quadros ? '*' : ''}`];
};

export function documento() {
  const jogos = IDS.map(id => ({ id, nome: REGRAS[id].nome, onde: REGRAS[id].onde, peso: FICHAS[id].peso, m: medidas(id) })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const link = j => `[${j.nome}](jogos/${j.id}.md)`;
  const linhas = jogos.map(j => `| ${link(j)} | ${[...celulas(j.m, 'Computador'), ...(j.onde.celular ? [...celulas(j.m, 'Celular'), ...celulas(j.m, 'Celular simples')] : ['só computador', '-', '-', '-'])].join(' | ')} |`);
  const outras = jogos.map(j => {
    const s = j.peso * 8 / REDE;
    return `| ${link(j)} | ${texto(j.peso)} MB | ${s < 1 ? 'menos de 1 s' : `${Math.round(s)} s`} | ${['computador', 'celular', 'controle'].filter(o => j.onde[o]).map(o => o + (j.onde[o] === 'em-teste' ? ' (em teste)' : '')).join(', ')} | ${j.m.data ? dia(j.m.data) : 'falta medir'} |`;
  });
  return `# Desempenho dos jogos

Quanto cada jogo demora para abrir e quantos quadros por segundo (FPS) ele faz. São ${jogos.length} jogos.

Este arquivo é gerado: não edite à mão. Ele se atualiza com \`npm run medir <id> -- --anotar\`, e o teste não passa se um jogo novo ficar de fora ou se um número estiver velho.

## Abertura e quadros

| Jogo | Computador: abre em | FPS | Celular: abre em | FPS | Celular simples: abre em | FPS |
| --- | --- | --- | --- | --- | --- | --- |
${linhas.join('\n')}

O asterisco (*) marca o que está fora do alvo. O motivo está na ficha do jogo.

| Alvo | Abre em até | FPS, no mínimo |
| --- | --- | --- |
${Object.entries(ALVOS).map(([nome, a]) => `| ${nome} | ${a.abre} s | ${a.quadros} |`).join('\n')}

## Download e aparelhos

| Jogo | Tamanho do download | Para baixar, a ${REDE} Mb/s | Funciona em | Medido em |
| --- | --- | --- | --- | --- |
${outras.join('\n')}

O download só acontece inteiro na primeira visita: depois, os arquivos ficam guardados no aparelho. No celular, alguns jogos baixam menos.

## Como ler os números

- **São aproximados.** As medidas são feitas no computador do projeto, com a placa de vídeo dele. O celular é imitado: tela de celular e, no "celular simples", processador 4 vezes mais lento. Um celular de verdade pode ir pior, principalmente nos jogos pesados.
- **A abertura não conta a internet.** É o tempo de montar o jogo com os arquivos já à mão. Na primeira visita, some até o tempo de baixar da segunda tabela, que é uma conta e não uma medida.
- **FPS alto tem teto na tela.** A tela da medida vai até 240; em uma tela comum, de 60, o jogo mostra 60. De 55 para cima já parece liso, e abaixo de 30 dá para sentir o jogo travando.
- **O número é do começo da partida**, quando a cena já está montada. Momentos com muita coisa na tela podem cair.

Para medir ou melhorar um jogo, veja [otimizar.md](guias/otimizar.md).
`;
}
export const ARQUIVO = 'docs/desempenho.md';
export const escrever = () => writeFileSync(join(raiz, ARQUIVO), documento());
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { escrever(); console.log(`Escrito em ${ARQUIVO}`); }
