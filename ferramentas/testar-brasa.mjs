// Joga uma partida inteira sozinho, em tamanho de computador e de celular, e falha se algo quebrar.
//   npm install     (uma vez)
//   npm run testar
// Usa o Google Chrome instalado. As imagens ficam em jogos/brasa/tools/shots/.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

let chromium;
try { ({ chromium } = await import('playwright-core')); }
catch { console.error('Falta o playwright-core. Rode: npm install'); process.exit(1); }

const jogo = join(dirname(fileURLToPath(import.meta.url)), '..', 'jogos', 'brasa');
const fotos = join(jogo, 'tools', 'shots');
mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const args = process.env.SEM_GPU ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [];
const nav = await chromium.launch({ channel: 'chrome', args });

async function partida(nome, viewport, celular) {
  try { await jogar(nome, viewport, celular); } catch (e) { throw new Error(`${nome}: ${e.message}`); }
}
async function jogar(nome, viewport, celular) {
  const ctx = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, deviceScaleFactor: celular ? 2 : 1 });
  const p = await ctx.newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  // manual=1 para o laco do jogo; o teste avanca o tempo com step/tick.
  await p.goto(pathToFileURL(join(jogo, 'dev.html')).href + '#seed=4&manual=1&noscale=1');
  await p.waitForFunction(() => window.__cw, null, { timeout: 90000 });
  const passos = n => p.evaluate(n => { for (let i = 0; i < n; i++) __cw.step(1 / 30); __cw.tick(1 / 30, true); }, n);
  const estado = () => p.evaluate(() => ({ fase: __cw.G.phase, demo: __cw.G.demo, vidas: __cw.G.lives, torres: __cw.G.towers.length }));
  const foto = n => p.screenshot({ path: join(fotos, `${nome}-${n}.png`), timeout: 90000 });
  const tocar = (x, y) => celular ? p.touchscreen.tap(x, y) : p.mouse.click(x, y);

  await passos(150); await foto('1-abertura');
  await (celular ? p.tap('#jogar') : p.click('#jogar'));
  await passos(330);
  let e = await estado();
  exigir(e.fase === 'play' && !e.demo, 'a partida nao comecou');
  const [x, y] = await p.evaluate(() => { const b = __cw.G.B.pads[2], s = __cw.UI.proj(b.x, b.y, b.z); return [s.x / __cw.R.dpr, s.y / __cw.R.dpr]; });
  await tocar(x, y); await passos(8); await foto('2-construir');
  exigir(await p.evaluate(() => !!__cw.UI.menu), 'tocar na base nao abriu o menu');
  await p.evaluate(() => { __cw.UI.closeMenu(); for (const [i, k] of [[0, 'archer'], [2, 'guard'], [4, 'spire']]) __cw.build(i, k, 0); });
  await passos(4); await foto('3-torres');
  await p.evaluate(() => { let n = 0; while (__cw.G.phase === 'play' && n++ < 40000) __cw.step(1 / 30); });
  const fim = await p.evaluate(() => __cw.G.ultima);
  exigir(fim && fim.onda >= 1, 'a partida nao terminou');
  await passos(160); await foto('4-fim');
  exigir(await p.isVisible('#tela') && (await p.textContent('#tela-titulo')) === `Onda ${fim.onda}`, 'a tela de resultado nao apareceu');
  const convite = decodeURIComponent(await p.getAttribute('#desafiar', 'href'));
  exigir(await p.isVisible('#desafiar') && convite.startsWith('https://wa.me/?text=') && convite.includes(`#semente=${fim.semente}&meta=${fim.onda}`), 'o convite do WhatsApp esta errado: ' + convite);
  await (celular ? p.tap('#jogar') : p.click('#jogar')); await passos(330);
  e = await estado();
  exigir(e.fase === 'play' && e.vidas === 20 && e.torres === 0, 'jogar de novo nao zerou a partida');
  exigir(!erros.length, 'erros na pagina: ' + erros.join(' | '));
  console.log(`ok  ${nome}: terminou na onda ${fim.onda}`);
  await ctx.close();
}

// Partida com a semente do dia, sem torres: o resultado precisa ficar guardado para o portal.
async function desafio() {
  const p = await nav.newPage({ viewport: { width: 800, height: 600 } }), dia = Math.floor((Date.now() - 3 * 3600000) / 86400000);
  await p.goto(pathToFileURL(join(jogo, 'dev.html')).href + `#semente=${dia}&manual=1&noscale=1`);
  await p.waitForFunction(() => window.__cw, null, { timeout: 90000 });
  await p.click('#jogar');
  // Quem sai antes do fim nao perde o dia: a onda ja fica guardada quando comeca.
  const cedo = await p.evaluate(() => { let n = 0; while (__cw.G.k < 1 && n++ < 9000) __cw.step(1 / 30); return [!__cw.G.ultima, localStorage.getItem('brasa.desafio')]; });
  exigir(cedo[0] && cedo[1] === `${dia}:1`, `a primeira onda do desafio nao foi guardada: ${cedo}`);
  await p.evaluate(() => { let n = 0; while (!__cw.G.ultima && n++ < 40000) __cw.step(1 / 30); });
  const [fim, salvo] = await p.evaluate(() => [__cw.G.ultima, localStorage.getItem('brasa.desafio')]);
  exigir(fim && salvo === `${dia}:${fim.onda}`, `desafio do dia nao foi guardado: ${salvo}`);
  console.log(`ok  desafio do dia: onda ${fim.onda} guardada`);
}

try {
  // As partidas nao dependem uma da outra: rodam juntas.
  const r = await Promise.allSettled([
    partida('pc', { width: 1280, height: 720 }, false),
    partida('celular', { width: 390, height: 844 }, true),
    desafio(),
  ]);
  const falhas = r.filter(x => x.status === 'rejected').map(x => x.reason.message);
  exigir(!falhas.length, falhas.join(' | '));
} catch (e) { console.error('FALHOU:', e.message); process.exitCode = 1; }
finally { await nav.close(); }
