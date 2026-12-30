// Refaz as imagens do Drift no Lago usadas no portal, tiradas do proprio jogo. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-drift-no-lago.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirDrift, cenaDoDrift } from './derrapar-drift-no-lago.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('drift-no-lago');
const img = n => join(raiz, 'public', 'img', n);
// nome, largura, altura, cena (ver cenaDoDrift)
const fotos = [
  ['drift-no-lago-figurinha.webp', 1000, 750, { s: 3185, foto: [-1.9, -.05, 10] }],
  ['drift-no-lago-beira.webp', 960, 640, { s: 3435, seg: 2, foto: [-.7, -.02, 8] }], ['drift-no-lago-mata.webp', 960, 640, { s: 1345, foto: [-2.2, -.05, 8] }], ['drift-no-lago-vila.webp', 960, 640, { s: 4005, seg: 3, foto: [-.7, -.02, 8] }], ['capa-drift-no-lago-link-3.jpg', 1200, 630, { s: 3245, foto: [-2.2, -.05, 6, .2] }],
].filter(([nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const p = await nav.newPage({ viewport: { width: 960, height: 640 } });
  await abrirDrift(p, base);
  for (const [nome, width, height, cena] of fotos) {
    await p.setViewportSize({ width, height });
    console.log(nome, await p.evaluate(cenaDoDrift, cena));
    if (nome.endsWith('.jpg')) {
      await escreverCapa(p, capaDe('drift-no-lago'));
      await p.screenshot({ path: img(nome), type: 'jpeg', quality: 84 });
    } else {
      const png = (await p.screenshot()).toString('base64');
      const w = await acabar(nav, png, 'drift-no-lago', [width, height], .8);
      writeFileSync(img(nome), w);
    }
  }
} finally { await fechar(); }
