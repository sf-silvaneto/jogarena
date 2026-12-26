// Refaz as imagens do Resgate no Temporal usadas no portal, tiradas do proprio jogo. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-resgate-no-temporal.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('resgate-no-temporal');
const img = n => join(raiz, 'public', 'img', n);
// nome, largura, altura, cena, giro, distancia, altura da camera, mira, segundos de jogo
const fotos = [
  ['resgate-no-temporal-figurinha.webp', 1000, 750, 'barco', .12, 19, 5.5, 4.4, 1.2], ['resgate-no-temporal-capa.webp', 1600, 900, 'barco', .1, 21, 5, 5, 1.2], ['resgate-no-temporal-capa-celular.webp', 800, 1200, 'barco', .3, 24, 6, 1, 1.2],
  ['resgate-no-temporal-farol.webp', 960, 640, 'farol', .45, 84, 13, 13, 1], ['resgate-no-temporal-bote.webp', 960, 640, 'bote', .6, 8.5, 3.6, 1.2, 1], ['resgate-no-temporal-popa.webp', 960, 640, 'popa', 0, 15, 6.4, 1.9, 4], ['capa-resgate-no-temporal-link-2.jpg', 1200, 630, 'barco', .1, 21, 5, 4.4, 1.2],
].filter(([nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  await Promise.all(fotos.map(async ([nome, width, height, cena, giro, dist, alt, mira, seg]) => {
    const p = await nav.newPage({ viewport: { width, height } });
    await p.goto(base + '#manual'); await p.locator('#jogar').click({ timeout: 60000 });
    await p.evaluate(([cena, giro, dist, alt, mira, seg]) => {
      document.querySelectorAll('#hud,#tela,#toque').forEach(e => { e.style.visibility = 'hidden'; }); const j = window.__mar;
      if (cena === 'popa') for (let k = 0; k < 40 && j.estado().aBordo < 3; k++) j.robo(1); for (let i = 0; i < seg * 30; i++) { j.avancar(1 / 30); j.desenhar(1 / 30); }
      const b = j.botes()[0], e = j.estado(); if (cena === 'farol') j.foto(giro, dist, alt, 0, 0, mira); else if (cena === 'bote') j.foto(giro, dist, alt, b.x, b.z, mira, true); else j.foto(cena === 'popa' ? -e.rumo + .45 : giro, dist, alt, e.x, e.z, mira, cena === 'popa');
    }, [cena, giro, dist, alt, mira, seg]);
    if (nome.endsWith('.jpg')) {
      await escreverCapa(p, capaDe('resgate-no-temporal'));
      await p.screenshot({ path: img(nome), type: 'jpeg', quality: 84 });
    } else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .8).split(',')[1]; }, png);
      writeFileSync(img(nome), Buffer.from(w, 'base64'));
    }
    await p.close();
  }));
} finally { await fechar(); }
