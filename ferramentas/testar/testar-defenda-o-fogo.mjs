// Joga uma partida inteira sozinho, em tamanho de computador e de celular, e falha se algo quebrar.
//   npm install     (uma vez)
//   npm run testar
// Usa o Google Chrome instalado. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { comTutorialVisto } from './tutorial-visto.mjs';
import { erroNoMeio } from './erro-de-teste.mjs';
import { conferirVolume, lerMenu, ORDEM } from './menu-de-pausa.mjs';

let chromium;
try { ({ chromium } = await import('playwright-core')); }
catch { console.error('Falta o playwright-core. Rode: npm install'); process.exit(1); }

const jogo = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'jogos', 'defenda-o-fogo');
const fotos = join(jogo, '..', '..', 'ferramentas', 'fotos');
mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const args = process.env.SEM_GPU ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [];
const nav = comTutorialVisto(await chromium.launch({ channel: 'chrome', args }));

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
  const fora = await p.evaluate(() => { const R = __cw.R, B = __cw.G.B; return [...B.pads, B.beacon].filter(b => { const s = __cw.UI.proj(b.x, b.y, b.z); return s.x < 0 || s.y < 0 || s.x > R.dw || s.y > R.dh; }).length; });
  exigir(!fora, `${fora} bases ou a fogueira ficaram fora da tela`);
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
  exigir(await p.isHidden('#desafiar') && convite.startsWith('https://wa.me/?text=') && convite.includes(`#semente=${fim.semente}&meta=${fim.onda}`), 'o convite do WhatsApp esta errado: ' + convite);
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
  exigir((await p.textContent('#tela-texto')).startsWith('Desafio do dia: chegue à onda'), 'a abertura nao diz a meta do dia');
  await p.click('#jogar');
  // O painel mostra a meta durante a partida e avisa quando ela e batida; sem desafio, nao inventa recorde para quem nunca jogou.
  const placas = await p.evaluate(() => { const { G, UI } = __cw, ler = () => { UI.draw(); return UI.placa; }, alvo = G.alvo, k = G.k, l = G.level, r = [ler()]; G.k = 5; G.level = 2; r.push(ler()); G.alvo = 0; G.k = k; G.level = l; const b = G.best; G.best = 0; r.push(ler()); G.best = 7; r.push(ler()); G.best = b; G.alvo = alvo; return [...r, alvo]; });
  exigir(placas.join('|') === `Meta onda ${placas[4]}|Meta vencida||Recorde onda 7|${placas[4]}` && placas[4] >= 5, 'painel do Defenda o Fogo errado: ' + placas.join('|'));
  // Atalho do navegador nao pausa, e mudar a velocidade nao tira da pausa.
  await p.keyboard.press('Control+p'); exigir(!(await p.evaluate(() => __cw.G.paused)), 'Ctrl+P pausou a partida');
  await p.keyboard.press('p'); await p.evaluate(() => { document.activeElement.blur(); }); await p.keyboard.press('v'); exigir(await p.evaluate(() => __cw.G.paused && __cw.G.speed === 2), 'mudar a velocidade tirou da pausa'); await p.evaluate(() => { __cw.G.paused = false; __cw.G.speed = 1; });
  const recado = await p.evaluate(d => { localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${d}:610:0`); __cw.avancar(1 / 30, 1 / 30); const e = document.getElementById('aviso-tempo'), t = e.hidden ? '' : e.textContent; localStorage.removeItem('jogarena.limite'); return t; }, dia); exigir(recado === 'Faltam 5 minutos para o limite de hoje', 'nao avisou o limite: ' + recado);
  await p.keyboard.press('m'); exigir(await p.evaluate(() => localStorage.getItem('jogarena.mudo')) === '1', 'o som desligado nao vale para todos'); await p.keyboard.press('m'); await p.evaluate(() => { __cw.G.paused = true; __cw.avancar(1 / 30, 1 / 30); }); await conferirVolume(p, exigir); exigir((await p.textContent('#pausa-estado')).startsWith('Onda ') && (await p.textContent('#pausa-estado')).includes(`Meta de hoje: onda ${placas[4]}`), 'a pausa nao diz a onda e a meta: ' + await p.textContent('#pausa-estado')); await p.evaluate(() => { __cw.G.paused = false; __cw.avancar(1 / 30, 1 / 30); });
  // Quem sai antes do fim nao perde o dia: a onda ja fica guardada quando comeca.
  const cedo = await p.evaluate(() => { let n = 0; while (__cw.G.k < 1 && n++ < 9000) __cw.step(1 / 30); return [!__cw.G.ultima, localStorage.getItem('defenda-o-fogo.desafio')]; });
  exigir(cedo[0] && cedo[1] === `${dia}:1`, `a primeira onda do desafio nao foi guardada: ${cedo}`);
  await p.evaluate(() => { let n = 0; while (!__cw.G.ultima && n++ < 40000) __cw.step(1 / 30); });
  const [fim, salvo] = await p.evaluate(() => [__cw.G.ultima, localStorage.getItem('defenda-o-fogo.desafio')]);
  exigir(fim && salvo === `${dia}:${fim.onda}`, `desafio do dia nao foi guardado: ${salvo}`);
  await p.evaluate(() => { for (let i = 0; i < 160; i++) __cw.step(1 / 30); }); await p.locator('#ganhou', { hasText: 'desafio de hoje' }).waitFor({ timeout: 5000 }); await p.screenshot({ path: join(fotos, 'defenda-o-fogo-desafio.png') });
  console.log(`ok  desafio do dia: onda ${fim.onda} guardada`);
}

// Chefe vivo nunca da a passagem como vencida, e chefe que chega ao fogo nao aparece como derrotado.
async function chefe() {
  const p = await nav.newPage({ viewport: { width: 640, height: 480 } }); await p.goto(pathToFileURL(join(jogo, 'dev.html')).href + '#seed=4&manual=1&noscale=1'); await p.waitForFunction(() => window.__cw, null, { timeout: 90000 }); await p.click('#jogar');
  const r = await p.evaluate(() => {
    const G = __cw.G, passar = (s, f) => { for (let i = 0; i < s * 30 && G.phase === 'play'; i++) { G.lives = 20; f(i); __cw.step(1 / 30); } }; for (let i = 0; i < 900 && G.phase !== 'play'; i++) __cw.step(1 / 30);
    Object.assign(G, { queue: [], spawning: false, bossWave: false, nextIn: 99 }); const caiu = __cw.spawnMonster('giant', { s: 2 }); if (!G.mons.includes(caiu)) G.mons.push(caiu); caiu.eth = false; __cw.hitMonster(caiu, 1e9, 'blast', 0, 0); passar(10, () => { G.nextIn = 99; });
    for (const m of G.mons) m.dead = true; __cw.step(1 / 30); Object.assign(G, { bossDown: false, queue: [], spawning: true, bossWave: true, trickleN: 9, waveT: 0 }); const b = __cw.spawnMonster('giant', { s: 2 }); if (!G.mons.includes(b)) G.mons.push(b);
    passar(60, () => { b.s = 3; b.hp = b.maxHp; }); const vivo = G.phase; passar(20, i => { if (!i) b.s = 9999; }); return [vivo, G.phase, G.bossDown];
  });
  exigir(r[0] === 'play' && r[1] === 'clear' && !r[2], `chefe: ${r}`); exigir(await p.evaluate(() => __cw.G.chefes === 1 && __cw.G.vazou === true), 'so o chefe derrotado conta, e o que passou tira o fogo inteiro'); await p.close(); console.log('ok  chefe: vivo nao vence, e passar nao e derrota dele');
}
// Na pausa, a placa de video descansa; ao mexer no mapa, volta ao ritmo normal.
async function descanso() {
  const p = await nav.newPage({ viewport: { width: 800, height: 600 } }); await p.goto(pathToFileURL(join(jogo, 'dev.html')).href + '#seed=4&noscale=1'); await p.waitForFunction(() => window.__cw, null, { timeout: 90000 }); await p.click('#jogar'); await p.waitForTimeout(1500);
  // Conta quadros desenhados em 1,5 s. O limite da pausa e fixo, porque sem placa de video (GitHub) a partida ja anda a poucos quadros.
  await p.evaluate(() => { const d = __cw.UI.draw; window.__q = 0; __cw.UI.draw = function () { window.__q++; return d.apply(this, arguments); }; });
  const ler = () => p.evaluate(() => [window.__q, performance.now()]);
  // Com o computador ocupado, a espera estica: 1,5 s ja durou 3 s. Divide pelo tempo que passou de verdade.
  const ritmo = async mexer => { const [q, t] = await ler(); for (let i = 0; i < 15; i++) { if (mexer) await p.mouse.move(300 + i * 5, 300); await p.waitForTimeout(100); } const [q2, t2] = await ler(); return Math.round((q2 - q) / (t2 - t) * 1500); };
  // Os primeiros quadros preparam a imagem e demoram: mede so depois deles.
  const jogando = await p.waitForFunction(() => window.__q >= 3, null, { timeout: 60000 }).then(async () => Math.max(1, await ritmo()), () => 0); await p.evaluate(() => { __cw.G.paused = true; }); await p.waitForTimeout(1300);
  const parado = await ritmo(), mexendo = await ritmo(true);
  // Sem placa de video, um quadro pode levar mais de 1,5 s: a pausa precisa desenhar, mas sem pressa.
  const antes = await p.evaluate(() => window.__q), desenha = await p.waitForFunction(n => window.__q > n, antes, { timeout: 30000 }).then(() => true, () => false);
  exigir(jogando > 0 && desenha && parado <= 9, `pausa desenhou ${parado} vezes em 1,5 s; jogando, ${jogando}`);
  if (jogando > 40) exigir(mexendo > parado * 2, `mexer no mapa pausado desenhou so ${mexendo}`);
  await p.close(); console.log(`ok  pausa: a placa de video descansa (${jogando}, ${parado} e ${mexendo} ao mexer)`);
}
// Sair para outro aplicativo pausa; erro que se repete e placa de video que para explicam o que fazer.
async function erro() {
  const p = await nav.newPage({ viewport: { width: 320, height: 568 } }), abrirJogo = async () => { await p.goto('about:blank'); await p.goto(pathToFileURL(join(jogo, 'dev.html')).href + '#seed=4&noscale=1'); await p.waitForFunction(() => window.__cw, null, { timeout: 90000 }); };
  const sumir = v => p.evaluate(v => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await abrirJogo(); await sumir(true); await sumir(false); exigir(!(await p.evaluate(() => __cw.G.paused)), 'trocar de aplicativo pausou a abertura');
  await p.click('#jogar'); await p.waitForTimeout(500); await sumir(true); await sumir(false); await p.locator('#pausa').waitFor({ timeout: 8000 }).catch(() => { throw new Error('voltar de outro aplicativo nao mostra a pausa'); });
  await p.click('#continuar'); await erroNoMeio(p, join(fotos, 'erro-defenda-o-fogo.png')); await p.keyboard.press('Enter'); await p.waitForFunction(() => window.__cw && !document.getElementById('deu-erro'), null, { timeout: 90000 });
  await abrirJogo(); await p.click('#jogar'); await p.evaluate(() => __cw.R.renderer.getContext().getExtension('WEBGL_lose_context').loseContext()); await p.getByText('O aparelho parou de mostrar o jogo').waitFor({ timeout: 8000 });
  await p.close(); console.log('ok  defenda-o-fogo: sair pausa, e erro no meio da partida avisa');
}
// A tela so fica acesa com a partida andando, e a vibracao desliga e continua desligada.
async function aparelho() {
  const c = await nav.newContext({ viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true }), p = await c.newPage(); await p.addInitScript(() => { window.__acesa = 0; window.__tremeu = 0; navigator.vibrate = v => { __tremeu++; window.__quem = v + ' ' + new Error().stack.split('\n').slice(2, 5).map(l => l.trim().split(' ')[1]).join('<'); return true; };
    Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { __acesa++; const w = { released: false, release: async () => { if (!w.released) { w.released = true; __acesa--; } } }; return w; } } }); });
  // Por endereco, como no site: aberto como arquivo solto, o navegador do GitHub as vezes volta sem o que foi guardado.
  await c.route('http://localhost/defenda-o-fogo/', r => r.fulfill({ contentType: 'text/html', path: join(jogo, 'dev.html') }));
  const abrirJogo = async () => { await p.goto('about:blank'); await p.goto('http://localhost/defenda-o-fogo/#seed=4&manual=1&noscale=1'); await p.waitForFunction(() => window.__cw, null, { timeout: 90000 }); await andar(.2); };
  const andar = s => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __cw.avancar(1 / 30, 1 / 30); }, s), acesa = () => p.evaluate(() => __acesa), pausar = async v => { await p.evaluate(v => { __cw.G.paused = v; }, v); await andar(.1); };
  await abrirJogo(); exigir(await acesa() === 0, 'a abertura prende a tela acesa'); await p.tap('#jogar'); await andar(8); exigir(await acesa() === 1, 'a partida nao segura a tela acesa'); await pausar(true); exigir(await acesa() === 0, 'a pausa prende a tela acesa');
  const cabe = await p.evaluate(() => [...document.querySelectorAll('#pausa button, #pausa a')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.height >= 43.5 ? '' : e.id; }).filter(Boolean)); await p.screenshot({ path: join(fotos, 'pausa-568.png') }); exigir(!cabe.length, 'a pausa nao cabe deitada: ' + cabe);
  await p.tap('#claroes'); exigir(await p.getAttribute('#claroes', 'aria-pressed') === 'true' && await p.evaluate(() => localStorage.getItem('defenda-o-fogo.claroes')) === 'suaves', 'os claroes nao ficaram suaves');
  await p.tap('#vibra'); exigir(await p.getAttribute('#vibra', 'aria-pressed') === 'false', 'a vibracao nao desligou'); exigir(await p.evaluate(() => localStorage.getItem('defenda-o-fogo.vibra')) === '0', 'a escolha da vibracao nao foi gravada'); await p.tap('#continuar'); await andar(.2); exigir(await acesa() === 1, 'continuar nao segura a tela de novo');
  const tremer = () => p.evaluate(() => { __tremeu = 0; __cw.G.gold = 0; const b = __cw.G.B.pads[0]; __cw.UI.gp.sel = 0; __cw.UI.gp.active = true; __cw.UI.menu = { pad: b, tower: null, t: 0, focus: 0, sel: null, sellArm: false }; __cw.UI.touch = true; __cw.UI.pedir('archer'); return __tremeu; });
  exigir(await tremer() === 0, 'vibrou desligada'); await abrirJogo(); await p.tap('#jogar'); await andar(8); exigir(await tremer() === 0, 'a escolha da vibracao nao ficou guardada: ' + await p.evaluate(() => [localStorage.getItem('defenda-o-fogo.vibra'), document.getElementById('vibra').textContent, __tremeu, window.__quem].join(' | '))); await pausar(true); await p.tap('#vibra'); await p.tap('#continuar'); exigir(await tremer() > 0, 'a vibracao nao voltou');
  await pausar(true); await p.evaluate(d => { localStorage.setItem('jogarena.limite', '5'); localStorage.setItem('jogarena.tempo', `${d}:400:0`); __cw.G.paused = false; }, Math.floor((Date.now() - 3 * 3600000) / 86400000)); await andar(.2);
  const ordem = await p.evaluate(() => ['esgotou', 'mais-tempo', 'encerrar', 'sair'].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [r.top, r.bottom, r.left]; })); await p.screenshot({ path: join(fotos, 'limite-568.png') });
  exigir(ordem.every(r => r[0] >= 0 && r[1] <= 320) && ordem.every((r, i) => !i || ordem[i - 1][1] <= r[0]), 'a pausa do limite saiu do lugar deitada: ' + JSON.stringify(ordem));
  // Girar na partida pausa; na abertura, nao.
  await p.evaluate(() => { localStorage.removeItem('jogarena.limite'); }); await abrirJogo(); await p.setViewportSize({ width: 320, height: 568 }); await p.waitForTimeout(300); exigir(!(await p.evaluate(() => __cw.G.paused)), 'girar pausou a abertura');
  await p.tap('#jogar'); await andar(4); exigir(!(await p.evaluate(() => __cw.G.paused)), 'a partida comecou pausada'); await p.setViewportSize({ width: 568, height: 320 }); await p.waitForFunction(() => __cw.G.paused, null, { timeout: 8000 }).catch(() => { throw new Error('girar nao pausou a partida'); });
  await c.close(); console.log('ok  defenda-o-fogo: tela acesa so na partida, vibracao que desliga e girar pausa');
}
// Partida so com o teclado: comecar, andar pelas bases, construir, vender e pausar, sem encostar no mouse.
async function teclado() {
  const p = await nav.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(pathToFileURL(join(jogo, 'dev.html')).href + '#seed=4&manual=1&noscale=1'); await p.waitForFunction(() => window.__cw, null, { timeout: 90000 });
  const andar = s => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __cw.avancar(1 / 30, 1 / 30); __cw.UI.draw(); }, s), tecla = async k => { await p.keyboard.press(k); await andar(.1); };
  const e = () => p.evaluate(() => { const { G, UI } = __cw; return { demo: G.demo, fase: G.phase, pausado: G.paused, torres: G.towers.filter(t => t.alive).length, menu: !!UI.menu, sel: UI.gp.sel, ouro: G.gold }; });
  await andar(.5); await tecla('Enter'); await andar(10); let a = await e(); exigir(!a.demo && a.fase === 'play', 'teclado: Enter nao comecou');
  const bases = new Set(); for (const k of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowLeft']) { await tecla(k); bases.add((await e()).sel); } exigir(bases.size >= 4, `teclado: as setas so chegam a ${bases.size} bases`);
  await tecla('Enter'); exigir((await e()).menu, 'teclado: Enter nao abriu as torres'); await p.screenshot({ path: join(fotos, 'teclado-torres.png') }); await tecla('ArrowRight'); await tecla('Enter'); a = await e(); exigir(a.torres === 1 && !a.menu, 'teclado: Enter nao construiu');
  await tecla('Enter'); await tecla('x'); await tecla('x'); exigir((await e()).torres === 0, 'teclado: X nao vendeu'); await tecla('1'); exigir((await e()).torres === 1, 'teclado: 1 nao construiu na base marcada');
  await tecla('Enter'); await tecla('Escape'); a = await e(); exigir(!a.menu && !a.pausado, 'teclado: Esc devia so fechar o menu'); await tecla('Escape'); exigir((await e()).pausado && await p.isVisible('#pausa'), 'teclado: Esc nao pausou');
  const sel = (await e()).sel; await p.keyboard.press('ArrowRight'); exigir((await e()).sel === sel, 'teclado: a seta mexeu no jogo pausado'); await tecla('Escape'); exigir(!(await e()).pausado, 'teclado: Esc nao voltou');
  // O mesmo menu dos outros jogos. Sair da tela cheia com Esc tambem pausa, porque o navegador gasta a tecla.
  await p.evaluate(() => document.dispatchEvent(new Event('fullscreenchange'))); await tecla('Shift'); const menu = await lerMenu(p); exigir((await e()).pausado && menu.ids === ORDEM && menu.saida === 'Sair', 'teclado: menu de pausa diferente dos outros jogos: ' + JSON.stringify(menu));
  await tecla('ArrowDown'); exigir((await lerMenu(p)).foco === 'recomecar', 'teclado: as setas nao andam no menu'); await p.click('#recomecar'); exigir(await p.isVisible('#certeza') && (await e()).torres > 0, 'teclado: recomecar nao perguntou antes');
  await p.click('#recomecar'); await tecla('Shift'); a = await e(); exigir(!a.pausado && !a.demo && !a.torres && await p.isHidden('#pausa') && await p.isHidden('#tela'), 'teclado: recomecar nao abriu outra partida: ' + JSON.stringify(a)); await p.close(); console.log('ok  defenda-o-fogo: partida so com o teclado');
}
// Partida so com o controle, imitado: comecar, construir, pausar, continuar, perder e jogar de novo.
async function controle() {
  const p = await nav.newPage({ viewport: { width: 800, height: 600 } }), erros = [];
  p.on('pageerror', e => erros.push(e.message));
  await p.addInitScript(() => { window.__gp = { connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) }; navigator.getGamepads = () => [window.__gp.connected ? window.__gp : null]; });
  await p.goto(pathToFileURL(join(jogo, 'dev.html')).href + '#seed=4&manual=1&noscale=1');
  await p.waitForFunction(() => window.__cw, null, { timeout: 90000 });
  const andar = s => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __cw.avancar(1 / 30, 1 / 30); }, s);
  const apertar = b => p.evaluate(b => { const q = n => { for (let i = 0; i < n; i++) { __cw.avancar(1 / 30, 1 / 30); __cw.UI.draw(); } }; __gp.buttons[b].pressed = true; q(3); __gp.buttons[b].pressed = false; q(3); }, b);
  const G = () => p.evaluate(() => ({ demo: __cw.G.demo, fase: __cw.G.phase, pausado: __cw.G.paused, torres: __cw.G.towers.length, menu: !!__cw.UI.menu, k: __cw.G.k, foco: document.activeElement.id }));
  await andar(1); exigir((await G()).demo, 'controle: comecou sozinho');
  await apertar(0); await andar(10); let e = await G();
  exigir(!e.demo && e.fase === 'play' && !e.menu, `controle: A nao comecou a partida ${JSON.stringify(e)}`);
  await apertar(0); exigir((await G()).menu, 'controle: A nao abriu as torres');
  await apertar(0); exigir((await G()).torres === 1, 'controle: A nao construiu');
  await apertar(9); exigir((await G()).pausado && await p.isVisible('#pausa'), 'controle: Start nao pausou');
  await andar(1); await apertar(13); exigir((await G()).foco === 'recomecar', 'controle: o direcional pulou Recomecar');
  await apertar(13); await apertar(13); exigir((await G()).foco === 'como-pausa', `controle: o direcional parou em ${(await G()).foco}`);
  await p.screenshot({ path: join(fotos, 'controle-pausa.png') });
  await apertar(0); exigir(await p.isVisible('#tutorial'), 'controle: A nao abriu Como jogar');
  await andar(1); await apertar(1); exigir(await p.isHidden('#tutorial') && await p.isVisible('#pausa'), 'controle: B nao voltou do tutorial para a pausa');
  await andar(1); await apertar(12); await apertar(12); await apertar(12); await apertar(0); e = await G();
  exigir(!e.pausado && !e.menu && e.torres === 1, 'controle: continuar tambem apertou algo no jogo');
  await apertar(9); await andar(1); await apertar(1); exigir(!(await G()).pausado, 'controle: B nao voltou da pausa');
  // RB muda a velocidade; LB aproxima, acompanha a base escolhida e volta. Com o menu aberto, X e Y nao agem.
  const vista = () => p.evaluate(() => { const g = __cw.UI.gp || {}, C = __cw.CAM; return { vel: __cw.G.speed, zoom: C.man ? C.mzoom : 1, x: C.mx, z: C.mz, man: C.man, ondas: __cw.G.k, bases: __cw.G.B.pads.map(b => [b.x, b.z]) }; });
  await apertar(5); exigir((await vista()).vel === 2, 'controle: RB nao mudou a velocidade'); await apertar(5); await apertar(5); exigir((await vista()).vel === 1, 'controle: RB nao voltou para 1x');
  await apertar(4); await andar(2); const v1 = await vista(); exigir(v1.zoom > 1.8 && v1.bases.some(b => Math.hypot(b[0] - v1.x, b[1] - v1.z) < .6), `controle: LB nao aproximou da base ${v1.zoom}`);
  await p.evaluate(() => __cw.tick(1 / 30, true)); await p.screenshot({ path: join(fotos, 'controle-perto.png') });
  await apertar(15); await apertar(13); await andar(1.5); const v2 = await vista(); exigir(Math.hypot(v2.x - v1.x, v2.z - v1.z) > 1, 'controle: o mapa nao acompanhou a escolha');
  await apertar(4); exigir(!(await vista()).man, 'controle: LB nao afastou');
  await apertar(0); exigir((await G()).menu, 'controle: o menu nao abriu antes do Y'); await p.evaluate(() => { __cw.G.spawning = false; __cw.G.bossWave = false; __cw.G.nextIn = 20; }); await apertar(3); await apertar(2); exigir((await G()).menu && await p.evaluate(() => __cw.G.nextIn) > 10, 'controle: Y ou X agiu com o menu aberto'); await apertar(1);
  // Controle que some no meio da partida pausa e avisa; quem estava no teclado segue jogando.
  await p.evaluate(() => { __gp.connected = false; }); await andar(.2); e = await G(); exigir(e.pausado && await p.isVisible('#sem-controle'), 'controle: desconectar nao pausou');
  await p.screenshot({ path: join(fotos, 'controle-caiu.png') });
  await p.evaluate(() => { __gp.connected = true; }); await andar(.6); exigir((await G()).pausado && await p.isHidden('#sem-controle'), 'controle: o aviso ficou depois de ligar de novo');
  await apertar(0); exigir(!(await G()).pausado, 'controle: nao continuou depois de ligar de novo');
  await p.keyboard.press('Shift'); await p.evaluate(() => { __gp.connected = false; }); await andar(.2); exigir(!(await G()).pausado, 'controle: parou quem estava no teclado');
  await p.evaluate(() => { __gp.connected = true; }); await andar(.2);
  // Encerrar pergunta antes, com o foco em continuar; e quem escolhe parar nao ve uma derrota.
  await apertar(9); await andar(1); /* para cima, passa pelas tres opcoes: claroes, musica e tela cheia */ for (let i = 0; i < 4; i++) await apertar(12); const vol = () => p.textContent('#volume-valor'); exigir((await G()).foco === 'volume', 'controle: o direcional nao chega ao volume: ' + (await G()).foco); await apertar(14); await apertar(14); exigir(await vol() === '30%' && (await G()).foco === 'volume', 'controle: o direcional nao muda o volume: ' + await vol()); await apertar(15); exigir(await vol() === '40%', 'controle: o volume nao sobe'); for (let i = 0; i < 4; i++) await apertar(12); await apertar(0); exigir(await p.isVisible('#certeza') && (await G()).foco === 'continuar' && (await G()).fase === 'play', `encerrar nao perguntou antes: ${(await G()).foco}`);
  await p.screenshot({ path: join(fotos, 'controle-certeza.png') });
  await apertar(0); exigir(!(await G()).pausado && (await G()).torres === 1, 'encerrar: desistir nao voltou para a partida');
  await apertar(9); exigir(await p.isHidden('#certeza'), 'encerrar: a pergunta ficou na pausa seguinte'); await p.click('#encerrar'); await p.click('#encerrar'); await andar(1);
  const parou = await p.textContent('#tela-texto'); exigir(await p.isVisible('#tela') && parou.startsWith('Partida encerrada.') && !parou.includes('recorde') && await p.isHidden('#desafiar'), 'encerrar mostrou derrota: ' + parou);
  await p.screenshot({ path: join(fotos, 'controle-encerrou.png') }); await apertar(0); await andar(10); await apertar(0); await apertar(0);
  // Quem segura ou repete o A na hora da derrota ainda ve o resultado.
  await p.evaluate(() => { __cw.setPhase('defeat'); let n = 0; while (document.getElementById('tela').hidden && n++ < 900) { __gp.buttons[0].pressed = n % 4 < 2; __cw.avancar(1 / 30, 1 / 30); } __gp.buttons[0].pressed = false; __cw.avancar(1 / 30, 1 / 30); });
  await apertar(0); exigir(await p.isVisible('#tela'), 'controle: o resultado foi pulado');
  await andar(1); await apertar(0); await andar(10); e = await G();
  exigir(!e.demo && e.fase === 'play' && e.torres === 0, 'controle: A nao comecou outra partida');
  exigir(!erros.length, 'controle: ' + erros.join(' | '));
  console.log('ok  controle: partida inteira sem mouse'); await p.close();
}

/** Leitor de tela: o teclado diz a base e a torre escolhidas, a onda e o ouro, e o Tab nunca fica preso no jogo. */
async function narrador() {
  const p = await nav.newPage({ viewport: { width: 640, height: 480 } });
  // Em tempo real: comeca no degrau mais leve, que e onde um aparelho sem placa de video chega sozinho.
  await p.addInitScript(() => localStorage.setItem('defenda-o-fogo.nitidez', '5')); await p.goto(pathToFileURL(join(jogo, 'dev.html')).href + '#seed=4&direto=1'); await p.waitForFunction(() => window.__cw?.G.phase === 'play' && !__cw.G.demo, null, { timeout: 90000 });
  const ouvir = async parte => { await p.waitForFunction(t => document.getElementById('narrador').textContent.includes(t), parte, { timeout: 20000 }).catch(async () => { throw new Error(`o narrador nao disse "${parte}": ${await p.textContent('#narrador')}`); }); };
  await p.keyboard.press('ArrowRight'); await ouvir('Base '); await p.keyboard.press('Enter'); await ouvir('Torre de arqueiros, 70 de ouro'); await p.keyboard.press('ArrowRight'); await ouvir('Canhão, 120 de ouro'); await p.keyboard.press('Enter'); await ouvir('Canhão, nível 1');
  await p.keyboard.press('Space'); await ouvir('Onda 1.'); // sem esperar o preparo, que em maquina lenta passa de 20 s
  exigir(await p.evaluate(() => { const e = new KeyboardEvent('keydown', { key: 'Tab', code: 'Tab', bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return !e.defaultPrevented && __cw.G.speed === 1; }), 'o jogo prende o Tab');
  await p.close(); console.log('ok  narrador: base, torre, onda e Tab livre');
}
try {
  // As partidas nao dependem uma da outra: rodam juntas. Sem placa de video (GitHub), uma por vez: juntas, sobram 2 quadros por segundo e as esperas estouram.
  const provas = [
    () => partida('pc', { width: 1280, height: 720 }, false),
    () => partida('celular', { width: 390, height: 844 }, true),
    desafio, controle, chefe, descanso, erro, teclado, aparelho, narrador,
  ];
  const r = [];
  if (process.env.SEM_GPU) for (const f of provas) { r.push(...await Promise.allSettled([f()])); for (const c of nav.contexts()) await c.close().catch(() => {}); /* prova que falha nao deixa pagina aberta pesando nas outras */ } else r.push(...await Promise.allSettled(provas.map(f => f())));
  const falhas = r.filter(x => x.status === 'rejected').map(x => x.reason.message);
  exigir(!falhas.length, falhas.join(' | '));
} catch (e) { console.error('FALHOU:', e.message); process.exitCode = 1; }
finally { await nav.close(); }
