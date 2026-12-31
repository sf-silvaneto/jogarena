// Passa as fases de Rufus Crush (Rust) para jogos/trinca-do-toto/src/regras/fases.txt, uma por linha.
//   node ferramentas/fases-do-toto.mjs <pasta rufus-crush do original>
// Cada linha: jogadas (facil,normal,dificil)|pecas|objetivos|tabuleiro de 9 linhas por 7 colunas|patinhas (duas e tres)|dica
//   objetivos: P pontos, 0 a 6 pecas de um tipo, L lama, O ossos, C caixas. No tabuleiro, _ e onde nao ha casa.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const origem = process.argv[2]; if (!origem) throw new Error('diga a pasta do original');
const TIPOS = ['BALL', 'SQUIRREL', 'CAT', 'SOCK', 'POODLE', 'TOY', 'STICK'], CONJUNTOS = {};
const ler = n => readFileSync(join(origem, 'core/src', n), 'utf8');
const pecas = t => [...t.matchAll(/[A-Z]+/g)].map(m => TIPOS.indexOf(m[0])).join('');
const mao = ler('level.rs'); for (const [, n, l] of mao.matchAll(/const (K\w+): &\[u8\] = &\[([^\]]+)\]/g)) CONJUNTOS[n] = pecas(l);
const dicas = [];
function fases(texto, doPrimeiroDia) {
  return [...texto.matchAll(/LevelDef \{\s*title: "(?:[^"\\]|\\.)*",\s*tip: "((?:[^"\\]|\\.)*)",\s*moves: \[([^\]]+)\],\s*kinds: (&\[[^\]]+\]|K\w+),\s*goals: &\[([^\]]+)\],\s*rows: \[([^\]]+)\],\s*paws: \[([^\]]+)\]/g)].map(([, dica, jogadas, tipos, metas, linhas, patas], i) => {
    const objetivos = metas.match(/\w+(\([^)]*\))?/g).map(m => { const [, nome, a, b] = /(\w+)(?:\((\w+)(?:, (\d+))?\))?/.exec(m); return { Score: `P${a}`, Kind: `${TIPOS.indexOf(a)}:${b}`, Mud: 'L', Bones: `O${a}`, Boxes: 'C' }[nome]; }).join(' ');
    let d = i; if (!doPrimeiroDia) { d = dicas.indexOf(dica); if (d < 0) d = dicas.push(dica) - 1; }
    const tab = [...linhas.matchAll(/"([^"]*)"/g)].map(m => m[1].replaceAll(' ', '_')); if (tab.length !== 9 || tab.some(l => l.length !== 7)) throw new Error(`tabuleiro ${i}`);
    return [jogadas.replaceAll(' ', ''), tipos.startsWith('K') ? CONJUNTOS[tipos] : pecas(tipos), objetivos, tab.join(''), patas.replaceAll(' ', ''), d].join('|');
  });
}
const tudo = [...fases(mao, true), ...fases(ler('later.rs'), false)];
if (tudo.length !== 1036) throw new Error(`esperava 1036 fases, achei ${tudo.length}`);
writeFileSync('jogos/trinca-do-toto/src/regras/fases.txt', tudo.join('\n') + '\n');
console.log(`${tudo.length} fases, ${dicas.length} dicas`); if (process.argv[3]) dicas.forEach((d, i) => console.log(i, d));
