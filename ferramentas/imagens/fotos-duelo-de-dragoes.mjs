// Refaz as imagens do Duelo de Dragoes, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-duelo-de-dragoes.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirDuelo, cenaDoDuelo } from './correr-duelo-de-dragoes.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('duelo-de-dragoes'), img = 'public/img', jogo = 'jogos/duelo-de-dragoes';
// pasta, nome, largura, altura, cena e camera (ver cenaDoDuelo)
const fotos = [
  [jogo, 'carga.webp', 1600, 900, { filme: 34 }], [jogo, 'carga-celular.webp', 800, 1200, { dragao: 0, rugido: .8 }],
  [img, 'duelo-de-dragoes-figurinha.webp', 1000, 750, { dragao: 0, rugido: .8 }],
  [img, 'capa-duelo-de-dragoes-link-2.jpg', 1200, 630, { dragao: 0, rugido: .8 }, { desvio: .24 }],
  [img, 'duelo-de-dragoes-castelo.webp', 960, 640, { filme: 18 }],
  [img, 'duelo-de-dragoes-combate.webp', 960, 640, { semente: 11, quando: 'queda' }],
  [img, 'duelo-de-dragoes-ilhas.webp', 960, 640, { filme: 26 }],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena, camera] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirDuelo(p, base); console.log(nome, await p.evaluate(cenaDoDuelo, [cena, camera ?? null]));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('duelo-de-dragoes')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
