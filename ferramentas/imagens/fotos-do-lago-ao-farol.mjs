// Refaz as imagens do Do Lago ao Farol, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-do-lago-ao-farol.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirLago, cenaDoLago } from './correr-do-lago-ao-farol.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('do-lago-ao-farol'), img = 'public/img', jogo = 'jogos/do-lago-ao-farol';
// pasta, nome, largura, altura, cena (ver cenaDoLago), camera de fora (ver foto, em src/jogo.ts)
const lago = { percurso: 2, carro: 1, clima: 1, de: 18, quando: 'atras' }, tarde = { percurso: 5, carro: 0, clima: 2, de: 52, quando: 'atras' };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, lago], [jogo, 'carga-celular.webp', 800, 1200, { ...lago, de: 24 }],
  [img, 'do-lago-ao-farol-figurinha.webp', 1000, 750, lago],
  [img, 'capa-do-lago-ao-farol-link-2.jpg', 1200, 630, tarde],
  [img, 'do-lago-ao-farol-lago.webp', 960, 640, { percurso: 0, carro: 2, clima: 1, de: 3 }],
  [img, 'do-lago-ao-farol-serra.webp', 960, 640, { percurso: 4, carro: 1, clima: 1, de: 60, quando: 'atras' }],
  [img, 'do-lago-ao-farol-cabine.webp', 960, 640, { percurso: 1, carro: 2, clima: 3, de: 40, camera: 4 }],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena, camera] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirLago(p, base); console.log(nome, await p.evaluate(cenaDoLago, [cena, camera]));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('do-lago-ao-farol')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
