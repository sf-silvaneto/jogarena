// Joga uma partida inteira de Voo na Costa, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// Com numeros no fim, roda so essas provas (a lista esta no fim do arquivo). As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { AROS, AVIOES, CEUS, TETO, planoDoDia } from '../../jogos/voo-na-costa/src/partida.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { escolherProvas } from './provas.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'voo-na-costa';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

async function regras() {
  const planos = Array.from({ length: 366 }, (_, i) => planoDoDia(hoje + i)), chaves = planos.map(q => JSON.stringify(q));
  for (const q of planos) exigir(Number.isInteger(q.inicio) && q.inicio >= 0 && q.inicio + AROS <= 60 && q.etapas === 1 && q.aviao !== 'vector' && AVIOES.some(a => a.id === q.aviao) && q.ceu in CEUS, 'plano do dia errado: ' + JSON.stringify(q));
  exigir(chaves.every((c, i) => !i || c !== chaves[i - 1]) && new Set(planos.map(q => q.inicio)).size > 40, 'os dias se repetem');
  // Com o relevo, os predios e as arvores de verdade: o piloto passa por todos os trechos sem bater, e a tela rapida nao muda os pontos.
  const { p, fim } = await abrir(PC, false), voos = await p.evaluate(aroes => {
    const { Partida } = __jogo.classes, m = __jogo.cena, voa = (inicio, aviao, dt) => { const q = new Partida({ inicio, etapas: 1, aviao, ceu: 'clear' }, __jogo.chao, m.scenery.collision, m.forest); q.voo.auto = true; let n = 0; while (!q.acabou && n++ < 60000) q.passo(dt, { bank: 0, pitch: 0, yaw: 0, thrust: 0 }); return { inicio, aviao, acabou: q.acabou, pontos: q.pontos, batidas: q.batidas, perdidos: q.perdidos, tempo: q.tempo }; };
    return Array.from({ length: 49 }, (_, i) => { const a = voa(i, aroes[i % aroes.length], 1 / 60); if (i % 16 === 0) a.outra = voa(i, a.aviao, 1 / 144).pontos; return a; });
  }, AVIOES.map(a => a.id));
  // O servidor segura para conferir acima do teto ou de 60 pontos por segundo: partida honesta nao pode cair ali.
  for (const v of voos) exigir(v.acabou && !v.batidas && !v.perdidos && v.pontos > 1800 && v.pontos <= TETO && v.tempo > v.pontos / 60 && (v.outra ?? v.pontos) === v.pontos, 'trecho ruim: ' + JSON.stringify(v));
  // Bater: volta ao ultimo aro, sem perder pontos, e o relogio continua.
  const b = await p.evaluate(() => { const { Partida } = __jogo.classes, q = new Partida({ inicio: 0, etapas: 1, aviao: 'kestrel', ceu: 'clear' }, __jogo.chao, __jogo.cena.scenery.collision, __jogo.cena.forest), c = { bank: 0, pitch: 0, yaw: 0, thrust: 0 }; q.voo.auto = true; while (q.passou < 2) q.passo(1 / 60, c); q.voo.auto = false; const antes = { pontos: q.agora, tempo: q.tempo }; const l = []; for (let n = 0; n < 3600 && !l.includes('voltou'); n++) l.push(...q.passo(1 / 60, { ...c, pitch: -1 }).map(a => a.tipo)); return { antes, l, pontos: q.agora, tempo: q.tempo, batidas: q.batidas, passou: q.passou, velocidade: q.voo.speed }; });
  exigir(b.l.includes('bateu') && b.l.at(-1) === 'voltou' && b.batidas === 1 && b.pontos >= b.antes.pontos && b.tempo > b.antes.tempo + 1 && b.velocidade > 20, 'a batida nao voltou ao ultimo aro: ' + JSON.stringify(b));
  await fim(); console.log(`ok  ${ID}: regras, os 49 trechos e a batida`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo, null, { timeout: 90000 });
async function abrir(viewport, celular, hash = '', { antes, primeiraVez, manual = true } = {}) {
  const c = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, primeiraVez }); c.setDefaultTimeout(120000); if (antes) await c.addInitScript(antes);
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(`${base}#${manual ? 'manual' : 'livre'}${process.env.SEM_GPU ? '&leve' : ''}${hash}`); await pronto(p);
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
const PAINEL = '.placar, .meio, .painel, #recado, #pausar, #manche, #toque b', TELA = '#tela :is(button, a)', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 3); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#jogar'); await passar(p, .3); let e = await estado(p); exigir(e.fase === 'jogo' && e.toque === celular, 'a partida comecou errada');
  if (celular) { // o lado esquerdo da tela e o manche; os botoes mudam a velocidade
    const dedo = await p.context().newCDPSession(p), r = await p.locator('#area').boundingBox(), x = r.x + r.width / 2, y = r.y + r.height * .6, toque = (type, touchPoints) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints });
    await toque('touchStart', [{ x, y }]); await toque('touchMove', [{ x: x - 60, y }]); await passar(p, .6); e = await estado(p); exigir(e.bank < -.15, `o manche nao vira: ${e.bank}`); await toque('touchEnd', []);
    const b = await p.locator('#mais').boundingBox(), v = e.velocidade; await toque('touchStart', [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }]); await passar(p, 1); exigir((await estado(p)).velocidade > v + 1, 'o botao Rapido nao acelera'); await toque('touchEnd', []); exigir(await p.locator('#mais.aceso').count() === 0, 'o botao ficou preso');
    const g = await p.locator('#giro-dir').boundingBox(), antes = (await estado(p)).yaw; await toque('touchStart', [{ x: g.x + g.width / 2, y: g.y + g.height / 2 }]); await passar(p, 1); await toque('touchEnd', []); const virou = (await estado(p)).yaw - antes; exigir(Math.abs(Math.atan2(Math.sin(virou), Math.cos(virou))) > .02, `a seta curva nao gira o aviao: ${virou}`);
  } else {
    await p.keyboard.down('ArrowLeft'); await passar(p, .6); e = await estado(p); exigir(e.bank < -.15, `a seta nao vira: ${e.bank}`); await p.keyboard.up('ArrowLeft');
    const v = e.velocidade; await p.keyboard.down('Space'); await passar(p, 1); exigir((await estado(p)).velocidade > v + 1, 'Espaco nao acelera'); await p.keyboard.up('Space');
  }
  await passar(p, 2.5); exigir(Math.abs((await estado(p)).bank) < .06, 'o aviao nao se nivela sozinho'); await p.evaluate(() => __jogo.robo(12)); await passar(p, .1); await conferirTela(p, nome, PAINEL); await foto('2-jogo');
  await tocar('#pausar'); const parado = (await estado(p)).tempo; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.tempo === parado, 'o tempo correu na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); const { balanco } = e.opcao; await tocar('#balanco'); exigir((await estado(p)).opcao.balanco !== balanco, 'a opcao da pausa nao muda');
  await tocar('#continuar'); await p.evaluate(() => __jogo.robo(900)); await passar(p, .1); e = await estado(p); exigir(e.fase === 'fim' && e.pontos > 1800 && e.feitas.length === 5, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos === 0 && e.tempo < 1 && e.plano.ceu !== 'clear', 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=1500'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 1500)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, .2); await p.evaluate(() => { document.getElementById('pontos').textContent = '2800'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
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
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, 1.5); return { ...o, texto, cena: JSON.stringify((await estado(o.p)).plano) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=300'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(await a.p.locator('#aviao').count() === 0, 'o desafio deixa trocar de aviao'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); for (const o of [a, c]) { await o.p.evaluate(() => __jogo.robo(260)); await passar(o.p, .1); }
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
async function avioes() { // escolher baixa so aquele, e a escolha fica guardada
  const { p, fim } = await abrir(EM_PE, true), pedidos = []; p.on('request', q => { if (q.url().endsWith('.bin')) pedidos.push(q.url()); });
  for (const a of [...AVIOES.slice(1), AVIOES[0]]) { await p.tap('#aviao button:last-of-type'); await p.locator('#aviao strong', { hasText: a.nome }).waitFor(); await passar(p, .1); exigir((await estado(p)).plano.aviao === a.id, 'o aviao nao trocou: ' + a.nome); }
  exigir(pedidos.length === 4, `baixou ${pedidos.length} avioes, e nao 4`); await p.tap('#aviao button:first-of-type'); await p.locator('#aviao strong', { hasText: 'Jato' }).waitFor(); await p.reload(); await pronto(p); exigir((await estado(p)).plano.aviao === 'vector', 'a escolha do aviao nao ficou guardada'); await fim(); console.log(`ok  ${ID}: os cinco avioes`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(15); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); const a = await estado(p); exigir(a.fase === 'jogo', 'A nao comeca'); await p.evaluate(() => { __eixos[0] = 1; }); await passar(p, .3); await p.evaluate(() => { __eixos[0] = 0; }); exigir((await estado(p)).bank > .05, 'o analogico nao leva');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); await p.evaluate(() => { __eixos[0] = 1; }); await passar(p, .1);
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  const provas = escolherProvas([regras, () => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle, avioes], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else { const fila = [...provas], falhas = []; await Promise.all([0, 1].map(async () => { while (fila.length) await fila.shift()().catch(e => falhas.push(e.message)); })); if (falhas.length) throw new Error(falhas.join('\n  e: ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
