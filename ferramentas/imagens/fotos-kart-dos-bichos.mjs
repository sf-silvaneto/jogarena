// Refaz as imagens do Kart dos Bichos, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-kart-dos-bichos.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirKart, cenaDoKart } from './correr-kart-dos-bichos.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('kart-dos-bichos'), img = 'public/img', jogo = 'jogos/kart-dos-bichos';
// pasta, nome, largura, altura, cena (ver cenaDoKart), recorte e camera (ver foto, em src/jogo.ts)
const briga = { percurso: 0, bicho: 0, semente: 5, de: 14, juntos: true };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, briga, [-.16, 0, 1, [.3, 6.2, 2.2, .9]]], [jogo, 'carga-celular.webp', 800, 1200, briga, [0, .1, 1, [.28, 6.4, 2.4, .9]]],
  [img, 'kart-dos-bichos-figurinha.webp', 1000, 750, briga, [-.02, 0, 1, [.3, 5.6, 2, .9]]],
  [img, 'capa-kart-dos-bichos-link-2.jpg', 1200, 630, briga, [-.2, 0, 1, [.3, 6.2, 2.2, .9]]],
  [img, 'kart-dos-bichos-praia.webp', 960, 640, { percurso: 0, bicho: 3, semente: 8, de: 24, juntos: true }, [0, 0, 1, [-.6, 7, 2.2, .9]]],
  [img, 'kart-dos-bichos-lagoa.webp', 960, 640, { percurso: 1, ceu: 1, bicho: 7, semente: 6, de: 30, juntos: true }, [0, 0, 1, [.7, 7.4, 2.6, .9]]],
  [img, 'kart-dos-bichos-largada.webp', 960, 640, { percurso: 0, bicho: 5, semente: 3, de: 0, mais: 2 }, [0, 0, 1]],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena, camera] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirKart(p, base); console.log(nome, await p.evaluate(cenaDoKart, [cena, camera]));
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('kart-dos-bichos')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
