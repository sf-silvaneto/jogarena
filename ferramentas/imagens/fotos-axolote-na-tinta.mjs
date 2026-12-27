// Refaz as imagens do Axolote na Tinta, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-axolote-na-tinta.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { correr } from './correr-axolote-na-tinta.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('axolote-na-tinta'), img = 'public/img', jogo = 'jogos/axolote-na-tinta';
// pasta, nome, largura, altura, cena (ver correr), camera (ver foto, em src/jogo.ts)
const fotos = [
  [jogo, 'carga.webp', 1600, 900, { de: 980, seg: 7.6 }, [-.3, 0, 1.15]], [jogo, 'carga-celular.webp', 800, 1200, { de: 980, seg: 7.6 }, [0, .06, 1.1]],
  [img, 'axolote-na-tinta-figurinha.webp', 1000, 750, { de: 350, seg: 7.5 }, [0, .02, 1.15]],
  [img, 'capa-axolote-na-tinta-link-2.jpg', 1200, 630, { de: 980, seg: 7.6 }, [-.3, 0, 1.15]],
  [img, 'axolote-na-tinta-coral.webp', 960, 640, { de: 960, seg: 7 }, [-.08, 0, 1.05]],
  [img, 'axolote-na-tinta-caldeira.webp', 960, 640, { de: 640, seg: 5.5 }, [0, 0, 1]],
  [img, 'axolote-na-tinta-espiral.webp', 960, 640, { de: 350, seg: 7.5 }, [0, 0, 1]],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena, camera] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await correr(p, base, cena); await p.evaluate(c => { __jogo.foto(...c); __jogo.foto(...c); }, camera);
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('axolote-na-tinta')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
