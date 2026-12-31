// Refaz as imagens do jogo Skate no Expediente, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-skate-no-expediente.mjs --dev && node ferramentas/imagens/fotos-skate-no-expediente.mjs        (com um pedaco do nome no fim, refaz so essas)
// As cenas da pagina (960x640) entram na mesma lista.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirSkate, cenaDoSkate } from './pular-skate-no-expediente.mjs';
import { carregarRascunho } from '../rascunhos.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

await carregarRascunho('skate-no-expediente');
const { nav, base, fechar } = await abrirTeste('skate-no-expediente'), img = 'public/img', jogo = 'jogos/skate-no-expediente';
// Os momentos: o primeiro numero e o comodo (0 banheiro, 1 mesa, 2 cozinha).
const frente = [-2.6, .6, 1.5, .62, 45];
const PIA = { sala: 0, seg: 1.7, ar: true, mais: 6, lente: [-3, .9, 1.6, .5, 42] }, PATO = { sala: 1, seg: 4.3, ar: true, mais: 6, lente: frente }, TORRADEIRA = { sala: 2, seg: 1.7, ar: true, mais: 6, lente: frente };
// pasta, nome, largura, altura, cena
const fotos = [
  [jogo, 'carga.webp', 1600, 900, PATO], [jogo, 'carga-celular.webp', 800, 1200, { ...PATO, lente: [-3, .6, 1.7, .6, 52] }],
  [img, 'skate-no-expediente-figurinha.webp', 1000, 750, PATO], [img, 'skate-no-expediente-arte.webp', 1600, 900, PIA], [img, 'skate-no-expediente-arte-grande.webp', 2560, 1440, PIA], [img, 'skate-no-expediente-arte-celular.webp', 1200, 1200, PIA],
  [img, 'skate-no-expediente-banheiro.webp', 960, 640, { sala: 0, seg: 4.3, ar: true, mais: 6 }], [img, 'skate-no-expediente-mesa.webp', 960, 640, PATO], [img, 'skate-no-expediente-cozinha.webp', 960, 640, TORRADEIRA],
  [img, 'capa-skate-no-expediente-link-3.jpg', 1200, 630, { ...PATO, lente: [-3, .6, 1.7, .6, 45, .65] }],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  // Duas paginas por vez: o jogo e pesado.
  const uma = async ([pasta, nome, width, height, cena]) => {
    const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirSkate(p, base); await p.evaluate(cenaDoSkate, cena);
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('skate-no-expediente')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      writeFileSync(onde, await acabar(nav, png, 'skate-no-expediente', [width, height]));
    }
    await p.close();
  };
  for (let i = 0; i < fotos.length; i += 2) await Promise.all(fotos.slice(i, i + 2).map(uma));
} finally { await fechar(); }
