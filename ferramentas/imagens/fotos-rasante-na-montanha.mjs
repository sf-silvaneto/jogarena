// Refaz as imagens do Rasante na Montanha, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-rasante-na-montanha.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { voar } from './voar-rasante-na-montanha.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('rasante-na-montanha'), img = 'public/img', jogo = 'jogos/rasante-na-montanha';
// pasta, nome, largura, altura, cena (ver voar), camera (ver foto, em src/jogo.ts)
const mata = { d: 4600 };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, mata, [-.2, 0, 1.05]], [jogo, 'carga-celular.webp', 800, 1200, mata, [0, .1, 1]],
  [img, 'rasante-na-montanha-figurinha.webp', 1000, 750, { n: 2, semente: 9, d: 2040 }, [0, .05, 1.15, 'pole']],
  [img, 'capa-rasante-na-montanha-link-2.jpg', 1200, 630, mata, [-.2, 0, 1.05]],
  [img, 'rasante-na-montanha-gelo.webp', 960, 640, { ceu: 1, semente: 9, d: 1230 }, [0, 0, 1, 'pole']],
  [img, 'rasante-na-montanha-agulhas.webp', 960, 640, { n: 2, ceu: 4, semente: 9, d: 3060 }, [0, 0, 1.05]],
  [img, 'rasante-na-montanha-mata.webp', 960, 640, { semente: 3, d: 4300 }, [0, 0, 1.05]],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena, camera] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await voar(p, base, cena); await p.evaluate(c => { __jogo.foto(...c); __jogo.foto(...c); }, camera);
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('rasante-na-montanha')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
