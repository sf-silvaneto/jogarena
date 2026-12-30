// Refaz as imagens do jogo Golfe das Capivaras, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-golfe-das-capivaras.mjs --dev && node ferramentas/imagens/fotos-golfe-das-capivaras.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { abrirCampo, cenaDoCampo } from './tacar-golfe-das-capivaras.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const id = 'golfe-das-capivaras', { nav, base, fechar } = await abrirTeste(id), img = 'public/img', jogo = `jogos/${id}`;
const BANDO = [[-1.7, 3, 2.5, 'olha', 1.1], [.9, 3, -2.5, 'pasta', .85], [-2.6, .4, .9, 'pasta', 1], [2.7, -1.2, -1.2, 'pasta', 1]];
/** A capivara de frente, com a bandeira e a mata atras. A capa deixa tudo a direita, longe do texto. */
const PERTO = { dia: 5, olho: [-1.4, .95, 6.6], alvo: [-.2, 1.05, 0], bichos: BANDO }, CAPA = { dia: 4, olho: [-3.6, 1.5, 8.6], alvo: [-3, 1.5, 0], bichos: [[-1.6, 3.2, 2.6, 'olha', 1.15], [.9, 2.6, -2.4, 'pasta', .9], [-.4, -1.8, 1, 'pasta', 1], [2.6, .2, -1.2, 'pasta', 1]] };
// pasta, nome, largura, altura, cena (ver cenaDoCampo)
const fotos = [
  [jogo, 'carga.webp', 1600, 900, { dia: 4, olho: [-6, 9, 44], alvo: [0, 3.5, 0] }], [jogo, 'carga-celular.webp', 800, 1200, { ...PERTO, olho: [-1, 1.5, 9], alvo: [-.2, 1.9, 0] }],
  [img, `${id}-figurinha.webp`, 1000, 750, PERTO],
  [img, `${id}-arte-grande.webp`, 2560, 1440, CAPA], [img, `${id}-arte.webp`, 1600, 900, CAPA],
  [img, `${id}-arte-celular.webp`, 1200, 1200, { ...PERTO, olho: [-1.2, 1.2, 8], alvo: [-.2, 1.5, 0] }],
  [img, `capa-${id}-link-3.jpg`, 1200, 630, { ...CAPA, olho: [-4.6, 1.5, 9.4], alvo: [-5.1, 1.5, 0], bichos: [[-.6, 2.4, 2.6, 'olha', 1.15], [-1, -2, -2.4, 'pasta', .9], [1.6, .2, -1.2, 'pasta', 1]] }],
  [img, `${id}-capivaras.webp`, 960, 640, { dia: 7, olho: [-1.4, 1.1, 7.4], alvo: [-.2, 1.15, 0], bichos: BANDO.slice(0, 2) }],
  [img, `${id}-tacada.webp`, 960, 640, { dia: 4, voo: 2.6, daBola: true, olho: [1.2, 1.2, 7], alvo: [-1.5, -2.2, -14] }],
  [img, `${id}-deserto.webp`, 960, 640, { dia: 3, olho: [22, 13, 50], alvo: [-8, 0, -14] }],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  // Uma por vez: cada pagina guarda um campo inteiro na placa de video.
  const p = await nav.newPage(); await abrirCampo(p, base);
  for (const [pasta, nome, width, height, cena] of fotos.sort((a, b) => a[1].endsWith('.jpg') - b[1].endsWith('.jpg'))) {
    const onde = join(raiz, pasta, nome); await p.setViewportSize({ width, height }); await p.waitForTimeout(600); console.log(nome, await p.evaluate(cenaDoCampo, cena));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe(id)); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else writeFileSync(onde, await acabar(nav, (await p.screenshot()).toString('base64'), id, [width, height], nome.startsWith('carga') ? .5 : .8));
  }
} finally { await fechar(); }
