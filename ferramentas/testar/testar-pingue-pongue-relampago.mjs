// Joga Pingue-Pongue Relâmpago em computador e em celular, e confere regras, adversário, telas, toque, teclado, controle, pausa, ranking e limite de tempo. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { Partida } from '../../jogos/pingue-pongue-relampago/src/partida.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'pingue-pongue-relampago';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

/** As regras, sem tela: saque, set de 11 com 2 de vantagem, melhor de 5, rali e pontos. */
function regras() {
  const p = new Partida(), marcar = (q, n) => { let r; for (let i = 0; i < n; i++) r = p.ponto(q); return r; };
  exigir(p.ponto('PLAYER').saca === 'PLAYER' && p.ponto('AI').saca === 'AI' && p.pontos === 100, 'o saque nao troca a cada dois pontos');
  marcar('PLAYER', 9); marcar('AI', 9); exigir(p.eu === 10 && p.ele === 10 && !p.acabou, 'o empate em 10 errou');
  const antes = p.saca; exigir(p.ponto('PLAYER').saca !== antes && !p.acabou, 'no empate o saque troca a cada ponto, e 11 a 10 nao fecha');
  exigir(p.ponto('PLAYER').saca === null && p.venceu === 'PLAYER' && p.pontos === 12 * 100 + 1000, 'o set nao fechou em 12 a 10: ' + p.pontos);
  exigir(p.ponto('AI').saca === null && p.ele === 10, 'marcou depois do fim');
  const c = new Partida('cinco'); for (let s = 0; s < 3; s++) for (let i = 0; i < 11; i++) c.ponto('AI'); exigir(c.setsDele === 3 && c.venceu === 'AI', 'melhor de 5 nao fecha em 3 sets');
  const r = new Partida('rali'); r.rebateu('PLAYER', false); r.rebateu('AI', false); exigir(r.maiorRali === 2 && r.ponto('AI').saca === 'AI' && r.ele === 0 && r.rali === 0, 'o rali sem fim errou');
  const forte = new Partida('set', 'HYPER', 1.7); forte.rebateu('PLAYER', true); forte.ponto('PLAYER'); exigir(forte.cortadas === 1 && forte.pontos === Math.round(110 * 3.5), 'o nivel e a velocidade nao multiplicam: ' + forte.pontos);
  console.log(`ok  ${ID}: regras da partida`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
async function abrir(viewport, celular, hash = '', { antes, primeiraVez, manual = true } = {}) {
  const c = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, primeiraVez }); if (antes) await c.addInitScript(antes);
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(`${base}#${manual ? 'manual' : 'livre'}${process.env.SEM_GPU ? '&sem-cena=1' : ''}${hash}`); await pronto(p);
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
const PAINEL = '.placar, #mesa-placar, #pausar, #medidor', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };
const guardado = (p, chave) => p.evaluate(c => localStorage.getItem(c), `${ID}.${chave}`);

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 3); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#jogar'); await passar(p, 1); let e = await estado(p); exigir(e.fase === 'jogo' && e.momento === 'PLAYER_SERVE' && e.nivel === 'CLUB' && e.modo === 'set' && e.toque === celular, 'a partida comecou errada: ' + JSON.stringify(e));
  await conferirTela(p, nome, PAINEL); await foto('2-saque');
  if (celular) {
    const dedo = await p.context().newCDPSession(p), toque = (type, ponto) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints: ponto ? [ponto] : [] });
    await toque('touchStart', { x: viewport.width * .3, y: viewport.height * .6 }); exigir((await estado(p)).momento === 'RALLY', 'tocar na mesa nao saca');
    await toque('touchMove', { x: viewport.width * .8, y: viewport.height * .6 }); await toque('touchEnd'); exigir((await estado(p)).mira[0] > .5, 'arrastar o dedo nao leva a raquete');
  } else {
    await p.mouse.move(viewport.width * .8, viewport.height * .6); exigir((await estado(p)).mira[0] > .5, 'o mouse nao leva a raquete');
    await p.keyboard.down('ArrowLeft'); await passar(p, .3); await p.keyboard.up('ArrowLeft'); exigir((await estado(p)).mira[0] < .2, 'a seta nao leva a raquete');
    await p.keyboard.press('c'); exigir((await estado(p)).camera === 'DYNAMIC' && await guardado(p, 'camera') === 'DYNAMIC', 'a tecla C nao troca a camera');
    await p.keyboard.press('Space'); exigir((await estado(p)).momento === 'RALLY', 'o espaco nao saca');
  }
  await passar(p, .5); await foto('3-rali');
  await tocar('#pausar'); e = await estado(p); await passar(p, 1); exigir(e.pausado && JSON.stringify(await estado(p)) === JSON.stringify(e), 'a pausa nao parou a partida');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('4-pausa'); await tocar('#continuar');
  await p.evaluate(() => __jogo.robo()); await passar(p, .1); e = await estado(p);
  exigir(e.fase === 'fim' && e.eu >= 11 && e.pontos >= 11 * 100 + 1000, 'o piloto nao venceu o iniciante: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('5-fim');
  exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && (await p.textContent('#texto')).startsWith('Você venceu por') && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await guardado(p, 'recorde') === String(e.pontos) && Number(await guardado(p, 'rali')) === e.maiorRali, 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos === 0 && e.eu === 0, 'jogar de novo nao zerou');
  await p.evaluate(() => __jogo.robo(600, true)); await passar(p, .1); e = await estado(p); exigir(e.fase === 'fim' && e.ele === 11 && (await p.textContent('#texto')).startsWith('Ele venceu por'), 'parado na quina, a partida nao foi perdida: ' + JSON.stringify(e));
  await fim(); console.log(`ok  ${ID} ${nome}: saque, raquete, vitoria e derrota`);
}
async function escolhas() { // o que se escolhe vale e fica guardado; o rali sem fim nao entra no ranking
  const { p, fim } = await abrir(PC, false);
  for (const id of ['op-nivel', 'op-velocidade', 'op-modo', 'op-modo', 'op-camera']) await p.click('#' + id);
  await p.reload(); await pronto(p); await p.click('#jogar'); await passar(p, .5); let e = await estado(p);
  exigir(e.nivel === 'PRO' && e.velocidade === 1.35 && e.modo === 'rali' && e.camera === 'DYNAMIC', 'as escolhas nao valeram: ' + JSON.stringify(e));
  await conferirTela(p, 'rali sem fim', PAINEL); await p.evaluate(() => __jogo.robo(60)); e = await estado(p); exigir(e.fase === 'jogo' && e.maiorRali >= 20 && e.eu === 0 && e.ele === 0, 'o rali sem fim errou: ' + JSON.stringify(e));
  await p.keyboard.press('p'); await p.click('#encerrar'); await p.locator('#encerrar').click(); await passar(p, .1); e = await estado(p);
  exigir(e.fase === 'fim' && await p.textContent('#titulo') === `Rali de ${e.maiorRali}` && !(await guardado(p, 'recorde')) && envios.every(s => s.corpo?.pontos !== e.pontos), 'o rali sem fim valeu ranking: ' + JSON.stringify(e));
  await fim(); console.log(`ok  ${ID}: escolhas e rali sem fim`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320], [1366, 768]]) {
    const celular = width < 1000, { p, fim } = await abrir({ width, height }, celular, '&meta=900'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 900)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await (celular ? p.tap('#jogar') : p.click('#jogar')); await passar(p, 1); await p.evaluate(() => { document.getElementById('pontos').textContent = '2850'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
  }
  const { p, fim } = await abrir(EM_PE, true); await p.tap('#jogar'); await passar(p, .2); await p.setViewportSize({ width: 844, height: 390 }); await p.locator('#continuar').waitFor({ timeout: 8000 }).catch(() => { throw new Error('girar o celular nao pausou'); }); await fim();
  console.log(`ok  ${ID} em telas pequenas e deitado, e girar pausa`);
}
async function tutorial() { // abre sozinho so na primeira vez, com a meta, e nao volta
  const { p, fim } = await abrir({ width: 320, height: 568 }, true, `&direto=1&dia=${hoje}`, { primeiraVez: true }), alvo = lerValor(ID, desafioDe(ID, hoje).meta);
  exigir(await p.isVisible('#tutorial') && (await estado(p)).fase === 'abertura', 'a primeira partida comecou sem o tutorial'); exigir((await p.textContent('#tt-titulo')).endsWith(alvo), 'o tutorial nao mostra a meta: ' + await p.textContent('#tt-titulo'));
  await conferirTela(p, 'tutorial', '#tutorial button, #tutorial a'); await p.screenshot({ path: join(fotos, `${ID}-tutorial.png`) }); await p.tap('#tt-ok'); await passar(p, .1); exigir((await estado(p)).fase === 'jogo', 'o tutorial nao comecou a partida');
  await p.reload(); await pronto(p); exigir(await p.isHidden('#tutorial') && (await estado(p)).fase === 'jogo', 'o tutorial voltou na segunda vez');
  await p.keyboard.press('p'); await p.tap('#como-pausa'); exigir(await p.locator('#tt-passos li').count() === 4 && await p.isVisible('#tt-passos'), 'o tutorial completo nao abriu na pausa'); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa'), 'fechar o tutorial saiu da pausa'); await fim(); console.log(`ok  ${ID}: tutorial`);
}
async function dia() { // um set no iniciante para todos, vencer vale, e o link de outro dia nao
  const inicio = async (d, extra = '') => {
    const o = await abrir(EM_PE, true, `&dia=${d}${extra}`, { antes: () => { localStorage.setItem('pingue-pongue-relampago.nivel', 'HYPER'); localStorage.setItem('pingue-pongue-relampago.modo', 'rali'); } });
    const texto = await o.p.textContent('#texto'), travado = await o.p.isDisabled('#op-nivel'); await o.p.tap('#jogar'); return { ...o, texto, travado };
  };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  for (const o of [a, b, c]) { const e = await estado(o.p); exigir(o.travado && e.nivel === 'CLUB' && e.modo === 'set' && e.velocidade === 1, 'o desafio nao e igual para todos: ' + JSON.stringify(e)); }
  exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); for (const o of [a, c]) { await o.p.evaluate(() => __jogo.robo()); await passar(o.p, .1); }
  const n = (await estado(a.p)).pontos; exigir(n >= meta && (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await guardado(a.p, 'desafio') === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas' && e.corpo.jogo === ID && e.corpo.semente).every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await guardado(c.p, 'desafio')), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  await p.tap('#jogar'); await passar(p, 6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await passar(p, 1); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await passar(p, 1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); await p.evaluate(() => __jogo.robo(20)); const n = (await estado(p)).pontos; exigir(n > 0, 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir((await estado(p)).pontos === 0 && Number(await guardado(p, 'recorde')) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(20); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca'); await passar(p, 1);
  await p.evaluate(() => { __eixos[0] = 1; }); await passar(p, .2); exigir((await estado(p)).mira[0] === 1, 'o analogico nao leva a raquete'); await p.evaluate(() => { __eixos[0] = 0; }); await passar(p, .2); exigir((await estado(p)).mira[0] === 0, 'solto, o analogico nao volta ao meio');
  await apertar(0); exigir((await estado(p)).momento === 'RALLY', 'A nao saca');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  regras();
  const provas = [() => partida('pc', PC, false), () => partida('celular', EM_PE, true), escolhas, telas, tutorial, dia, limite, menu, erro, controle];
  if (process.env.SEM_GPU) for (const f of provas) await f(); else await Promise.all(provas.map(f => f()));
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
