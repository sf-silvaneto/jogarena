// Refaz as imagens do Poeira usadas no portal, tiradas do proprio jogo.
//   npm run construir:teste && node ferramentas/fotos-poeira.mjs        (com um pedaco do nome no fim, refaz so essas)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { abrirPoeira, raiz } from './poeira-local.mjs';

const { nav, base, fechar } = await abrirPoeira();
const img = n => join(raiz, 'public', 'img', n);
// nome, largura, altura, trecho da pista, giro, distancia, altura da camera, mira, lado
const fotos = [
  ['poeira-figurinha.webp', 1000, 750, 2560, .62, 7, 1.9, .7, 0], ['poeira-capa.webp', 1600, 900, 2560, .62, 9.5, 2.1, 1.2, -2.6], ['poeira-capa-celular.webp', 800, 1200, 2560, .62, 9.5, 2.4, -.6, 0],
  ['poeira-serra.webp', 960, 640, 1000, 2.5, 9.5, 2.6, .8, 0], ['poeira-ipes.webp', 960, 640, 3420, -.75, 8.6, 1.5, .8, 0], ['poeira-vila.webp', 960, 640, 20, 2.7, 11, 3.2, 1.5, 0], ['capa-poeira-link.jpg', 1200, 630, 2560, .62, 8.4, 1.9, .9, -1.6],
].filter(([nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  await Promise.all(fotos.map(async ([nome, width, height, s, ...foto]) => {
    const p = await nav.newPage({ viewport: { width, height } });
    await p.goto(base + '#manual=1'); await p.waitForFunction(() => window.__poeira, null, { timeout: 60000 });
    await p.evaluate(([s, foto]) => {
      document.querySelectorAll('#hud,#tela,#toque').forEach(e => { e.style.visibility = 'hidden'; }); const j = window.__poeira;
      document.getElementById('jogar').click(); for (let i = 0; i < 95; i++) j.avancar(1 / 30);
      j.ir(s); for (let i = 0; i < 700; i++) { j.robo(1 / 60, true); j.desenhar(1 / 60); const e = j.estado(); if (i > (s < 100 ? 90 : 20) && (s < 100 || (Math.abs(e.angulo) > 27 && e.v > 11))) break; }
      const g = Math.sign(j.estado().angulo || 1); j.foto(foto[0] * g, foto[1], foto[2], foto[3], foto[4]);
    }, [s, foto]);
    if (nome.endsWith('.jpg')) await p.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;padding:44px 56px;background:linear-gradient(90deg,#2b0f3ae6,#2b0f3a00 62%);color:#fff;font:600 36px/1.3 Rubik'; d.innerHTML = '<b style="font:800 112px/.96 Rubik;letter-spacing:-.035em;color:#ffc933">Drift<br>na Serra</b><p style="margin:22px 0 0;width:11em">Derrape nas curvas e passe a pontuação dos amigos</p><p style="position:absolute;bottom:40px;margin:0;font:800 34px/1 Rubik;color:#ffc933">jogarena</p>'; document.body.append(d); });
    if (nome.endsWith('.jpg')) { await p.screenshot({ path: img(nome), type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .8).split(',')[1]; }, png);
      writeFileSync(img(nome), Buffer.from(w, 'base64'));
    }
    await p.close();
  }));
} finally { await fechar(); }
