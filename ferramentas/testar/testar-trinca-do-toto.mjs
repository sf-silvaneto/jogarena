// Joga Trinca do Totó em computador e em celular, e confere regras, fases, telas, toque, teclado, controle, pausa, ranking e limite de tempo. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { desafioDe, diaDeHoje, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'trinca-do-toto';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

/** As regras, sem tela. Passam pelo Vite porque as fases vem de um texto junto do codigo. */
async function regras() {
  const vite = await createServer({ configFile: false, root: raiz, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
  try {
    const carregar = f => vite.ssrLoadModule(`/jogos/${ID}/src/${f}`), { Partida, JOGADAS } = await carregar('partida.ts'), { jogarTudo } = await carregar('regras/robo.ts'), { FASES, faseDe } = await carregar('regras/fases.ts');
    exigir(FASES === 1036, `sao ${FASES} fases, e nao 1036`);
    for (let n = 0; n < FASES; n++) { const f = faseDe(n), p = new Partida(n, n + 1, false), [facil, normal, dificil] = f.jogadas; exigir(facil >= normal && normal >= dificil && dificil > 0 && p.restam === normal && p.alvos().every(a => a.precisa > 0) && f.patas[0] < f.patas[1], `fase ${n + 1} mal montada: ${JSON.stringify(f.jogadas)} ${JSON.stringify(p.alvos())}`); }
    for (let n = 0; n < 6; n++) exigir([1, 2, 3, 4, 5, 6].some(s => jogarTudo(new Partida(n, s, false, 0), s, 0).venceu), `o robo nao vence a fase ${n + 1} no facil`);
    for (const s of [3, 11, 29]) { const a = jogarTudo(Partida.rapida(s), s, .35), b = jogarTudo(Partida.rapida(s), s, .35); exigir(JSON.stringify(a) === JSON.stringify(b) && a.jogadas <= JOGADAS && a.pontos > 0, 'a mesma semente deu outra partida, ou passou das jogadas'); }
    // A meta de cada um dos proximos 10 dias precisa ser alcancavel no tabuleiro daquele dia.
    for (let d = hoje; d < hoje + 10; d++) { const { meta } = desafioDe(ID, d); let melhor = 0; for (let s = 1; s <= 6 && melhor < meta; s++) melhor = Math.max(melhor, jogarTudo(Partida.rapida(d), s, 0).pontos); exigir(melhor >= meta, `dia ${d}: a meta ${meta} passou do melhor do robo, ${melhor}`); }
  } finally { await vite.close(); }
  console.log(`ok  ${ID}: regras, as 1.036 fases e a meta dos proximos dias`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const parar = p => p.evaluate(() => { __jogo.parar(); __jogo.desenhar(); });
const jogarSozinho = (p, n = 60) => p.evaluate(n => { __jogo.robo(n, 0); for (let i = 0; i < 3600 && __jogo.estado().etapa === 'jogo' && !__jogo.estado().livre; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, n);
const pronto = p => p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
async function abrir(viewport, celular, hash = '', { antes, primeiraVez, manual = true } = {}) {
  const c = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, primeiraVez }); if (antes) await c.addInitScript(antes);
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(`${base}#${manual ? 'manual' : 'livre'}${hash}`); await pronto(p);
  return { p, fim: async () => { exigir(!erros.length, 'erros no console: ' + erros.join(' | ')); await c.close(); } };
}
/** Tudo dentro da tela, sem um item em cima do outro, e o que se toca com 44 px ou mais. */
async function conferirTela(p, onde, seletor) {
  const ruim = await p.evaluate(s => {
    const v = [...document.querySelectorAll(s)].filter(e => e.checkVisibility()).map(e => ({ n: e.id || e.textContent.trim().slice(0, 16) || e.tagName, b: e.matches('button, a'), r: e.getBoundingClientRect() })).filter(e => e.r.width), l = [];
    for (const e of v) { if (e.r.left < -1 || e.r.right > innerWidth + 1 || e.r.top < -1 || e.r.bottom > innerHeight + 1) l.push(e.n + ' fora da tela'); if (e.b && Math.min(e.r.height, e.r.width) < 43.5) l.push(e.n + ' pequeno demais'); }
    for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) { const a = v[i].r, b = v[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) l.push(`${v[i].n} sobre ${v[j].n}`); }
    return l;
  }, seletor); exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
/** O tabuleiro inteiro cabe na tela, sem passar por baixo do placar nem da barra. */
async function conferirTabuleiro(p, onde) {
  const ruim = await p.evaluate(() => {
    const L = __jogo.tela.lugares, x = L.bx, y = L.by + L.c * L.linhas[0], l = L.c * 7, a = L.c * (L.linhas[1] - L.linhas[0] + 1), saida = [];
    if (L.c < 28 || x < 0 || y < 0 || x + l > innerWidth + 1 || y + a > innerHeight + 1) saida.push(`tabuleiro fora ou pequeno: ${[x, y, l, a, L.c].map(Math.round)}`);
    for (const id of ['placa', 'pausar', 'disparada']) { const r = document.getElementById(id).getBoundingClientRect(); if (r.left < x + l - 1 && x < r.right - 1 && r.top < y + a - 1 && y < r.bottom - 1) saida.push(`${id} em cima do tabuleiro`); }
    return saida;
  }); exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
const PAINEL = '#placa, #pausar, #disparada', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };
/** As duas casas de uma jogada que vale, em pontos da tela. */
const jogada = p => p.evaluate(() => { const j = __jogo.dica(); return [__jogo.naTela(j.a), __jogo.naTela(j.b)]; });
async function arrastar(p, celular) {
  const [a, b] = await jogada(p);
  if (celular) { const d = await p.context().newCDPSession(p); await d.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] }); await d.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [b] }); await d.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  else { await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(b.x, b.y, { steps: 4 }); await p.mouse.up(); }
}

