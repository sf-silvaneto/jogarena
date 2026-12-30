// Refaz as imagens do Basquete no Terraco, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-basquete-no-terraco.mjs --dev && node ferramentas/imagens/fotos-basquete-no-terraco.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { abrirQuadra, cenaDaQuadra } from './arremessar-basquete-no-terraco.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const id = 'basquete-no-terraco', { nav, base, fechar } = await abrirTeste(id), img = 'public/img', jogo = `jogos/${id}`;
/** A bola chegando ao aro, com o sol atras da tabela. A capa deixa a cesta a direita, longe do texto. */
const PERTO = { olho: [1.25, 3.45, 1.85], alvo: [.02, 3.12, -.1], bola: [.14, 3.36, .16], giro: .9 }, CAPA = { olho: [1.5, 3.3, 2.25], alvo: [-.52, 3.0, 0], bola: [.24, 3.42, .42], giro: .9 };
// pasta, nome, largura, altura, cena (ver cenaDaQuadra)
const fotos = [
  [jogo, 'carga.webp', 1600, 900, { ...CAPA, bola: [.4, 3.62, .7] }], [jogo, 'carga-celular.webp', 800, 1200, { olho: [1.5, 2.5, 2.9], alvo: [.25, 2.75, 0], bola: [.55, 3.3, 1], giro: .9 }],
  [img, `${id}-figurinha.webp`, 1000, 750, PERTO],
  [img, `${id}-arte-grande.webp`, 2560, 1440, CAPA], [img, `${id}-arte.webp`, 1600, 900, CAPA],
  [img, `${id}-arte-celular.webp`, 1200, 1200, { ...PERTO, olho: [1.45, 3.3, 2.15], alvo: [.05, 2.95, 0] }],
  [img, `capa-${id}-link-3.jpg`, 1200, 630, { ...CAPA, olho: [1.7, 3.2, 2.6], alvo: [-1.05, 2.75, 0] }],
  [img, `${id}-cesta.webp`, 960, 640, { olho: [.8, 2.35, 1.45], alvo: [.02, 2.98, -.05], bola: [.02, 2.84, .02], giro: .4, puxa: .9, balanco: .05 }],
  [img, `${id}-arremesso.webp`, 960, 640, { olho: [1.75, 1.95, 3.7], alvo: [.3, 2.95, 0], bola: [.85, 3.05, 1.9], giro: 1.2 }],
  [img, `${id}-quadra.webp`, 960, 640, { olho: [3.6, 3.6, 7.4], alvo: [.1, 2.1, 0], bola: [1, 2.35, 3.6], giro: .7 }],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  await Promise.all(fotos.map(async ([pasta, nome, width, height, cena]) => {
    const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirQuadra(p, base); console.log(nome, await p.evaluate(cenaDaQuadra, cena));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe(id)); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else writeFileSync(onde, await acabar(nav, (await p.screenshot()).toString('base64'), id, [width, height], nome.startsWith('carga') ? .5 : .8));
    await p.close();
  }));
} finally { await fechar(); }
