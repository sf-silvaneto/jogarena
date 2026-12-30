// Joga partidas inteiras de Basquete no Terraco, em computador e em celular, e confere regras, os tres jeitos de arremessar, vento, pontos, telas,
// teclado, controle, pausa, ranking e limite de tempo. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { Partida, ESTILOS } from '../../jogos/basquete-no-terraco/src/partida.ts';
import { Hoops } from '../../jogos/basquete-no-terraco/src/quadra/regras.js';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'basquete-no-terraco';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

function regras() {
  const jogar = (semente, estilo, dt, arremesso = p => p.piloto()) => {
    const p = new Partida(semente, estilo); let n = 0, espera = 0;
    while (!p.acabou && n++ < 40000) { p.passo(dt); if (p.fase !== 'pronto') espera = 0; else if (!p.acabou && (!p.arremessos || (espera += dt) > .3)) p.arremessar(arremesso(p)); }
    exigir(p.acabou, `a partida ${semente} nao termina`); return p;
  };
  // O arremesso certo entra sempre, em qualquer dia, lugar e vento. Se nao entrasse, haveria lugar impossivel.
  for (const estilo of ESTILOS) for (let d = 0; d < 40; d++) { const p = jogar(hoje + d, estilo, 1 / 60); exigir(p.cestas === p.arremessos && p.noFim >= 4 && p.noVento > p.noFim, `${estilo}, dia +${d}: ${p.cestas} cestas em ${p.arremessos} arremessos certos`); exigir(p.pontos < 110, 'os pontos passam do que cabe: ' + p.pontos); }
  const [a, b] = [jogar(3, 'pulo', 1 / 60), jogar(3, 'pulo', 1 / 144)]; exigir(Math.abs(a.arremessos - b.arremessos) <= 1 && Math.abs(a.pontos - b.pontos) <= 6, `tela mais rapida rende mais: ${a.pontos} e ${b.pontos}`);
  const parado = new Partida(1); for (let i = 0; i < 6000; i++) parado.passo(1 / 60); exigir(parado.resta === 60 && !parado.acabou, 'o relogio andou antes do primeiro arremesso');
  // Os pontos: aro 2, limpa 3, tabela 4; um a mais da terceira seguida em diante e outro no fim.
  exigir([['Rim in', 1, 0], ['Swish', 1, 0], ['Bank', 1, 0], ['Swish', 3, 0], ['Bank', 3, 2]].map(x => Hoops.reward(...x)).join() === '2,3,4,4,6', 'os pontos por cesta mudaram');
  // De tabela da para fazer, e vale 4. Quem erra zera a sequencia e sabe para onde foi.
  let tabela = null; for (let f = 1; f < 3 && !tabela; f += .02) { const p = new Partida(1), v = Hoops.view(p.lugar), r = (v.rim.x - v.ball.x) / (v.ball.y - v.rim.y); p.arremessar(Hoops.flick(p.lugar, .2 * r, .2, .2 / (1.38 * f), p.mao())); while (p.fase === 'voo') p.passo(1 / 240); if (p.tabelas) tabela = p; } exigir(tabela?.pontos === 4, 'nenhum arremesso de tabela entra');
  const p = new Partida(1), avisos = []; for (const erra of [0, 0, 1]) { p.arremessar(erra ? Hoops.launch(p.lugar, 2, p.lugar.center) : p.piloto()); while (p.fase !== 'pronto') avisos.push(...p.passo(1 / 60)); } exigir(p.seguidas === 0 && p.melhorSequencia === 2 && avisos.some(x => x.tipo === 'errou' && x.como === 'direita'), 'errar nao zerou a sequencia: ' + JSON.stringify(avisos.filter(x => x.como)));
  console.log(`ok  ${ID}: regras da partida`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 60; i++) __jogo.avancar(1 / 60); __jogo.desenhar(); }, seg);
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
    const v = [...document.querySelectorAll(s)].filter(e => e.checkVisibility()).map(e => ({ n: e.id || e.className || e.tagName, b: e.matches('button, a'), r: e.getBoundingClientRect() })).filter(e => e.r.width), l = [];
    for (const e of v) { if (e.r.left < -1 || e.r.right > innerWidth + 1 || e.r.top < -1 || e.r.bottom > innerHeight + 1) l.push(e.n + ' fora da tela'); if (e.b && Math.min(e.r.height, e.r.width) < 43.5) l.push(e.n + ' pequeno demais'); }
    for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) { const a = v[i].r, b = v[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) l.push(`${v[i].n} sobre ${v[j].n}`); }
    return l;
  }, seletor); exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
