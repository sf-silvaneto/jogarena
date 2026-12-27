// Refaz as imagens do Rali na Chuva, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-rali-na-chuva.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirRali, cenaDoRali } from './correr-rali-na-chuva.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('rali-na-chuva'), img = 'public/img', jogo = 'jogos/rali-na-chuva';
// pasta, nome, largura, altura, cena (ver cenaDoRali), recorte e camera (ver foto, em src/jogo.ts)
const mata = { lugar: 0, semente: 4, de: 22, quando: 'curva', camera: 0 };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, mata, [0, -.06, 1.12]], [jogo, 'carga-celular.webp', 800, 1200, { ...mata, camera: 2 }, [0, 0, 1]],
  [img, 'rali-na-chuva-figurinha.webp', 1000, 750, mata, [-.06, -.1, 1.25]],
  [img, 'capa-rali-na-chuva-link-2.jpg', 1200, 630, { ...mata, camera: 1 }, [-.16, 0, 1]],
  [img, 'rali-na-chuva-mata.webp', 960, 640, { lugar: 0, semente: 8, de: 30, camera: 1 }, [0, 0, 1]],
  [img, 'rali-na-chuva-campo.webp', 960, 640, { lugar: 1, semente: 6, de: 26, camera: 0 }, [0, 0, 1]],
  [img, 'rali-na-chuva-serra.webp', 960, 640, { lugar: 2, semente: 9, de: 20, camera: 2 }, [0, 0, 1]],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena, camera] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirRali(p, base); console.log(nome, await p.evaluate(cenaDoRali, [cena, camera]));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('rali-na-chuva')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
