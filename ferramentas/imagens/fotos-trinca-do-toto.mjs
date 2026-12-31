// Refaz as imagens do jogo Trinca do Totó, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-trinca-do-toto.mjs --dev && node ferramentas/imagens/fotos-trinca-do-toto.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirTabuleiro, cenaDoTabuleiro } from './soltar-trinca-do-toto.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const id = 'trinca-do-toto', { nav, base, fechar } = await abrirTeste(id), img = 'public/img', jogo = `jogos/${id}`;
/** Duas disparadas cruzadas, com o Latidao e o Toto Dourado no tabuleiro. */
const CRUZADA = { fase: 6, poe: [[3, 4, [0, 'linha']], [4, 4, [3, 'coluna']], [1, 2, 'dourado'], [5, 6, 'bomba']], faz: [3, 4, 4, 4], seg: .5 }, CAPA = { ...CRUZADA, fase: 0, poe: [[3, 3, [0, 'linha']], [4, 3, [3, 'coluna']], [1, 1, 'dourado'], [5, 4, 'bomba']], faz: [3, 3, 4, 3] };
// pasta, nome, largura, altura, cena (ver cenaDoTabuleiro)
const fotos = [
  [jogo, 'carga.webp', 1600, 900, CAPA], [jogo, 'carga-celular.webp', 800, 1200, CAPA],
  [img, `${id}-figurinha.webp`, 1000, 750, CAPA], [img, `${id}-arte-grande.webp`, 2560, 1440, CAPA], [img, `${id}-arte.webp`, 1600, 900, CAPA], [img, `${id}-arte-celular.webp`, 1200, 1200, CAPA],
  [img, `capa-${id}-link-3.jpg`, 1200, 630, { ...CAPA, frente: true, desvio: .19 }],
  [img, `${id}-disparada.webp`, 960, 640, { ...CRUZADA, foco: [[3, 4], 1.5, 0] }],
  [img, `${id}-latidao.webp`, 960, 640, { fase: 7, poe: [[3, 4, [0, 'bomba']], [4, 4, [2, 'bomba']]], faz: [3, 4, 4, 4], seg: .42 }],
  [img, `${id}-pidao.webp`, 960, 640, { fase: 2, faz: 'pedir', seg: 1.2, foco: ['toto', 1.9, 0, -.03] }],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const p = await nav.newPage(); await abrirTabuleiro(p, base);
  for (const [pasta, nome, width, height, cena] of fotos.sort((a, b) => a[1].endsWith('.jpg') - b[1].endsWith('.jpg'))) {
    const onde = join(raiz, pasta, nome); await p.setViewportSize({ width, height }); await p.waitForTimeout(200); console.log(nome, await p.evaluate(cenaDoTabuleiro, cena));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe(id)); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else writeFileSync(onde, await acabar(nav, (await p.screenshot()).toString('base64'), id, [width, height], nome.startsWith('carga') ? .5 : .8));
  }
} finally { await fechar(); }
