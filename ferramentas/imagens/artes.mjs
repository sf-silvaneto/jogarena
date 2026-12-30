// Refaz as artes grandes da página inicial e do alto de cada jogo, tiradas do proprio jogo, com o assunto a direita do texto. Precisa de placa de video.
//   npm run construir:teste && node ferramentas/imagens/artes.mjs        (com um pedaco do nome no fim, refaz so essas)
// A luta de Robôs no Subsolo muda a cada vez: olhe a foto e, se não ficou boa, refaça.
// Saem tres por jogo em public/img/: <id>-arte-grande.webp (2560x1440), <id>-arte.webp (1600x900) e <id>-arte-celular.webp (1200x1200).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { acabar } from './acabamento.mjs';
import { correr as correrNaTinta } from './correr-axolote-na-tinta.mjs';
import { descer } from './descer-bike-na-ladeira.mjs';
import { voar as voarRente } from './voar-rasante-na-montanha.mjs';
import { abrirKart, cenaDoKart } from './correr-kart-dos-bichos.mjs';
import { abrirRali, cenaDoRali } from './correr-rali-na-chuva.mjs';
import { abrirRobos, cenaDosRobos } from './correr-robos-no-subsolo.mjs';
import { abrirLago, cenaDoLago } from './correr-do-lago-ao-farol.mjs';
import { abrirMoto, cenaDaMoto } from './correr-moto-a-mil.mjs';
import { abrirDrift, cenaDoDrift } from './derrapar-drift-no-lago.mjs';
import { abrirMonstro, cenaDoMonstro } from './correr-monstro-guloso.mjs';
import { abrirCanion, cenaDoCanion } from './correr-saltos-no-canion.mjs';
import { abrirDuelo, cenaDoDuelo } from './correr-duelo-de-dragoes.mjs';
import { abrirIlha, cenaDaIlha } from './morar-vida-na-ilha.mjs';
import { abrirMar, cenaDoMar } from './pescar-pesca-em-alto-mar.mjs';
import { descer as descerNaNeve } from './descer-manobras-na-neve.mjs';
import { correr, largar, limpar } from './largar-desenhe-e-corra.mjs';
import { pular } from './pular-samurai-saltador.mjs';
import { voar } from './voar-voo-na-costa.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const GRANDE = { width: 2560, height: 1440 }, CELULAR = { width: 1200, height: 1200 };
const cenas = {
  'defenda-o-fogo': { async abrir(p) {
    await p.goto(pathToFileURL(join(raiz, 'jogos/defenda-o-fogo/dev.html')).href + '#seed=4&manual=1&noscale=1'); await p.waitForFunction(() => window.__cw, null, { timeout: 60000 }); await p.click('#jogar');
  }, cena: celular => {
    const c = window.__cw; for (let i = 0; i < 330; i++) c.step(1 / 30);
    ['archer', 'bombard', 'spire', 'guard', 'archer', 'spire', 'bombard', 'archer'].forEach((t, i) => { if (c.G.B.pads[i]) c.build(i, t, 2); });
    for (let i = 0; i < 12000 && c.G.phase === 'play'; i++) { c.step(1 / 30); if (i > 4500 && c.G.mons.filter(m => !m.dead && m.vis).length >= 14) break; }
    c.lock = celular ? [-1, 2, 1.35] : [-4, 0, 1.5]; for (let i = 0; i < 70; i++) c.tick(1 / 30, true);
    document.querySelectorAll('canvas').forEach((e, i) => { if (i) e.style.visibility = 'hidden'; }); // o placar fica em outra tela, por cima
  } },
  'drift-na-serra': { async abrir(p, base) { await p.goto(base + '#manual=1'); await p.waitForFunction(() => window.__serra, null, { timeout: 60000 }); await p.click('#jogar'); }, cena: celular => {
    document.querySelectorAll('#hud,#tela,#toque').forEach(e => { e.style.visibility = 'hidden'; }); const j = window.__serra; for (let i = 0; i < 95; i++) j.avancar(1 / 30);
    j.ir(2560); for (let i = 0; i < 700; i++) { j.robo(1 / 60, true); j.desenhar(1 / 60); const e = j.estado(); if (i > 60 && Math.abs(e.angulo) > 27 && e.v > 11) break; }
    const g = Math.sign(j.estado().angulo || 1); j.foto(.7 * g, celular ? 6.4 : 7.4, 1.5, celular ? .9 : 1.15, celular ? 0 : -1.9);
  } },
  'drift-no-lago': { abrir: abrirDrift, cena: cenaDoDrift, com: celular => celular ? { s: 3185, foto: [-1.9, -.05, 14] } : { s: 3245, foto: [-2.2, -.05, 9, .2] } },
  'resgate-no-temporal': { async abrir(p, base) { await p.goto(base + '#manual'); await p.locator('#jogar').click({ timeout: 60000 }); }, cena: celular => {
    document.querySelectorAll('#hud,#tela,#toque').forEach(e => { e.style.visibility = 'hidden'; }); const j = window.__mar; for (let i = 0; i < 120; i++) { j.robo(1 / 30); j.desenhar(1 / 30); }
    const e = j.estado(), g = .6, l = celular ? 0 : 3.4; j.foto(g, celular ? 21 : 17.5, 4.4, e.x - Math.cos(g) * l, e.z + Math.sin(g) * l, 4, true);
  } },
  'desenhe-e-corra': { async abrir(p, base) { await largar(p, base, 'dia=3'); await limpar(p); await correr(p, 4.5); }, cena: celular => { __jogo.foto(...(celular ? [2.62, 11, 2, -.6, 1.4, 44] : [2.75, 11, 2, -2.6])); __andar(8); } },
  'samurai-saltador': { async abrir(p, base) { await pular(p, base, { de: 14 }); }, cena: celular => { __jogo.desenho.foto(...(celular ? [2.6, .08, 6.6, 0, .5, 48] : [2.6, .08, 6.4, -2.7, .4, 48])); } },
  'voo-na-costa': { async abrir(p, base) { await voar(p, base, { seg: 7 }); }, cena: celular => { const c = celular ? [.4, .02, 0, .04, 1.3] : [.5, .02, -.2, .02, 1.3]; __jogo.foto(...c); __jogo.foto(...c); } },
  'axolote-na-tinta': { async abrir(p, base) { await correrNaTinta(p, base, { de: 980, seg: 7.6 }); }, cena: celular => { const c = celular ? [0, .03, 1.05] : [-.32, 0, 1.15]; __jogo.foto(...c); __jogo.foto(...c); } },
  'bike-na-ladeira': { async abrir(p, base) { await descer(p, base, { s: 386 }); }, cena: celular => { const c = celular ? [0, .02, 1.1] : [-.2, 0, 1.1]; __jogo.foto(...c); __jogo.foto(...c); } },
  'rasante-na-montanha': { async abrir(p, base) { await voarRente(p, base, { n: 0, d: 2600 }); }, cena: celular => { const c = celular ? [0, .03, 1.35] : [-.15, 0, 1.4]; __jogo.foto(...c); __jogo.foto(...c); } },
  'manobras-na-neve': { async abrir(p, base) { await descerNaNeve(p, base, { n: 2, d: 600, ar: 1 }); }, cena: celular => { const c = celular ? [0, .02, 1.5, 'pole'] : [-.085, -.01, 2.6, 'drone']; __jogo.foto(...c); __jogo.foto(...c); } },
  'pesca-em-alto-mar': { abrir: abrirMar, cena: cenaDoMar, com: () => ({ roteiro: 2, semente: 4, quando: 'briga' }) },
  'vida-na-ilha': { async abrir(p, base) { await abrirIlha(p, base); }, cena: cenaDaIlha, com: celular => celular ? { onde: 'prefeitura', vizinhos: 4, flores: 26, zoom: 2.5, dy: -1.4, semente: 9 } : { onde: 'loja', vizinhos: 4, flores: 30, zoom: 2.6, dx: -2.4, dy: -1.4, semente: 3 } },
  'duelo-de-dragoes': { async abrir(p, base) { await abrirDuelo(p, base); }, cena: cenaDoDuelo, com: celular => celular ? [{ semente: 8, quando: 'sopro' }, { lado: 26, frente: -4, alto: 6 }] : [{ semente: 2, quando: 'perto' }, { lado: 40, frente: -10, alto: 8, desvio: .03 }] },
  'saltos-no-canion': { async abrir(p, base) { await abrirCanion(p, base); }, cena: cenaDoCanion, com: celular => celular ? [{ trilha: 0, de: 30, quando: 'mortal' }, { cam: 'pole' }] : [{ trilha: 2, de: 12, quando: 'alto' }, { cam: 'track', desvio: .18 }] },
  'moto-a-mil': { abrir: abrirMoto, cena: cenaDaMoto, com: celular => celular ? { percurso: 9, quando: 'atras', de: 10, olho: [-5, .2, .8, 0, 0, .85] } : { percurso: 9, quando: 'atras', de: 10, olho: [-6.5, .4, .9, 0, 2, .8] } },
  'monstro-guloso': { abrir: abrirMonstro, cena: cenaDoMonstro, com: celular => celular ? { semente: 7, seg: 16 } : { menu: true } },
  'do-lago-ao-farol': { async abrir(p, base) { await abrirLago(p, base); }, cena: cenaDoLago, com: celular => [celular ? { percurso: 2, carro: 0, clima: 1, de: 22, quando: 'atras' } : { percurso: 2, carro: 1, clima: 1, de: 26, quando: 'atras' }] },
  'robos-no-subsolo': { async abrir(p, base) { await abrirRobos(p, base); }, cena: cenaDosRobos, com: celular => celular ? [{ semente: 8, andar: 5, de: 4, quando: 'tombo', mais: 3 }, [10.5]] : [{ semente: 46, andar: 4, de: 4, quando: 'raio' }, [11, -2.8]] },
  'rali-na-chuva': { async abrir(p, base) { await abrirRali(p, base); }, cena: cenaDoRali, com: celular => [{ lugar: 1, semente: 5, de: 14, quando: 'curva', camera: 1 }, celular ? [0, 0, 1.25] : [-.12, 0, 1]] },
  'kart-dos-bichos': { async abrir(p, base) { await abrirKart(p, base); }, cena: cenaDoKart, com: celular => [{ percurso: 0, bicho: 0, semente: 5, de: 14, juntos: true }, celular ? [0, 0, 1, [.3, 5.8, 2.1, .9]] : [-.17, 0, 1, [.3, 6.2, 2.2, .9]]] },
};
const escrever = async (nav, png, id, fim, tamanho, q) => { const d = await acabar(nav, png, id, tamanho, q); writeFileSync(join(raiz, 'public/img', id + fim), d); console.log(id + fim, Math.round(d.length / 1024) + ' KB'); };
for (const [id, { abrir, cena, com = c => c }] of Object.entries(cenas).filter(([id]) => !process.argv[2] || id.includes(process.argv[2]))) {
  const { nav, base, fechar } = await abrirTeste(id);
  try {
    for (const viewport of [GRANDE, CELULAR]) {
      const p = await nav.newPage({ viewport }), celular = viewport === CELULAR; await abrir(p, base); await p.evaluate(cena, com(celular));
      const png = (await p.screenshot()).toString('base64'); await p.close();
      if (celular) await escrever(nav, png, id, '-arte-celular.webp', [1200, 1200], .8); else { await escrever(nav, png, id, '-arte-grande.webp', [2560, 1440], .8); await escrever(nav, png, id, '-arte.webp', [1600, 900], .84); }
    }
  } finally { await fechar(); }
}
