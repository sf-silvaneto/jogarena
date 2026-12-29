// Joga uma partida inteira do Resgate no Temporal, em computador e em celular, e confere regras, telas, toque, controle, pausa e limite de tempo.
// As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { escolherProvas } from './provas.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';
import { erroNoMeio } from './erro-de-teste.mjs';
import { LUGARES, Resgate } from '../../jogos/resgate-no-temporal/src/resgate.ts';
import { paraOnde } from '../../jogos/resgate-no-temporal/src/rumo.ts';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';

const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };

function regras() {
  for (let semente = 1; semente <= 40; semente++) { // quem visita cada bote e volta ao farol sempre pontua, e o tempo sempre acaba
    const r = new Resgate(semente), g = new Resgate(semente); exigir(JSON.stringify(r.botes) === JSON.stringify(g.botes), 'a mesma semente deu outro mar');
    let n = 0, entregues = 0;
    while (!r.acabou && n++ < 4000) {
      const b = r.botes[0], cheio = r.aBordo === LUGARES, avisos = r.passo(.1, cheio ? 0 : b.x, cheio ? 0 : b.z);
      for (const a of avisos) if (a.tipo === 'entregou') entregues += a.n;
      exigir(r.aBordo >= 0 && r.aBordo <= LUGARES && r.botes.length === 4 && r.botes.every(q => q.gente > 0 && Math.hypot(q.x, q.z) > 90), 'regra quebrada na semente ' + semente);
    }
    exigir(r.acabou && r.passou <= 181 && r.salvos === entregues && r.salvos >= 8, `partida estranha: ${r.salvos} em ${r.passou}`);
  }
  console.log('ok  resgate-no-temporal: regras do resgate');
}

const { nav, base, envios, fechar } = await abrirTeste('resgate-no-temporal');
const estado = p => p.evaluate(() => __mar.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __mar.avancar(1 / 30); __mar.desenhar(1 / 30); }, seg);
async function abrir(viewport, celular, hash = '', antes) {
  const c = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, deviceScaleFactor: process.env.SEM_GPU ? 1 : celular ? 2 : 1 }); if (antes) await c.addInitScript(antes);
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(base + '#manual' + hash); await p.locator('#tela').waitFor({ timeout: 90000 });
  return { p, fim: async () => { exigir(!erros.length, 'erros no console: ' + erros.join(' | ')); await c.close(); } };
}
/** Tudo dentro da tela, sem um botao em cima do outro e com 44 px ou mais. */
async function conferirTela(p, onde, seletor) {
  const ruim = await p.evaluate(s => {
    const v = [...document.querySelectorAll(s)].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(e => ({ n: e.id || e.className || e.tagName, b: e.matches('button, a, b'), r: e.getBoundingClientRect() })).filter(e => e.r.width), l = [];
    for (const e of v) { if (e.r.left < -1 || e.r.right > innerWidth + 1 || e.r.top < -1 || e.r.bottom > innerHeight + 1) l.push(e.n + " fora da tela " + [e.r.left, e.r.top, e.r.width].map(Math.round)); if (e.b && e.r.height < 43.5) l.push(e.n + ' baixo demais'); }
    for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) { const a = v[i].r, b = v[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) l.push(`${v[i].n} sobre ${v[j].n}`); }
    return l;
  }, seletor); exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
