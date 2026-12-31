// Refaz as imagens do jogo Pula-Pula nas Nuvens, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-pula-pula-nas-nuvens.mjs --dev && node ferramentas/imagens/fotos-pula-pula-nas-nuvens.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirCorrida, cenaDaCorrida } from './soltar-pula-pula-nas-nuvens.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const id = 'pula-pula-nas-nuvens', { nav, base, fechar } = await abrirTeste(id), img = 'public/img', jogo = `jogos/${id}`;
const PODIO = { podio: true };
// pasta, nome, largura, altura, cena (ver cenaDaCorrida)
const fotos = [
  [jogo, 'carga.webp', 1600, 900, PODIO], [jogo, 'carga-celular.webp', 800, 1200, PODIO],
  [img, `${id}-figurinha.webp`, 1000, 750, PODIO], [img, `${id}-arte-grande.webp`, 2560, 1440, PODIO], [img, `${id}-arte.webp`, 1600, 900, PODIO], [img, `${id}-arte-celular.webp`, 1200, 1200, PODIO],
  [img, `capa-${id}-link-3.jpg`, 1200, 630, { podio: true, lado: true }],
  [img, `${id}-largada.webp`, 960, 640, { seg: 3.2 }],
  [img, `${id}-barra.webp`, 960, 640, { ate: .2, pulo: .25 }],
  [img, `${id}-chegada.webp`, 960, 640, { ate: .97 }],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const p = await nav.newPage();
  for (const [pasta, nome, width, height, cena] of fotos.sort((a, b) => a[1].endsWith('.jpg') - b[1].endsWith('.jpg'))) {
    const onde = join(raiz, pasta, nome); await p.setViewportSize({ width, height }); await abrirCorrida(p, base); console.log(nome, await p.evaluate(cenaDaCorrida, cena));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe(id)); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else writeFileSync(onde, await acabar(nav, (await p.screenshot()).toString('base64'), id, [width, height], nome.startsWith('carga') ? .5 : .8));
  }
} finally { await fechar(); }
