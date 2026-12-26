// Faz a versao de 480 px de cada figurinha, para a lista de jogos baixar pouco: public/img/<id>-figurinha-480.webp.
//   node ferramentas/imagens/miniaturas.mjs             (depois de refazer uma figurinha; com o id no fim, so a dele)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const img = join(dirname(fileURLToPath(import.meta.url)), '../../public/img');
const nav = await chromium.launch({ channel: 'chrome' });
try {
  const p = await nav.newPage();
  for (const f of readdirSync(img).filter(f => f.endsWith('-figurinha.webp') && (!process.argv[2] || f.startsWith(process.argv[2] + '-')))) {
    const w = await p.evaluate(async b => {
      const i = new Image(); i.src = 'data:image/webp;base64,' + b; await i.decode();
      const c = document.createElement('canvas'); c.width = 480; c.height = 360;
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 480, 360);
      return c.toDataURL('image/webp', .8).split(',')[1];
    }, readFileSync(join(img, f)).toString('base64'));
    const novo = Buffer.from(w, 'base64'); writeFileSync(join(img, f.replace('.webp', '-480.webp')), novo); console.log(f, Math.round(novo.length / 1024) + ' KB');
  }
} finally { await nav.close(); }