const PAINEL = '.placar, #resta, #vento, #recado, #estilos, #pausar', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

/** A mesma semente em toda partida livre: o teste nao depende da sorte. */
const SEMENTE = () => { crypto.getRandomValues = l => l.fill(5); };
const JEITO = e => `localStorage.setItem('${ID}.estilo', '${e}')`;
/** O gesto de verdade, com a hora de cada ponto: o arremesso depende da velocidade, e nao pode depender da pressa do computador do teste. */
async function gesto(p, celular, pontos, noFim) {
  const c = await p.context().newCDPSession(p), t0 = Date.now() / 1000, n = pontos.length - 1;
  const ir = (i, tipo, [x, y, t]) => celular ? c.send('Input.dispatchTouchEvent', { type: ['touchStart', 'touchMove', 'touchEnd'][i], touchPoints: i === 2 ? [] : [{ x, y }], timestamp: t0 + t }) : c.send('Input.dispatchMouseEvent', { type: ['mousePressed', 'mouseMoved', 'mouseReleased'][i], x, y, button: 'left', buttons: i === 2 ? 0 : 1, clickCount: 1, timestamp: t0 + t });
  await ir(0, '', pontos[0]); for (const q of pontos.slice(1)) await ir(1, '', q); await p.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)))); await noFim?.(); await ir(2, '', pontos[n]); await c.detach();
}
/** Para onde e com que pressa deslizar, daqui, para a bola entrar limpa. */
const certo = p => p.evaluate(() => { const { lugar } = __jogo.partida(), [x, y] = __jogo.origem(); return { x, y, lugar: { ...lugar } }; });
async function deslizar(p, celular) { const { x, y, lugar } = await certo(p), a = p.viewportSize().height, v = Hoops.view(lugar), r = (v.rim.x - v.ball.x) / (v.ball.y - v.rim.y) - lugar.wind * Hoops.T ** 2 / 2 / 1.12, s = .2 / (1.38 * Math.sqrt(lugar.depth / 4)); await gesto(p, celular, [0, .25, .5, .75, 1].map(k => [x + .2 * r * a * k, y - .2 * a * k, s * k])); }

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular, '', { antes: SEMENTE }), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) }), ver = () => estado(p);
  await passar(p, 1.4); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#jogar'); await passar(p, .1); let e = await ver(); exigir(e.fase === 'jogo' && e.toque === celular && e.naBola === 'pronto' && e.estilo === 'deslizar', 'a partida comecou errada: ' + JSON.stringify(e)); await conferirTela(p, nome + ' comeco', PAINEL); await foto('2-comeco');
  // Encostar e soltar, ou deslizar para baixo, nao arremessa: a bola volta para a mao e o relogio nao anda.
  const { x, y } = await certo(p); await gesto(p, celular, [[x, y, 0], [x, y + 4, .1]]); await gesto(p, celular, [[x, y, 0], [x, y + 60, .1]]); await passar(p, 1); e = await ver(); exigir(!e.arremessos && e.resta === 60 && !e.segura, 'um toque sem deslizar arremessou: ' + JSON.stringify(e));
  await deslizar(p, celular); await passar(p, .5); await foto('3-voo'); await passar(p, 1); e = await ver(); exigir(e.arremessos === 1 && e.cestas === 1 && e.pontos === 3, 'deslizar certo nao faz cesta limpa: ' + JSON.stringify(e)); exigir((await p.textContent('#recado')).startsWith('Limpa! +3') && await p.isHidden('#estilos'), 'a cesta nao foi avisada'); await conferirTela(p, nome + ' cesta', PAINEL); await foto('4-cesta');
  await passar(p, 1.2); await deslizar(p, celular); await passar(p, 3); e = await ver(); exigir(e.cestas === 2 && e.seguidas === 2, 'o segundo lugar nao deixa acertar: ' + JSON.stringify(e));
  // Com vento, o aviso diz para que lado.
  await p.evaluate(() => __jogo.robo(24)); await passar(p, 3.2); for (let i = 0; i < 8 && await p.isHidden('#vento'); i++) await passar(p, .5); e = await ver(); exigir(e.naBola === 'pronto' && e.vento !== 0 && /^Vento [←→] \d+ cm/.test(await p.textContent('#vento')) && await p.isVisible('#vento'), 'o vento nao aparece: ' + JSON.stringify(e)); await conferirTela(p, nome + ' vento', PAINEL); await foto('5-vento');
  await tocar('#pausar'); e = await ver(); await passar(p, 2); exigir(e.pausado && JSON.stringify(await ver()) === JSON.stringify(e), 'o jogo andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('6-pausa'); await tocar('#camera'); exigir(!(await ver()).camera, 'a opcao da camera nao muda'); await tocar('#camera');
  await tocar('#continuar'); await p.evaluate(() => __jogo.robo(90, .3)); await passar(p, .1); e = await ver(); exigir(e.fase === 'fim' && e.pontos > 40 && e.feitos.vento && e.feitos.fim, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('7-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .1); e = await ver(); exigir(e.fase === 'jogo' && e.pontos === 0 && !e.arremessos && e.resta === 60, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function jeitos() { // o estilingue com o dedo, o pulo com o mouse, e a troca so antes do primeiro arremesso
  const { p, fim } = await abrir(EM_PE, true, '', { antes: SEMENTE }), a = EM_PE.height; await p.tap('#jogar'); await passar(p, .1); await p.tap('[data-estilo=estilingue]'); exigir((await estado(p)).estilo === 'estilingue' && await p.evaluate(id => localStorage.getItem(id + '.estilo'), ID) === 'estilingue', 'o jeito nao trocou, ou nao ficou guardado');
  const { x, y, lugar } = await certo(p), dx = (lugar.x * .34 + lugar.wind * Hoops.T ** 2 / 2) / 7;
  await gesto(p, true, [[x, y, 0], [x + dx * a / 2, y + 40, .2], [x + dx * a, y + .105 * a, .5]], async () => { await passar(p, .05); exigir(await p.locator('#tracos circle').count() > 8, 'o estilingue nao mostra o caminho da bola'); await p.screenshot({ path: join(fotos, `${ID}-estilingue.png`) }); });
  await passar(p, 1.6); let e = await estado(p); exigir(e.cestas === 1, 'o estilingue certo nao faz cesta: ' + JSON.stringify(e)); await passar(p, 1.4); await p.keyboard.press('3'); exigir((await estado(p)).estilo === 'estilingue', 'o jeito trocou no meio da partida'); await fim();
  const o = await abrir(PC, false, '', { antes: `${JEITO('pulo')}; (${SEMENTE})()` }); await o.p.click('#jogar'); await passar(o.p, .1); await o.p.mouse.move(640, 400); await o.p.mouse.down(); await passar(o.p, .3); exigir((await estado(o.p)).pulo === 'subindo', 'segurar nao pula'); await passar(o.p, .21); exigir((await estado(o.p)).pulo === 'solte' && await o.p.textContent('#aula') === 'Solte!', 'o alto do pulo nao avisa'); await o.p.screenshot({ path: join(fotos, `${ID}-pulo.png`) });
  await o.p.mouse.up(); await passar(o.p, 1.6); e = await estado(o.p); exigir(e.feitos.pulos === 1 && e.pontos === 3, 'o pulo no alto nao faz cesta: ' + JSON.stringify(e)); await o.fim(); console.log(`ok  ${ID}: estilingue e pulo`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=40', { antes: SEMENTE }); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 40)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, .2); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) });
    await p.evaluate(() => __jogo.robo(50)); await passar(p, 3.4); await p.evaluate(() => { document.getElementById('pontos').textContent = '108'; }); await conferirTela(p, `${width}x${height} com vento`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}-vento.png`) }); await fim();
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
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, .5); return { ...o, texto, cena: JSON.stringify(await o.p.evaluate(() => { const l = []; for (let i = 0; i < 4; i++) { __jogo.robo(2.7); l.push(__jogo.partida().lugar.x.toFixed(4)); } return l; })) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); for (const o of [a, c]) { await o.p.evaluate(() => __jogo.robo(90)); await passar(o.p, .1); }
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
  const { p, fim } = await abrir(PC, false, '', { antes: SEMENTE }); await p.click('#jogar'); await p.evaluate(() => __jogo.robo(14)); const n = (await estado(p)).pontos; exigir(n > 0, 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir, true); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir((await estado(p)).pontos === 0 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false, antes: SEMENTE }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(14); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function teclado() {
  const { p, fim } = await abrir(PC, false, '', { antes: SEMENTE }); await p.click('#jogar'); await passar(p, .1);
  // No jeito Deslizar, o teclado pula: segurar sobe, soltar no alto acerta, e soltar cedo erra.
  await p.keyboard.down('Space'); await passar(p, .51); await p.keyboard.up('Space'); await passar(p, 1.6); let e = await estado(p); exigir(e.cestas === 1, 'soltar o Espaco no alto nao faz cesta: ' + JSON.stringify(e)); await passar(p, 1.4);
  await p.keyboard.down('Space'); await passar(p, .1); await p.keyboard.up('Space'); await passar(p, 1.8); e = await estado(p); exigir(e.arremessos === 2 && e.cestas === 1, 'soltar cedo tambem acerta: ' + JSON.stringify(e));
  // Quem aperta com a bola ainda no ar ja pega a bola quando ela volta.
  await passar(p, 1.5); await p.keyboard.down('Space'); await passar(p, .3); await p.keyboard.up('Space'); await passar(p, .4); await p.mouse.move(640, 560); await p.mouse.down(); exigir(!(await estado(p)).segura, 'pegou a bola no ar'); let n0 = 0; while (!(await estado(p)).segura && n0++ < 30) await passar(p, .2); exigir((await estado(p)).segura && await p.evaluate(() => __jogo.partida().fase) === 'pronto', 'o toque adiantado se perdeu'); await p.mouse.up(); await fim();
  const o = await abrir(PC, false, '', { antes: SEMENTE }), x = await (await o.p.click('#jogar'), passar(o.p, .1), certo(o.p)), falta = x.lugar.x * .34 / 7; await o.p.keyboard.press('2'); exigir((await estado(o.p)).estilo === 'estilingue', 'a tecla 2 nao escolhe o Estilingue');
  // As setas levam a mira aos poucos; o Espaco solta.
  await o.p.keyboard.down('ArrowRight'); const puxado = () => o.p.evaluate(() => { const c = document.querySelector('#tracos path').getAttribute('d').match(/-?[\d.]+/g).map(Number); return (c[2] - c[0]) / innerHeight; }); let n = 0; do { await passar(o.p, 1 / 60); } while (await puxado() < falta && n++ < 200); await o.p.keyboard.up('ArrowRight'); await passar(o.p, .05); await o.p.screenshot({ path: join(fotos, `${ID}-teclado.png`) });
  await o.p.keyboard.press('Space'); await passar(o.p, 1.7); e = await estado(o.p); exigir(e.cestas === 1, 'setas e Espaco nao fazem cesta: ' + JSON.stringify(e)); await o.fim(); console.log(`ok  ${ID}: teclado`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { crypto.getRandomValues = l => l.fill(5); window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  const eixo = (i, v) => p.evaluate(([i, v]) => { __eixos[i] = v; }, [i, v]);
  // O A que confirma a tela continua apertado: nao pode arremessar.
  await passar(p, .7); await botao(0, true); await passar(p, .8); let e = await estado(p); exigir(e.fase === 'jogo' && !e.segura, 'A nao comeca, ou ja pega a bola'); await botao(0, false); await passar(p, .1); exigir(!(await estado(p)).arremessos, 'soltar o A da abertura arremessou');
  await botao(0, true); await passar(p, .53); await botao(0, false); await passar(p, 1.7); e = await estado(p); exigir(e.cestas === 1, 'segurar e soltar o A nao faz cesta: ' + JSON.stringify(e));
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); await passar(p, .1);
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim();
  // O Y troca o jeito antes do primeiro arremesso, e o analogico puxa o elastico.
  const o = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; navigator.getGamepads = () => [{ connected: true, buttons: window.__b, axes: window.__eixos }]; } }); await o.p.click('#jogar'); await passar(o.p, .2);
  await o.p.evaluate(() => { __b[3] = { pressed: true, value: 1 }; }); await passar(o.p, .1); await o.p.evaluate(() => { __b[3] = { pressed: false, value: 0 }; __eixos[0] = 1; }); await passar(o.p, .3); await o.p.evaluate(() => { __eixos[0] = 0; }); e = await estado(o.p); exigir(e.estilo === 'estilingue' && e.segura && !e.arremessos, 'Y e o analogico nao armam o estilingue: ' + JSON.stringify(e));
  await o.p.evaluate(() => { __b[0] = { pressed: true, value: 1 }; }); await passar(o.p, .1); exigir((await estado(o.p)).arremessos === 1, 'A nao solta o estilingue'); await o.fim(); console.log(`ok  ${ID}: controle`);
}
try {
  regras();
  const provas = [() => partida('pc', PC, false), () => partida('celular', EM_PE, true), jeitos, telas, tutorial, dia, limite, menu, erro, teclado, controle];
  if (process.env.SEM_GPU) for (const f of provas) await f();
  // Junto, e contando todas as falhas de uma vez.
  else { const ruins = (await Promise.allSettled(provas.map(f => f()))).filter(r => r.status === 'rejected').map(r => r.reason.message); exigir(!ruins.length, ruins.join('\n  ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
