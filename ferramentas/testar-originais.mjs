// Todo jogo pronto aponta para o original dele, e a correcao da tela preta ainda se encaixa no three.js instalado.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ShaderChunk } from 'three';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), ler = p => readFileSync(join(raiz, p), 'utf8'), erros = [];
const lista = JSON.parse(ler('docs/originais/originais.json')), indice = ler('docs/originais/README.md');
for (const [, id] of ler('site/src/jogos.ts').matchAll(/situacao: 'pronto',\s*id: '([a-z0-9-]+)'/g)) {
  const o = lista.find(o => o.jogos.includes(id)), ficha = ler(`docs/jogos/${id}.md`);
  if (!o) { if (!ficha.includes('Feito do zero')) erros.push(`${id} nao esta em docs/originais/originais.json; se nao veio de outro jogo, escreva "Feito do zero" na ficha`); continue; }
  if (!ficha.includes(o.partida)) erros.push(`a ficha de ${id} nao diz o commit de partida ${o.partida}`);
}
for (const o of lista) if (!existsSync(join(raiz, `docs/originais/${o.id}.md`)) || !indice.includes(`(${o.id}.md)`)) erros.push(`falta docs/originais/${o.id}.md, ou a linha dele no README`);
const antes = ShaderChunk.normal_fragment_begin, { ORIGINAL, CORRIGIDA } = await import('../jogos/normal-plana.ts');
if (!antes.includes(ORIGINAL) || !ShaderChunk.normal_fragment_begin.includes(CORRIGIDA)) erros.push('o three.js mudou a conta da normal: reveja jogos/normal-plana.ts');
if (erros.length) { for (const e of erros) console.error('FALHOU: originais: ' + e); process.exitCode = 1; }
else console.log(`ok  originais: ${lista.length} jogos de origem e correcao da tela preta`);
