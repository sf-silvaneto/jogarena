// Joga Pedra no Rio em computador e em celular, e confere regras, pedras, telas, toque, teclado, controle, pausa, ranking e limite de tempo. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ARREMESSOS, Partida } from '../../jogos/pedra-no-rio/src/partida.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'pedra-no-rio';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

/** As regras, sem tela: o mesmo dia da o mesmo arremesso, o giro perfeito rende mais e a meta dos proximos dias e alcancavel. */
function regras() {
  const jogar = (semente, forca = .9, angulo = 20) => { const p = new Partida(semente); while (!p.acabou) p.contar(p.lancar('slate', forca, angulo)); return p; };
  for (let s = 1; s <= 30; s++) {
    const a = jogar(s), b = jogar(s);
    exigir(a.feitos.length === ARREMESSOS && a.pontos === b.pontos && a.feitos.join() === b.feitos.join(), 'a mesma semente deu outra partida');
    exigir(a.perfeitos === ARREMESSOS && a.pontos > jogar(s, .3).pontos * 1.5 && a.menor > 0 && a.melhor <= 40, `o giro perfeito nao rende mais na semente ${s}: ${a.feitos}`);
  }
  for (let d = hoje; d < hoje + 30; d++) { const { meta } = desafioDe(ID, d), n = jogar(d).pontos; exigir(n >= meta, `dia ${d}: a meta ${meta} passou do arremesso bom, ${n}`); }
  console.log(`ok  ${ID}: regras da partida e a meta dos proximos dias`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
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
    const v = [...document.querySelectorAll(s)].filter(e => e.checkVisibility()).map(e => ({ n: e.id || e.className || e.tagName, b: e.matches('button, a, b'), r: e.getBoundingClientRect() })).filter(e => e.r.width), l = [];
    for (const e of v) { if (e.r.left < -1 || e.r.right > innerWidth + 1 || e.r.top < -1 || e.r.bottom > innerHeight + 1) l.push(e.n + ' fora da tela'); if (e.b && Math.min(e.r.height, e.r.width) < 43.5) l.push(e.n + ' pequeno demais'); }
    for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) { const a = v[i].r, b = v[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) l.push(`${v[i].n} sobre ${v[j].n}`); }
    return l;
  }, seletor); exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
