// Joga partidas inteiras de Sinuca do Caramelo, em computador e em celular, e confere regras, mira, forca, efeito, vez do computador, dois jogadores,
// telas, controle, pausa, ranking e limite de tempo. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { Partida, VITORIA } from '../../jogos/sinuca-do-caramelo/src/partida.ts';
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
  const jogar = (semente, dt, { como = 'regular', modo = 'computador', facil = false } = {}) => {
    const p = new Partida(semente, 'regular', modo); let n = 0;
    while (!p.acabou && n++ < 250) { const { tacada } = p.pensar(p.daPessoa ? como : p.nivel); p.tacar(facil && !p.daPessoa ? { ...tacada, p: .01 } : tacada); while (p.passo(dt)); p.julgar(); }
    exigir(p.acabou, `a partida ${semente} nao termina`); return p;
  };
  for (const s of [1, 2]) { const [a, b] = [jogar(s, 1 / 60), jogar(s, 1 / 144)]; exigir(a.pontos === b.pontos && a.mesa.shots === b.mesa.shots, `tela mais rapida da outra partida: ${a.pontos} e ${b.pontos}`); }
  const boa = jogar(5, 1 / 60, { como: 'shark', facil: true }); exigir(boa.vitorias === 1 && boa.encacapadas >= 4 && boa.pontos >= 400 + VITORIA.regular && boa.pontos <= 5000, `quem ganha faz ${boa.pontos} pontos`);
  const dois = jogar(3, 1 / 60, { modo: 'dois' }); exigir(!dois.pontos && !dois.vitorias && !dois.encacapadas, 'a partida a dois contou pontos');
  // A branca na cacapa: falta, menos 50 pontos e a bola na mao do outro. A 8 antes da hora: derrota.
  const p = new Partida(9), so = (...l) => { for (const b of p.mesa.balls) { b.on = l.some(([n]) => n === b.n); const q = l.find(([n]) => n === b.n); if (q) { b.x = q[1]; b.y = q[2]; } } p.mesa.inHand = null; p.mesa.broken = true; p.mesa.groups = ['solids', 'stripes']; p.mesa.turn = 0; p.mesa.phase = 'aim'; p.pontos = 200; };
  const [x, y] = [p.mesa.balls[8].x, p.mesa.balls[0].y], bater = t => { p.tacar(t); while (p.passo(1 / 60)); return p.julgar(); };
  so([0, x, y - 60], [1, x - 300, y], [9, x - 400, y], [8, x - 500, y]); let r = bater({ a: -Math.PI / 4, p: .03, sx: 0, sy: 0 }); exigir(r.foul === 'miss' && p.pontos === 150 && p.mesa.turn === 1 && p.mesa.inHand, 'nao acertar nada nao foi falta: ' + JSON.stringify(r));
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
    const v = [...document.querySelectorAll(s)].filter(e => e.checkVisibility()).map(e => ({ n: e.id || e.className || e.tagName, b: e.matches('button, a, #forca, #fina'), r: e.getBoundingClientRect() })).filter(e => e.r.width), l = [];
    for (const e of v) { if (e.r.left < -1 || e.r.right > innerWidth + 1 || e.r.top < -1 || e.r.bottom > innerHeight + 1) l.push(e.n + ' fora da tela'); if (e.b && Math.min(e.r.height, e.r.width) < 43.5) l.push(e.n + ' pequeno demais'); }
    for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) { const a = v[i].r, b = v[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) l.push(`${v[i].n} sobre ${v[j].n}`); }
    return l;
  }, seletor); exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
const PAINEL = '.placar, #recado, #pausar, #forca, #fina, #efeito', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

