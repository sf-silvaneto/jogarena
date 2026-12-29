// Joga uma partida inteira de Rasante na Montanha, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// Com numeros no fim, roda so essas provas (a lista esta no fim do arquivo). As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createWorld } from '../../jogos/rasante-na-montanha/src/mundo/world.js';
import { DT } from '../../jogos/rasante-na-montanha/src/mundo/flight.js';
import { groundAt } from '../../jogos/rasante-na-montanha/src/mundo/terrain.js';
import { CAMINHOS, CEUS, Partida, AROS, planoDoDia } from '../../jogos/rasante-na-montanha/src/partida.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { escolherProvas } from './provas.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'rasante-na-montanha';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

async function regras() {
  const planos = Array.from({ length: 10 }, (_, k) => planoDoDia(hoje + k)), mundo = createWorld();
  exigir(new Set(planos.map(p => p.caminho)).size === CAMINHOS.length && new Set(planos.map(p => p.ceu)).size === CEUS.length, 'em dez dias nao aparecem todos os caminhos e ceus');
  const solto = { lado: 0, sobe: 0, giro: false }, voar = (d, dt, c) => { const p = new Partida(mundo, d.caminho, d.semente, d.ceu); for (let i = 0; i < 260 / dt && !p.acabou; i++) p.passo(dt, c); return p; };
  for (const d of planos.slice(0, 6)) {
    const onde = `${CAMINHOS[d.caminho].nome}, semente ${d.semente}`, a = voar(d, 1 / 60, solto), b = voar(d, 1 / 144, solto), outro = new Partida(mundo, d.caminho, d.semente + 3);
    exigir(a.pontos === b.pontos && Math.abs(a.segundos - b.segundos) < .001, `${onde}: uma tela mais rapida deu outra partida: ${a.pontos} e ${b.pontos}`);
    exigir(a.aros.length === AROS && a.aros.every((q, i) => q.d > 400 && q.d < 6950 && (!i || q.d > a.aros[i - 1].d)) && JSON.stringify(outro.aros) !== JSON.stringify(a.aros.map(q => ({ ...q, pega: false }))), `${onde}: aros fora do caminho, ou iguais em outro dia`);
    exigir(a.chegou && a.pegas < 12 && a.giros === 0 && a.pontos < 1700, `${onde}: quem nao faz nada venceria o dia ou ganharia carta: ${a.pontos} pontos, ${a.pegas} aros`);
    const n = a.pontos; a.passo(1, null); a.descer(1); exigir(a.pontos === n, 'os pontos andaram depois da chegada');
    // Quem so mergulha encosta varias vezes, e volta sempre ao ar: a partida chega ao fim.
    const m = voar(d, 1 / 60, { lado: .3, sobe: -1, giro: false }); exigir(m.chegou && m.quedas > 2, `${onde}: quem encosta nao chega ao fim: ${m.falta} m, ${m.quedas} toques`);
    // O piloto pega quase tudo. O servidor segura acima de 7.000 pontos ou de 50 por segundo: quem joga muito bem nao pode cair ali.
    const p = voar(d, 1 / 60, null); exigir(p.chegou && p.pegas >= 28 && p.giros >= 8 && p.pontos >= 4000 && p.pontos <= 7000 && p.pontos / p.segundos < 45, `${onde}: o piloto nao alcanca a maior meta, ou passa do limite do servidor: ${p.pontos} em ${p.segundos.toFixed(0)} s, ${p.pegas} aros, ${p.giros} giros`);
  }
  // O aro pego encostando no chao no mesmo instante conta os 60 e nao desconta os 100 do voo limpo.
  { const c = { lado: 0, sobe: 0, giro: false }, p = new Partida(mundo, 0, 1, 0); for (let i = 0; i < 1200 && p.s.t < 12; i++) p.passo(1 / 60, c);
    const q = p.aros.find(a => a.d > p.s.d + 40 && a.y - groundAt(a.x, a.d) < 5.1);
    exigir(q && p.s.phase === 'flight' && !p.quedas && p.pegas === 0, 'o voo reto nao chegou limpo ao aro da prova');
    p.s.d = q.d - .4; p.s.x = q.x; p.s.y = groundAt(q.x, q.d) + .31; const av = p.passo(DT, c);
    exigir(av.includes('aro') && av.includes('bateu') && p.pegas === 1 && p.quedas === 1 && p.perdoadas === 1, 'o aro com toque nao contou os 60: ' + av);
    p.chegou = true; exigir(p.limpo === 500, 'o toque no aro descontou o voo limpo: ' + p.limpo); }
  console.log(`ok  ${ID}: regras, caminhos e aros do dia`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo, null, { timeout: 90000 });
/** O piloto voa ate o fim, e o resultado abre. */
const ate = async p => { await p.evaluate(() => __jogo.robo(250)); await passar(p, .4); };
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
  await passar(p, 3); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  const caminho = await p.textContent('#caminho strong'); await tocar('#caminho button:last-child'); exigir(await p.textContent('#caminho strong') !== caminho, 'o caminho nao troca');
  await tocar('#jogar'); await passar(p, .3); let e = await estado(p); exigir(e.fase === 'jogo' && e.caminho === 1 && e.pontos < 40 && e.velocidade > 1, 'a partida comecou errada, ou em outro caminho: ' + JSON.stringify(e)); await foto('2-salto');
  // Quem nao mexe recebe o convite, com o comando do aparelho.
  await passar(p, 3); exigir(await p.evaluate(t => document.body.innerText.includes(t), celular ? 'Arraste para voar' : 'Use as setas para voar'), 'faltou o convite para voar');
  // Do alto, a queda livre dura uns 7 segundos: so depois os comandos mandam.
  await passar(p, 9);
  // Para a esquerda, depois para a direita, e sem mexer: cada um aponta o voo para um lado.
  const lado = async (qual, soltar) => { const { rumo: antes } = await estado(p); await qual(); await passar(p, .7); const { rumo } = await estado(p); await soltar(); await passar(p, .3); return rumo - antes; };
  if (celular) { // arrastar do lado esquerdo vira, e os botoes respondem ao toque
    const dedo = await p.context().newCDPSession(p), toque = (type, touchPoints) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints }), arrastar = d => async () => { await toque('touchStart', [{ x: 100, y: 500 }]); await toque('touchMove', [{ x: 100 + d, y: 500 }]); }, solta = () => toque('touchEnd', []);
    const a = await lado(arrastar(-50), solta), b = await lado(arrastar(50), solta); exigir(b > a + .03, `arrastar nao vira o voo: ${a} e ${b}`); await foto('2-toque');
    const meio = async s => { const b = await p.locator(s).boundingBox(); return [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }]; };
    await toque('touchStart', await meio('#giro')); await p.waitForTimeout(300); exigir(await p.locator('#giro.aceso').count() === 1, 'o botao Giro nao responde'); await solta(); await passar(p, 2.4); exigir((await estado(p)).giros === 1, 'o botao Giro nao gira');
    // Fim da espera do giro: o botao acende e um recado avisa que ja da para girar de novo.
    const aviso = await p.evaluate(() => { for (let i = 0; i < 400; i++) { const b = document.getElementById('giro'), r = document.getElementById('recado'); if (b.classList.contains('pronto')) return { pronto: true, recado: r.textContent, vivo: r.classList.contains('vivo') }; __jogo.avancar(1 / 30); } return { pronto: false }; });
    exigir(aviso.pronto && aviso.recado === 'Giro pronto!' && aviso.vivo, 'o botao Giro nao avisa quando a espera acaba: ' + JSON.stringify(aviso));
  } else {
    const tecla = k => [() => p.keyboard.down(k), () => p.keyboard.up(k)], a = await lado(...tecla('ArrowLeft')), b = await lado(...tecla('KeyD')); exigir(b > a + .03, `as teclas nao viram o voo: ${a} e ${b}`);
    // Subir levanta o voo; mergulhar desce mais; e a opcao de inverter troca os dois.
    const rampa = async k => { await p.evaluate(() => __jogo.ir(0, 0, 5, 2600)); await p.keyboard.down(k); await passar(p, .6); await p.keyboard.up(k); return (await estado(p)).mergulho; }, sobe = await rampa('ArrowUp'), desce = await rampa('KeyS'); exigir(desce > sobe + .05, `subir e descer trocados: ${sobe} e ${desce}`);
    await p.keyboard.press('p'); await p.click('#inverter'); await p.keyboard.press('p'); const outro = await rampa('ArrowUp'); exigir(Math.abs(outro - desce) < .03, `inverter nao troca subir e descer: ${outro}`); await p.keyboard.press('p'); await p.click('#inverter'); await p.keyboard.press('p');
    await p.keyboard.press('Space'); await passar(p, 2.4); exigir((await estado(p)).giros > 0, 'a barra de espaco nao gira');
  }
  await p.evaluate(() => __jogo.robo(20)); await passar(p, .1); await conferirTela(p, nome, PAINEL); await foto('2-jogo');
  await tocar('#pausar'); const parado = (await estado(p)).d; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.d === parado, 'o jogo andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); const { balanco } = e; await tocar('#balanco'); exigir((await estado(p)).balanco !== balanco, 'a opcao da pausa nao muda');
  await tocar('#continuar'); await ate(p); e = await estado(p); exigir(e.fase === 'fim' && e.chegou && e.pontos > 2500, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos < 40 && e.segundos < 2, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=3300'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 3300)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, .2); await p.evaluate(() => { document.getElementById('pontos').textContent = '6890'; document.getElementById('recado').textContent = 'Desça e voe rente ao chão!'; document.getElementById('recado').className = 'vivo'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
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
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, 1.5); return { ...o, texto, cena: await o.p.evaluate(() => JSON.stringify([__jogo.estado().caminho, __jogo.estado().ceu, __jogo.partida().aros.map(q => [q.d, q.x, q.y])])) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=2000'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); exigir(await a.p.locator('#caminho').count() === 0, 'da para trocar o caminho do desafio'); for (const o of [a, c]) { await ate(o.p); }
  const e = await estado(a.p), n = e.pontos; exigir(n >= meta, `o piloto nao venceu o desafio: ${JSON.stringify(e)}`); exigir( (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  const correr = seg => p.evaluate(s => { for (let i = 0; i < s * 30; i++) { __jogo.robo(1 / 30); __jogo.avancar(1 / 1000, 1 / 30); } }, seg); // o piloto voa, e o relogio do dia anda junto
  await p.tap('#jogar'); await correr(6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await correr(1); exigir((await estado(p)).fase === 'jogo' && !(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await correr(1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); await p.evaluate(() => __jogo.robo(30)); const n = (await estado(p)).pontos; exigir(n > 0, 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir((await estado(p)).pontos < 40 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(30); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca'); await passar(p, 9); const eixo = n => p.evaluate(n => { __eixos[0] = n; }, n), para = async n => { await eixo(n); await passar(p, .7); const { rumo } = await estado(p); await eixo(0); await passar(p, .3); return rumo; };
  const a = await para(-1), b = await para(1); exigir(b > a + .03, `o analogico nao vira: ${a} e ${b}`);
  await p.evaluate(() => __jogo.ir(0, 0, 5, 2600)); await apertar(0); await passar(p, 2.4); exigir((await estado(p)).giros > 0, 'A nao gira');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); 
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  const provas = escolherProvas([regras, () => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else { const fila = [...provas], falhas = []; await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) await fila.shift()().catch(e => falhas.push(e.message)); })); if (falhas.length) throw new Error(falhas.join('\n  e: ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
