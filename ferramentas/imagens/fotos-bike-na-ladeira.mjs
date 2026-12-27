// Refaz as imagens do Bike na Ladeira, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-bike-na-ladeira.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { descer } from './descer-bike-na-ladeira.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('bike-na-ladeira'), img = 'public/img', jogo = 'jogos/bike-na-ladeira';
// pasta, nome, largura, altura, cena (ver descer), camera (ver foto, em src/jogo.ts)
const telhado = { s: 386 };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, telhado, [-.2, 0, 1.1]], [jogo, 'carga-celular.webp', 800, 1200, telhado, [0, .04, 1]],
  [img, 'bike-na-ladeira-figurinha.webp', 1000, 750, { s: 146 }, [0, 0, 1.2]],
  [img, 'capa-bike-na-ladeira-link-2.jpg', 1200, 630, telhado, [-.2, 0, 1.1]],
  [img, 'bike-na-ladeira-telhados.webp', 960, 640, telhado, [0, 0, 1.05]],
  [img, 'bike-na-ladeira-viela.webp', 960, 640, { n: 1, luz: 'dusk', semente: 3, s: 345 }, [0, 0, 1.05]],
  [img, 'bike-na-ladeira-torcida.webp', 960, 640, { s: 1100 }, [0, 0, 1.05]],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena, camera] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await descer(p, base, cena); await p.evaluate(c => { __jogo.foto(...c); __jogo.foto(...c); }, camera);
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('bike-na-ladeira')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