const PAINEL = '.placar, #resta, #pausar, #pedra, #mais, #menos, .forca, #lancar', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`), timeout: 120000 });
  await passar(p, 3); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  // As pedras raras comecam presas.
  await tocar('#trocar-pedra'); exigir(await p.locator('#grade button').count() === 16 && await p.locator('#grade .presa').count() === 4, 'o seletor nao mostra 12 pedras livres e 4 presas');
  await p.locator('#grade button').nth(4).click(); await tocar('#usar'); exigir((await estado(p)).pedra !== 'slate' && await p.isHidden('#pedras'), 'a pedra nao trocou');
  await tocar('#jogar'); await passar(p, 1.6); let e = await estado(p); exigir(e.fase === 'jogo' && e.momento === 'mirar' && e.angulo === 20 && e.toque === celular, 'a partida comecou errada: ' + JSON.stringify(e));
  await conferirTela(p, nome, PAINEL); await foto('2-mira');
  if (celular) {
    const dedo = await p.context().newCDPSession(p), toque = (type, ponto) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints: ponto ? [ponto] : [] });
    const agua = { x: viewport.width * .7, y: viewport.height * .65 };
    await toque('touchStart', agua); await toque('touchMove', { x: agua.x, y: agua.y - 48 }); await toque('touchEnd'); exigir((await estado(p)).angulo === 26, 'arrastar na agua nao mira: ' + (await estado(p)).angulo);
    await tocar('#menos'); await passar(p, .1); const r = await p.locator('#lancar').boundingBox();
    await toque('touchStart', { x: r.x + r.width / 2, y: r.y + r.height / 2 }); await passar(p, 1.05); exigir((await estado(p)).momento === 'carregar' && (await estado(p)).forca > .8, 'segurar o botao nao carrega'); await toque('touchEnd');
  } else {
    await p.keyboard.press('ArrowUp'); exigir((await estado(p)).angulo === 21, 'a seta nao mira'); await p.keyboard.press('ArrowDown');
    await p.keyboard.down('Space'); await passar(p, 1.05); exigir((await estado(p)).momento === 'carregar' && (await estado(p)).forca > .8, 'segurar o espaco nao carrega'); await p.keyboard.up('Space');
  }
  exigir(['soltar', 'voar'].includes((await estado(p)).momento), 'soltar nao lanca'); await passar(p, 1); await foto('3-voo');
  await passar(p, 14); e = await estado(p); exigir(e.momento === 'depois' && e.feitos.length === 1 && e.pontos > 5 && await p.isVisible('#depois'), 'o arremesso nao terminou: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' resultado', '#depois button, #pausar, #pedra, .placar, #resta'); await foto('4-resultado');
  await tocar('#proximo'); await passar(p, .2); exigir((await estado(p)).momento === 'mirar', 'nao foi para o proximo arremesso');
  // A pausa cancela a forca.
  await p.keyboard.down('Space'); await passar(p, .4); await tocar('#pausar'); await p.keyboard.up('Space'); await passar(p, 1); e = await estado(p); exigir(e.pausado && e.momento === 'mirar' && e.forca === 0 && e.feitos.length === 1, 'a pausa nao cancelou o arremesso: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('5-pausa');
  await tocar('#continuar'); await p.evaluate(() => __jogo.robo()); await passar(p, .1); e = await estado(p); exigir(e.fase === 'fim' && e.feitos.length === ARREMESSOS && e.pontos > 40, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('6-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos) && Number(await p.evaluate(id => localStorage.getItem(id + '.melhor'), ID)) === e.melhor, 'o recorde nao ficou guardado');
  await tocar('#trocar-pedra'); exigir(await p.locator('#grade .presa').count() < 4, 'o arremesso longo nao liberou pedra rara'); await tocar('#pedras-fechar');
  await tocar('#jogar'); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos === 0 && e.feitos.length === 0, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}: arremesso, pedras e fim`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320], [1366, 768]]) {
    const celular = width < 1000, { p, fim } = await abrir({ width, height }, celular, '&meta=40'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 40)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await (celular ? p.tap('#jogar') : p.click('#jogar')); await passar(p, 1.6); await p.evaluate(() => { document.getElementById('pontos').textContent = '188'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`), timeout: 120000 }); await fim();
  }
  const { p, fim } = await abrir(EM_PE, true); await p.tap('#jogar'); await passar(p, .2); await p.setViewportSize({ width: 844, height: 390 }); await p.locator('#continuar').waitFor({ timeout: 8000 }).catch(() => { throw new Error('girar o celular nao pausou'); }); await fim();
  console.log(`ok  ${ID} em telas pequenas e deitado, e girar pausa`);
}
async function tutorial() { // abre sozinho so na primeira vez, com a meta, e nao volta
  const { p, fim } = await abrir({ width: 320, height: 568 }, true, `&direto=1&dia=${hoje}`, { primeiraVez: true }), alvo = lerValor(ID, desafioDe(ID, hoje).meta);
  exigir(await p.isVisible('#tutorial') && (await estado(p)).fase === 'abertura', 'a primeira partida comecou sem o tutorial'); exigir((await p.textContent('#tt-titulo')).endsWith(alvo), 'o tutorial nao mostra a meta: ' + await p.textContent('#tt-titulo'));
  await conferirTela(p, 'tutorial', '#tutorial button, #tutorial a'); await p.screenshot({ path: join(fotos, `${ID}-tutorial.png`), timeout: 120000 }); await p.tap('#tt-ok'); await passar(p, .1); exigir((await estado(p)).fase === 'jogo', 'o tutorial nao comecou a partida');
  await p.reload(); await pronto(p); exigir(await p.isHidden('#tutorial') && (await estado(p)).fase === 'jogo', 'o tutorial voltou na segunda vez');
  await p.keyboard.press('p'); await p.tap('#como-pausa'); exigir(await p.locator('#tt-passos li').count() === 4 && await p.isVisible('#tt-passos'), 'o tutorial completo nao abriu na pausa'); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa'), 'fechar o tutorial saiu da pausa'); await fim(); console.log(`ok  ${ID}: tutorial`);
}
async function dia() { // o mesmo rio para todos, vencer vale, e o link de outro dia nao
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); return { ...o, texto, semente: (await estado(o.p)).semente }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.semente === b.semente && a.semente === hoje && c.semente === hoje - 1, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); for (const o of [a, c]) { await o.p.evaluate(() => __jogo.robo()); await passar(o.p, .1); }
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
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); await p.evaluate(() => __jogo.robo(2)); const n = (await estado(p)).pontos; exigir(n > 0, 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir((await estado(p)).pontos === 0 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(2); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca'); await passar(p, 2);
  const a = (await estado(p)).angulo; await p.evaluate(() => { __eixos[1] = -1; }); await passar(p, .3); await p.evaluate(() => { __eixos[1] = 0; }); exigir((await estado(p)).angulo > a, 'o analogico nao mira');
  await botao(0, true); await passar(p, 1.05); exigir((await estado(p)).momento === 'carregar', 'segurar A nao carrega'); await botao(0, false); await passar(p, .1); exigir(['soltar', 'voar'].includes((await estado(p)).momento), 'soltar o A nao lanca');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __eixos[0] = 1; }); await passar(p, .1); await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  regras();
  const provas = [() => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle];
  if (process.env.SEM_GPU) for (const f of provas) await f(); else await Promise.all(provas.map(f => f()));
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
