// Refaz as imagens de Vida na Ilha, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-vida-na-ilha.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirIlha, cenaDaIlha } from './morar-vida-na-ilha.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('vida-na-ilha'), img = 'public/img', jogo = 'jogos/vida-na-ilha';
// pasta, nome, largura, altura e cena (ver cenaDaIlha)
const VILA = { onde: 'prefeitura', vizinhos: 4, flores: 16, zoom: 2.6, dy: -1.6, semente: 9 }, PESCA = { onde: 'praia', ferramenta: 1, faz: 'puxa', look: { hat: 'sunhat' }, semente: 12, zoom: 3.4 };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, VILA], [jogo, 'carga-celular.webp', 800, 1200, { ...VILA, zoom: 2.2 }],
  [img, 'vida-na-ilha-figurinha.webp', 1000, 750, PESCA], [img, 'capa-vida-na-ilha-link-2.jpg', 1200, 630, { ...PESCA, dx: -3 }],
  [img, 'vida-na-ilha-vila.webp', 960, 640, VILA],
  [img, 'vida-na-ilha-pesca.webp', 960, 640, { onde: 'rio', ferramenta: 1, faz: 'puxa', quando: [4, 3, 16], zoom: 3.2 }],
  [img, 'vida-na-ilha-noite.webp', 960, 640, { onde: 'praia', quando: [1, 12, 20], vizinhos: 3, poe: [['fu_campfire', -2, 1]], semente: 9, zoom: 3.2 }],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirIlha(p, base); console.log(nome, await p.evaluate(cenaDaIlha, cena));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('vida-na-ilha')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
