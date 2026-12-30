// Joga uma partida inteira de Sinuca do Caramelo, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// Quase tudo aqui vale para qualquer jogo: ao trocar o de exemplo pelo seu, mude `regras` e os movimentos de `partida`. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DURACAO, Partida } from '../../jogos/sinuca-do-caramelo/src/partida.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { carregarRascunho } from '../rascunhos.mjs';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'sinuca-do-caramelo';
await carregarRascunho(ID);
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

function regras() {
  const jogar = (semente, dt) => { const p = new Partida(semente); let n = 0; while (!p.acabou && n++ < 20000) p.passo(dt, 0); return p; };
  for (let s = 1; s <= 30; s++) {
    const a = jogar(s, 1 / 60), b = jogar(s, 1 / 60), c = jogar(s, 1 / 144);
    exigir(a.acabou && a.pontos === b.pontos, 'a mesma semente deu outra partida');
    exigir(a.pontos === c.pontos, `tela mais rapida rende outra pontuacao: ${a.pontos} e ${c.pontos}`);
    const p = new Partida(s); while (!p.acabou) p.passo(1 / 60, p.piloto());
    exigir(Number.isInteger(p.pontos) && p.pontos >= 26 && p.melhorSequencia <= p.pontos, `o piloto nao alcanca a maior meta na semente ${s}: ${p.pontos}`);
  }
  console.log(`ok  ${ID}: regras da partida`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo, null, { timeout: 90000 });
async function abrir(viewport, celular, hash = '', { antes, primeiraVez, manual = true } = {}) {
  const c = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, primeiraVez }); if (antes) await c.addInitScript(antes);
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(`${base}#${manual ? 'manual' : 'livre'}${hash}`); await pronto(p);
  return { p, fim: async () => { exigir(!erros.length, 'erros no console: ' + erros.join(' | ')); await c.close(); } };
}
/** Tudo dentro da tela, sem um item em cima do outro, e o que se toca com 44 px ou mais. */
async function conferirTela(p, onde, seletor) {
  const ruim = await p.evaluate(s => {
    const v = [...document.querySelectorAll(s)].filter(e => e.checkVisibility()).map(e => ({ n: e.id || e.className || e.tagName, b: e.matches('button, a, b'), r: e.getBoundingClientRect() })).filter(e => e.r.width), l = [];
    for (const e of v) { if (e.r.left < -1 || e.r.right > innerWidth + 1 || e.r.top < -1 || e.r.bottom > innerHeight + 1) l.push(e.n + ' fora da tela'); if (e.b && Math.min(e.r.height, e.r.width) < 43.5) l.push(e.n + ' pequeno demais'); }
    for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) { const a = v[i].r, b = v[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) l.push(`${v[i].n} sobre ${v[j].n}`); }
    return l;
  }, seletor); exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
const PAINEL = '.placar, #resta, #recado, #pausar, #toque b', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 3); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#jogar'); await passar(p, .3); let e = await estado(p); exigir(e.fase === 'jogo' && e.toque === celular, 'a partida comecou errada');
  const x = e.x; let depois;
  if (celular) {
    const dedo = await p.context().newCDPSession(p), r = await p.locator('#toque b').first().boundingBox();
    await dedo.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x + 20, y: r.y + 40 }] }); await passar(p, .3); depois = (await estado(p)).x; await dedo.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else { await p.keyboard.down('ArrowLeft'); await passar(p, .3); depois = (await estado(p)).x; await p.keyboard.up('ArrowLeft'); }
  exigir(depois < x - 1, `o comando nao leva para a esquerda: ${x} -> ${depois}`); await passar(p, .3); exigir(Math.abs((await estado(p)).x - depois) < .5, 'o comando ficou preso');
  await p.evaluate(() => __jogo.robo(12)); await passar(p, .1); await conferirTela(p, nome, PAINEL); await foto('2-jogo');
  await tocar('#pausar'); const parado = (await estado(p)).resta; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.resta === parado, 'o tempo correu na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); const { vento } = e; await tocar('#vento'); exigir((await estado(p)).vento !== vento, 'a opcao da pausa nao muda');
  await tocar('#continuar'); await p.evaluate(() => __jogo.robo(60)); await passar(p, .1); e = await estado(p); exigir(e.fase === 'fim' && e.pontos > 10, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos === 0 && e.resta > DURACAO - 1, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=40'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 40)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, .2); await p.evaluate(() => { document.getElementById('pontos').textContent = '188'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
  }
  const { p, fim } = await abrir(EM_PE, true); await p.tap('#jogar'); await passar(p, .2); await p.setViewportSize({ width: 844, height: 390 }); await p.locator('#continuar').waitFor({ timeout: 8000 }).catch(() => { throw new Error('girar o celular nao pausou'); }); await fim();
  console.log(`ok  ${ID} em telas pequenas, e girar pausa`);
}
async function tutorial() { // abre sozinho so na primeira vez, com a meta, e nao volta
  const { p, fim } = await abrir({ width: 320, height: 568 }, true, `&direto=1&dia=${hoje}`, { primeiraVez: true }), alvo = lerValor(ID, desafioDe(ID, hoje).meta);
  exigir(await p.isVisible('#tutorial') && (await estado(p)).fase === 'abertura', 'a primeira partida comecou sem o tutorial'); exigir((await p.textContent('#tt-titulo')).endsWith(alvo), 'o tutorial nao mostra a meta: ' + await p.textContent('#tt-titulo'));
  await conferirTela(p, 'tutorial', '#tutorial button, #tutorial a'); await p.screenshot({ path: join(fotos, `${ID}-tutorial.png`) }); await p.tap('#tt-ok'); await passar(p, .1); exigir((await estado(p)).fase === 'jogo', 'o tutorial nao comecou a partida');
  await p.reload(); await pronto(p); exigir(await p.isHidden('#tutorial') && (await estado(p)).fase === 'jogo', 'o tutorial voltou na segunda vez');
  await p.keyboard.press('p'); await p.tap('#como-pausa'); exigir(await p.locator('#tt-passos li').count() === 4 && await p.isVisible('#tt-passos'), 'o tutorial completo nao abriu na pausa'); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa'), 'fechar o tutorial saiu da pausa'); await fim(); console.log(`ok  ${ID}: tutorial`);
}
async function dia() { // a mesma partida para todos, vencer vale, e o link de outro dia nao
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, 1.5); return { ...o, texto, cena: JSON.stringify((await estado(o.p)).frutas) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); for (const o of [a, c]) { await o.p.evaluate(() => __jogo.robo(60)); await passar(o.p, .1); }
  const n = (await estado(a.p)).pontos; exigir(n >= meta && (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  await p.tap('#jogar'); await passar(p, 6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await passar(p, 1); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await passar(p, 1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); await p.evaluate(() => __jogo.robo(15)); const n = (await estado(p)).pontos; exigir(n > 0, 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir((await estado(p)).pontos === 0 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(15); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); const a = await estado(p); exigir(a.fase === 'jogo', 'A nao comeca'); await p.evaluate(() => { __eixos[0] = 1; }); await passar(p, .3); await p.evaluate(() => { __eixos[0] = 0; }); exigir((await estado(p)).x > a.x + 1, 'o analogico nao leva');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); await p.evaluate(() => { __eixos[0] = 1; }); await passar(p, .1);
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  regras();
  const provas = [() => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle];
  if (process.env.SEM_GPU) for (const f of provas) await f(); else await Promise.all(provas.map(f => f()));
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
