// Joga Cata-Certo em computador e em celular, e confere regras, caçambas, pontos, telas, toque, teclado, controle, pausa,
// ranking, desafio do dia e limite de tempo. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pontuar, sementeDe } from '../../jogos/cata-certo/src/partida.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'cata-certo';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

/** As regras, sem tela: pontos nunca negativos e a mesma sorte para o mesmo dia. */
function regras() {
  exigir(pontuar(-30) === 0 && pontuar(0) === 0 && pontuar(1234.9) === 1234, 'a pontuacao errou');
  exigir(sementeDe(hoje) === sementeDe(hoje) && sementeDe(1) !== sementeDe(2), 'a sorte do dia nao e igual para todos');
  console.log(`ok  ${ID}: regras da pontuacao`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 180000 });
async function abrir(viewport, celular, hash = '', { antes, primeiraVez, manual = true } = {}) {
  const c = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, primeiraVez }); if (antes) await c.addInitScript(antes);
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(`${base}#${manual ? 'manual' : 'livre'}${''}${hash}`); await pronto(p);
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
const PAINEL = '#hudL, #pausar', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };
const guardado = (p, chave) => p.evaluate(c => localStorage.getItem(c), `${ID}.${chave}`);
const motor = p => p.evaluate(() => window.__state());
/** Um robô separa até n itens certos (e responde à aulinha do teclado). */
const separar = (p, n) => p.evaluate(n => {
  let feitos = 0;
  for (let i = 0; i < 6000 && feitos < n && __jogo.estado().fase === 'jogo'; i++) {
    __jogo.avancar(.1);
    const aula = window.__state().keyLesson; if (aula.key) { __jogo.desenhar(); dispatchEvent(new KeyboardEvent('keydown', { key: String(aula.key), bubbles: true })); continue; }
    const e = window.__state(), it = e.items.find(q => q.id === e.focus && q.state === 'belt'); if (it && window.__sort(it.id, it.cat)) feitos++;
  }
  __jogo.avancar(.8); __jogo.desenhar(); return feitos;
}, n);
/** Deixa o turno acabar sem tocar em nada. */
const acabar = p => p.evaluate(() => { for (let i = 0; i < 4000 && __jogo.estado().fase === 'jogo'; i++) __jogo.avancar(.1); __jogo.avancar(2); __jogo.desenhar(); });
/** Espera o item da vez chegar ao alcance. */
const esperarItem = p => p.evaluate(() => { for (let i = 0; i < 200; i++) { __jogo.avancar(.1); __jogo.desenhar(); const e = window.__state(), it = e.items.find(q => q.id === e.pick && q.state === 'belt'); if (it) return it; } return null; });

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 2); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#jogar'); await passar(p, 1); let e = await estado(p); exigir(e.fase === 'jogo' && e.turno === 1 && e.pontos === 0 && e.itens === 0, 'o turno comecou errado: ' + JSON.stringify(e));
  await conferirTela(p, nome, PAINEL); await foto('2-esteira');
  // O primeiro item vai para a caçamba dele com um toque (ou um clique) nela.
  const it = await esperarItem(p); exigir(it, 'nenhum item chegou ao alcance'); const caixa = (await motor(p)).bins.find(b => b.cat === it.cat).screen;
  if (celular) await p.touchscreen.tap(caixa[0], caixa[1] + 20); else await p.mouse.click(caixa[0], caixa[1] + 20);
  await passar(p, 1); e = await estado(p); exigir(e.itens === 1 && e.pontos > 0, 'tocar na cacamba nao separou: ' + JSON.stringify(e));
  if (!celular) { const prox = await esperarItem(p), n = (await motor(p)).bins.findIndex(b => b.cat !== prox.cat) + 1, antes = e.pontos; await p.keyboard.press(String(n)); await passar(p, 1); e = await estado(p); exigir(e.itens === 1 && e.sequencia === 1 && e.pontos <= antes, 'a cacamba errada valeu: ' + JSON.stringify(e)); }
  await tocar('#pausar'); e = await estado(p); await passar(p, 1); const d = await estado(p); exigir(e.pausado && JSON.stringify(d) === JSON.stringify(e), 'a pausa nao parou o turno ' + JSON.stringify([e, d, await motor(p).then(m => [m.paused, m.running])]));
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); await tocar('#continuar');
  exigir(await separar(p, 15) === 15, 'o robo nao separou'); await separar(p, 999); await acabar(p); e = await estado(p); exigir(e.fase === 'fim' && e.pontos > 0, 'o turno nao acabou: ' + JSON.stringify(e));
  await foto('4-fim'); await conferirTela(p, nome + ' fim', '#jogar');
  exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await guardado(p, 'recorde') === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .5); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos === 0 && e.itens === 0, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}: cacambas, pontos e turno`);
}
async function quadro() { // o album e o quadro de turnos do original abrem por cima das telas
  const { p, fim } = await abrir(EM_PE, true); await p.tap('#op-turnos'); await passar(p, .5); exigir(await p.isVisible('#shifts') && await p.locator('#shiftGrid button').count() === 8, 'o quadro de turnos nao abriu'); await p.screenshot({ path: join(fotos, `${ID}-turnos.png`) }); await p.tap('#closeBoard');
  await p.tap('#op-album'); await passar(p, .5); exigir(await p.isVisible('#book'), 'o album nao abriu'); await p.screenshot({ path: join(fotos, `${ID}-album.png`) }); await p.tap('#closeBook'); exigir(await p.isHidden('#book') && await p.isVisible('#jogar'), 'fechar o album nao voltou'); await fim(); console.log(`ok  ${ID}: turnos e album`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320], [1366, 768]]) {
    const celular = width < 1000, { p, fim } = await abrir({ width, height }, celular, '&meta=900'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 900)}`), 'o desafio nao mostra a meta');
    await (celular ? p.tap('#jogar') : p.click('#jogar')); await passar(p, 1); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
  }
  const { p, fim } = await abrir(EM_PE, true); await p.tap('#jogar'); await passar(p, .2); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#pausa'), 'trocar de aba nao pausou'); await fim();
  console.log(`ok  ${ID} em telas pequenas e deitado, e trocar de aba pausa`);
}
async function tutorial() { // abre sozinho so na primeira vez, com a meta, e nao volta
  const { p, fim } = await abrir({ width: 320, height: 568 }, true, `&direto=1&dia=${hoje}`, { primeiraVez: true }), alvo = lerValor(ID, desafioDe(ID, hoje).meta);
  exigir(await p.isVisible('#tutorial') && (await estado(p)).fase === 'abertura', 'a primeira partida comecou sem o tutorial'); exigir((await p.textContent('#tt-titulo')).endsWith(alvo), 'o tutorial nao mostra a meta: ' + await p.textContent('#tt-titulo'));
  await conferirTela(p, 'tutorial', '#tutorial button, #tutorial a'); await p.screenshot({ path: join(fotos, `${ID}-tutorial.png`) }); await p.tap('#tt-ok'); await passar(p, .1); exigir((await estado(p)).fase === 'jogo', 'o tutorial nao comecou a partida');
  await p.reload(); await pronto(p); exigir(await p.isHidden('#tutorial') && (await estado(p)).fase === 'jogo', 'o tutorial voltou na segunda vez');
  await p.keyboard.press('p'); await p.tap('#como-pausa'); exigir(await p.locator('#tt-passos li').count() === 4 && await p.isVisible('#tt-passos'), 'o tutorial completo nao abriu na pausa'); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa'), 'fechar o tutorial saiu da pausa'); await fim(); console.log(`ok  ${ID}: tutorial`);
}
async function dia() { // o primeiro turno e a mesma ordem de itens para todos, vencer vale, e o link de outro dia nao
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`); const texto = await o.p.textContent('#texto'), turnos = await o.p.isVisible('#op-turnos'); await o.p.tap('#jogar'); await passar(o.p, .1); return { ...o, texto, turnos }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  for (const o of [a, b, c]) exigir(!o.turnos && (await estado(o.p)).turno === 1, 'o desafio nao e igual para todos');
  exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  const vistos = async p => { const l = []; for (let i = 0; i < 12; i++) { await separar(p, 1); l.push(...(await motor(p)).items.map(q => `${q.id}:${q.type}`)); } return [...new Set(l)].sort().slice(0, 10).join(); };
  const ordemA = await vistos(a.p), ordemB = await vistos(b.p); exigir(ordemA === ordemB, `os itens do dia nao vem na mesma ordem: ${ordemA} | ${ordemB}`);
  for (const o of [a, c]) { await separar(o.p, 999); await acabar(o.p); }
  const n = (await estado(a.p)).pontos; exigir(n >= meta && (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await guardado(a.p, 'desafio') === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada: ' + n);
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
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); await separar(p, 8); const n = (await estado(p)).pontos; exigir(n > 0, 'separar nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir, true); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); await passar(p, .2); exigir((await estado(p)).pontos === 0 && Number(await guardado(p, 'recorde')) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); await p.waitForTimeout(500); await separar(p, 3); const n = (await estado(p)).pontos;
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(n > 0 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: [0, 0, 0, 0] }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca');
  const it = await esperarItem(p), alvo = (await motor(p)).bins.findIndex(b => b.cat === it.cat); await apertar(15); for (let i = 2; i !== alvo; i += Math.sign(alvo - i)) await apertar(alvo > i ? 15 : 14); await apertar(0); await passar(p, 1);
  exigir((await estado(p)).itens === 1, 'o direcional e o A nao mandam o item: ' + JSON.stringify(await estado(p)));
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  regras();
  const provas = [() => partida('pc', PC, false), () => partida('celular', EM_PE, true), quadro, telas, tutorial, dia, limite, menu, erro, controle];
  if (process.env.SEM_GPU) for (const f of provas) await f(); else for (let i = 0; i < provas.length; i += 4) await Promise.all(provas.slice(i, i + 4).map(f => f()));
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
