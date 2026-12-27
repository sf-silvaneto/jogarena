// Jogos em construcao, criados por npm run novo-jogo. O que iria para o cadastro oficial fica em jogos/<id>/rascunho.ts:
// assim o jogo roda com as telas e as pecas comuns, mas nao aparece no site, no ranking nem nos testes dos jogos prontos.
// Quando o jogo entra em jogos/cadastro.ts (fase 5), o rascunho deixa de valer e o arquivo pode ser apagado.
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FICHAS, IDS, MONTAGEM, REGRAS } from '../jogos/cadastro.ts';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'jogos'), arquivo = id => join(pasta, id, 'rascunho.ts');
const PRONTOS = [...IDS];
export const RASCUNHOS = readdirSync(pasta).filter(id => !PRONTOS.includes(id) && existsSync(arquivo(id)));

/** Poe o rascunho no cadastro, so neste programa. Devolve o rascunho, ou nulo se o jogo ja esta cadastrado. */
export async function carregarRascunho(id) {
  if (!RASCUNHOS.includes(id)) return null;
  const r = await import(pathToFileURL(arquivo(id)).href);
  REGRAS[id] = r.regra; FICHAS[id] = r.ficha; MONTAGEM[id] = r.montagem;
  if (!IDS.includes(id)) IDS.push(id);
  return r;
}
/** O mesmo dentro do jogo montado: o cadastro e os tutoriais que ele leva ganham as linhas do rascunho. */
export const comRascunho = id => ({
  name: 'rascunho', enforce: 'pre',
  async transform(codigo, caminho) {
    const c = caminho.split('?')[0].replaceAll('\\', '/');
    if (c.endsWith('/jogos/cadastro.ts')) return { code: `import { regra as rascunho } from './${id}/rascunho.ts'\n${codigo}\nREGRAS['${id}'] = rascunho; IDS.push('${id}')\n`, map: null };
    if (c.endsWith('/jogos/comum/missoes.ts')) return { code: `import { plano as rascunho } from '../${id}/rascunho.ts'\n${codigo}\nPLANOS['${id}'] = rascunho\n`, map: null };
    if (c.endsWith('/jogos/tutoriais.json')) return { code: JSON.stringify({ ...JSON.parse(codigo), [id]: (await carregarRascunho(id)).tutorial }), map: null };
  },
});
