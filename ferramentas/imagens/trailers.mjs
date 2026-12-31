// Grava o trecho de partida que aparece ao passar o mouse na miniatura: public/img/<id>-trailer.mp4. Precisa de placa de video.
// Quem joga e o piloto dos testes, com a fisica de quem joga, um quadro por vez: sai liso em qualquer computador.
//   npm run construir:teste && node ferramentas/imagens/trailers.mjs        (com um pedaco do nome no fim, refaz so esses)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { correr as correrNaTinta } from './correr-axolote-na-tinta.mjs';
import { descer } from './descer-bike-na-ladeira.mjs';
import { voar as voarRente } from './voar-rasante-na-montanha.mjs';
import { abrirKart, cenaDoKart } from './correr-kart-dos-bichos.mjs';
import { abrirRali, cenaDoRali } from './correr-rali-na-chuva.mjs';
import { abrirRobos, cenaDosRobos } from './correr-robos-no-subsolo.mjs';
import { abrirLago, cenaDoLago } from './correr-do-lago-ao-farol.mjs';
import { abrirMoto, cenaDaMoto } from './correr-moto-a-mil.mjs';
import { abrirMonstro, cenaDoMonstro } from './correr-monstro-guloso.mjs';
import { abrirCampo, cenaDoCampo } from './tacar-golfe-das-capivaras.mjs';
import { abrirTabuleiro, cenaDoTabuleiro } from './soltar-trinca-do-toto.mjs';
import { abrirSkate, cenaDoSkate } from './pular-skate-no-expediente.mjs';
import { abrirPedra, cenaDaPedra } from './lancar-pedra-no-rio.mjs';
import { abrirPingue, cenaDoPingue } from './lancar-pingue-pongue-relampago.mjs';
import { abrirSapo, cenaDoSapo } from './lancar-sapo-estagiario.mjs';
import { abrirCata, cenaDoCata } from './lancar-cata-certo.mjs';
import { abrirXadrez, cenaDoXadrez } from './lancar-xadrez-de-caderno.mjs';
import { abrirRei, cenaDoRei } from './lancar-rei-cansado.mjs';
import { abrirCorrida, cenaDaCorrida } from './soltar-pula-pula-nas-nuvens.mjs';
import { abrirMesa, cenaDaMesa } from './tacar-sinuca-do-caramelo.mjs';
import { abrirQuadra, cenaDaQuadra } from './arremessar-basquete-no-terraco.mjs';
import { abrirCanion, cenaDoCanion } from './correr-saltos-no-canion.mjs';
import { abrirDuelo, cenaDoDuelo } from './correr-duelo-de-dragoes.mjs';
import { abrirIlha, cenaDaIlha } from './morar-vida-na-ilha.mjs';
import { abrirMar, cenaDoMar } from './pescar-pesca-em-alto-mar.mjs';
import { descer as descerNaNeve } from './descer-manobras-na-neve.mjs';
import { correr, largar, limpar } from './largar-desenhe-e-corra.mjs';
import { pular } from './pular-samurai-saltador.mjs';
import { voar } from './voar-voo-na-costa.mjs';
import { juntarMp4 } from './mp4.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const RITMO = 30, SEGUNDOS = 6, TELA = { width: 800, height: 450 }, SAIDA = [640, 360], TAXA = 620_000;
/** Onde o piloto mais derrapa: uma volta sem desenhar, e o ponto da pista 9 segundos antes do melhor trecho, para o placar ja ter pontos. */
const acharDerrapagem = ([nome, andar, seg]) => {
  const j = window[nome], a = []; j.ir(200);
  for (let i = 0; i < 225; i++) { j[andar](.5, true); const e = j.estado(); if (e.fase !== 'corrida') break; a.push({ s: e.s, n: Math.min(40, Math.abs(e.angulo)) * Math.min(1, e.v / 12) }); }
  let melhor = 18, soma = 0; for (let i = 18; i + seg * 2 < a.length; i++) { const n = a.slice(i, i + seg * 2).reduce((t, x) => t + x.n, 0); if (n > soma) { soma = n; melhor = i; } }
  j.ir(a[melhor - 18].s); j[andar](8, true); return `trecho ${Math.round(a[melhor].s)}, angulo medio ${Math.round(soma / seg / 2)}`;
};
const jogos = {
  'defenda-o-fogo': { hash: '#seed=4&manual=1&noscale=1', async abrir(p) {
    await p.waitForFunction(() => window.__cw, null, { timeout: 60000 }); await p.click('#jogar');
    await p.evaluate(() => { const c = window.__cw; for (let i = 0; i < 330; i++) c.step(1 / 30); [['archer', 1], ['bombard', 1], ['guard', 1], ['spire', 1], ['archer', 2], ['spire', 1]].forEach(([k, n], i) => { if (c.G.B.pads[i]) { try { c.build(i, k, n); } catch { c.build(i, 'archer', n); } } }); c.G.gold = 240; });
    await p.evaluate(() => { const c = window.__cw; let melhor = 0; for (let i = 0; i < 9000 && c.G.phase === 'play'; i++) { c.step(1 / 30); melhor = c.G.mons.length; if (i > 1500 && melhor >= 12) break; } c.lock = [0, 0, 1.55]; for (let i = 0; i < 100; i++) c.tick(1 / 30, true); });
  }, quadro: () => { window.__cw.tick(1 / 30, true); } },
  'drift-na-serra': { hash: '#manual=1', async abrir(p) {
    await p.waitForFunction(() => window.__serra, null, { timeout: 60000 }); await p.click('#jogar');
    await p.evaluate(() => { const j = window.__serra; for (let i = 0; i < 95; i++) j.avancar(1 / 30); });
    console.log('drift-na-serra', await p.evaluate(acharDerrapagem, ['__serra', 'robo', SEGUNDOS]));
    await p.evaluate(() => { const j = window.__serra; j.ligarGuia(true); for (let i = 0; i < 30; i++) { j.avancar(1 / 30); j.desenhar(1 / 30); } });
  }, quadro: () => { window.__serra.avancar(1 / 30); window.__serra.desenhar(1 / 30); } },
  'resgate-no-temporal': { hash: '#manual', async abrir(p) {
    await p.locator('#jogar').click({ timeout: 60000 });
    await p.evaluate(() => { const j = window.__mar; for (let i = 0; i < 90; i++) j.avancar(1 / 30); const ir = () => { j.robo(1 / 30); j.desenhar(1 / 30); }; for (let i = 0; i < 1500 && j.estado().aBordo < 1; i++) j.robo(1 / 30); for (let i = 0; i < 60; i++) ir(); });
  }, quadro: () => { window.__mar.robo(1 / 30); window.__mar.desenhar(1 / 30); } },
  'drift-no-lago': { hash: '#direto=1', async abrir(p) {
    await p.waitForFunction(() => window.__lago && document.getElementById('loading').hidden, null, { timeout: 90000 });
    // O laco do jogo passa a andar so quando mandamos, sempre 1/30 de segundo.
    await p.evaluate(async () => { const fila = []; let t = performance.now(); window.requestAnimationFrame = f => fila.push(f); await new Promise(ok => setTimeout(ok, 200)); window.__passo = () => { t += 1000 / 30; for (const f of fila.splice(0)) f(t); }; });
    console.log('drift-no-lago', await p.evaluate(acharDerrapagem, ['__lago', 'correr', SEGUNDOS]));
    await p.evaluate(() => { window.__lago.ligarRobo(true); for (let i = 0; i < 30; i++) window.__passo(); });
  }, quadro: () => { window.__passo(); } },
  'desenhe-e-corra': { hash: '', async abrir(p, base) { await largar(p, base, 'dia=3'); await p.addStyleTag({ content: '#pausar,#recado,.touch{visibility:hidden!important}' }); await correr(p, 3.2); await p.evaluate(() => __andar(20)); }, quadro: () => { const r = __jogo.jogo.corrida; r.autopilot = true; __andar(1); } },
  'samurai-saltador': { hash: '', async abrir(p, base) { await pular(p, base, { de: 26 }); await p.addStyleTag({ content: '#hud{visibility:visible!important}#pausar{visibility:hidden!important}' }); }, quadro: () => { for (let i = 0; i < 2; i++) __jogo.quadro(1 / 60); __jogo.desenhar(); } },
  'voo-na-costa': { hash: '', async abrir(p, base) { await voar(p, base, { de: 9, seg: 6, ceu: 'gold' }); await p.addStyleTag({ content: '#hud{visibility:visible!important}#pausar,#recado{visibility:hidden!important}' }); }, quadro: () => { for (let i = 0; i < 2; i++) __jogo.quadro(1 / 60); __jogo.desenhar(); } },
  'axolote-na-tinta': { hash: '', async abrir(p, base) { await correrNaTinta(p, base, { de: 320, seg: 6 }); await p.addStyleTag({ content: '#hud{visibility:visible!important}#pausar,#recado{visibility:hidden!important}' }); }, quadro: () => { for (let i = 0; i < 2; i++) __jogo.quadro(1 / 60); __jogo.desenhar(); } },
  'bike-na-ladeira': { hash: '', taxa: 400_000, async abrir(p, base) { await descer(p, base, { s: 368 }); }, quadro: () => { for (let i = 0; i < 2; i++) __jogo.quadro(1 / 60); __jogo.desenhar(); } },
  'rasante-na-montanha': { hash: '', taxa: 400_000, async abrir(p, base) { await voarRente(p, base, { semente: 3, d: 4180 }); }, quadro: () => { for (let i = 0; i < 2; i++) __jogo.quadro(1 / 60); __jogo.desenhar(); } },
  'manobras-na-neve': { hash: '', taxa: 400_000, async abrir(p, base) { await descerNaNeve(p, base, { n: 2, d: 520 }); }, quadro: () => { const q = __jogo.partida(); for (let i = 0; i < 2; i++) q.passo(1 / 60, q.noAr ? { lado: 0, frente: 0, botao: q.s.airTime > .2 } : null); __jogo.desenhar(); } },
  'pesca-em-alto-mar': { hash: '#manual', taxa: 1_000_000, async abrir(p, base) { await abrirMar(p, base); console.log(await p.evaluate(cenaDoMar, { roteiro: 1, semente: 5, quando: 'boia', hud: true, assenta: 2 })); await p.evaluate(() => { window.__r = __jogo.criarRobo({ cartao: 9 }); }); },
    quadro: () => { __r(1 / 30); __jogo.avancar(1 / 30); } },
  'vida-na-ilha': { hash: '#dia=20503&manual', async abrir(p) { await p.waitForFunction(() => window.__jogo, null, { timeout: 120000 }); await p.click('#jogar'); await p.evaluate(async () => { await __jogo.robo(14, 2); const { criarRobo } = { criarRobo: __jogo.criarRobo }; window.__r = criarRobo(__jogo.ilha.interno, 2, ''); }); },
    quadro: () => { const I = __jogo.ilha.interno; __r.passo(1 / 30); __jogo.avancar(1 / 30); I.foto(2, I.G.px, I.G.py - 6); } },
  'duelo-de-dragoes': { hash: '#manual', async abrir(p) { await p.waitForFunction(() => window.__jogo, null, { timeout: 120000 }); await p.click('#jogar'); console.log(await p.evaluate(cenaDoDuelo, [{ dragao: 0, semente: 11, quando: 'fogo' }, null])); }, quadro: () => { __jogo.quadro(1 / 30); } },
  'saltos-no-canion': { hash: '#manual', async abrir(p) { await p.waitForFunction(() => window.__jogo, null, { timeout: 60000 }); await p.click('#jogar'); console.log(await p.evaluate(cenaDoCanion, [{ trilha: 2, manobra: 5, de: 9 }])); }, quadro: () => { __jogo.quadro(1 / 30); } },
  'moto-a-mil': { hash: '#manual=1', async abrir(p) { await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 120000 }); console.log(await p.evaluate(cenaDaMoto, { percurso: 4, quando: 'atras', de: 8 })); }, quadro: () => { __jogo.quadro(1 / 30); } },
  'monstro-guloso': { hash: '#manual=1', async abrir(p) { await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 120000 }); console.log(await p.evaluate(cenaDoMonstro, { semente: 7, seg: 0 })); }, quadro: () => { __jogo.robo(1 / 30); __jogo.desenhar(); } },
  // A saida, vista de perto, e as bolas se espalhando.
  // Uma tacada da saida ate o green, com a camera do jogo.
  'golfe-das-capivaras': { hash: '#manual&dia=1', async abrir(p, base) { await abrirCampo(p, base); await p.evaluate(async () => { await __jogo.cena(4, 4, 0, 0); window.__q = 0; }); }, quadro: () => { const e = __jogo.estado(), toca = () => document.getElementById('tacar').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); if (e.momento === 'mira' && (e.barra === 'parada' ? window.__q++ === 8 : e.barra === 'forca' ? e.lugar >= e.marca - .01 : e.lugar <= .012)) toca(); __jogo.avancar(1 / 30); __jogo.desenhar(); } },
  // Um Latidao duplo, uma disparada do medidor e as jogadas seguintes.
  // A largada e os primeiros obstaculos, com o piloto correndo.
  'pula-pula-nas-nuvens': { hash: '#manual', async abrir(p, base) { await abrirCorrida(p, base); await p.evaluate(cenaDaCorrida, { seg: 8 }); }, quadro: () => { __jogo.robo(1 / 30); __jogo.desenhar(); } },
  // O comeco do banheiro, com a camera do jogo e o piloto remando e pulando.
  // Um arremesso inteiro com a pedra do sol: a carga, o voo e os quiques.
  // Um rali com cortadas, visto da camera dinamica.
  'pingue-pongue-relampago': { hash: '#manual', async abrir(p, base) { await abrirPingue(p, base); await p.evaluate(cenaDoPingue, { tipo: 'cortada', vez: 1, seg: 0, camera: 'DYNAMIC' }); }, quadro: () => { __jogo.robo(1 / 30); __jogo.desenhar(); document.querySelectorAll('#hud,#aviso-tempo').forEach(e => { e.style.visibility = 'hidden'; }); } },
  // A esteira andando, com um item indo para a cacamba a cada meio segundo.
  'cata-certo': { hash: '#manual&dia=1', async abrir(p, base) { await abrirCata(p, base); await p.evaluate(cenaDoCata, { seg: 24, solta: 5 }); await p.evaluate(() => { window.__q = 0; }); }, quadro: () => {
    const q = window.__q++, e = window.__state(), aula = e.keyLesson;
    if (aula.key) dispatchEvent(new KeyboardEvent('keydown', { key: String(aula.key), bubbles: true }));
    else if (q % 14 === 6) { const it = e.items.find(x => x.id === e.focus && x.state === 'belt'); if (it) window.__sort(it.id, it.cat); }
    __jogo.avancar(1 / 30); __jogo.desenhar(); document.querySelectorAll('#hud,#aviso-tempo,#recado,#hudL,#pausar,#route,#loupe,#slowLine,#keyTip,#log,#toast,#keyLesson').forEach(x => { x.style.visibility = 'hidden'; });
  } },
  // A abertura italiana em Rei Cansado, uma jogada a cada segundo.
  'rei-cansado': { hash: '#manual', async abrir(p, base) { await abrirRei(p, base); await p.evaluate(cenaDoRei, { n: 4 }); await p.evaluate(() => { window.__q = 0; }); }, quadro: () => {
    const q = window.__q++, linha = 'c2c3,g8f6,d2d4,e5d4,c3d4,c5b4'.split(','), t = linha[Math.floor(q / 30)];
    const i = q % 30 === 0 ? 0 : q % 30 === 12 ? 2 : -1; if (t && i >= 0) __jogo.escolher((Number(t[i + 1]) - 1) * 8 + t.charCodeAt(i) - 97);
    __jogo.avancar(1 / 30); __jogo.desenhar();
  } },
  // A abertura italiana, uma jogada a cada segundo.
  'xadrez-de-caderno': { hash: '#manual', async abrir(p, base) { await abrirXadrez(p, base); await p.evaluate(cenaDoXadrez, { n: 4 }); await p.evaluate(() => { window.__q = 0; }); }, quadro: () => {
    const q = window.__q++, linha = 'c2c3,g8f6,d2d4,e5d4,c3d4,c5b4'.split(','), t = linha[Math.floor(q / 30)];
    const i = q % 30 === 0 ? 0 : q % 30 === 12 ? 2 : -1; if (t && i >= 0) __jogo.escolher([t.charCodeAt(i) - 97, Number(t[i + 1]) - 1]);
    __jogo.avancar(1 / 30); __jogo.desenhar();
  } },
  'sapo-estagiario': { hash: '#manual&dia=1', async abrir(p, base) { await abrirSapo(p, base); await p.evaluate(cenaDoSapo, { altura: 24.6, x: 4.4 }); }, quadro: () => {
    // Lambe a pedra mais alta que alcanca, puxa e solta, sem parar.
    const j = __jogo, e = j.escalada, n = (window.__n = (window.__n ?? 0) + 1) % 27;
    if (n === 1) { e.soltar(); for (const a of [75, 105, 60, 120, 45, 135, 90]) { const r = a * Math.PI / 180; e.cur.x = e.p.x + Math.cos(r) * 3.6; e.cur.y = e.p.y + Math.sin(r) * 3.6; if (e.mira(false).pedra && e.mira(false).d > 1.4) break; } e.apertar(); }
    if (n === 8) e.cur.y += 1.2;
    if (n === 20) e.soltar();
    j.avancar(1 / 30); j.desenhar(); document.querySelectorAll('#hud,#aviso-tempo,#fala').forEach(x => { x.style.visibility = 'hidden'; });
  } },
  'pedra-no-rio': { hash: '#manual', async abrir(p, base) { await abrirPedra(p, base); await p.evaluate(cenaDaPedra, { tipo: 'mira' }); }, quadro: () => { window.__q = (window.__q ?? 0) + 1; if (window.__q === 8) dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })); __jogo.avancar(1 / 30); __jogo.desenhar(); document.querySelectorAll('#hud,#aviso-tempo').forEach(e => { e.style.visibility = 'hidden'; }); } },
  'skate-no-expediente': { hash: '#manual&dia=1', async abrir(p, base) { await abrirSkate(p, base); await p.evaluate(cenaDoSkate, { sala: 0, seg: .5 }); }, quadro: () => { __jogo.robo(1 / 30); } },
  'trinca-do-toto': { hash: '#manual', async abrir(p, base) { await abrirTabuleiro(p, base); await p.evaluate(cenaDoTabuleiro, { fase: 6, poe: [[3, 4, [0, 'bomba']], [4, 4, [2, 'bomba']]] }); await p.evaluate(() => { window.__q = 0; }); }, quadro: () => { const J = __jogo, D = J.tela.dan, q = window.__q++; if (q === 10) D.trocar(4 * 7 + 3, 4 * 7 + 4); else if (q > 60 && D.livre) { if (q < 110) { J.encherMedidor(); D.disparar(); } else { const j = J.dica(); if (j) D.trocar(j.a, j.b); } } J.avancar(1 / 30); J.desenhar(); } },
  'sinuca-do-caramelo': { hash: '#manual&dia=1', async abrir(p, base) { await abrirMesa(p, base); console.log(await p.evaluate(cenaDaMesa, { armar: .9, rumo: 0, lente: [1.25, [.6, .5]] })); await p.evaluate(() => { window.__q = 0; }); }, quadro: () => { const q = window.__q++; if (q < 20) __jogo.armar(0, q / 20); else if (q === 20) __jogo.tacar(0, 1); __jogo.avancar(1 / 30); __jogo.desenhar(); } },
  // Tres arremessos do piloto, com a camera do jogo.
  'basquete-no-terraco': { hash: '#manual&dia=1', async abrir(p, base) { await abrirQuadra(p, base); await p.evaluate(() => { __jogo.robo(8.1); }); }, quadro: () => { __jogo.robo(1 / 30); __jogo.desenhar(); } },
  'do-lago-ao-farol': { hash: '#manual', async abrir(p) { await p.waitForFunction(() => window.__jogo, null, { timeout: 60000 }); await p.click('#jogar'); console.log(await p.evaluate(cenaDoLago, [{ percurso: 2, carro: 1, clima: 1, de: 18, quando: 'atras' }])); }, quadro: () => { __jogo.quadro(1 / 30); } },
  'robos-no-subsolo': { hash: '#manual', async abrir(p) { await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 60000 }); console.log(await p.evaluate(cenaDosRobos, [{ semente: 12, andar: 7, de: 4, quando: 'cerco' }, [16]])); }, quadro: () => { __jogo.quadro(1 / 30, true); } },
  'rali-na-chuva': { hash: '#manual', async abrir(p) { await p.waitForFunction(() => window.__jogo, null, { timeout: 60000 }); await p.click('#jogar'); console.log(await p.evaluate(cenaDoRali, [{ lugar: 0, semente: 4, de: 19, camera: 1 }])); }, quadro: () => { __jogo.quadro(1 / 30); } },
  'kart-dos-bichos': { hash: '#manual', async abrir(p) { await p.waitForFunction(() => window.__jogo, null, { timeout: 60000 }); await p.click('#jogar'); console.log(await p.evaluate(cenaDoKart, [{ percurso: 0, bicho: 0, semente: 5, de: 9, mais: 0 }, [0, 0, 1]])); }, quadro: () => { __jogo.quadro(1 / 30); } },
};