const PAINEL = '.placar, #resta, #recado, #pausar, #volante b, #re, .placa:not([hidden])';

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), clicar = s => celular ? p.tap(s) : p.click(s);
  await passar(p, .5); await conferirTela(p, nome + ' abertura', '#tela button, #tela a'); await p.screenshot({ path: join(fotos, `mar-${nome}-1-abertura.png`) });
  await clicar('#jogar'); await p.waitForFunction(() => __mar.estado().fase === 'jogo'); await passar(p, .3); let e = await estado(p); exigir(e.toque === celular && e.botes === 4, 'a partida comecou errada');
  if (celular) { // o barco anda sozinho e o dedo na esquerda vira para a esquerda
    const toque = await p.context().newCDPSession(p), r = await p.locator('#volante').boundingBox(), dedo = (type, x) => toque.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: r.y + 40 }] : [] });
    const a = e.rumo; await dedo('touchStart', r.x + 20); await passar(p, 1); const b = (await estado(p)).rumo; await dedo('touchMove', r.x + r.width - 20); await passar(p, 2); const c = (await estado(p)).rumo; await dedo('touchEnd');
    exigir(b < a && c > b && (await estado(p)).v > 6, `o toque nao leva o barco: ${[a, b, c]}`);
  } else { const v = e.v; await p.keyboard.down('ArrowUp'); await passar(p, 2); await p.keyboard.up('ArrowUp'); exigir((await estado(p)).v > v + 2, 'a seta para cima nao acelera'); }
  await p.evaluate(() => __mar.robo(12)); await passar(p, .2); await conferirTela(p, nome, PAINEL); await p.screenshot({ path: join(fotos, `mar-${nome}-2-jogo.png`) });
  await clicar('#pausar'); await passar(p, .1); const parado = (await estado(p)).resta; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.resta === parado, 'o tempo correu na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await p.screenshot({ path: join(fotos, `mar-${nome}-3-pausa.png`) });
  const raios = e.raios; await clicar('#raios'); await clicar('#suave'); e = await estado(p); exigir(e.raios !== raios && e.suave, 'as opcoes de conforto nao mudam');
  await clicar('#continuar'); await p.evaluate(() => __mar.robo(200)); await passar(p, .6); e = await estado(p); exigir(e.fase === 'fim' && e.salvos >= 6, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', '#tela button, #tela a'); await p.screenshot({ path: join(fotos, `mar-${nome}-4-fim.png`) });
  exigir(await p.textContent('#titulo') === `${e.salvos} pescadores` && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/resgate-no-temporal/#meta=${e.salvos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(() => localStorage.getItem('resgate-no-temporal.recorde')) === String(e.salvos), 'o recorde nao ficou guardado');
  await clicar('#jogar'); await passar(p, .2); const nova = await estado(p); exigir(nova.fase === 'jogo' && nova.salvos === 0 && nova.resta > 148, 'jogar de novo nao zerou'); await fim(); console.log(`ok  resgate-no-temporal ${nome}: ${e.salvos} pescadores`);
}
async function telas() {
  for (const [l, a] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width: l, height: a }, true, '&meta=9'); exigir((await p.textContent('#texto')).includes('mais de 9 pescadores'), 'o desafio nao mostra a meta');
    await p.tap('#jogar'); await passar(p, .2);
    // O recado mais comprido, com o placar em dois numeros. As placas mudam de lugar e sao conferidas no passeio.
    await p.evaluate(() => { document.getElementById('salvos').textContent = '18'; document.getElementById('recado').textContent = '4 pescadores no farol! +12 segundos'; }); await conferirTela(p, `${l}x${a} com recado comprido`, '.placar, #recado, #resta, #pausar');
    for (let i = 0; i < 6; i++) { await p.evaluate(() => __mar.robo(9)); await passar(p, .1); await conferirTela(p, `${l}x${a}`, PAINEL); }
    await p.screenshot({ path: join(fotos, `mar-tela-${l}.png`) }); await fim();
  }
  const { p, fim } = await abrir({ width: 390, height: 844 }, true); await p.tap('#jogar'); await passar(p, .2); await p.setViewportSize({ width: 844, height: 390 }); await p.locator('#continuar').waitFor({ timeout: 8000 }).catch(() => { throw new Error('girar nao pausou o barco'); }); await p.screenshot({ path: join(fotos, 'mar-girou.png') }); await fim();
  console.log('ok  resgate-no-temporal em telas pequenas, e girar pausa');
}
async function dia() { // mesmos botes para todos, vencer da a carta, e o link de outro dia nao vale
  const hoje = Math.floor((Date.now() - 3 * 3600000) / 86400000), inicio = async (d, extra = '') => { const o = await abrir({ width: 390, height: 844 }, true, `&dia=${d}${extra}`); const texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); const b = await o.p.evaluate(() => __mar.botes().map(b => [b.x, b.z, b.gente])); await passar(o.p, .2); return { ...o, texto, b: JSON.stringify(b) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]);
  exigir(a.b === b.b && a.b !== c.b, 'o desafio nao traz os mesmos botes, ou nao muda com o dia'); exigir(/^Desafio do dia: resgate [5-8] pescadores e ganhe uma carta surpresa/.test(a.texto) && b.texto.includes('mais de 3') && /ganha uma carta surpresa/.test(b.texto), 'a abertura nao explica o desafio: ' + a.texto);
  { const o = await abrir({ width: 320, height: 568 }, true, `&dia=${hoje}&meta=12`); await conferirTela(o.p, 'convite do dia', '#tela button, #tela a'); await o.p.screenshot({ path: join(fotos, 'mar-convite.png') }); await o.fim(); }
  await conferirTela(a.p, 'desafio', PAINEL); exigir(/^de [5-8]$/.test(await a.p.textContent('#rotulo')) && await b.p.textContent('#rotulo') === 'de 4', 'a meta nao aparece no placar'); await a.p.screenshot({ path: join(fotos, 'mar-desafio-1.png') });
  for (const o of [a, c]) { await o.p.evaluate(() => __mar.robo(200)); await passar(o.p, .6); exigir((await estado(o.p)).fase === 'fim', 'o desafio nao terminou'); }
  const n = (await estado(a.p)).salvos; exigir((await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(v => localStorage.getItem('resgate-no-temporal.desafio') === v, `${hoje}:${n}`), 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, 'resgate-no-temporal', n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  await conferirTela(a.p, 'desafio fim', '#tela button, #tela a'); await a.p.screenshot({ path: join(fotos, 'mar-desafio-2.png') }); exigir(decodeURIComponent(await a.p.getAttribute('#desafiar', 'href')).endsWith(`#meta=${n}&dia=${hoje}`), 'o convite nao leva o dia');
  exigir(await c.p.evaluate(() => !localStorage.getItem('resgate-no-temporal.desafio')), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log('ok  resgate-no-temporal: desafio do dia e ranking');
}
async function pedras() { // bater no farol ou no costao so segura o barco
  const { p, fim } = await abrir({ width: 640, height: 360 }, false); await p.click('#jogar'); await p.keyboard.down('ArrowUp');
  let perto = 999, longe = 0; for (let i = 0; i < 90; i++) { await p.evaluate(s => { const e = __mar.estado(), q = Math.atan2(s * e.x, -s * e.z), d = Math.atan2(Math.sin(q - e.rumo), Math.cos(q - e.rumo)); for (const [t, on] of [['ArrowRight', d > .1], ['ArrowLeft', d < -.1]]) dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: t })); }, i < 24 ? -1 : 1); await passar(p, i < 24 ? .5 : 1); const e = await estado(p), d = Math.hypot(e.x, e.z); perto = Math.min(perto, d); longe = Math.max(longe, d); exigir(e.fase === 'jogo', 'bater acabou com a partida'); }
  exigir(perto > 44 && perto < 50, 'o barco atravessou as pedras ou nao chegou: ' + perto); exigir(longe > 430 && longe < 445, 'o barco atravessou o costao ou nao chegou: ' + longe); await fim(); console.log('ok  resgate-no-temporal: pedras do farol e costao');
}
async function limite() {
  const { p, fim } = await abrir({ width: 390, height: 844 }, true, '', () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); });
  await p.tap('#jogar'); await passar(p, 6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && !(await p.isVisible('#continuar')), 'o limite nao parou a partida');
  await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite'); await p.tap('#mais-tempo'); await passar(p, 1); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou');
  await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); }); await passar(p, 1); await p.tap('#encerrar'); await passar(p, .1);
  exigir((await estado(p)).fase === 'fim' && !(await p.isVisible('#jogar')) && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); exigir(!(await p.textContent('#texto')).includes('Outro barco'), 'quem encerra le que outro barco buscou todo mundo'); await fim(); console.log('ok  resgate-no-temporal: limite de tempo');
}
async function noMeio() { // recomecar guarda quem ja chegou ao farol
  const { p, fim } = await abrir({ width: 640, height: 360 }, false); await p.click('#jogar'); await p.evaluate(() => { for (let i = 0; i < 140 && !__mar.estado().salvos; i++) __mar.robo(1); }); const n = (await estado(p)).salvos; exigir(n > 0, 'o piloto nao salvou ninguem');
  await p.evaluate(() => __mar.solo()); await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await p.click('#recomecar'); const e = await estado(p); exigir(e.salvos === 0 && await p.evaluate(() => Number(localStorage.getItem('resgate-no-temporal.recorde'))) === n, 'recomecar perdeu os pescadores'); 
  await p.evaluate(() => { localStorage.setItem('jogarena.mudo', ''); localStorage.setItem('jogarena.mudo', '1'); }); await p.reload(); await p.waitForFunction(() => window.__mar, null, { timeout: 90000 }); await p.click('#jogar');
  const recado = await p.evaluate(() => { localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:845:0`); __mar.avancar(1 / 30); return document.getElementById('aviso-tempo')?.textContent; }); exigir(recado === 'Falta 1 minuto para o limite de hoje', 'nao avisou o limite: ' + recado);
  await p.keyboard.press('p'); exigir(await p.getAttribute('#som', 'aria-pressed') === 'false', 'o som desligado em outro jogo nao valeu'); await conferirVolume(p, exigir); for (const [antigo, novo] of [['médio', '65%'], ['50', '50%'], ['nada', '50%']]) { await p.evaluate(v => localStorage.setItem('jogarena.volume', v), antigo); await p.reload(); await p.waitForFunction(() => window.__mar, null, { timeout: 90000 }); exigir(await p.textContent('#volume-inicio-valor') === novo, `a abertura nao entende o volume guardado ${antigo}`); } await fim(); console.log('ok  resgate-no-temporal: recomecar guarda o resultado, aviso e som');
}
async function erro() { // erro no meio guarda os pescadores; e bote buscado por outro barco e explicado
  const { p, fim } = await abrir({ width: 390, height: 844 }, false, '&dia=2'); await p.click('#jogar'); let viu = false; // largada fixa: sorteada, nem sempre some um bote a vista
  for (let i = 0; i < 85 && !viu; i++) { await p.evaluate(() => { for (let k = 0; k < 10; k++) __mar.avancar(.1); }); viu = await p.textContent('#recado') === 'Outro barco já buscou esse pessoal'; }
  exigir(viu, 'o bote sumiu sem explicacao'); await passar(p, .1); await conferirTela(p, 'recado do bote', '.placar, #recado, #resta, #pausar'); await p.screenshot({ path: join(fotos, 'mar-outro-barco.png') }); await fim();
  const c = await nav.newContext({ viewport: { width: 320, height: 568 } }), q = await c.newPage(); await q.goto(base); await q.waitForFunction(() => window.__mar, null, { timeout: 90000 }); await q.click('#jogar'); await q.waitForFunction(() => __mar.estado().fase === 'jogo', null, { timeout: 60000 });
  const n = await q.evaluate(() => { for (let i = 0; i < 140 && !__mar.estado().salvos; i++) __mar.robo(1); return __mar.estado().salvos; }); exigir(n > 0, 'o piloto nao salvou ninguem');
  await erroNoMeio(q, join(fotos, 'erro-mar.png')); exigir(await q.evaluate(() => Number(localStorage.getItem('resgate-no-temporal.recorde'))) >= n, 'o erro perdeu os pescadores'); await c.close(); console.log('ok  resgate-no-temporal: erro avisa e outro barco e explicado');
}
async function controle() {
  const { p, fim } = await abrir({ width: 1280, height: 720 }, false, '', () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async (i, seg = .1) => { await botao(i, true); await passar(p, seg); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca'); const a = await estado(p); await p.evaluate(() => { __eixos[0] = 1; }); await apertar(7, 2); await p.evaluate(() => { __eixos[0] = 0; }); const b = await estado(p); exigir(b.v > a.v && b.rumo > a.rumo + .3, 'o controle nao leva o barco');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log('ok  resgate-no-temporal: controle');
}
async function aviso() { // so desenha quando ha urgencia, porque desenhar o mar sem placa de video e lento; a placa urgente avisa com palavra, alem do contorno: Corre! no bote e Cheio! no farol
  const { p, fim } = await abrir({ width: 900, height: 600 }, false); await p.click('#jogar');
  const vistos = await p.evaluate(() => { const v = new Set(); let desenhos = 0; for (let i = 0; i < 1500 && !(v.has('Corre!') && v.has('Cheio!')); i++) { __mar.avancar(.1); if (__mar.estado().fase !== 'jogo') break; const cheio = __mar.estado().aBordo === 4, corre = __mar.botes().some(b => b.resta < 15); if (!(cheio && !v.has('Cheio!') || corre && !v.has('Corre!') && i % 5 === 0)) { if (!v.has('Cheio!')) __mar.robo(.1); continue; } desenhos++; __mar.desenhar(0); for (const q of document.querySelectorAll('.placa.urgente')) { const em = q.querySelector('em'), t = em?.textContent; if (t && getComputedStyle(em).display !== 'none' && (q.classList.contains('farol') ? t === 'Cheio!' : t === 'Corre!')) v.add(t); } if (!v.has('Cheio!')) __mar.robo(.1); } return [...v, desenhos]; });
  exigir(vistos.includes('Corre!') && vistos.includes('Cheio!'), 'a placa urgente nao mostra a palavra: ' + vistos);
  await fim(); console.log(`ok  resgate-no-temporal: placa urgente avisa com palavra (${vistos.at(-1)} desenhos)`);
}
{ // O caminho dito em texto: rumo 0 aponta para o norte (-z), e o leste (+x) fica a direita.
  const b = (x, z, gente = 1) => ({ x, z, gente }), diz = (botes, aBordo, rumo = 0) => { const p = paraOnde({ botes, aBordo }, 0, 100, rumo); return p && `${p.alvo}, ${p.lado}, ${p.metros}`; };
  for (const [veio, quer] of [[diz([b(200, 100)], 0), 'Bote com 1, à direita, 200'], [diz([b(200, 100)], 0, Math.PI / 2), 'Bote com 1, em frente, 200'], [diz([b(-60, 40, 2), b(300, 100)], 1), 'Bote com 2, um pouco à esquerda, 80'], [diz([b(0, 300)], 0), 'Bote com 1, atrás, 200'], [diz([b(0, 90)], 4), 'Farol, em frente, 100'], [diz([], 0), null]]) exigir(veio === quer, `o rumo falado errou: ${veio}, e era ${quer}`);
}
try {
  const provas = escolherProvas([async () => regras(), () => partida('pc', { width: 1280, height: 720 }, false), () => partida('celular', { width: 390, height: 844 }, true), telas, dia, pedras, limite, controle, noMeio, erro, aviso], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else { await Promise.all(provas.slice(0, 4).map(f => f())); await Promise.all(provas.slice(4).map(f => f())); }
} catch (e) { console.error('FALHOU: resgate-no-temporal: ' + e.message); process.exitCode = 1; } finally { await fechar(); }
