// Joga uma partida inteira de Saltos no Canion, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// Com numeros no fim, roda so essas provas (a lista esta no fim do arquivo). As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { MANOBRAS, Partida, pilotar, planoDoDia, ROUPAS } from '../../jogos/saltos-no-canion/src/partida.ts';
import { REGRAS } from '../../jogos/cadastro.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { escolherProvas } from './provas.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'saltos-no-canion';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

const NADA = { steer: 0, pedal: 0, front: 0, rear: 0, pump: false, shift: 0, roll: 0, grab: '' };
/** A descida inteira, sem imagem: o piloto (habil 1.2 faz de tudo, 1 so a manobra da vez, .7 esta comecando) ou alguem apertando sempre a mesma coisa. */
const correr = (plano, quem, dt = 1 / 60, teto = 300) => { const q = new Partida(plano); let n = 0; for (; n < teto / dt && !q.acabou; n++) q.passo(dt, typeof quem === 'number' ? pilotar(q, quem) : { ...NADA, ...quem }); return { pontos: q.pontos, segundos: q.tempo, acabou: q.acabou, quedas: q.quedas, largou: q.largou, daVez: q.daVez, inteiro: [q.b.s, q.b.x, q.b.speed].every(Number.isFinite) }; };
async function regras() {
  const { metas, teto } = REGRAS[ID], planos = Array.from({ length: 24 }, (_, k) => planoDoDia(hoje + k)), quantos = k => new Set(planos.map(p => p[k])).size;
  exigir(quantos('trilha') === 3 && quantos('roupa') === ROUPAS.length && quantos('manobra') === MANOBRAS.length, 'em 24 dias nao aparecem todas as trilhas, roupas e manobras');
  planos.forEach((d, k) => { const { meta } = desafioDe(ID, hoje + k), onde = `${JSON.stringify(d)}, meta ${meta}`; if (d.trilha === 2) exigir(meta === Math.min(...metas), `${onde}: a trilha mais dificil nao esta com a menor meta`);
    for (const h of [1, 1.2]) { const a = correr(d, h); exigir(a.acabou && a.inteiro && !a.quedas && (h > 1 || a.daVez >= 1) && a.pontos >= Math.max(...metas) * 1.3 && a.pontos <= teto && a.segundos > a.pontos / 160, `${onde}: quem desce bem nao alcanca a meta com folga, ou passa do limite do servidor: ${JSON.stringify(a)}`); }
    if (d.trilha === 0) { const a = correr(d, .7); exigir(a.pontos >= meta, `${onde}: quem esta comecando nao alcanca a meta da trilha facil: ${a.pontos}`); } });
  const a = correr(planos[0], 1.2), b = correr(planos[0], 1.2); exigir(a.pontos === b.pontos && a.segundos === b.segundos, `o mesmo dia deu duas descidas: ${a.pontos} e ${b.pontos}`);
  const n = correr(planos[0], {}, 1 / 60, 60); exigir(!n.largou && !n.pontos && !n.segundos, `o relogio ou os pontos andam com a bike parada: ${JSON.stringify(n)}`);
  for (const trilha of [0, 1, 2]) { const r = correr({ trilha, roupa: 0, manobra: 0, treino: 0 }, { pedal: 1 }); exigir(r.inteiro && r.quedas > 3 && r.pontos < Math.min(...metas) * .6, `a bike desce sozinha: ${JSON.stringify(r)}`); }
  // Uma tela mais rapida nao pode mudar o resultado para melhor.
  const x = correr(planos[2], 1, 1 / 144), y = correr(planos[2], 1); exigir(Math.abs(x.segundos - y.segundos) < 3 && Math.abs(x.pontos - y.pontos) < 900, `a tela rapida muda a descida: ${JSON.stringify([x, y])}`);
  console.log(`ok  ${ID}: regras e trilhas do dia`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo, null, { timeout: 90000 });
/** O piloto corre ate o fim, e o resultado abre. */
const ate = async p => { await p.evaluate(() => __jogo.robo(260)); await passar(p, 2.4); };
async function abrir(viewport, celular, hash = '', { antes, primeiraVez, manual = true } = {}) {
  const c = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, primeiraVez }); c.setDefaultTimeout(120000); if (antes) await c.addInitScript(antes);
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
const PAINEL = '#proximo, #davez, .soma-agora, #recado, #manobra, #pausar, #velocidade, #toque button', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };
/** Um ponto da trilha facil, ja andando (seg) ou no comeco dela (0). */
const ir = (p, seg = 0) => p.evaluate(s => __jogo.ir({ trilha: 0, roupa: 0, manobra: 0, treino: 0 }, s), seg);
/** Leva a bike ate o primeiro voo longo, com o piloto, e larga os comandos com a pessoa. */
const voar = p => p.evaluate(() => { __jogo.ir({ trilha: 0, roupa: 0, manobra: 0, treino: 0 }, 5, 1); for (let i = 0; i < 1500 && !(__jogo.partida().b.airTime > .12 && !__jogo.partida().b.grounded && __jogo.partida().b.vy > 2); i++) __jogo.robo(1 / 30, 1); __jogo.avancar(1 / 60); });

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 1); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  for (const qual of ['trilha', 'roupa', 'treino']) { const antes = await p.textContent(`#${qual} strong`); await tocar(`#${qual} button:last-of-type`); exigir(await p.textContent(`#${qual} strong`) !== antes, `${qual}: a escolha nao troca`); } await tocar('#treino button:first-of-type');
  await tocar('#jogar'); await passar(p, 2.2); let e = await estado(p); exigir(e.fase === 'jogo' && !e.largou && e.trilha === 1 && e.roupa === 1 && !e.treino && !e.pontos && !e.segundos, 'a descida comecou errada: ' + JSON.stringify(e)); await foto('2-largada');
  if (celular) { // a barra, os pedais e as manobras respondem ao toque, e dois dedos valem juntos
    exigir((await p.textContent('#recado')).includes('Pedalar'), 'a dica do celular fala de tecla: ' + await p.textContent('#recado'));
    const dedo = await p.context().newCDPSession(p), toque = (type, touchPoints) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints }), solta = () => toque('touchEnd', []);
    const meio = async (s, fx = .5) => { const b = await p.locator(s).boundingBox(); return { x: b.x + b.width * fx, y: b.y + b.height / 2 }; };
    await ir(p); await toque('touchStart', [await meio('[data-hold=pedal]')]); await passar(p, 2.5); await solta(); exigir((await estado(p)).velocidade > 5, 'o botao de pedalar nao anda');
    const virar = async fx => { await ir(p); await toque('touchStart', [{ ...await meio('[data-hold=pedal]'), id: 1 }, { ...await meio('#guidao', fx), id: 2 }]); await passar(p, 1.6); if (fx > .5) await foto('2-toque'); const { x } = await estado(p); await solta(); return x; }, a = await virar(.12), b = await virar(.88); exigir(Math.abs(b - a) > .4, `a barra da tela nao vira a bike: ${a} e ${b}`);
    await ir(p, 9); const v = (await estado(p)).velocidade; await toque('touchStart', [await meio('[data-hold=front]')]); await passar(p, .7); await solta(); exigir((await estado(p)).velocidade < v - 2, 'o botao de frear nao freia');
    await voar(p); await p.waitForTimeout(250); await conferirTela(p, 'celular no ar', PAINEL); await toque('touchStart', [await meio('[data-hold=nohand]')]); await passar(p, .25); e = await estado(p); await foto('2-no-ar'); await solta(); exigir(e.manobraNoAr === 'nohand', 'o botao da manobra nao faz a manobra: ' + JSON.stringify(e));
    const { camera } = e; await p.tap('#ver'); await passar(p, .1); exigir((await estado(p)).camera !== camera, 'o botao da camera nao troca'); await ir(p, 9); await passar(p, 1); const { s } = await estado(p); await p.tap('#refazer'); await passar(p, .1); exigir((await estado(p)).s < s, 'o botao de voltar nao volta ao ultimo ponto');
  } else {
    const virar = async k => { await ir(p); await p.keyboard.down('ArrowUp'); await p.keyboard.down(k); await passar(p, 1.6); await p.keyboard.up(k); await p.keyboard.up('ArrowUp'); const e = await estado(p); exigir(e.velocidade > 4, 'a seta para cima nao pedala'); return e.x; }, a = await virar('ArrowLeft'), b = await virar('KeyD'); exigir(Math.abs(b - a) > .4, `as teclas nao viram a bike: ${a} e ${b}`);
    await ir(p, 9); const v = (await estado(p)).velocidade; await p.keyboard.down('KeyS'); await passar(p, .7); await p.keyboard.up('KeyS'); exigir((await estado(p)).velocidade < v - 2, 'S nao freia');
    await voar(p); await p.keyboard.down('KeyJ'); await passar(p, .25); e = await estado(p); await foto('2-no-ar'); await p.keyboard.up('KeyJ'); exigir(e.manobraNoAr === 'nohand', 'J nao faz a manobra: ' + JSON.stringify(e));
    const { camera } = e; await p.keyboard.press('c'); await passar(p, .1); exigir((await estado(p)).camera !== camera, 'C nao troca a camera'); await ir(p, 9); await p.keyboard.press('r'); await passar(p, .1); e = await estado(p); exigir(e.quedas === 1, 'R nao volta ao ultimo ponto: ' + JSON.stringify(e));
  }
  await p.evaluate(() => __jogo.ir({ trilha: 1, roupa: 1, manobra: 1, treino: 0 }, 0)); await p.evaluate(() => __jogo.robo(20)); await passar(p, .1); await conferirTela(p, nome, PAINEL); await foto('2-jogo');
  await tocar('#pausar'); const parado = (await estado(p)).segundos; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.segundos === parado, 'o jogo andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); for (const o of ['musica', 'guia', 'setas', 'balanco']) { const antes = e[o]; await tocar('#' + o); exigir((await estado(p))[o] !== antes, `a opcao ${o} nao muda`); await tocar('#' + o); }
  await tocar('#continuar'); await ate(p); e = await estado(p); exigir(e.fase === 'fim' && e.acabou && e.pontos >= 4000 && await p.locator('#soma li').count() >= 6, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && !e.pontos && !e.segundos, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function treino() { // comecar em um salto ensina, mas nao vale pontos nem recorde
  const { p, fim } = await abrir(PC, false); for (let i = 0; i < 3; i++) await p.click('#treino button:last-of-type'); const salto = await p.textContent('#treino strong'); await p.click('#jogar'); await passar(p, .3); let e = await estado(p); exigir(e.treino === 3 && e.s > 20 && !(await p.textContent('#davez')), `o treino em ${salto} nao comecou no salto: ${JSON.stringify(e)}`);
  await ate(p); e = await estado(p); exigir(e.fase === 'fim' && !e.recorde && await p.textContent('#titulo') === 'Fim do treino' && !(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID)), 'o treino valeu recorde: ' + JSON.stringify(e)); await fim(); console.log(`ok  ${ID}: treino`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=3600'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 3600)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, .2); await voar(p); await p.waitForTimeout(250); await p.evaluate(() => { document.getElementById('pontos').textContent = '7890'; document.getElementById('recado').textContent = 'Missão cumprida! Faça 3 manobras diferentes'; document.getElementById('recado').className = 'vivo'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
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
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, 1.5); return { ...o, texto, cena: await o.p.evaluate(() => JSON.stringify([__jogo.estado().trilha, __jogo.estado().roupa, __jogo.estado().manobra])) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=1500'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); exigir(await a.p.locator('#trilha').count() === 0, 'da para trocar a trilha do desafio'); for (const o of [a, c]) { await ate(o.p); }
  const e = await estado(a.p), n = e.pontos; exigir(n >= meta, `o piloto nao venceu o desafio: ${JSON.stringify(e)}`); exigir( (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  const correr = seg => p.evaluate(s => { for (let i = 0; i < s * 30; i++) { __jogo.robo(1 / 30); __jogo.avancar(1 / 1000, 1 / 30); } }, seg); // o piloto corre, e o relogio do dia anda junto
  await p.tap('#jogar'); await correr(6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await correr(1); exigir((await estado(p)).fase === 'jogo' && !(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await correr(1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); await p.evaluate(() => __jogo.robo(40)); const n = (await estado(p)).pontos; exigir(n > 0, 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir(!(await estado(p)).pontos && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(30); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca'); const eixo = n => p.evaluate(n => { __eixos[0] = n; }, n), para = async n => { await ir(p); await botao(7, true); await eixo(n); await passar(p, 1.6); await eixo(0); await botao(7, false); const e = await estado(p); exigir(e.velocidade > 4, 'RT nao pedala'); return e.x; };
  const a = await para(-1), b = await para(1); exigir(Math.abs(b - a) > .4, `o analogico nao vira: ${a} e ${b}`); await ir(p, 9); const v = (await estado(p)).velocidade; await botao(6, true); await passar(p, .7); await botao(6, false); exigir((await estado(p)).velocidade < v - 2, 'LT nao freia');
  await voar(p); const { camera } = await estado(p); await botao(0, true); await passar(p, .25); const e = await estado(p); await botao(0, false); exigir(e.manobraNoAr, 'A nao faz manobra no ar: ' + JSON.stringify(e)); await apertar(10); exigir((await estado(p)).camera !== camera, 'o analogico esquerdo nao troca a camera');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); 
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  const provas = escolherProvas([regras, () => partida('pc', PC, false), () => partida('celular', EM_PE, true), treino, telas, tutorial, dia, limite, menu, erro, controle], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else { const fila = [...provas], falhas = []; await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) await fila.shift()().catch(e => falhas.push(e.message)); })); if (falhas.length) throw new Error(falhas.join('\n  e: ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
