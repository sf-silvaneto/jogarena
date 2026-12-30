// Todo jogo pronto aponta para o original dele, e a correcao da tela preta ainda se encaixa no three.js instalado.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ShaderChunk } from 'three';
import { IDS, REGRAS } from '../../jogos/cadastro.ts';
import { marca, montarAviso, soDoArquivo } from '../aviso-de-originais.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), ler = p => readFileSync(join(raiz, p), 'utf8'), erros = [];
const lista = JSON.parse(ler('docs/originais/originais.json')), indice = ler('docs/originais/README.md');
for (const id of IDS.map(i => i)) {
  const o = lista.find(o => o.jogos.includes(id)), ficha = ler(`docs/jogos/${id}.md`);
  if (!o) { if (!ficha.includes('Feito do zero')) erros.push(`${id} nao esta em docs/originais/originais.json; se nao veio de outro jogo, escreva "Feito do zero" na ficha`); continue; }
  if (!ficha.includes(o.partida)) erros.push(`a ficha de ${id} nao diz o commit de partida ${o.partida}`);
}
for (const o of lista) if (!existsSync(join(raiz, `docs/originais/${o.id}.md`)) || !indice.includes(`(${o.id}.md)`)) erros.push(`falta docs/originais/${o.id}.md, ou a linha dele no README`);
const antes = ShaderChunk.normal_fragment_begin, { ORIGINAL, CORRIGIDA } = await import('../../jogos/comum/normal-plana.ts');
if (!antes.includes(ORIGINAL) || !ShaderChunk.normal_fragment_begin.includes(CORRIGIDA)) erros.push('o three.js mudou a conta da normal: reveja jogos/comum/normal-plana.ts');
// O aviso da semana: nada sem novidade; com novidade, texto de fora nao marca ninguem nem escapa do bloco.
const commit = (sha, message) => ({ sha, commit: { message, committer: { date: '2026-12-25T10:00:00Z' } } });
if (montarAviso(lista[0], { total_commits: 0, commits: [], files: [] }) !== null) erros.push('avisou sem novidade');
const aviso = montarAviso(lista[0], { total_commits: 2, commits: [commit('aaaaaaa1', 'primeira'), commit('bbbbbbb2', 'troca ```\n@alguem <!-- x -->')], files: [{ filename: 'src/map.ts', additions: 3, deletions: 1 }] });
if (aviso.cabeca !== 'bbbbbbb' || !aviso.texto.includes(marca(lista[0], 'bbbbbbb')) || !aviso.texto.includes('src/map.ts (+3 -1)') || !aviso.texto.includes('Nada foi aplicado')) erros.push('aviso da semana incompleto');
if (aviso.texto.split('```').length !== 5 || aviso.texto.includes('@alguem')) erros.push('o texto do original escapou do bloco no aviso');
// Repositorio com muitos jogos: so o arquivo do nosso conta.
const so = { ...lista[0], arquivo: 'games/x.html', conferido: 'aaaaaaa' }, novos = soDoArquivo(so, [commit('ccccccc3', 'nova'), commit('aaaaaaa1', 'vista'), commit('0000000a', 'velha')]);
if (novos.total_commits !== 1 || montarAviso(so, novos).cabeca !== 'ccccccc' || montarAviso(so, soDoArquivo(so, [commit('aaaaaaa1', 'vista')])) !== null) erros.push('a conferencia de um arquivo so avisa do que ja foi visto');
const rotina = ler('.github/workflows/originais.yml');
if (!/cron: '\d+ \d+ \* \* \d'/.test(rotina) || !rotina.includes('contents: read') || !rotina.includes('originais.mjs avisar')) erros.push('a conferencia semanal mudou: ela so pode ler o codigo e abrir tarefa');
if (erros.length) { for (const e of erros) console.error('FALHOU: originais: ' + e); process.exitCode = 1; }
else console.log(`ok  originais: ${lista.length} jogos de origem e correcao da tela preta`);
