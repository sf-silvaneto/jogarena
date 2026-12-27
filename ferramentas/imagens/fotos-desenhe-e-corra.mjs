// Refaz as imagens do Desenhe e Corra, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-desenhe-e-corra.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { colarPapel, correr, largar, limpar } from './largar-desenhe-e-corra.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('desenhe-e-corra'), img = 'public/img', jogo = 'jogos/desenhe-e-corra';
// pasta, nome, largura, altura, dia (a pista), segundos de corrida, camera (giro, distancia, altura, lado, olho, abertura), papel no canto
const fotos = [
  [jogo, 'carga.webp', 1600, 900, 3, 4.5, [2.75, 11, 2, -2.6]], [jogo, 'carga-celular.webp', 800, 1200, 3, 4.5, [2.8, 13, 2.6, -.9, 2.2, 46]],
  [img, 'desenhe-e-corra-figurinha.webp', 1000, 750, 3, 4.5, [2.62, 10, 1.9, -.9, 1.5, 44], { x: 36, y: 36, largura: 400 }],
  [img, 'capa-desenhe-e-corra-link-2.jpg', 1200, 630, 3, 4.5, [2.75, 11, 2, -2.8]],
  [img, 'desenhe-e-corra-largada.webp', 960, 640, 1, 1, [2.7, 13, 3.4, 0, 1]], [img, 'desenhe-e-corra-disputa.webp', 960, 640, 3, 4.5, [.12, 8.5, 2.6, .9, 1]],
  [img, 'desenhe-e-corra-papel.webp', 960, 640, 1],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
const uma = async ([pasta, nome, width, height, dia, seg, camera, papel]) => {
  const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
  if (camera) {
    await largar(p, base, `dia=${dia}`); await limpar(p); await correr(p, seg); await p.evaluate(c => { __jogo.foto(...c); __andar(8); }, camera); if (papel) await colarPapel(p, papel);
  } else { await p.goto(`${base}#dia=${dia}`); await p.waitForFunction(() => window.__jogo?.estado().pista, null, { timeout: 60000 }); await limpar(p); await p.waitForTimeout(3000); }
  if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('desenhe-e-corra')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
  else {
    const png = (await p.screenshot()).toString('base64'), f = await nav.newPage();
    const w = await f.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .8).split(',')[1]; }, png);
    writeFileSync(onde, Buffer.from(w, 'base64')); await f.close();
  }
  await p.close(); console.log(nome);
};
try { while (fotos.length) await Promise.all(fotos.splice(0, 3).map(uma)); } finally { await fechar(); }
