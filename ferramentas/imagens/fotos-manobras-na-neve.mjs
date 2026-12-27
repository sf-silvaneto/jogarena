// Refaz as imagens do Manobras na Neve, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-manobras-na-neve.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { descer } from './descer-manobras-na-neve.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('manobras-na-neve'), img = 'public/img', jogo = 'jogos/manobras-na-neve';
// pasta, nome, largura, altura, cena (ver descer), camera (ver foto, em src/jogo.ts)
const salto = { n: 2, d: 600, ar: 1 };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, salto, [-.13, -.02, 1.8, 'drone']], [jogo, 'carga-celular.webp', 800, 1200, salto, [-.02, .08, 1.5, 'drone']],
  [img, 'manobras-na-neve-figurinha.webp', 1000, 750, salto, [-.05, -.02, 2, 'drone']],
  [img, 'capa-manobras-na-neve-link-2.jpg', 1200, 630, salto, [-.13, -.02, 1.8, 'drone']],
  [img, 'manobras-na-neve-sol.webp', 960, 640, { d: 300 }, [0, 0, 1.3]],
  [img, 'manobras-na-neve-amanhecer.webp', 960, 640, { n: 2, tempo: 1, d: 400, ar: .8 }, [0, .03, 1.7]],
  [img, 'manobras-na-neve-nevando.webp', 960, 640, { n: 2, tempo: 2, d: 300 }, [0, 0, 1.3]],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena, camera] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await descer(p, base, cena); await p.evaluate(c => { __jogo.foto(...c); __jogo.foto(...c); }, camera);
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('manobras-na-neve')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
