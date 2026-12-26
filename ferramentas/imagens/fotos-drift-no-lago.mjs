// Refaz as imagens do Drift no Lago usadas no portal, tiradas do proprio jogo. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/fotos-drift-no-lago.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('drift-no-lago');
const img = n => join(raiz, 'public', 'img', n);
// nome, largura, altura, trecho da pista, giro da camera, altura, quanto aproxima
const fotos = [
  ['drift-no-lago-figurinha.webp', 1000, 750, 3245, -.5, -.02, 10], ['drift-no-lago-capa.webp', 1600, 900, 3245, -.42, -.03, 4], ['drift-no-lago-capa-celular.webp', 800, 1200, 3245, -.42, -.03, 0],
  ['drift-no-lago-cerejeiras.webp', 960, 640, 3435, -.5, .01, 8], ['drift-no-lago-mata.webp', 960, 640, 1345, -.4, .01, 8], ['drift-no-lago-vila.webp', 960, 640, 4005, -.5, .01, 8], ['capa-drift-no-lago-link-2.jpg', 1200, 630, 3245, -.42, -.03, 4],
].filter(([nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const p = await nav.newPage({ viewport: { width: 960, height: 640 } });
  await p.goto(base + '#direto=1'); await p.waitForFunction(() => window.__lago && document.getElementById('loading').hidden, null, { timeout: 90000 });
  await p.addStyleTag({ content: 'header,#lap-hud,#speedometer,#north,#pausar,#tela,#fim,#aviso{display:none!important}' });
  for (const [nome, width, height, s, ...foto] of fotos) {
    await p.setViewportSize({ width, height });
    await p.evaluate(([s, giro, alt, perto]) => {
      const j = window.__lago; dispatchEvent(new Event('resize')); j.ir(s); let e;
      for (let i = 0; i < 160; i++) { j.correr(.05, true); e = j.estado(); if (i > 12 && (Math.abs(e.angulo) > 24 && e.v > 10 || s === 3435 && i > 40 || s === 4005 && i > 60)) break; }
      j.foto(giro * Math.sign(e.angulo || 1), alt, perto);
    }, [s, ...foto]);
    if (nome.endsWith('.jpg')) {
      await escreverCapa(p, capaDe('drift-no-lago'));
      await p.screenshot({ path: img(nome), type: 'jpeg', quality: 84 });
    } else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async b => { const r = await fetch('data:image/png;base64,' + b), i = await createImageBitmap(await r.blob()), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .8).split(',')[1]; }, png);
      writeFileSync(img(nome), Buffer.from(w, 'base64'));
    }
  }
} finally { await fechar(); }
