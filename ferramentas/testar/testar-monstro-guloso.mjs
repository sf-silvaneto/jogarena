// Joga uma partida inteira de Monstro Guloso, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// Com numeros no fim, roda so essas provas (a lista esta no fim do arquivo). As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { Run } from '../../jogos/monstro-guloso/src/ilha/island.js';
import { REGRAS } from '../../jogos/cadastro.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { escolherProvas } from './provas.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'monstro-guloso', MAPA = 0, HEROI = 0, DURACAO = 45;
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();
/** A mesma semente que o jogo tira de cada dia do desafio (src/jogo.ts). */
const semente = dia => Math.imul(dia, 2654435761) >>> 2;

/** A partida inteira, sem imagem, com um piloto que vai ao alvo mais perto e desvia quando prende numa loja. O mesmo caminho do piloto do jogo. */
function comer(seed, dt = 1 / 60) { const r = new Run(seed, MAPA, HEROI); let n = 0, mx = 0, mz = 0, alvo = null, px = 0, pz = 0, parado = 0, trava = 0, tent = 0;
  for (; n < DURACAO / dt && !r.expired && !r.finish; n++) {
    alvo = r.boss; let d = Infinity; if (!alvo) for (const it of r.items) { if (it.state || it.hidden || it.pad || it.tier > r.level) continue; const dd = (it.x - r.x) ** 2 + (it.z - r.z) ** 2; if (dd < d) { d = dd; alvo = it; } }
    let ex = 0, ez = 0; if (alvo) { const dx = alvo.x - r.x, dz = alvo.z - r.z, m = Math.hypot(dx, dz) || 1; ex = dx / m; ez = dz / m; }
    if (trava > 0) { trava--; mx = tent === 0 ? -ez : tent === 1 ? ez : -ex; mz = tent === 0 ? ex : tent === 1 ? -ex : -ez; } else { mx = ex; mz = ez; }
    if (Math.hypot(r.x - px, r.z - pz) < .03 && alvo) parado++; else parado = Math.max(0, parado - 1); px = r.x; pz = r.z;
    if (parado > 12 && trava === 0) { parado = 0; tent = (tent + 1) % 3; trava = 18; }
    if (r.cool <= 0 && alvo && trava === 0 && n % Math.round(1 / dt) === 0) r.dash();
    r.step(dt, mx, mz); r.events.length = 0;
    for (const it of r.items) if (it.state === 1) { it.age += dt; if (it.age > 2) { it.state = 2; it.hidden = true; } }
  }
  return { pontos: r.xp, segundos: r.t, acabou: r.expired || !!r.finish, pegou: !!r.finish, inteiro: [r.xp, r.x, r.z, r.t].every(Number.isFinite) };
}
async function regras() {
  const { metas, teto } = REGRAS[ID], dias = Array.from({ length: 36 }, (_, k) => hoje + k);
  exigir(new Set(dias.map(d => desafioDe(ID, d).meta)).size === metas.length, 'em 36 dias nao aparecem todas as metas');
  let vence = 0; const doze = dias.slice(0, 12);
  for (const d of doze) { const { meta } = desafioDe(ID, d), a = comer(semente(d)), onde = `dia ${d} (semente ${semente(d)}, meta ${meta})`;
    exigir(a.acabou && a.inteiro, `${onde}: o piloto nao termina a partida: ${JSON.stringify(a)}`);
    exigir(a.pontos <= teto && a.pontos <= 1000 + a.segundos * 300, `${onde}: passa do limite do servidor: ${JSON.stringify(a)}`);
    vence += a.pontos >= meta;
  }
  exigir(vence >= 9, `o piloto so vence ${vence} de 12 dias`);
  const a = comer(semente(hoje)), b = comer(semente(hoje)); exigir(a.pontos === b.pontos && a.segundos === b.segundos && a.pegou === b.pegou, `a mesma semente deu duas partidas: ${a.pontos} e ${b.pontos}`);
  const parado = new Run(1, MAPA, HEROI); for (let i = 0; i < DURACAO * 60; i++) parado.step(1 / 60, 0, 0);
  exigir(!parado.xp && !parado.t && !parado.expired && !parado.started, 'parado tambem pontua ou o relogio anda');
  const x = comer(semente(hoje), 1 / 144), y = comer(semente(hoje)); exigir(x.pegou === y.pegou && Math.abs(x.pontos - y.pontos) <= y.pontos * .15, `a tela mais rapida muda a partida: ${x.pontos} e ${y.pontos}`);
  console.log(`ok  ${ID}: regras e meta do dia`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
// Sem placa de video, cada carga e mais lenta: 4 minutos bastam e sobram.
const pronto = p => p.waitForFunction(() => window.__jogo, null, { timeout: process.env.SEM_GPU ? 240000 : 120000 });
/** O piloto joga ate o fim, e o resultado abre. */
const ate = async p => { await p.evaluate(() => __jogo.robo(400)); await passar(p, .5); };
/** `cena` falso: tudo anda, mas nada e desenhado. Sem placa de video, como no GitHub, e sempre assim: um quadro levaria dez segundos. */
async function abrir(viewport, celular, hash = '', { antes, primeiraVez, manual = true, cena = true } = {}) {
  const c = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, primeiraVez }); c.setDefaultTimeout(120000); if (antes) await c.addInitScript(antes);
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(`${base}#${manual ? 'manual' : 'livre'}=1${cena && !process.env.SEM_GPU ? '' : '&sem-cena=1'}${hash}`); await pronto(p);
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
const PAINEL = '.placar, #resta, #progresso, #sequencia, #recado, #pausar, #impulso', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

async function partida(nome, viewport, celular) {
  // Sempre a mesma cidade: em 1 de cada 250 sorteadas, o piloto prende num canto e a partida acaba com poucos pontos.
  const { p, fim } = await abrir(viewport, celular, '', { antes: () => { crypto.getRandomValues = l => l.fill(7); } }), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 1); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 });
  await passar(p, 1); let e = await estado(p); exigir(e.fase === 'jogo' && e.resta === DURACAO && !e.pontos && !e.mordidas, 'a partida comecou errada: ' + JSON.stringify(e));
  if (celular) { // tocar leva o monstro, arrastar guia e o botao do raio da o impulso
    const [w, h] = [viewport.width, viewport.height]; await p.touchscreen.tap(w * .5, h * .62); await passar(p, .1); exigir((await estado(p)).dest, 'tocar no chao nao marcou o destino');
    await passar(p, 1.2); e = await estado(p); exigir(Math.hypot(e.x, e.z) > .5, `tocar no chao nao levou o monstro: ${e.x.toFixed(1)}, ${e.z.toFixed(1)}`);
    const dedo = await p.context().newCDPSession(p), y = h * .62, x0 = w * .3, antes = await estado(p);
    await dedo.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y, id: 1 }] });
    for (const d of [10, 24, 40]) await dedo.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + d, y, id: 1 }] });
    exigir(await p.evaluate(() => !document.getElementById('cabo').hidden), 'arrastar nao mostra o cabo'); await passar(p, .5); await foto('2-arrasto');
    await dedo.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); e = await estado(p);
    exigir(e.x > antes.x + .2, `arrastar para a direita nao levou o monstro para a direita: ${antes.x.toFixed(1)} para ${e.x.toFixed(1)}`);
    await p.tap('#impulso'); await passar(p, .1); e = await estado(p); exigir(e.impulsos === 1 && e.cool > 0, 'o botao do raio nao deu o impulso: ' + JSON.stringify(e));
  } else {
    for (const [k, eixo] of [['ArrowRight', 'x'], ['KeyD', 'x'], ['ArrowLeft', 'x'], ['KeyA', 'x'], ['ArrowUp', 'z'], ['KeyW', 'z'], ['ArrowDown', 'z'], ['KeyS', 'z']]) {
      const antes = await estado(p); await p.keyboard.down(k); await passar(p, .6); await p.keyboard.up(k); await passar(p, .1); e = await estado(p);
      const d = e[eixo] - antes[eixo], sinal = /Right|KeyD$|Down|KeyS$/.test(k) ? 1 : -1; exigir(Math.abs(d) > .8 && Math.sign(d) === sinal, `${k} nao anda para o lado certo (${eixo} ${antes[eixo].toFixed(1)} -> ${e[eixo].toFixed(1)})`);
    }
    await p.keyboard.down('ArrowRight'); await p.keyboard.press('Space'); await passar(p, .1); await p.keyboard.up('ArrowRight'); e = await estado(p);
    exigir(e.impulsos === 1 && e.cool > 0, 'a barra de espaco nao deu o impulso: ' + JSON.stringify(e));
    e = await estado(p); exigir(e.mordidas > 0, 'o monstro nao comeu nada andando'); await foto('2-jogo');
  }
  await tocar('#pausar'); const parado = await estado(p); await passar(p, 1); e = await estado(p); exigir(e.pausado && e.resta === parado.resta && e.x === parado.x, 'o jogo andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); if (!celular) { const antes = e.musica; await tocar('#musica'); exigir((await estado(p)).musica !== antes && await p.getAttribute('#musica', 'aria-pressed') === String(!antes), 'a opcao da musica nao troca'); await tocar('#musica'); }
  await foto('3-pausa'); await tocar('#continuar'); await passar(p, .1); exigir(!(await estado(p)).pausado, 'continuar nao voltou ao jogo');
  await ate(p); e = await estado(p); exigir(e.fase === 'fim' && e.pontos >= 1600 && e.fim > 0, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await passar(p, .2); e = await estado(p); exigir(e.fase === 'jogo' && !e.pontos && e.resta === DURACAO, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=1100'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 1100)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await p.evaluate(() => __jogo.robo(9)); await passar(p, .2);
    await p.evaluate(() => { document.getElementById('pontos').textContent = '7890'; document.getElementById('recado').textContent = 'Missão cumprida! Coma 60 coisas na mesma partida'; document.getElementById('recado').className = 'vivo'; document.getElementById('sequencia').hidden = false; document.getElementById('multi').textContent = '5× sequência'; });
    await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
  }
  const { p, fim } = await abrir(EM_PE, true); await p.tap('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await passar(p, .2); await p.setViewportSize({ width: 844, height: 390 }); await p.locator('#continuar').waitFor({ timeout: 8000 }).catch(() => { throw new Error('girar o celular nao pausou'); }); await fim();
  console.log(`ok  ${ID} em telas pequenas, e girar pausa`);
}
async function tutorial() { // abre sozinho so na primeira vez, com a meta, e nao volta
  const { p, fim } = await abrir({ width: 320, height: 568 }, true, `&direto=1&dia=${hoje}`, { primeiraVez: true }), alvo = lerValor(ID, desafioDe(ID, hoje).meta);
  exigir(await p.isVisible('#tutorial') && (await estado(p)).fase === 'abertura', 'a primeira partida comecou sem o tutorial'); exigir((await p.textContent('#tt-titulo')).endsWith(alvo), 'o tutorial nao mostra a meta: ' + await p.textContent('#tt-titulo'));
  await conferirTela(p, 'tutorial', '#tutorial button, #tutorial a'); await p.screenshot({ path: join(fotos, `${ID}-tutorial.png`) }); await p.tap('#tt-ok'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); exigir((await estado(p)).fase === 'jogo', 'o tutorial nao comecou a partida');
  await p.reload(); await pronto(p); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); exigir(await p.isHidden('#tutorial') && (await estado(p)).fase === 'jogo', 'o tutorial voltou na segunda vez');
  await p.keyboard.press('p'); await p.tap('#como-pausa'); exigir(await p.locator('#tt-passos li').count() === 4 && await p.isVisible('#tt-passos'), 'o tutorial completo nao abriu na pausa'); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa'), 'fechar o tutorial saiu da pausa'); await fim(); console.log(`ok  ${ID}: tutorial`);
}
async function dia() { // a mesma partida para todos, vencer vale, e o link de outro dia nao
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`, { cena: false }), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await o.p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await o.p.evaluate(() => __jogo.robo(6)); const e = await o.p.evaluate(() => __jogo.estado()); return { ...o, texto, cena: `${e.pontos}|${e.x.toFixed(2)}|${e.z.toFixed(2)}|${e.mordidas}` }; };
  // Sem placa de video, tres cargas ao mesmo tempo repartem o processador e cada uma passa do tempo: vao em fila.
  const [a, b, c] = process.env.SEM_GPU ? [await inicio(hoje), await inicio(hoje, '&meta=1100'), await inicio(hoje - 1)] : await Promise.all([inicio(hoje), inicio(hoje, '&meta=1100'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); for (const o of [a, c]) { await ate(o.p); }
  const e = await estado(a.p), n = e.pontos; exigir(n >= meta, `o piloto nao venceu o desafio: ${JSON.stringify(e)}`); exigir((await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { cena: false, antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  const correr = seg => p.evaluate(s => { for (let i = 0; i < s * 30; i++) { __jogo.robo(1 / 30); __jogo.avancar(1 / 1000, 1 / 30); } }, seg); // o piloto joga, e o relogio do dia anda junto
  await p.tap('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await correr(6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await correr(1); exigir((await estado(p)).fase === 'jogo' && !(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await correr(1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false, '', { cena: false }); await p.click('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await p.evaluate(() => __jogo.robo(8)); const n = (await estado(p)).pontos; exigir(n > 0 && (await estado(p)).fase === 'jogo', 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo' && !__jogo.estado().pontos, null, { timeout: 60000 }); exigir(!(await estado(p)).pontos && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); const n = await p.evaluate(() => { __jogo.robo(30); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { cena: false, antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }).catch(() => { throw new Error('A nao comeca'); });
  { const { x } = await estado(p); await botao(15, true); await passar(p, .8); await botao(15, false); exigir((await estado(p)).x > x + .5, 'o direcional do controle nao anda'); }
  const eixo = n => p.evaluate(n => { __eixos[0] = n; }, n), para = async n => { const { x } = await estado(p); await eixo(n); await passar(p, .8); await eixo(0); return (await estado(p)).x - x; };
  const a = await para(-1), b = await para(1); exigir(Math.abs(b - a) > .5, `o analogico nao anda: ${a} e ${b}`);
  await apertar(0); exigir((await estado(p)).impulsos === 1, 'A nao da o impulso');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __pad = false; }); await passar(p, 1.2); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  const provas = escolherProvas([regras, () => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else { const fila = [...provas], falhas = []; await Promise.all([0, 1, 2].map(async () => { while (fila.length) await fila.shift()().catch(e => falhas.push(e.message)); })); if (falhas.length) throw new Error(falhas.join('\n  e: ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
