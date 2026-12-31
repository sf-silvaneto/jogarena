// Joga Pula-Pula nas Nuvens em computador e em celular, e confere regras, pistas, telas, toque, teclado, controle, pausa, ranking e limite de tempo. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { desafioDe, diaDeHoje, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'pula-pula-nas-nuvens';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

/** As regras, sem tela: a mesma corrida duas vezes, o fim nas tres pistas e a meta dos proximos dias. */
async function regras() {
  const { Partida, PASSO, LIMITE } = await import('../../jogos/pula-pula-nas-nuvens/src/partida.ts');
  const correr = (pista, fase, forca) => { const p = new Partida(pista, fase); while (!p.fim) { const c = p.piloto(p.eu); p.passo(PASSO * 4, { x: c.x, s: forca ?? c.s }); } return p; };
  for (let pista = 0; pista < 3; pista++) {
    const a = correr(pista, 1.7, .81), b = correr(pista, 1.7, .81);
    exigir(a.pontos === b.pontos && a.tempo === b.tempo && a.tempo <= LIMITE + .1, 'a mesma corrida deu outro resultado, ou passou do limite');
    const parado = new Partida(pista); while (!parado.fim) parado.passo(PASSO * 4, { x: 0, s: 0 });
    exigir(parado.pontos < 100 && parado.ordem().slice(0, 3).every(r => r.chegou > 20), `pista ${pista + 1}: os rivais nao chegam`);
  }
  // A meta de cada um dos proximos 10 dias precisa ser alcancavel na pista daquele dia, com algum jeito de correr.
  for (let d = hoje; d < hoje + 10; d++) { const { meta } = desafioDe(ID, d); let melhor = 0; for (const f of [.81, .84, .78, .9, .75]) { melhor = Math.max(melhor, correr(d % 3, (d % 97) / 10, f).pontos); if (melhor >= meta) break; } exigir(melhor >= meta, `dia ${d}: a meta ${meta} passou do melhor do piloto, ${melhor}`); }
  console.log(`ok  ${ID}: regras, as tres pistas e a meta dos proximos dias`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const jogarSozinho = (p, seg = 100) => p.evaluate(s => { __jogo.robo(s); __jogo.desenhar(); }, seg);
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
const PAINEL = '.placar, #relogio, #pausar, #manche, #pulo', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 1); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#trocar-bicho'); await tocar('#trocar-pista'); await tocar('#jogar'); let e = await estado(p); exigir(e.fase === 'jogo' && e.pista === 1 && e.bicho === 1 && e.pontos === 0 && e.toque === celular, 'a corrida comecou errada: ' + JSON.stringify(e));
  await passar(p, 3.2); const s0 = (await estado(p)).s;
  if (celular) {
    const r = await p.locator('#manche').boundingBox(), d = await p.context().newCDPSession(p), meio = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    await d.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [meio] }); await d.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: meio.x, y: meio.y - 50 }] }); await passar(p, .5); await d.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else { await p.keyboard.down('w'); await passar(p, .5); await p.keyboard.up('w'); }
  e = await estado(p); exigir(e.s > s0 + 2, `nao andou: ${s0} e ${e.s}`);
  await passar(p, .5); const y0 = (await estado(p)).y; await (celular ? p.tap('#pulo') : p.keyboard.press('Space')); await passar(p, .25); exigir((await estado(p)).y > y0 + 1, 'nao pulou');
  await conferirTela(p, nome, PAINEL); await foto('2-jogo');
  await tocar('#pausar'); const antes = (await estado(p)).tempo; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.tempo === antes, 'a corrida andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); const m = await p.getAttribute('#musica', 'aria-pressed'); await tocar('#musica'); exigir(await p.getAttribute('#musica', 'aria-pressed') !== m, 'a opcao Musica nao muda');
  await tocar('#continuar'); await jogarSozinho(p); e = await estado(p); exigir(e.fase === 'fim' && e.pontos > 1000 && e.chegou > 0, 'a corrida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).includes(`/jogar/${ID}/#meta=${e.pontos}&pista=1`), 'resultado ou convite errado: ' + await p.getAttribute('#desafiar', 'href'));
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos === 0 && e.tempo < 0, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}: corrida`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320], [1366, 768]]) {
    const { p, fim } = await abrir({ width, height }, width < 1000, '&meta=40&pista=2'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 40)}`) && (await estado(p)).pista === 2, 'o convite nao mostra a marca ou a pista');
    await conferirTela(p, `${width}x${height} abertura`, TELA); await (width < 1000 ? p.tap('#jogar') : p.click('#jogar')); await passar(p, 4); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
  }
  console.log(`ok  ${ID} em telas pequenas e deitado`);
}
async function tutorial() { // abre sozinho so na primeira vez, com a meta, e nao volta
  const { p, fim } = await abrir({ width: 320, height: 568 }, true, `&direto=1&dia=${hoje}`, { primeiraVez: true }), alvo = lerValor(ID, desafioDe(ID, hoje).meta);
  exigir(await p.isVisible('#tutorial') && (await estado(p)).fase === 'abertura', 'a primeira corrida comecou sem o tutorial'); exigir((await p.textContent('#tt-titulo')).endsWith(alvo), 'o tutorial nao mostra a meta: ' + await p.textContent('#tt-titulo'));
  await conferirTela(p, 'tutorial', '#tutorial button, #tutorial a'); await p.screenshot({ path: join(fotos, `${ID}-tutorial.png`) }); await p.tap('#tt-ok'); await passar(p, .1); exigir((await estado(p)).fase === 'jogo', 'o tutorial nao comecou a corrida');
  await p.reload(); await pronto(p); exigir(await p.isHidden('#tutorial') && (await estado(p)).fase === 'jogo', 'o tutorial voltou na segunda vez');
  await p.keyboard.press('p'); await p.tap('#como-pausa'); exigir(await p.locator('#tt-passos li').count() === 4 && await p.isVisible('#tt-passos'), 'o tutorial completo nao abriu na pausa'); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa'), 'fechar o tutorial saiu da pausa'); await fim(); console.log(`ok  ${ID}: tutorial`);
}
async function dia() { // a mesma pista para todos, vencer vale, e o link de outro dia nao
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); exigir(await o.p.isHidden('#escolha'), 'o desafio deixa trocar de pista'); await o.p.tap('#jogar'); return { ...o, texto, pista: (await estado(o.p)).pista }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.pista === b.pista && a.pista === hoje % 3 && c.pista !== a.pista, 'a pista do dia nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir((await a.p.textContent('#rotulo')).startsWith('de '), 'a meta nao aparece no placar');
  for (const o of [a, c]) await jogarSozinho(o.p);
  const n = (await estado(a.p)).pontos; exigir(await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'o desafio do dia nao foi guardado');
  if (n >= meta) exigir((await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!'), 'a vitoria do dia nao apareceu');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  await p.tap('#jogar'); await passar(p, 6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await passar(p, 1); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await passar(p, 1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, o som, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); await passar(p, 3); await jogarSozinho(p, 5);
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  const n = (await estado(p)).pontos; await p.click('#recomecar'); exigir((await estado(p)).pontos === 0 && n > 0 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos');
  await p.setViewportSize(EM_PE); await passar(p, .2); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(8); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca'); await passar(p, 3);
  const s0 = (await estado(p)).s; await p.evaluate(() => { __eixos[1] = -1; }); await passar(p, .5); await p.evaluate(() => { __eixos[1] = 0; }); exigir((await estado(p)).s > s0 + 2, 'o analogico nao anda');
  await passar(p, .5); const y0 = (await estado(p)).y; await apertar(0); await passar(p, .1); exigir((await estado(p)).y > y0 + 1, 'A nao pula');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __eixos[0] = 1; }); await passar(p, .1); await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  await regras();
  const provas = [() => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle];
  if (process.env.SEM_GPU) for (const f of provas) await f(); else await Promise.all(provas.map(f => f()));
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
