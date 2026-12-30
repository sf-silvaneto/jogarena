// Refaz as imagens da Sinuca do Caramelo, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-sinuca-do-caramelo.mjs --dev && node ferramentas/imagens/fotos-sinuca-do-caramelo.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirMesa, cenaDaMesa } from './tacar-sinuca-do-caramelo.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('sinuca-do-caramelo'), img = 'public/img', jogo = 'jogos/sinuca-do-caramelo', id = 'sinuca-do-caramelo';
/** A mesa da capa, no canto: a amarela no rumo da cacapa, o taco puxado na diagonal, e as outras em volta. */
const CAPA = [[0, .79, .427], [1, .9, .2], [8, .965, .4], [3, .868, .066], [13, .79, .13], [2, .9, .47], [10, .975, .235], [12, .7, .2], [6, .845, .6], [14, .95, .62], [5, .69, .5], [9, .62, .1]];
const OITO = [[0, .79, .427], [8, .905, .19], [9, .8, .12], [11, .955, .45]], CANTO = -Math.PI / 4;
// pasta, nome, largura, altura, cena (ver cenaDaMesa)
const fotos = [
  [jogo, 'carga.webp', 1600, 900, { sobram: CAPA, armar: .06, rumo: CANTO, lente: [2, [.8, .2]] }], [jogo, 'carga-celular.webp', 800, 1200, { bater: 1, depois: .24, lente: [2.3, [.76, .5], .5, .4] }],
  [img, `${id}-figurinha.webp`, 1000, 750, { sobram: CAPA, armar: .03, rumo: CANTO, lente: [2.7, [.84, .25]] }],
  [img, `${id}-arte-grande.webp`, 2560, 1440, { sobram: CAPA, armar: .04, rumo: CANTO, lente: [2.2, [.79, .27]] }], [img, `${id}-arte.webp`, 1600, 900, { sobram: CAPA, armar: .04, rumo: CANTO, lente: [2.2, [.79, .27]] }],
  [img, `${id}-arte-celular.webp`, 1200, 1200, { sobram: CAPA, armar: .03, rumo: CANTO, lente: [3.2, [.87, .24]] }],
  [img, `capa-${id}-link-3.jpg`, 1200, 630, { sobram: CAPA, armar: .04, rumo: CANTO, lente: [2, [.68, .27]] }],
  [img, `${id}-saida.webp`, 960, 640, { bater: 1, depois: .2, lente: [2.5, [.78, .5]] }],
  [img, `${id}-mira.webp`, 960, 640, { sobram: CAPA, armar: .06, rumo: CANTO, lente: [2, [.8, .28]] }],
  [img, `${id}-oito.webp`, 960, 640, { sobram: OITO, armar: .04, rumo: CANTO, lente: [2.7, [.84, .24]] }],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  await Promise.all(fotos.map(async ([pasta, nome, width, height, cena]) => {
    const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirMesa(p, base); console.log(nome, await p.evaluate(cenaDaMesa, cena));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe(id)); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else writeFileSync(onde, await acabar(nav, (await p.screenshot()).toString('base64'), id, [width, height], nome.startsWith('carga') ? .5 : .8));
    await p.close();
  }));
} finally { await fechar(); }
