// Refaz as imagens do Monstro Guloso, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-monstro-guloso.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirMonstro, cenaDoMonstro } from './correr-monstro-guloso.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('monstro-guloso'), img = 'public/img', jogo = 'jogos/monstro-guloso';
// pasta, nome, largura, altura, cena (ver cenaDoMonstro)
const fotos = [
  [jogo, 'carga.webp', 1600, 900, { menu: true }], [jogo, 'carga-celular.webp', 800, 1200, { menu: true }],
  [img, 'monstro-guloso-figurinha.webp', 1000, 750, { menu: true }],
  [img, 'capa-monstro-guloso-link-2.jpg', 1200, 630, { semente: 7, seg: 13 }],
  [img, 'monstro-guloso-lanches.webp', 960, 640, { menu: true }],
  [img, 'monstro-guloso-cidade.webp', 960, 640, { semente: 7, seg: 12 }],
  [img, 'monstro-guloso-hamburguer.webp', 960, 640, { semente: 7, seg: 15 }],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirMonstro(p, base); console.log(nome, await p.evaluate(cenaDoMonstro, cena));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('monstro-guloso')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
