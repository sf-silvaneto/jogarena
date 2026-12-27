// Refaz as imagens do Robôs no Subsolo, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-robos-no-subsolo.mjs        (com um pedaco do nome no fim, refaz so essas)
// A luta muda a cada vez que se roda: olhe as fotos e refaca so as que nao ficaram boas.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirRobos, cenaDosRobos } from './correr-robos-no-subsolo.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('robos-no-subsolo'), img = 'public/img', jogo = 'jogos/robos-no-subsolo';
// pasta, nome, largura, altura, cena (ver cenaDosRobos) e camera
const luta = { semente: 5, andar: 7, de: 4, quando: 'cerco' }, mercado = { semente: 3, andar: 2, de: 8, quando: 'cerco' };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, { ...luta, semente: 11, quando: 'tombo', mais: 4 }, [13]], [jogo, 'carga-celular.webp', 800, 1200, { ...luta, semente: 12, quando: 'tombo', mais: 4 }, [12]],
  [img, 'robos-no-subsolo-figurinha.webp', 1000, 750, luta, [11]],
  [img, 'capa-robos-no-subsolo-link-2.jpg', 1200, 630, luta, [13, -3.2]],
  [img, 'robos-no-subsolo-estacao.webp', 960, 640, { semente: 4, andar: 1, de: 0, quando: 'tombo', mais: 3 }, [12]],
  [img, 'robos-no-subsolo-mercado.webp', 960, 640, mercado, [13]],
  [img, 'robos-no-subsolo-fundo.webp', 960, 640, { ...luta, semente: 8, andar: 8 }, [15]],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1, 2].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena, camera] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirRobos(p, base); console.log(nome, await p.evaluate(cenaDosRobos, [cena, camera]));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('robos-no-subsolo')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
