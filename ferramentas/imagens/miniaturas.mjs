// Faz as versoes pequenas, para a tela baixar pouco: a figurinha com 480 px (public/img/<id>-figurinha-480.webp), para a lista de jogos,
// e a arte e as cenas com 320 px (public/img/<cena>-mini.webp), para trocar a foto na pagina do jogo.
//   node ferramentas/imagens/miniaturas.mjs             (depois de refazer uma imagem; com o id no fim, so as dele)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { IDS } from '../../jogos/cadastro.ts';
import { terras } from '../../site/src/terras.ts';

const img = join(dirname(fileURLToPath(import.meta.url)), '../../public/img');
const paginas = join(img, '../../site/src/paginas');
/** As cenas que a pagina do jogo mostra. As do Defenda o Fogo sao as terras. */
const cenasDe = id => (id === 'defenda-o-fogo' ? terras.map(t => t.arquivo) : [...readFileSync(join(paginas, id.replace(/(^|-)(\w)/g, (_, __, l) => l.toUpperCase()) + '.tsx'), 'utf8').matchAll(/arquivo: '([^']+)'/g)].map(m => m[1]));
const nav = await chromium.launch({ channel: 'chrome' });
try {
  const p = await nav.newPage();
  const reduzir = async (de, para, width, height) => {
    const w = await p.evaluate(async ([b, width, height]) => {
      const i = new Image(); i.src = 'data:image/webp;base64,' + b; await i.decode();
      const c = document.createElement('canvas'); c.width = width; c.height = height;
      const x = c.getContext('2d'), e = Math.max(width / i.width, height / i.height); x.imageSmoothingQuality = 'high'; x.drawImage(i, (width - i.width * e) / 2, (height - i.height * e) / 2, i.width * e, i.height * e);
      return c.toDataURL('image/webp', .8).split(',')[1];
    }, [readFileSync(join(img, de)).toString('base64'), width, height]);
    const novo = Buffer.from(w, 'base64'); writeFileSync(join(img, para), novo); console.log(para, Math.round(novo.length / 1024) + ' KB');
  };
  for (const id of IDS.filter(i => !process.argv[2] || i === process.argv[2])) {
    await reduzir(`${id}-figurinha.webp`, `${id}-figurinha-480.webp`, 480, 360);
    for (const c of [`${id}-arte`, ...cenasDe(id)]) await reduzir(`${c}.webp`, `${c}-mini.webp`, 320, 213);
  }
} finally { await nav.close(); }