/** A mesma semente em toda partida livre: o teste nao depende da sorte. */
const SEMENTE = () => { crypto.getRandomValues = l => l.fill(5); };
const ate = async (p, f, msg) => { for (let i = 0; i < 60; i++) { if (f(await estado(p))) return; await passar(p, 1); } throw new Error(msg + ': ' + JSON.stringify(await estado(p))); };
/** O dedo de verdade: aperta, arrasta e solta. */
async function arrastar(p, de, para, noFim) {
  const dedo = await p.context().newCDPSession(p), ir = (type, l) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y]) => ({ x, y })) });
  await ir('touchStart', [de]); for (const k of [.3, .6, 1]) await ir('touchMove', [[de[0] + (para[0] - de[0]) * k, de[1] + (para[1] - de[1]) * k]]); await p.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)))); const r = await noFim?.(); await ir('touchEnd', []); return r;
}
const meio = async (p, s) => { const r = await p.locator(s).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular, '', { antes: SEMENTE }), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) }), ver = () => estado(p), onde = n => p.evaluate(n => __jogo.naTela(n), n);
  await passar(p, 3); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('[data-nivel=shark]'); await tocar('[data-nivel=barfly]'); await tocar('#jogar'); await passar(p, .6); let e = await ver(); exigir(e.fase === 'jogo' && e.toque === celular && e.pode && e.naMao && e.adversario === 'barfly', 'a partida comecou errada: ' + JSON.stringify(e));
  // A branca esta na mao na saida: arrastar muda o lugar dela, e nao bate.
  const b0 = await onde(0), novo = [b0[0] + 30, b0[1] + 30]; if (celular) await arrastar(p, b0, novo); else { await p.mouse.move(...b0); await p.mouse.down(); await p.mouse.move(...novo, { steps: 3 }); await p.mouse.up(); }
  e = await ver(); const b1 = await onde(0); exigir(Math.hypot(b1[0] - b0[0], b1[1] - b0[1]) > 20 && !e.tacadas && !e.rolando, `a branca nao foi para onde se levou: ${b0} -> ${b1}`);
  // Mira no triangulo, puxa e solta. Quem so encosta e solta sem puxar nao bate.
  const alvo = await onde(1), antes = e.mira; let forca;
  if (celular) {
    await p.touchscreen.tap(...alvo.map((v, i) => i ? v : v + 25)); exigir((await ver()).mira !== antes, 'o dedo nao mira'); await p.touchscreen.tap(...alvo);
    const roda = await meio(p, '#fina'), m = (await ver()).mira; await arrastar(p, roda, [roda[0], roda[1] + 20]); const fino = Math.abs((await ver()).mira - m); exigir(fino > .002 && fino < .1, 'a roda nao da mira fina: ' + fino);
    const barra = await p.locator('#forca').boundingBox(), x = barra.x + barra.width / 2; await p.touchscreen.tap(x, barra.y + 30); exigir(!(await ver()).rolando, 'um toque na barra bateu');
    await p.tap('#efeito'); const bola = await meio(p, '#efeito-bola'); await p.touchscreen.tap(bola[0], bola[1] + 50); exigir((await ver()).efeito[1] < -.2, 'o efeito nao muda'); await conferirTela(p, nome + ' efeito', '#efeito-tela button, #efeito-bola'); await foto('2-efeito'); await p.tap('#efeito-meio'); exigir((await ver()).efeito.every(v => !v), 'o efeito nao volta ao meio'); await p.tap('#efeito-ok');
    await p.touchscreen.tap(...alvo); forca = await arrastar(p, [x, barra.y + 30], [x, barra.y + barra.height], async () => (await ver()).forca);
  } else {
    await p.mouse.move(alvo[0], alvo[1] - 60); exigir((await ver()).mira !== antes, 'o mouse nao mira'); await p.mouse.move(...alvo); await p.mouse.down(); await p.mouse.up(); await passar(p, .3); exigir(!(await ver()).rolando, 'um clique sem puxar bateu');
    await p.mouse.down(); await p.mouse.move(alvo[0] - 260, alvo[1], { steps: 5 }); ({ forca } = await ver()); await foto('2-puxando'); await p.mouse.up();
  }
  exigir(forca > .9, 'a forca nao chega ao fim: ' + forca); await passar(p, .4); e = await ver(); exigir(e.rolando && !e.pode, 'a tacada nao saiu: ' + JSON.stringify(e)); await foto('2-saida');
  // O computador joga sozinho na vez dele e devolve a vez.
  let jogou = false; await ate(p, x => { if (x.vez === 1) jogou = true; return jogou && x.pode; }, 'a vez nao voltou para a pessoa').catch(async erro => { if (jogou) throw erro; }); if (!jogou) { await p.evaluate(() => __jogo.robo(1, 'barfly')); await ate(p, x => { if (x.vez === 1) jogou = true; return jogou && x.pode; }, 'o computador nao jogou'); }
  await p.evaluate(() => __jogo.robo(4)); await ate(p, x => x.pode, 'a vez nao chegou'); await conferirTela(p, nome, PAINEL); await foto('3-jogo');
  await tocar('#pausar'); e = await ver(); await passar(p, 2); exigir(e.pausado && JSON.stringify(await ver()) === JSON.stringify(e), 'a mesa andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('4-pausa'); await tocar('#guia'); await tocar('#azul'); e = await ver(); exigir(!e.guia && e.pano === 'azul', 'as opcoes da pausa nao mudam'); await tocar('#guia');
  await tocar('#continuar'); await p.evaluate(() => __jogo.robo(300, 'shark', true)); await passar(p, .1); e = await ver(); exigir(e.fase === 'fim' && e.pontos > 300, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('5-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .1); e = await ver(); exigir(e.fase === 'jogo' && e.pontos === 0 && !e.tacadas, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function aDois() { // dois na mesma mesa: a vez troca de verdade, e nada vale ponto
  const { p, fim } = await abrir(EM_PE, true, '', { antes: SEMENTE }); await p.tap('[data-nivel=dois]'); await p.tap('#jogar'); await passar(p, .6); await conferirTela(p, 'a dois', PAINEL);
  exigir(await p.textContent('#n0') === 'Jogador 1' && await p.isHidden('.numero') && (await estado(p)).modo === 'dois', 'a partida a dois nao mostra os dois jogadores');
  await p.evaluate(() => __jogo.robo(1)); let e = await estado(p); for (let i = 0; i < 12 && e.vez === 0; i++) { await p.evaluate(() => __jogo.robo(1, 'barfly')); e = await estado(p); } await passar(p, 3); e = await estado(p); exigir(e.vez === 1 && e.pode, 'o Jogador 2 nao pode jogar: ' + JSON.stringify(e));
  await p.screenshot({ path: join(fotos, `${ID}-dois.png`) }); await p.evaluate(() => __jogo.robo(400)); exigir(/^Jogador [12] ganhou!$/.test(await p.textContent('#titulo')) && await p.isHidden('#desafiar') && !(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID)), 'a partida a dois virou recorde'); await fim(); console.log(`ok  ${ID}: dois jogadores`);
}
async function aParte() { // no relogio de verdade, o computador pensa fora da tela
  const { p, fim } = await abrir(PC, false, '', { manual: false }); await p.waitForFunction(() => __jogo.estado().tacadas > 0, null, { timeout: 60000 }).catch(() => { throw new Error('a mesa da abertura nao joga sozinha'); });
  exigir((await estado(p)).pensaAParte, 'o computador pensa na mesma linha da tela, e ela trava'); await fim(); console.log(`ok  ${ID}: o computador pensa a parte`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=40'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 40)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, .2); await p.evaluate(() => { document.getElementById('pontos').textContent = '1850'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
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
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, .5); return { ...o, texto, cena: JSON.stringify(await o.p.evaluate(() => [8, 1, 2, 3, 4, 9, 10].map(n => __jogo.estado().bolas[n].join()))) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); exigir((await estado(a.p)).adversario === 'regular' && await a.p.isHidden('#escolha'), 'no desafio o adversario pode mudar'); for (const o of [a, c]) { await o.p.evaluate(() => __jogo.robo(300, 'shark', true)); await passar(o.p, .1); }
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
  const { p, fim } = await abrir(PC, false, '', { antes: SEMENTE }); await p.click('#jogar'); await p.evaluate(() => __jogo.robo(14, 'shark', true)); const n = (await estado(p)).pontos; exigir(n > 0, 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir, true); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir((await estado(p)).pontos === 0 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false, antes: SEMENTE }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(14, 'shark', true); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function teclado() {
  const { p, fim } = await abrir(PC, false, '', { antes: SEMENTE }); await p.keyboard.down('Space'); await p.keyboard.up('Space'); await p.click('#jogar').catch(() => {}); await passar(p, .6); const { mira, bolas } = await estado(p), segurar = async (t, s) => { await p.keyboard.down(t); await passar(p, s); const e = await estado(p); await p.keyboard.up(t); return e; };
  const curto = Math.abs((await segurar('ArrowRight', .1)).mira - mira), m = (await estado(p)).mira, longo = Math.abs((await segurar('ArrowRight', 1)).mira - m); exigir(curto > .001 && curto < .02 && longo > .2, `a seta nao ajusta fino e depois rapido: ${curto} e ${longo}`);
  await segurar('KeyS', .4); await passar(p, .1); exigir((await estado(p)).bolas[0].join() !== bolas[0].join(), 'S nao leva a branca na mao');
  const { forca } = await segurar('Space', 1.6); exigir(forca === 1, 'o espaco nao chega a forca toda: ' + forca); await passar(p, .4); exigir((await estado(p)).rolando, 'soltar o espaco nao bate'); await fim(); console.log(`ok  ${ID}: teclado`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  const eixo = (i, v) => p.evaluate(([i, v]) => { __eixos[i] = v; }, [i, v]);
  // O A que confirma a tela continua apertado: nao pode puxar o taco.
  await passar(p, .7); await botao(0, true); await passar(p, .8); let e = await estado(p); exigir(e.fase === 'jogo' && !e.forca, 'A nao comeca, ou ja puxa o taco'); await botao(0, false); await passar(p, .1); exigir(!(await estado(p)).rolando, 'soltar o A da abertura bateu');
  const { mira, bolas } = await estado(p); await eixo(0, 1); await passar(p, .3); await eixo(0, 0); exigir((await estado(p)).mira > mira + .05, 'o analogico nao mira');
  await eixo(3, 1); await passar(p, .3); await eixo(3, 0); await passar(p, .1); exigir((await estado(p)).bolas[0].join() !== bolas[0].join(), 'o analogico direito nao leva a branca');
  await botao(7, true); await passar(p, 1); e = await estado(p); exigir(e.forca > .4 && e.forca < .9, 'RT nao da forca aos poucos: ' + e.forca); await botao(7, false); await passar(p, .4); e = await estado(p); exigir(e.rolando, 'soltar o RT nao bate: ' + JSON.stringify(e));
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); await passar(p, .1);
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  regras();
  const provas = [() => partida('pc', PC, false), () => partida('celular', EM_PE, true), aDois, aParte, telas, tutorial, dia, limite, menu, erro, teclado, controle];
  if (process.env.SEM_GPU) for (const f of provas) await f();
  // Junto, e contando todas as falhas de uma vez.
  else { const ruins = (await Promise.allSettled(provas.map(f => f()))).filter(r => r.status === 'rejected').map(r => r.reason.message); exigir(!ruins.length, ruins.join('\n  ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
