// Joga uma partida inteira de Bike na Ladeira, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// Com numeros no fim, roda so essas provas (a lista esta no fim do arquivo). As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ESTRELAS, LUZES, Partida, planoDoDia, TRECHOS } from '../../jogos/bike-na-ladeira/src/partida.ts';
import { descer, GENTE } from '../trechos-da-ladeira.mjs';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { escolherProvas } from './provas.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'bike-na-ladeira';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

async function regras() {
  const dias = Array.from({ length: 10 }, (_, k) => hoje + k), planos = dias.map(planoDoDia);
  exigir(new Set(planos.map(p => p.trecho)).size === TRECHOS.length && new Set(planos.map(p => p.luz)).size === LUZES.length, 'em dez dias nao aparecem todas as ladeiras e as duas luzes');
  const parado = { lado: 0, freio: false, manobra: false }, jogar = (d, dt, c) => { const p = new Partida(d.trecho, d.semente, d.luz); for (let i = 0; i < 260 / dt && !p.acabou; i++) p.passo(dt, c); return p; };
  for (const d of planos.slice(0, 5)) {
    const onde = `${TRECHOS[d.trecho].nome}, semente ${d.semente}`, a = jogar(d, 1 / 60, parado), b = jogar(d, 1 / 144, parado), outro = new Partida(d.trecho, d.semente + 5);
    exigir(a.pontos === b.pontos && Math.abs(a.segundos - b.segundos) < .001, `${onde}: uma tela mais rapida deu outra partida: ${a.pontos} e ${b.pontos}`);
    exigir(a.estrelas.length === ESTRELAS && a.estrelas.every((e, i) => e.s > a.inicio + 10 && e.s < a.fim - 10 && (!i || e.s >= a.estrelas[i - 1].s)) && JSON.stringify(outro.estrelas.map(e => e.x)) !== JSON.stringify(a.estrelas.map(e => e.x)), `${onde}: estrelas fora da ladeira, ou iguais em outro dia`);
    exigir(a.chegou && a.pegas < 40 && a.manobras === 0 && a.pontos < 2900, `${onde}: quem nao faz nada venceria o dia ou ganharia carta: ${a.pontos} pontos, ${a.pegas} estrelas`);
    const n = a.pontos; a.passo(1, null); exigir(a.pontos === n, 'a partida andou depois da chegada');
    // O piloto chega sempre. O servidor segura acima de 6.500 pontos ou de 90 por segundo: quem joga muito bem nao pode cair ali.
    const p = jogar(d, 1 / 60, null), g = descer(d.trecho, d.semente, GENTE.otimo, d.semente);
    exigir(p.chegou && p.pegas >= 60 && p.manobras >= 3, `${onde}: o piloto nao chegou bem: ${p.pontos}, ${p.pegas} estrelas, ${p.manobras} manobras`);
    exigir(g.chegou && g.pontos >= 3700 && g.pontos <= 6500 && g.pontos / g.segundos < 80, `${onde}: quem joga muito bem nao alcanca a maior meta, ou passa do limite do servidor: ${g.pontos} em ${g.segundos.toFixed(0)} s`);
  }
  console.log(`ok  ${ID}: regras, ladeiras e estrelas do dia`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo, null, { timeout: 90000 });
/** O piloto desce ate a praca, e o resultado abre. */
const ate = async p => { await p.evaluate(() => __jogo.robo(250)); await passar(p, .2); };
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
const PAINEL = '.placar, .meio, .painel, #recado, #pausar, #toque b', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  // A partida livre e sorteada, e em algumas o robo fica preso em um muro, coisa que ninguem que joga faz: aqui ela e sempre a mesma.
  await p.evaluate(() => { crypto.getRandomValues = l => l.fill(7); });
  await passar(p, 3); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  const ladeira = await p.textContent('#ladeira strong'); await tocar('#ladeira button:last-child'); await p.waitForFunction(a => document.getElementById('carga').hidden && document.querySelector('#ladeira strong').textContent !== a, ladeira, { timeout: 90000 }); await foto('1-outra-ladeira');
  await tocar('#jogar'); await passar(p, .3); let e = await estado(p); exigir(e.fase === 'jogo' && e.trecho === 1 && e.pontos < 40 && e.velocidade > 1, 'a partida comecou errada, ou em outra ladeira: ' + JSON.stringify(e));
  // Para a esquerda, depois para a direita, e sem mexer: cada um aponta a bicicleta para um lado.
  const lado = async (qual, soltar) => { await qual(); await passar(p, .5); const { rumo } = await estado(p); await soltar(); await passar(p, .3); return rumo; };
  if (celular) { // arrastar do lado esquerdo vira, e os botoes respondem ao toque
    const dedo = await p.context().newCDPSession(p), toque = (type, touchPoints) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints }), arrastar = d => async () => { await toque('touchStart', [{ x: 100, y: 500 }]); await toque('touchMove', [{ x: 100 + d, y: 500 }]); }, solta = () => toque('touchEnd', []);
    const a = await lado(arrastar(-50), solta), b = await lado(arrastar(50), solta); exigir(b > a + .05, `arrastar nao vira a bicicleta: ${a} e ${b}`); await foto('2-toque');
    const meio = async s => { const b = await p.locator(s).boundingBox(); return [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }]; };
    await toque('touchStart', await meio('#freio')); await p.waitForTimeout(300); const v = (await estado(p)).velocidade; await passar(p, .8); exigir((await estado(p)).velocidade < v - .5, 'o botao Freio nao freia'); await solta();
    await toque('touchStart', await meio('#manobra')); await p.waitForTimeout(300); exigir(await p.locator('#manobra.aceso').count() === 1, 'o botao Manobra nao responde'); await solta();
  } else {
    const tecla = k => [() => p.keyboard.down(k), () => p.keyboard.up(k)], a = await lado(...tecla('ArrowLeft')), b = await lado(...tecla('KeyD')); exigir(b > a + .05, `as teclas nao viram a bicicleta: ${a} e ${b}`);
    const v = (await estado(p)).velocidade; await p.keyboard.down('ArrowDown'); await passar(p, .8); await p.keyboard.up('ArrowDown'); exigir((await estado(p)).velocidade < v - .5, 'a seta para baixo nao freia');
  }
  await p.evaluate(() => __jogo.robo(20)); await passar(p, .1); await conferirTela(p, nome, PAINEL); await foto('2-jogo');
  await tocar('#pausar'); const parado = (await estado(p)).s; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.s === parado, 'o jogo andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); const { balanco } = e; await tocar('#balanco'); exigir((await estado(p)).balanco !== balanco, 'a opcao da pausa nao muda');
  await tocar('#continuar'); await ate(p); e = await estado(p); exigir(e.fase === 'fim' && e.chegou && e.pontos > 2500, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos < 40 && e.segundos < 1, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=3300'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 3300)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, .2); await p.evaluate(() => { document.getElementById('pontos').textContent = '6350'; document.getElementById('recado').textContent = 'Salto! Toque em Manobra!'; document.getElementById('recado').className = 'vivo'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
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
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, 1.5); return { ...o, texto, cena: await o.p.evaluate(() => JSON.stringify([__jogo.estado().trecho, __jogo.estado().luz, __jogo.partida().estrelas.map(e => [e.s, e.x])])) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=2000'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); exigir(await a.p.locator('#ladeira').count() === 0, 'da para trocar a ladeira do desafio'); 
  // Em alguns dias a meta passa do que o piloto faz; as manobras a mais deixam o teste igual em qualquer data.
  await a.p.evaluate(() => { __jogo.partida().manobras += 5; }); for (const o of [a, c]) { await ate(o.p); }
  const e = await estado(a.p), n = e.pontos; exigir(n >= meta, `o piloto nao venceu o desafio: ${JSON.stringify(e)}`); exigir( (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  const correr = seg => p.evaluate(s => { for (let i = 0; i < s * 30; i++) { __jogo.robo(1 / 30); __jogo.avancar(1 / 1000, 1 / 30); } }, seg); // o piloto desce, e o relogio do dia anda junto
  await p.tap('#jogar'); await correr(6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await correr(1); exigir((await estado(p)).fase === 'jogo' && !(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await correr(1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); await p.evaluate(() => __jogo.robo(12)); const n = (await estado(p)).pontos; exigir(n > 0, 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir((await estado(p)).pontos < 40 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(12); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca'); const eixo = n => p.evaluate(n => { __eixos[0] = n; }, n), para = async n => { await eixo(n); await passar(p, .5); const { rumo } = await estado(p); await eixo(0); await passar(p, .3); return rumo; };
  const a = await para(-1), b = await para(1); exigir(b > a + .05, `o analogico nao vira: ${a} e ${b}`);
  const v = (await estado(p)).velocidade; await botao(1, true); await passar(p, .8); await botao(1, false); exigir((await estado(p)).velocidade < v - .5, 'B nao freia');
  // Do topo ate o primeiro salto, com A apertado de novo a cada instante: tem de sair uma manobra.
  await p.evaluate(() => { __jogo.ir(0, 'day', 5, 100); }); for (let i = 0; i < 40 && !(await estado(p)).manobras; i++) await apertar(0); exigir((await estado(p)).manobras > 0, 'A nao faz a manobra no salto');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); 
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  const provas = escolherProvas([regras, () => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else { const fila = [...provas], falhas = []; await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) await fila.shift()().catch(e => falhas.push(e.message)); })); if (falhas.length) throw new Error(falhas.join('\n  e: ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
