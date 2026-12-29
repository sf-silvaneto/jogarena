// Corre uma volta inteira no Drift na Serra, em computador e em celular, e confere telas, toque, controle, pausa e limite de tempo.
// As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';

const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const { nav, base, envios, fechar } = await abrirTeste();
const estado = p => p.evaluate(() => __serra.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __serra.avancar(1 / 30); __serra.desenhar(1 / 30); }, seg);

/** Espera o clique chegar a pagina: no toque, ele vem um pouco depois do dedo. */
async function tocar(p, s, dedo = true) {
  await p.evaluate(s => { window.__clicou = false; document.querySelector(s).addEventListener('click', () => { window.__clicou = true; }, { once: true }); }, s);
  await (dedo ? p.tap(s) : p.click(s)); await p.waitForFunction(s => (s === '#pausar' ? __serra.estado().pausado : window.__clicou), s, { timeout: 10000 }).catch(() => { throw new Error('o toque nao chegou em ' + s); });
}
async function abrir(viewport, celular, hash = '', antes) {
  const ctx = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, deviceScaleFactor: celular ? 2 : 1 }), p = await ctx.newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  if (antes) await p.addInitScript(antes);
  await p.goto(`${base}#manual=1${hash}`); await p.waitForFunction(() => window.__serra, null, { timeout: 90000 });
  return { p, fim: async () => { exigir(!erros.length, 'erros na pagina: ' + erros.join(' | ')); await ctx.close(); } };
}
/** Nada fora da tela, nada por cima do outro e toque de 44 px ou mais. */
async function conferirTela(p, onde, seletor) {
  const ruim = await p.evaluate(sel => {
    const l = [...document.querySelectorAll(sel)].filter(e => e.offsetParent || getComputedStyle(e).position === 'fixed').map(e => ({ n: e.id || e.dataset.acao || e.dataset.lado || e.className, r: e.getBoundingClientRect(), b: e.matches('button,a,b') })), r = [];
    for (const { n, r: q, b } of l) { if (q.left < 0 || q.right > innerWidth + 1 || q.top < 0 || q.bottom > innerHeight + 1) r.push(n + ' fora da tela'); if (b && (q.height < 44 || q.width < 44)) r.push(n + ' menor que 44px'); }
    l.forEach((a, i) => l.forEach((b, j) => { if (j > i && a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) r.push(`${a.n} sobre ${b.n}`); }));
    return r;
  }, seletor);
  exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
const PAINEL = '.placar, .volta, #mapa, .painel, #pausar, #volante b, .pedais button, #volta-pista';

async function corrida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), clicar = s => tocar(p, s, celular);
  if (!celular) { const t = await p.evaluate(() => __serra.tapados(5)); exigir(!t.length, 'o chao tapa o carro nos metros ' + t.join(', ')); const m = await p.evaluate(() => __serra.morroNaPista(3)); exigir(!m.length, 'o morro passa por cima da estrada nos metros ' + m.join(', ')); }
  await passar(p, 1); await p.screenshot({ path: join(fotos, `drift-na-serra-${nome}-1-abertura.png`) });
  await clicar('#jogar'); await passar(p, 3.2);
  let e = await estado(p); exigir(e.fase === 'corrida' && e.pontos === 0, 'a corrida nao comecou');
  exigir(e.toque === celular && (await p.isVisible('#volante')) === celular, 'botoes de toque errados');
  if (!celular) { await passar(p, 3); exigir(/^0:00/.test(await p.textContent('#relogio')), 'o relogio correu com o carro parado'); }
  await conferirTela(p, nome, PAINEL);
  if (celular) { // o carro acelera sozinho e o dedo na esquerda vira para a esquerda
    const toque = await p.context().newCDPSession(p), r = await p.locator('#volante').boundingBox();
    const y0 = await p.evaluate(() => __serra.estado().giro);
    await toque.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x + 20, y: r.y + 40 }] }); await passar(p, .8);
    const y1 = await p.evaluate(() => __serra.estado().giro);
    await toque.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: r.x + r.width - 20, y: r.y + 40 }] }); await passar(p, .8);
    const y2 = await p.evaluate(() => __serra.estado().giro);
    await toque.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    e = await estado(p); exigir(e.v > 5 && y1 < y0 && y2 > y1, `o toque nao dirige: ${[e.v, y0, y1, y2]}`);
  } else { await p.keyboard.down('ArrowUp'); await passar(p, 1.5); await p.keyboard.up('ArrowUp'); exigir((await estado(p)).v > 5, 'a seta para cima nao acelera'); }
  await p.evaluate(() => __serra.robo(14, true)); await passar(p, .2); await p.screenshot({ path: join(fotos, `drift-na-serra-${nome}-2-corrida.png`) });
  await clicar('#pausar'); await passar(p, .1); e = await estado(p); const parado = e.progresso; exigir(e.pausado && await p.isVisible('#continuar'), 'a pausa nao abriu');
  await passar(p, 1); exigir((await estado(p)).progresso === parado, 'o carro andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await p.screenshot({ path: join(fotos, `drift-na-serra-${nome}-3-pausa.png`) });
  await clicar('#ajuda'); exigir(await p.getAttribute('#ajuda', 'aria-pressed') === 'false', 'a ajuda nao desliga'); await clicar('#ajuda');
  await clicar('#continuar'); await p.evaluate(() => __serra.robo(470, true));
  e = await estado(p); exigir(e.fase === 'fim' && e.progresso > 3500 && e.pontos > 1000, 'a volta nao terminou: ' + JSON.stringify(e));
  exigir(await p.evaluate(() => 'drift-na-serra-volta' in JSON.parse(localStorage.getItem('jogarena.album')).cartas), 'a volta completa nao deu a conquista');
  await passar(p, .5); await p.screenshot({ path: join(fotos, `drift-na-serra-${nome}-4-fim.png`) });
  const pontos = e.pontos.toLocaleString('pt-BR'), convite = decodeURIComponent(await p.getAttribute('#desafiar', 'href'));
  exigir(await p.textContent('#titulo') === `${pontos} pontos` && await p.isVisible('#tela'), 'o resultado nao apareceu');
  exigir(convite.startsWith('https://wa.me/?text=') && convite.endsWith(`/jogar/drift-na-serra/#meta=${e.pontos}`), 'convite errado: ' + convite);
  exigir(await p.evaluate(() => localStorage.getItem('drift-na-serra.recorde')) === String(e.pontos), 'o recorde nao ficou guardado');
  await clicar('#jogar'); await passar(p, 3.2); const nova = await estado(p); exigir(nova.fase === 'corrida' && nova.pontos === 0 && nova.progresso < 30, 'jogar de novo nao zerou');
  await fim(); console.log(`ok  drift-na-serra ${nome}: ${pontos} pontos`);
}
async function telas() { // aparelhos pequenos, em pe e deitados
  for (const [l, a] of [[300, 560], [320, 568], [360, 740], [568, 320], [844, 390]]) {
    const { p, fim } = await abrir({ width: l, height: a }, true, '&direto=1'); await passar(p, 3.2);
    exigir((await estado(p)).fase === 'corrida', 'direto=1 nao comecou'); await p.evaluate(() => { __serra.robo(26, true); }); await passar(p, .2);
    await conferirTela(p, `${l}x${a}`, PAINEL); await p.screenshot({ path: join(fotos, `drift-na-serra-tela-${l}.png`) });
    await tocar(p, '#pausar'); await passar(p, .1); await p.locator('#pausa-tempo').scrollIntoViewIfNeeded(); await p.locator('#continuar').scrollIntoViewIfNeeded(); await fim();
  }
  // Girar no meio da corrida pausa, e o desenho acompanha o novo tamanho.
  const { p, fim } = await abrir({ width: 390, height: 844 }, true, '&direto=1'); await passar(p, 3.2); await p.setViewportSize({ width: 390, height: 780 }); await p.waitForTimeout(200); exigir(!(await estado(p)).pausado, 'a barra do navegador pausou a corrida');
  await p.setViewportSize({ width: 844, height: 390 }); await p.locator('#continuar').waitFor({ timeout: 8000 }).catch(() => { throw new Error('girar nao pausou a corrida'); }); await p.screenshot({ path: join(fotos, 'drift-na-serra-girou.png') }); await p.tap('#continuar'); await passar(p, .2); exigir(!(await estado(p)).pausado, 'nao continuou depois de girar'); await fim();
  console.log('ok  drift-na-serra em telas pequenas, e girar pausa');
}
async function dia() { // desafio do dia: cada largada fecha a volta, vencer da a carta e link velho nao vale
  const hoje = Math.floor((Date.now() - 3 * 3600000) / 86400000), { p, fim } = await abrir({ width: 390, height: 844 }, true, `&dia=${hoje}`);
  for (const [width, height] of [[320, 568], [568, 320]]) { const o = await abrir({ width, height }, true, `&dia=${hoje}&meta=12345`); exigir(/mais de 12\.345 pontos.*ganha uma carta surpresa/.test(await o.p.textContent('#texto')), 'o convite do dia nao fala da carta'); await conferirTela(o.p, 'convite do dia', '#tela button, #tela a'); await o.p.screenshot({ path: join(fotos, `drift-na-serra-convite-${width}.png`) }); await o.fim(); }
  exigir((await p.textContent('#texto')).includes('Desafio do dia'), 'a abertura nao fala do desafio do dia');
  await tocar(p, '#jogar'); await passar(p, 3.2); await conferirTela(p, 'desafio do dia', PAINEL + ', #meta'); exigir((await p.textContent('#meta')).startsWith('Meta: '), 'a meta nao aparece');
  await p.evaluate(() => __serra.robo(480, true)); await passar(p, .2); const e = await estado(p); exigir(e.fase === 'fim' && e.progresso > 3500, 'a volta do desafio nao fechou: ' + JSON.stringify(e));
  exigir((await p.textContent('#ganhou')).includes('desafio de hoje') && await p.evaluate(d => localStorage.getItem('drift-na-serra.desafio').startsWith(d + ':') && localStorage.getItem('jogarena.ultimo') === 'drift-na-serra', hoje), 'o resultado do dia nao foi guardado');
  exigir((await p.getAttribute('#desafiar', 'href')).endsWith(encodeURIComponent(`&dia=${hoje}`)), 'o convite nao leva o dia'); await p.screenshot({ path: join(fotos, 'drift-na-serra-desafio.png') }); await entrarNoRanking(p, 'drift-na-serra', e.pontos, envios, fotos); await fim(); const n = envios.length;
  for (let i = 1; i < 7; i++) { // dias passados: as outras seis largadas
    const o = await abrir({ width: 640, height: 360 }, true, `&dia=${hoje - i}`); await tocar(o.p, '#jogar'); await passar(o.p, 3.2); await conferirTela(o.p, 'desafio deitado', PAINEL + ', #meta'); await o.p.evaluate(() => __serra.robo(480, true)); await passar(o.p, .2);
    const f = await estado(o.p); exigir(f.fase === 'fim' && f.progresso > 3500, `a largada do dia ${hoje - i} nao fecha a volta`); exigir(await o.p.evaluate(() => !localStorage.getItem('drift-na-serra.desafio')), 'o link de outro dia valeu para hoje'); await o.fim();
  }
  exigir(envios.length === n, 'desafio de outro dia falou com o ranking'); console.log('ok  drift-na-serra: desafio do dia, ranking e as sete largadas');
}
async function limite() { // desafio recebido, limite do dia, mais 5 minutos e encerrar
  const { p, fim } = await abrir({ width: 390, height: 844 }, true, '&meta=5000', () => {
    if (localStorage.getItem('jogarena.limite')) return;
    localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`);
  });
  exigir((await p.textContent('#texto')).includes('mais de 5.000 pontos'), 'o desafio nao mostra a meta');
  await tocar(p, '#jogar'); await passar(p, 6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && !(await p.isVisible('#continuar')), 'o limite nao parou a corrida');
  await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await tocar(p, '#mais-tempo'); await passar(p, 2); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou');
  await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); }); await passar(p, 1);
  exigir(await p.isVisible('#encerrar') && !(await p.isVisible('#mais-tempo')), 'pediu mais tempo duas vezes');
  await tocar(p, '#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && !(await p.isVisible('#jogar')) && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia');
  await fim(); console.log('ok  drift-na-serra: desafio e limite de tempo');
}
async function noMeio() { // recomecar ou sair guarda os pontos, e o limite do dia conta o tempo de verdade
  const { p, fim } = await abrir({ width: 640, height: 360 }, false), guardado = () => p.evaluate(() => Number(localStorage.getItem('drift-na-serra.recorde')));
  await p.click('#jogar'); await passar(p, 3.2); await p.evaluate(() => __serra.robo(40, true)); const a = (await estado(p)).pontos; exigir(a > 0, 'o piloto nao fez pontos');
  await p.keyboard.press('Control+p'); exigir(!(await estado(p)).pausado, 'Ctrl+P mexeu na corrida'); await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await p.click('#recomecar'); exigir(Math.abs(await guardado() - a) <= 1 && (await estado(p)).pontos === 0, `recomecar perdeu os pontos: ${await guardado()} de ${a}`);
  await passar(p, 3.2); await p.evaluate(() => { localStorage.setItem('drift-na-serra.recorde', '0'); __serra.robo(110, true); }); await p.reload(); await p.waitForFunction(() => window.__serra, null, { timeout: 90000 }); exigir(await guardado() >= a, 'sair no meio perdeu os pontos');
  const jogado = () => p.evaluate(() => { dispatchEvent(new Event('pagehide')); return Number((localStorage.getItem('jogarena.tempo') || '').split(':')[1]) || 0; });
  await p.click('#jogar'); const t = await jogado(); await p.evaluate(() => { for (let i = 0; i < 40; i++) __serra.avancar(.1, .5); }); const d = await jogado() - t; exigir(d >= 19 && d <= 21, `aparelho lento contou ${d} de 20 segundos`); 
  // Avisa a 5 minutos e a 1 minuto do limite, uma vez cada.
  const faltando = (s, limite = 15) => p.evaluate(([s, limite]) => { localStorage.setItem('jogarena.limite', limite); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:${limite * 60 - s}:0`); __serra.avancar(1 / 30); const e = document.getElementById('aviso-tempo'); return e && !e.hidden ? e.textContent : ''; }, [s, limite]);
  exigir(await faltando(600) === '', 'avisou cedo demais'); exigir(await faltando(299, 5) === '', 'limite de 5 avisou logo no comeco'); exigir(await faltando(299) === 'Faltam 5 minutos para o limite de hoje', 'nao avisou a 5 minutos'); await p.screenshot({ path: join(fotos, 'aviso-tempo.png') }); exigir(await faltando(55) === 'Falta 1 minuto para o limite de hoje', 'nao avisou a 1 minuto');
  // O som desligado aqui vale para os outros jogos.
  await p.keyboard.press('p'); await conferirVolume(p, exigir); await p.keyboard.press('Control+m'); await p.keyboard.press('m'); exigir(await p.textContent('#volume-valor') === '0%' && await p.evaluate(() => localStorage.getItem('jogarena.mudo')) === '1', 'a tecla M nao desligou'); await p.reload(); await p.waitForFunction(() => window.__serra); await p.click('#jogar'); await p.keyboard.press('p'); exigir(await p.getAttribute('#som', 'aria-pressed') === 'false', 'o som voltou sozinho');
  await fim(); console.log('ok  drift-na-serra: recomecar, sair, tempo de verdade, avisos e som');
}
async function erro() { // erro no meio da volta guarda os pontos e explica
  const c = await nav.newContext({ viewport: { width: 320, height: 568 } }), p = await c.newPage(); await p.goto(base); await p.waitForFunction(() => window.__serra, null, { timeout: 90000 }); await p.click('#jogar'); await p.waitForFunction(() => __serra.estado().fase === 'corrida', null, { timeout: 60000 });
  await p.evaluate(() => __serra.robo(40, true)); const a = (await estado(p)).pontos; exigir(a > 0, 'o piloto nao fez pontos'); await erroNoMeio(p, join(fotos, 'erro-drift-na-serra.png')); exigir(await p.evaluate(() => Number(localStorage.getItem('drift-na-serra.recorde'))) >= a - 1, 'o erro perdeu os pontos'); await c.close(); console.log('ok  drift-na-serra: erro no meio da volta avisa');
}
async function teto() { // o painel mostra a parte da volta, avisa antes do tempo maximo e o resultado diz quanto faltou
  const { p, fim } = await abrir({ width: 844, height: 390 }, false); await p.click('#jogar'); await passar(p, 3.2); await p.evaluate(() => __serra.robo(40, true)); await passar(p, .1);
  exigir(/^\d+:\d\d · [1-9]\d*%$/.test(await p.textContent('#relogio')), 'o painel nao mostra a parte da volta: ' + await p.textContent('#relogio')); await p.screenshot({ path: join(fotos, 'drift-na-serra-parte.png') });
  await p.evaluate(() => __serra.solto()); const correr = s => p.evaluate(s => { for (let i = 0; i < s * 10; i++) __serra.avancar(.1); }, s); await correr(370); exigir(!(await p.locator('#aviso-tempo').count()), 'avisou do tempo maximo cedo demais');
  await correr(15); exigir(await p.textContent('#aviso-tempo') === 'Falta 1 minuto para esta volta acabar', 'nao avisou do tempo maximo'); await correr(62); exigir((await estado(p)).fase === 'fim' && /Você fez \d+% da volta, e os pontos valem\.$/.test(await p.textContent('#texto')) && /^Faltam? .+ para a medalha de /.test(await p.textContent('#proxima')), 'o resultado nao diz quanto faltou: ' + await p.textContent('#texto'));
  exigir(await p.evaluate(() => { const r = document.getElementById('voltar').getBoundingClientRect(); return document.querySelector('#tela').scrollHeight >= r.bottom || r.bottom <= innerHeight; }), 'o resultado nao cabe'); await p.screenshot({ path: join(fotos, 'drift-na-serra-incompleta.png') }); await fim(); console.log('ok  drift-na-serra: parte da volta e tempo maximo');
}
async function descanso() { // na pausa, o 3D para de ser desenhado e a imagem continua na tela
  const { p, fim } = await abrir({ width: 640, height: 360 }, false); await p.goto('about:blank'); await p.goto(base); await p.waitForFunction(() => window.__serra, null, { timeout: 90000 }); await p.click('#jogar'); await p.waitForTimeout(800); await p.keyboard.press('p'); await p.waitForTimeout(200);
  const q = async () => (await estado(p)).quadros, a = await q(); await p.waitForTimeout(700); exigir(await q() === a, 'desenhou na pausa'); const desenhou = async n => { for (let i = 0; i < 50 && await q() <= n; i++) await p.waitForTimeout(100); return await q() > n; }; await p.setViewportSize({ width: 700, height: 400 }); exigir(await desenhou(a), 'girar a tela na pausa apagou a imagem'); await p.keyboard.press('p'); await p.waitForTimeout(300); exigir(await desenhou(await q()), 'nao voltou a desenhar'); await fim(); console.log('ok  drift-na-serra: pausa descansa');
}
async function controle() {
  const { p, fim } = await abrir({ width: 1280, height: 720 }, false, '', () => {
    window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0];
    window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }];
  });
  const apertar = async (i, seg = .1) => { await p.evaluate(i => { __b[i] = { pressed: true, value: 1 }; }, i); await passar(p, seg); await p.evaluate(i => { __b[i] = { pressed: false, value: 0 }; }, i); await passar(p, .1); };
  await passar(p, .7); await apertar(0); await passar(p, 3.2); exigir((await estado(p)).fase === 'corrida', 'A nao comeca');
  await apertar(7, 1.5); exigir((await estado(p)).v > 5, 'o gatilho nao acelera');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(13); exigir(await p.evaluate(() => document.activeElement.id) === 'recomecar', 'o direcional nao anda na pausa');
  await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await p.screenshot({ path: join(fotos, 'drift-na-serra-controle-caiu.png') });
  await p.evaluate(() => { __pad = true; }); await passar(p, .6); exigir(await p.isHidden('#sem-controle'), 'o aviso ficou depois de ligar de novo'); await apertar(0); exigir(!(await estado(p)).pausado, 'nao continuou depois de ligar de novo');
  await p.keyboard.press('Shift'); await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir(!(await estado(p)).pausado, 'parou quem estava no teclado');
  await fim();
  // Controle no celular: quem comeca por ele larga parado; tocar na tela volta a acelerar sozinho.
  const c = await abrir({ width: 844, height: 390 }, true, '', () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); navigator.getGamepads = () => [{ connected: true, buttons: window.__b, axes: [0, 0, 0, 0] }]; });
  await passar(c.p, .7); await c.p.evaluate(() => { __b[0] = { pressed: true, value: 1 }; }); await passar(c.p, .1); await c.p.evaluate(() => { __b[0] = { pressed: false, value: 0 }; }); await passar(c.p, 5); const parado = await estado(c.p);
  exigir(parado.fase === 'corrida' && Math.abs(parado.v) < .5 && await c.p.isHidden('#toque'), `controle no celular acelerou sozinho: ${parado.v}`); await c.p.touchscreen.tap(420, 120); await passar(c.p, 1.5); exigir((await estado(c.p)).v > 3, 'tocar na tela nao voltou ao modo de toque'); await c.fim();
  console.log('ok  drift-na-serra: controle');
}
try {
  const provas = [() => corrida('pc', { width: 1280, height: 720 }, false), () => corrida('celular', { width: 390, height: 844 }, true), telas, limite, controle, dia, noMeio, descanso, erro, teto];
  if (process.env.SEM_GPU) for (const f of provas) await f(); else await Promise.all(provas.map(f => f()));
} catch (e) { console.error('FALHOU: drift-na-serra: ' + e.message); process.exitCode = 1; } finally { await fechar(); }
