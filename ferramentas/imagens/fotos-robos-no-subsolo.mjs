// Refaz as imagens do Robôs no Subsolo, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-robos-no-subsolo.mjs        (com um pedaco do nome no fim, refaz so essas)
// A luta muda a cada vez que se roda: olhe as fotos e refaca so as que nao ficaram boas.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirRobos, cenaDosRobos } from './correr-robos-no-subsolo.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('robos-no-subsolo'), img = 'public/img', jogo = 'jogos/robos-no-subsolo';
// pasta, nome, largura, altura, cena (ver cenaDosRobos) e camera
const luta = { semente: 5, andar: 7, de: 4, quando: 'cerco' }, mercado = { semente: 3, andar: 2, de: 8, quando: 'cerco' };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, { ...luta, semente: 11, quando: 'tombo', mais: 4 }, [13]], [jogo, 'carga-celular.webp', 800, 1200, { ...luta, semente: 12, quando: 'tombo', mais: 4 }, [12]],
  [img, 'robos-no-subsolo-figurinha.webp', 1000, 750, luta, [11]],
  [img, 'capa-robos-no-subsolo-link-3.jpg', 1200, 630, luta, [13, -3.2]],
  [img, 'robos-no-subsolo-estacao.webp', 960, 640, { semente: 30, andar: 2, de: 4, quando: 'cerco' }, [11, -2.8]],
  [img, 'robos-no-subsolo-mercado.webp', 960, 640, mercado, [13]],
  [img, 'robos-no-subsolo-fundo.webp', 960, 640, { ...luta, semente: 11, quando: 'tombo', mais: 3 }, [10.5]],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1, 2].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena, camera] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirRobos(p, base); console.log(nome, await p.evaluate(cenaDosRobos, [cena, camera]));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('robos-no-subsolo')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await acabar(nav, png, 'robos-no-subsolo', [width, height], nome.startsWith('carga') ? .5 : .8);
      writeFileSync(onde, w);
    }
    await p.close();
  } }));
} finally { await fechar(); }
