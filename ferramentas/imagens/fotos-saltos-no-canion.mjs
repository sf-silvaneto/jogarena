// Refaz as imagens do Saltos no Canion, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-saltos-no-canion.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirCanion, cenaDoCanion } from './correr-saltos-no-canion.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('saltos-no-canion'), img = 'public/img', jogo = 'jogos/saltos-no-canion';
// pasta, nome, largura, altura, cena (ver cenaDoCanion), camera de fora (ver foto, em src/jogo.ts)
const longe = { cam: 'track' }, atras = { cam: 'chase' }, mortal = { trilha: 0, de: 30, quando: 'mortal' };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, { trilha: 2, de: 40, quando: 'manobra' }, longe], [jogo, 'carga-celular.webp', 800, 1200, { trilha: 1, de: 20, quando: 'alto' }, atras],
  [img, 'saltos-no-canion-figurinha.webp', 1000, 750, mortal, longe],
  [img, 'capa-saltos-no-canion-link-2.jpg', 1200, 630, { trilha: 2, de: 12, quando: 'alto' }, { cam: 'pole', desvio: .22 }],
  [img, 'saltos-no-canion-largada.webp', 960, 640, { trilha: 0, de: 0 }],
  [img, 'saltos-no-canion-salto.webp', 960, 640, { trilha: 1, de: 20, quando: 'alto' }, longe],
  [img, 'saltos-no-canion-crista.webp', 960, 640, { trilha: 1, roupa: 1, de: 14 }],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena, camera] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirCanion(p, base); console.log(nome, await p.evaluate(cenaDoCanion, [cena, camera]));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('saltos-no-canion')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