async function rapida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 2); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('[data-modo=rapida]'); await tocar('#jogar'); await parar(p); let e = await estado(p); exigir(e.etapa === 'jogo' && e.modo === 'rapida' && e.restam === 20 && e.pontos === 0 && e.toque === celular, 'a partida comecou errada: ' + JSON.stringify(e));
  await arrastar(p, celular); await passar(p, .2); await parar(p); e = await estado(p); exigir(e.restam === 19 && e.pontos > 0, 'arrastar nao trocou as pecas: ' + JSON.stringify(e));
  // Tocar em duas vizinhas tambem troca.
  const [a, b] = await jogada(p); for (const q of [a, b]) await (celular ? p.touchscreen.tap(q.x, q.y) : p.mouse.click(q.x, q.y)); await passar(p, .2); await parar(p); exigir((await estado(p)).restam === 18, 'tocar em duas vizinhas nao trocou');
  await conferirTela(p, nome, PAINEL); await conferirTabuleiro(p, nome); await foto('2-jogo');
  await tocar('#pausar'); const antes = (await estado(p)).pontos; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.pontos === antes, 'a partida andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); const m = await p.getAttribute('#musica', 'aria-pressed'); await tocar('#musica'); exigir(await p.getAttribute('#musica', 'aria-pressed') !== m, 'a opcao Musica nao muda');
  await tocar('#continuar'); await p.evaluate(() => __jogo.encherMedidor()); await passar(p, .1); exigir(await p.locator('#disparada.pronta').count() === 1, 'o medidor cheio nao avisou'); const n = (await estado(p)).restam; await (celular ? p.tap('#disparada', { force: true }) : p.click('#disparada', { force: true })); await passar(p, .3); await parar(p); e = await estado(p); exigir(e.restam === n && e.pontos > antes, 'a disparada gastou jogada, ou nao pontuou');
  await jogarSozinho(p); await passar(p, .5); e = await estado(p); exigir(e.etapa === 'fim' && e.pontos > 1000, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).includes(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .1); e = await estado(p); exigir(e.etapa === 'jogo' && e.pontos === 0 && e.restam === 20, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}: partida rapida`);
}
async function fases() {
  const { p, fim } = await abrir(EM_PE, true); await p.tap('#ver-fases'); exigir(await p.isVisible('#mapa'), 'a tela das fases nao abriu'); await conferirTela(p, 'mapa', '#mapa header button'); await p.screenshot({ path: join(fotos, `${ID}-mapa.png`) });
  exigir(await p.locator('#mapa-lista .nos button:not(:disabled)').count() === 1, 'comecou com mais de uma fase aberta');
  await p.tap('#nivel [data-nivel="0"]'); await p.locator('#mapa-lista .nos button').first().tap(); await parar(p); let e = await estado(p); exigir(e.etapa === 'jogo' && e.modo === 'fases' && e.fase === 0, 'a fase nao comecou: ' + JSON.stringify(e)); const facil = e.restam;
  await p.keyboard.press('p'); await p.tap('#recomecar'); await p.evaluate(() => __jogo.fase(0, 2)); await passar(p, .1); exigir((await estado(p)).restam < facil, 'o dificil nao tem menos jogadas que o facil');
  await p.evaluate(() => __jogo.fase(0, 0)); for (let i = 0; i < 4; i++) { await jogarSozinho(p); await passar(p, .5); if ((await estado(p)).vencidas) break; await p.tap('#jogar'); }
  e = await estado(p); exigir(e.etapa === 'fim' && e.vencidas === 1 && await p.textContent('#titulo') === 'Fase 1 vencida!' && (await p.textContent('#jogar')).includes('Próxima fase') && await p.locator('#patas img').count() === 3, 'vencer a fase nao mostrou o resultado: ' + JSON.stringify(e) + await p.textContent('#titulo'));
  exigir(/^[1-3]$/.test(await p.evaluate(id => localStorage.getItem(id + '.fases'), ID)) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).includes(`&fase=1`), 'a fase vencida nao ficou guardada, ou o convite nao a leva'); exigir(!(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID)), 'fase valeu recorde'); await p.screenshot({ path: join(fotos, `${ID}-fase.png`) });
  await p.tap('#jogar'); await passar(p, .1); exigir((await estado(p)).fase === 1, 'a proxima fase nao veio');
  // Acabaram as jogadas e faltava pouco: o Toto pede mais tres, uma vez.
  await p.evaluate(() => { __jogo.fase(2); __jogo.parar(); const q = __jogo.partida(); q.tab.pontos = Math.round(q.alvos()[0].precisa * .9); q.tab.carga = 0; q.restam = 1; const j = __jogo.acharJogada(); __jogo.tela.dan.trocar(j.a, j.b); for (let i = 0; i < 1200 && __jogo.tela.dan.fase.e !== 'pede'; i++) __jogo.avancar(1 / 30); });
  exigir((await estado(p)).animando === 'pede', 'o Toto nao pediu'); await passar(p, 1.5); await p.screenshot({ path: join(fotos, `${ID}-pidao.png`) }); await passar(p, 3); exigir((await estado(p)).restam === 3, 'o pedido nao deu mais tres jogadas');
  await fim(); console.log(`ok  ${ID}: fases, dificuldade, caminho guardado e olhar pidao`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320], [1366, 768]]) {
    const { p, fim } = await abrir({ width, height }, width < 1000, '&meta=40'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 40)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.click('#jogar'); await parar(p); await conferirTela(p, `${width}x${height}`, PAINEL); await conferirTabuleiro(p, `${width}x${height}`); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
  }
  const { p, fim } = await abrir(EM_PE, true); await p.tap('#jogar'); await passar(p, .2); await p.setViewportSize({ width: 844, height: 390 });
  // O jogo so fica sabendo que a tela girou no proximo desenho do navegador: espera por ele antes de conferir.
  await p.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)))); await passar(p, .2); await conferirTabuleiro(p, 'girado'); await fim();
  console.log(`ok  ${ID} em telas pequenas, deitado e girando`);
}
async function tutorial() { // abre sozinho so na primeira vez, com a meta, e nao volta
  const { p, fim } = await abrir({ width: 320, height: 568 }, true, `&direto=1&dia=${hoje}`, { primeiraVez: true }), alvo = lerValor(ID, desafioDe(ID, hoje).meta);
  exigir(await p.isVisible('#tutorial') && (await estado(p)).etapa === 'abertura', 'a primeira partida comecou sem o tutorial'); exigir((await p.textContent('#tt-titulo')).endsWith(alvo), 'o tutorial nao mostra a meta: ' + await p.textContent('#tt-titulo'));
  await conferirTela(p, 'tutorial', '#tutorial button, #tutorial a'); await p.screenshot({ path: join(fotos, `${ID}-tutorial.png`) }); await p.tap('#tt-ok'); await passar(p, .1); exigir((await estado(p)).etapa === 'jogo', 'o tutorial nao comecou a partida');
  await p.reload(); await pronto(p); exigir(await p.isHidden('#tutorial') && (await estado(p)).etapa === 'jogo', 'o tutorial voltou na segunda vez');
  await p.keyboard.press('p'); await p.tap('#como-pausa'); exigir(await p.locator('#tt-passos li').count() === 4 && await p.isVisible('#tt-passos'), 'o tutorial completo nao abriu na pausa'); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa'), 'fechar o tutorial saiu da pausa'); await fim(); console.log(`ok  ${ID}: tutorial`);
}
async function dia() { // o mesmo tabuleiro para todos, vencer vale, e o link de outro dia nao
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await parar(o.p); return { ...o, texto, cena: await o.p.evaluate(() => JSON.stringify(__jogo.partida().tab.pecas.map(q => q && q.item))) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir((await a.p.textContent('#rotulo')).startsWith('de '), 'a meta nao aparece no placar');
  // O robo nao vence a meta em todo dia do ano: os pontos ja comecam perto dela.
  for (const o of [a, c]) { await o.p.evaluate(m => { __jogo.partida().tab.pontos = m; }, meta); await jogarSozinho(o.p); await passar(o.p, .5); }
  const n = (await estado(a.p)).pontos; exigir(n >= meta && (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  await p.tap('#jogar'); await passar(p, 6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await passar(p, 1); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await passar(p, 1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).etapa === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, o teclado, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false); await p.click('[data-modo=rapida]'); await p.click('#jogar'); await parar(p);
  // So com o teclado: leva o cursor ate uma peca de uma jogada que vale, pega, e troca com a seta.
  const j = await p.evaluate(() => __jogo.dica()); await p.keyboard.press('ArrowRight'); await passar(p, .05); let c = (await estado(p)).cursor; exigir(c >= 0, 'a seta nao mostra o cursor');
  const ir = async (tecla, vezes) => { for (let i = 0; i < vezes; i++) await p.keyboard.press(tecla); }, dx = j.a % 7 - c % 7, dy = Math.floor(j.a / 7) - Math.floor(c / 7);
  await ir(dy > 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(dy)); await ir(dx > 0 ? 'ArrowRight' : 'ArrowLeft', Math.abs(dx)); await passar(p, .05); exigir((await estado(p)).cursor === j.a, `o cursor nao chegou: ${(await estado(p)).cursor} e ${j.a}`);
  await p.keyboard.press('Space'); await p.keyboard.press(j.b - j.a === 1 ? 'ArrowRight' : j.b - j.a === -1 ? 'ArrowLeft' : j.b > j.a ? 'ArrowDown' : 'ArrowUp'); await passar(p, .2); await parar(p); let e = await estado(p); exigir(e.restam === 19 && e.pontos > 0, 'o teclado nao trocou: ' + JSON.stringify(e));
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir, true); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  const n = e.pontos; await p.click('#recomecar'); exigir((await estado(p)).pontos === 0 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: teclado, menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('[data-modo=rapida]'); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(5); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).etapa === 'jogo', 'A nao comeca'); await parar(p);
  await p.evaluate(() => { __eixos[0] = 1; }); await passar(p, .1); await p.evaluate(() => { __eixos[0] = 0; }); await passar(p, .1); const c = (await estado(p)).cursor; exigir(c >= 0, 'o analogico nao mostra o cursor');
  await p.evaluate(() => { __eixos[0] = -1; }); await passar(p, .1); await p.evaluate(() => { __eixos[0] = 0; }); exigir((await estado(p)).cursor !== c, 'o analogico nao leva o cursor'); await apertar(0); exigir((await estado(p)).pega >= 0, 'A nao pega a peca');
  await p.evaluate(() => __jogo.encherMedidor()); await apertar(2); await passar(p, .3); exigir((await estado(p)).carga < 50, 'X nao solta a disparada');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __eixos[0] = 1; }); await passar(p, .1); await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  await regras();
  const provas = [() => rapida('pc', PC, false), () => rapida('celular', EM_PE, true), fases, telas, tutorial, dia, limite, menu, erro, controle];
  if (process.env.SEM_GPU) for (const f of provas) await f(); else await Promise.all(provas.map(f => f()));
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