for (const [id, { hash, abrir, quadro, taxa = TAXA }] of Object.entries(jogos).filter(([id]) => !process.argv[2] || id.includes(process.argv[2]))) {
  const { nav, base, fechar } = await abrirTeste(id);
  try {
    const p = await nav.newPage({ viewport: TELA });
    await p.goto((id === 'defenda-o-fogo' ? pathToFileURL(join(raiz, 'jogos', id, 'dev.html')).href : base) + hash);
    await p.addStyleTag({ content: '#toque,#pausar,header{visibility:hidden!important}' }); await abrir(p, base);
    const quadros = [];
    for (let i = 0; i < RITMO * SEGUNDOS; i++) { await p.evaluate(quadro); quadros.push((await p.screenshot({ type: 'jpeg', quality: 92 })).toString('base64')); }
    await p.close();
    // O Chrome comprime em H.264, que todo navegador abre, um quadro de cada vez; quem escreve o arquivo e o mp4.mjs.
    const g = await nav.newPage(); await g.goto(pathToFileURL(join(raiz, 'public', 'tema.js')).href); await g.evaluate(() => { window.q = []; });
    for (let i = 0; i < quadros.length; i += 30) await g.evaluate(async l => { window.q.push(...await Promise.all(l.map(async b => createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b)).blob())))); }, quadros.slice(i, i + 30));
    const { partes, avcC } = await g.evaluate(async ([ritmo, [w, h], taxa]) => {
      const c = new OffscreenCanvas(w, h), x = c.getContext('2d'), partes = [], b64 = a => btoa(Array.from(new Uint8Array(a), n => String.fromCharCode(n)).join('')); x.imageSmoothingQuality = 'high'; let avcC = '', erro;
      const e = new VideoEncoder({ error: m => { erro = m; }, output: (p, m) => { const a = new Uint8Array(p.byteLength); p.copyTo(a); partes.push({ t: p.timestamp, chave: p.type === 'key', dados: b64(a) }); if (m?.decoderConfig?.description) avcC = b64(m.decoderConfig.description); } });
      e.configure({ codec: 'avc1.4d401f', width: w, height: h, bitrate: taxa, framerate: ritmo, avc: { format: 'avc' }, latencyMode: 'realtime' });
      for (const [i, q] of window.q.entries()) { x.drawImage(q, 0, 0, w, h); const f = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / ritmo) }); e.encode(f, { keyFrame: i === 0 }); f.close(); while (e.encodeQueueSize > 4) await new Promise(ok => setTimeout(ok, 2)); }
      await e.flush(); if (erro) throw erro; return { partes, avcC };
    }, [RITMO, SAIDA, taxa]);
    if (partes.length !== quadros.length || partes.some((q, i) => i && q.t <= partes[i - 1].t)) throw new Error(`${id}: o video perdeu quadros: ${partes.length} de ${quadros.length}`);
    const dados = juntarMp4(partes.map(q => ({ chave: q.chave, dados: Buffer.from(q.dados, 'base64') })), { largura: SAIDA[0], altura: SAIDA[1], ritmo: RITMO, avcC: Buffer.from(avcC, 'base64') }); writeFileSync(join(raiz, 'public', 'img', `${id}-trailer.mp4`), dados); console.log(id, Math.round(dados.length / 1024) + ' KB');
  } finally { await fechar(); }
}
