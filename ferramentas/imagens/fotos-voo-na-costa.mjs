// Refaz as imagens do Voo na Costa, tiradas do proprio jogo: as do carregamento e as do portal. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-voo-na-costa.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { voar } from './voar-voo-na-costa.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('voo-na-costa'), img = 'public/img', jogo = 'jogos/voo-na-costa';
// pasta, nome, largura, altura, cena (ver voar), camera (ver foto, em src/jogo.ts)
const fotos = [
  [jogo, 'carga.webp', 1600, 900, { seg: 7 }, [.45, .02, 0, 0, 1.15]], [jogo, 'carga-celular.webp', 800, 1200, { seg: 7 }, [.3, .02, 0, 0, 1.1]],
  [img, 'voo-na-costa-figurinha.webp', 1000, 750, { seg: 7 }, [.5, .05, 0, .08, 1.7]],
  [img, 'capa-voo-na-costa-link-2.jpg', 1200, 630, { seg: 7 }, [.5, .03, -.16, .05, 1.35]],
  [img, 'voo-na-costa-praia.webp', 960, 640, { de: 43, seg: 9, aviao: 'marlin' }, [.35, .06, 0, .05, 1.35]],
  [img, 'voo-na-costa-serra.webp', 960, 640, { de: 9, seg: 9, ceu: 'gold', aviao: 'moth' }, [.35, .04, 0, .06, 1.35]],
  [img, 'voo-na-costa-anoitecer.webp', 960, 640, { de: 53, seg: 6.5, ceu: 'dusk', aviao: 'finch' }, [.2, 0, 0, .05, 1.25]],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const fila = [...fotos]; await Promise.all([0, 1].map(async () => { while (fila.length) {
    const [pasta, nome, width, height, cena, camera] = fila.shift(), p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await voar(p, base, cena); await p.evaluate(c => { __jogo.foto(...c); __jogo.foto(...c); }, camera);
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('voo-na-costa')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, nome.startsWith('carga') ? .5 : .8]);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  } }));
} finally { await fechar(); }
