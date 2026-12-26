// Refaz as imagens do Cerejeira Drift usadas no portal, tiradas do proprio jogo. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/fotos-cerejeira.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { abrirPoeira, raiz } from './poeira-local.mjs';

const { nav, base, fechar } = await abrirPoeira('cerejeira');
const img = n => join(raiz, 'public', 'img', n);
// nome, largura, altura, trecho da pista, giro da camera, altura, quanto aproxima
const fotos = [
  ['cerejeira-figurinha.webp', 1000, 750, 3245, -.5, -.02, 10], ['cerejeira-capa.webp', 1600, 900, 3245, -.42, -.03, 4], ['cerejeira-capa-celular.webp', 800, 1200, 3245, -.42, -.03, 0],
  ['cerejeira-cerejeiras.webp', 960, 640, 3435, -.5, .01, 8], ['cerejeira-mata.webp', 960, 640, 1345, -.4, .01, 8], ['cerejeira-vila.webp', 960, 640, 4005, -.5, .01, 8], ['capa-cerejeira-link.jpg', 1200, 630, 3245, -.42, -.03, 4],
].filter(([nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const p = await nav.newPage({ viewport: { width: 960, height: 640 } });
  await p.goto(base + '#direto=1'); await p.waitForFunction(() => window.__cerejeira && document.getElementById('loading').hidden, null, { timeout: 90000 });
  await p.addStyleTag({ content: 'header,#lap-hud,#speedometer,#north,#pausar,#tela,#fim,#aviso{display:none!important}' });
  for (const [nome, width, height, s, ...foto] of fotos) {
    await p.setViewportSize({ width, height });
    await p.evaluate(([s, giro, alt, perto]) => {
      const j = window.__cerejeira; dispatchEvent(new Event('resize')); j.ir(s); let e;
      for (let i = 0; i < 160; i++) { j.correr(.05, true); e = j.estado(); if (i > 12 && (Math.abs(e.angulo) > 24 && e.v > 10 || s === 3435 && i > 40 || s === 4005 && i > 60)) break; }
      j.foto(giro * Math.sign(e.angulo || 1), alt, perto);
    }, [s, ...foto]);
    if (nome.endsWith('.jpg')) {
      await p.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:9;padding:44px 56px;background:linear-gradient(90deg,#071c26e6,#071c2600 62%);color:#fff;font:600 38px/1.25 system-ui'; d.innerHTML = '<b style="display:block;font:italic 950 104px/.95 system-ui;letter-spacing:-.05em;color:#ffbd38">DRIFT<br>NO LAGO</b><p style="margin:18px 0 0;width:11em">Derrape ao pé da montanha e passe a pontuação dos amigos</p><p style="position:absolute;bottom:40px;margin:0;font:700 36px/1 system-ui;color:#ffbd38">jogarena</p>'; document.body.append(d); });
      await p.screenshot({ path: img(nome), type: 'jpeg', quality: 84 });
    } else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async b => { const r = await fetch('data:image/png;base64,' + b), i = await createImageBitmap(await r.blob()), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .8).split(',')[1]; }, png);
      writeFileSync(img(nome), Buffer.from(w, 'base64'));
    }
  }
} finally { await fechar(); }
