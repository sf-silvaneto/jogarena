// Refaz a figurinha e as fotos da tela de carregamento do Defenda o Fogo, tiradas do proprio jogo. Precisa de placa de video.
//   node ferramentas/montar/construir-defenda-o-fogo.mjs --dev && node ferramentas/imagens/fotos-defenda-o-fogo.mjs && node ferramentas/imagens/miniaturas.mjs defenda-o-fogo
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, fechar } = await abrirTeste('defenda-o-fogo');
// [arquivo, largura, altura, mapa, ate onde o chefe anda na estrada, zoom, desvio da camera]
const fotos = [
  ['jogos/defenda-o-fogo/carga.webp', 1200, 675, 7, false, 1.15, [0, 0]], ['jogos/defenda-o-fogo/carga-celular.webp', 640, 960, 7, false, 1.25, [0, 1]],
  ['public/img/defenda-o-fogo-figurinha.webp', 1000, 750, '4&biome=ashen', .34, 2.5, [0, 0]],
];
try {
  for (const [arquivo, width, height, mapa, chefe, zoom, [dx, dz]] of fotos) {
    const p = await nav.newPage({ viewport: { width, height } });
    await p.goto(pathToFileURL(join(raiz, 'jogos/defenda-o-fogo/dev.html')).href + `#seed=${mapa}&manual=1&noscale=1`); await p.waitForFunction(() => window.__cw, null, { timeout: 60000 }); await p.click('#jogar');
    await p.evaluate(([chefe, zoom, dx, dz]) => {
      const c = window.__cw; for (let i = 0; i < 330; i++) c.step(1 / 30);
      ['archer', 'bombard', 'spire', 'guard', 'archer', 'spire', 'bombard', 'archer'].forEach((t, i) => { if (c.G.B.pads[i]) c.build(i, t, 2); });
      for (let i = 0; i < 12000 && c.G.phase === 'play'; i++) { c.step(1 / 30); if (chefe) { if (i === 1500) c.spawnMonster('giant', { hpMul: 60 }); if (c.G.mons.some(m => m.def.boss && m.prog > chefe)) break; } else if (i > 4500 && c.G.mons.filter(m => !m.dead && m.vis).length >= 14) break; }
      const m = chefe && c.G.mons.find(m => !m.dead && m.def.boss);
      c.lock = [(m ? m.x : 0) + dx, (m ? m.z : 0) + dz, zoom]; for (let i = 0; i < 12; i++) c.tick(1 / 30, true);
      document.querySelectorAll('canvas').forEach((e, i) => { if (i) e.style.visibility = 'hidden'; });
    }, [chefe, zoom, dx, dz]);
    const png = (await p.screenshot()).toString('base64'); await p.close(); const f = await nav.newPage();
    const b = await f.evaluate(async ([b, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }); c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, chefe ? .8 : .6]);
    await f.close(); const d = Buffer.from(b, 'base64'); writeFileSync(join(raiz, arquivo), d); console.log(arquivo, Math.round(d.length / 1024) + ' KB');
  }
} finally { await fechar(); }
