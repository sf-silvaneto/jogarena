// Joga Xadrez de Caderno em computador e em celular, e confere regras, problemas, partidas, promoção, telas, toque, teclado, controle,
// pausa, ranking, desafio do dia e limite de tempo. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DURACAO, Partida, PROBLEMA, jogadaDe, problemasDe } from '../../jogos/xadrez-de-caderno/src/partida.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { carregarRascunho } from '../rascunhos.mjs';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'xadrez-de-caderno';
await carregarRascunho(ID);
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

function regras() {
  const lista = problemasDe(hoje);
  exigir(JSON.stringify(lista) === JSON.stringify(problemasDe(hoje)) && lista[0].id !== problemasDe(hoje + 1)[0].id + 'x', 'os problemas do dia mudam');
  exigir(lista.slice(0, 4).every(p => p.level === 1), 'os primeiros problemas nao sao os faceis');
  // Todo problema do banco tem gabarito jogável e resolve.
  for (let i = 0; i < lista.length; i++) {
    const a = new Partida('problemas', hoje); a.indice = i - 1; a.proximo();
    for (let k = 0; k < 8; k++) {
      const certa = a.solucao[a.passo]; const l = a.jogar(certa); exigir(l.tipo === 'jogou' && l.fim !== 'errou', `gabarito recusado no problema ${a.problema.id}`);
      if (l.fim === 'resolvido') break; exigir(a.responder().tipo === 'jogou', `resposta recusada no problema ${a.problema.id}`);
    }
    exigir(a.resolvidos === 1 && a.pontos === PROBLEMA[a.problema.level], `o problema ${a.problema.id} nao terminou`);
  }
  const t = new Partida('problemas', 1); t.tempo(DURACAO - 1); exigir(!t.acabou, 'o tempo acabou antes'); t.tempo(2); exigir(t.acabou && t.resta === 0, 'o tempo nao acaba');
  const x = new Partida('xiangqi', 1, 'amigo'); exigir(x.jogar(jogadaDe('b1c3')).tipo === 'jogou' && x.jogo.turn === 'b' && x.desfazer() && x.jogo.turn === 'r', 'o xadrez chines nao joga ou nao volta');
  console.log(`ok  ${ID}: regras, ${lista.length} problemas com gabarito`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 180000 });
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
const PAINEL = '.placar, #marcador, #enunciado, #pausar, #acoes button', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };
const guardado = (p, chave) => p.evaluate(c => localStorage.getItem(c), `${ID}.${chave}`);
/** Toca (ou clica) numa casa do tabuleiro. */
async function casa(p, c, celular) { const [x, y] = await p.evaluate(c => __jogo.naTela(c), c); if (celular) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); }
async function jogada(p, m, celular) { await casa(p, m.from, celular); await casa(p, m.to, celular); }
/** Um robô resolve n problemas (com as respostas do gabarito no meio). */
const resolver = (p, n) => p.evaluate(n => {
  const meta = __jogo.estado().resolvidos + n;
  for (let i = 0; i < 2000; i++) {
    const e = __jogo.estado(); if (e.fase !== 'jogo' || e.resolvidos >= meta) break;
    if (e.daPessoa && !e.esperando) { const m = __jogo.certa(); __jogo.escolher(m.from); __jogo.escolher(m.to); }
    __jogo.avancar(.25);
  }
  __jogo.desenhar(); return __jogo.estado().resolvidos;
}, n);
/** Uma jogada que não é a do gabarito e não dá mate. */
async function errar(p, celular) {
  await passar(p, 2); const antes = (await estado(p)).erros;
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
    const alvo = await p.evaluate(([x, y]) => { const certa = __jogo.certa(); __jogo.escolher([x, y]); const e = __jogo.estado(); return e.alvos && !(certa.from[0] === x && certa.from[1] === y) ? true : false; }, [x, y]);
    if (!alvo) continue;
    for (let tx = 0; tx < 8; tx++) for (let ty = 0; ty < 8; ty++) {
      await p.evaluate(([a, b]) => { const e = __jogo.estado(); if (!e.escolhida) __jogo.escolher(a); __jogo.escolher(b); }, [[x, y], [tx, ty]]);
      const e = await estado(p); if (e.erros > antes) return true; if (e.lances) return false;
    }
  }
  return false;
}

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 1); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#jogar'); await passar(p, .5); let e = await estado(p); exigir(e.fase === 'jogo' && e.modo === 'problemas' && e.pontos === 0 && e.erros === 0 && e.problema, 'os problemas comecaram errado: ' + JSON.stringify(e));
  await conferirTela(p, nome, PAINEL); await foto('2-problema');
  // O primeiro problema é um mate em uma jogada, feito com toques (ou cliques) no tabuleiro.
  await jogada(p, await p.evaluate(() => __jogo.certa()), celular); await passar(p, 2); e = await estado(p); exigir(e.resolvidos === 1 && e.pontos === PROBLEMA[1] && e.indice === 1, 'o toque nao resolveu: ' + JSON.stringify(e));
  await tocar('#pausar'); e = await estado(p); await passar(p, 2); exigir(e.pausado && JSON.stringify(await estado(p)) === JSON.stringify(e), 'a pausa nao parou a partida');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); await tocar('#continuar');
  exigir(await resolver(p, 6) === 7, 'o robo nao resolveu os problemas (inclusive os de duas jogadas)'); const antes = (await estado(p)).pontos;
  exigir(await errar(p, celular), 'nao consegui errar um problema'); await passar(p, 3); e = await estado(p); exigir(e.erros === 1 && e.pontos === antes && e.indice === 8, 'o erro contou errado: ' + JSON.stringify(e));
  await passar(p, DURACAO); e = await estado(p); exigir(e.fase === 'fim' && e.pontos === antes, 'o tempo nao acabou a partida: ' + JSON.stringify(e));
  await foto('4-fim'); await conferirTela(p, nome + ' fim', '#jogar');
  exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await guardado(p, 'recorde') === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .5); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos === 0 && e.erros === 0 && e.resta > DURACAO - 2, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}: problemas, erro, tempo e pontos`);
}
async function duelo() { // contra o computador, nos dois xadrez, com volta de jogada e dica
  for (const modo of ['chess', 'xiangqi']) {
    const celular = modo === 'xiangqi', { p, fim } = await abrir(celular ? EM_PE : PC, celular), tocar = s => celular ? p.tap(s) : p.click(s);
    await tocar(`[data-modo=${modo}]`); exigir(await p.isVisible('#rivais'), 'os adversarios nao aparecem'); await tocar('[data-rival=normal]'); await tocar('#jogar'); await passar(p, .5);
    await jogada(p, await p.evaluate(() => __jogo.certa()), celular); await passar(p, 2); let e = await estado(p); exigir(e.modo === modo && e.rival === 'normal' && e.lances === 2 && e.daPessoa, `o computador nao respondeu no ${modo}: ` + JSON.stringify(e));
    await tocar('#desfazer'); exigir((await estado(p)).lances === 0, 'voltar jogada nao voltou'); await tocar('#dica'); await passar(p, .3); exigir(/dica/i.test(await p.textContent('#recado')), 'a dica nao apareceu');
    for (let i = 0; i < 3; i++) { await jogada(p, await p.evaluate(() => __jogo.certa()), celular); await passar(p, 2); }
    await conferirTela(p, modo, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-${modo}.png`) });
    await tocar('#pausar'); await tocar('#encerrar'); await passar(p, .1); await tocar('#encerrar'); await passar(p, .3); e = await estado(p); exigir(e.fase === 'fim' && !(await guardado(p, 'recorde')) && await p.isVisible('#escolha'), 'encerrar a partida falhou: ' + JSON.stringify(e)); await fim();
  }
  console.log(`ok  ${ID}: partidas contra o computador, voltar e dica`);
}
async function amigo() { // dois no mesmo aparelho, com o peão virando outra peça e o teclado
  const { p, fim } = await abrir(PC, false); await p.click('[data-modo=chess]'); await p.click('[data-rival=amigo]'); await p.click('#jogar'); await passar(p, .3);
  for (const t of ['h2h4', 'g7g5', 'h4g5', 'g8f6', 'g5f6', 'f8g7', 'f6g7', 'a7a6']) { await jogada(p, jogadaDe(t), false); await passar(p, .6); }
  await jogada(p, jogadaDe('g7h8'), false); exigir(await p.isVisible('#promo'), 'a escolha da peca nao apareceu'); await p.screenshot({ path: join(fotos, `${ID}-promo.png`) });
  await p.click('[data-peca=N]'); await passar(p, .6); exigir((await estado(p)).lances === 9 && await p.isHidden('#promo'), 'a promocao nao foi feita');
  // Teclado: o cursor sai de d2; uma seta leva a e2? Aqui as pretas jogam: sobe até d7 e desce uma casa.
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp']) await p.keyboard.press(k);
  await p.keyboard.press('Enter'); exigir((await estado(p)).escolhida?.join() === '3,6', 'o teclado nao escolheu a peca: ' + JSON.stringify(await estado(p))); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await passar(p, .6); exigir((await estado(p)).lances === 10, 'o teclado nao jogou');
  await p.keyboard.press('z'); exigir((await estado(p)).lances === 9, 'Z nao volta a jogada'); await fim(); console.log(`ok  ${ID}: dois no aparelho, promocao e teclado`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320], [1366, 768]]) {
    const celular = width < 1000, { p, fim } = await abrir({ width, height }, celular, '&meta=900'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 900)}`), 'o desafio nao mostra a meta'); exigir(await p.isHidden('#escolha'), 'o desafio nao pode escolher o modo');
    await (celular ? p.tap('#jogar') : p.click('#jogar')); await passar(p, .5); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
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
async function dia() { // os mesmos problemas para todos, vencer vale, e o link de outro dia nao
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, .1); return { ...o, texto, primeiro: (await estado(o.p)).problema }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.primeiro === b.primeiro && a.primeiro !== c.primeiro, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  for (const o of [a, c]) { await resolver(o.p, 8); await passar(o.p, DURACAO); }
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
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); await resolver(p, 3); const n = (await estado(p)).pontos; exigir(n > 0, 'resolver nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir, true); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); await passar(p, .2); exigir((await estado(p)).pontos === 0 && Number(await guardado(p, 'recorde')) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); await p.waitForTimeout(500); await resolver(p, 2); const n = (await estado(p)).pontos;
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(n > 0 && Number(await guardado(p, 'recorde')) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function maquina() { // fora do teste manual, o computador pensa em outro fio
  const { p, fim } = await abrir(EM_PE, true, '', { manual: false }); await p.tap('[data-modo=chess]'); await p.tap('[data-rival=novice]'); await p.tap('#jogar'); await p.waitForTimeout(500);
  await jogada(p, jogadaDe('e2e4'), true); await p.waitForFunction(() => __jogo.estado().lances === 2, null, { timeout: 60000 }); await fim(); console.log(`ok  ${ID}: computador em outro fio`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: [0, 0, 0, 0] }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); let e = await estado(p); exigir(e.fase === 'jogo', 'A nao comeca');
  const m = await p.evaluate(() => __jogo.certa()), s = e.vez === 'b' ? -1 : 1; let cursor = [3, 1];
  const ir = async ([x, y]) => { const dx = (x - cursor[0]) * s, dy = (y - cursor[1]) * s; for (let i = 0; i < Math.abs(dx); i++) await apertar(dx > 0 ? 15 : 14); for (let i = 0; i < Math.abs(dy); i++) await apertar(dy > 0 ? 12 : 13); cursor = [x, y]; await apertar(0); };
  await ir(m.from); await ir(m.to); await passar(p, 2); exigir((await estado(p)).resolvidos === 1, 'o direcional e o A nao jogam: ' + JSON.stringify(await estado(p)));
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  regras();
  const provas = [() => partida('pc', PC, false), () => partida('celular', EM_PE, true), duelo, amigo, telas, tutorial, dia, limite, menu, erro, maquina, controle];
  if (process.env.SEM_GPU) for (const f of provas) await f(); else for (let i = 0; i < provas.length; i += 4) await Promise.all(provas.slice(i, i + 4).map(f => f()));
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
