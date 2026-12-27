// Refaz as imagens do Samurai Saltador, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-samurai-saltador.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { pular } from './pular-samurai-saltador.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('samurai-saltador'), img = 'public/img', jogo = 'jogos/samurai-saltador';
// pasta, nome, largura, altura, cena (ver pular), camera (ver foto, em src/desenho.ts)
const fotos = [
  [jogo, 'carga.webp', 1600, 900, { de: 12 }, [.5, .16, 9, 0, .6]], [jogo, 'carga-celular.webp', 800, 1200, { de: 12 }, [.4, .2, 10, 0, .5]],
  [img, 'samurai-saltador-figurinha.webp', 1000, 750, { de: 14 }, [2.7, .1, 5.2, .3, .35, 48]],
  [img, 'capa-samurai-saltador-link-2.jpg', 1200, 630, { de: 14 }, [2.6, .1, 6.4, -2.4, .4, 48]],
  [img, 'samurai-saltador-ventania.webp', 960, 640, { de: 24, em: 'lantern' }, [.75, .1, 8, .4, .8]], [img, 'samurai-saltador-seco.webp', 960, 640, { de: 48 }, [.45, .3, 9.5, .4, 0]],
  [img, 'samurai-saltador-neve.webp', 960, 640, { de: 101 }, [.12, .12, 12, 1.2, 1.6]],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  await Promise.all(fotos.map(async ([pasta, nome, width, height, cena, camera]) => {
    const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome); await pular(p, base, cena); await p.evaluate(c => { __jogo.desenho.foto(...c); }, camera);
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('samurai-saltador')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  }));
} finally { await fechar(); }
