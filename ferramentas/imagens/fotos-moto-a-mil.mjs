// Refaz as imagens do Moto a Mil, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-moto-a-mil.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirMoto, cenaDaMoto } from './correr-moto-a-mil.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('moto-a-mil'), img = 'public/img', jogo = 'jogos/moto-a-mil';
// pasta, nome, largura, altura, cena (ver cenaDaMoto)
const fotos = [
  [jogo, 'carga.webp', 1600, 900, { volta: 6 }], [jogo, 'carga-celular.webp', 800, 1200, { percurso: 4, quando: 'atras', de: 10 }],
  [img, 'moto-a-mil-figurinha.webp', 1000, 750, { volta: 6 }],
  [img, 'capa-moto-a-mil-link-2.jpg', 1200, 630, { volta: 3 }],
  [img, 'moto-a-mil-vila.webp', 960, 640, { percurso: 5, quando: 'ar', de: 5, mais: 0 }],
  [img, 'moto-a-mil-serra.webp', 960, 640, { percurso: 9, quando: 'atras', de: 15, rivais: 2 }],
  [img, 'moto-a-mil-largada.webp', 960, 640, { volta: 6 }],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirMoto(p, base); console.log(nome, await p.evaluate(cenaDaMoto, cena));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('moto-a-mil')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
