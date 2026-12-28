// Refaz as imagens de Pesca em Alto-Mar, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video (WebGPU).
//   npm run construir:teste && node ferramentas/imagens/fotos-pesca-em-alto-mar.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirMar, cenaDoMar } from './pescar-pesca-em-alto-mar.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('pesca-em-alto-mar'), img = 'public/img', jogo = 'jogos/pesca-em-alto-mar';
// pasta, nome, largura, altura e cena (ver cenaDoMar)
const PIER = { camera: [60, 1.9, 52, 53, 4.4, 20], hora: 17.4, nuvens: .6 }, BRIGA = { roteiro: 1, quando: 'briga' };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, PIER], [jogo, 'carga-celular.webp', 800, 1200, PIER],
  [img, 'pesca-em-alto-mar-figurinha.webp', 1000, 750, BRIGA],
  [img, 'pesca-em-alto-mar-banca.webp', 960, 640, { camera: [53.4, 3.6, -73.2, 49.5, 3.1, -74.8], hora: 9 }],
  [img, 'pesca-em-alto-mar-recife.webp', 960, 640, { camera: [-30, -4, 60, -44, -7, 72], hora: 12 }],
  [img, 'pesca-em-alto-mar-baleia.webp', 960, 640, { baleia: ['blow', 14, 3.6, 10], hora: 10 }],
  // por ultimo: a capa de link escreve por cima da pagina
  [img, 'capa-pesca-em-alto-mar-link-2.jpg', 1200, 630, BRIGA],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  // Uma pagina so: abrir o jogo leva uns 20 segundos.
  const p = await nav.newPage({ viewport: { width: 1280, height: 720 } }); await abrirMar(p, base);
  for (const [pasta, nome, width, height, cena] of fotos) {
    await p.setViewportSize({ width, height }); await p.evaluate(() => { document.getElementById('hud').style.visibility = ''; }); console.log(nome, await p.evaluate(cenaDoMar, cena)); const onde = join(raiz, pasta, nome);
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('pesca-em-alto-mar')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); break; }
    const png = (await p.screenshot()).toString('base64');
    const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .45 : .78]);
    writeFileSync(onde, Buffer.from(w, 'base64'));
  }
} finally { await fechar(); }
