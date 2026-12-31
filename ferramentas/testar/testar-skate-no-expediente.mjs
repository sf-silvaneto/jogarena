// Joga partidas inteiras de Skate no Expediente, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// A imagem so e desenhada quando o teste precisa olhar: sem placa de video, cada quadro desta cena demora. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { desafioDe, diaDeHoje, lerValor } from '../../jogos/comum/album.ts';
import { DURACAO, METAS, POR_META, Partida, SALAS } from '../../jogos/skate-no-expediente/src/partida.ts';
import { DIAS } from '../../jogos/skate-no-expediente/src/regras/dias.js';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'skate-no-expediente';
// Sem placa de video, montar e desenhar esta cena passa de minutos: a partida roda sem imagem. A versao publicada, com imagem, abre em testar-publicados.mjs.
const SEM_IMAGEM = process.env.SEM_GPU ? '&sem-cena=1' : '';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();


/** As regras, sem tela: os pontos, o fim do tempo e a agenda de cada comodo. */
function regras() {
  for (let s = 0; s < SALAS.length; s++) {
    const p = new Partida(s); exigir(p.agenda.dia.metas.length === METAS && p.pontos(0) === 0 && !p.acabou, 'a partida comecou errada em ' + SALAS[s]);
    p.manobra('Kickflip', 1); p.manobra('360 Flip', 6); exigir(p.flips === 2 && p.giros === 1 && p.sequencia === 6, 'as manobras nao foram contadas');
    // Cinco manobras numa linha cumprem o ultimo compromisso de qualquer comodo, uma vez so.
    p.agenda.len = 5; const n = p.agenda.conferir(); exigir(n.includes(METAS - 1) && p.metas === n.length && !p.agenda.conferir().length, 'o compromisso nao vale uma vez so');
    exigir(p.pontos(500) === 500 + p.metas * POR_META && p.encerrar(500, 100) === 600 + p.metas * POR_META && p.pontos(0) === p.final, 'a conta dos pontos mudou');
    p.tempo = DURACAO; exigir(p.acabou && p.resta === 0, 'o tempo nao acaba');
  }
  exigir(new Set(SALAS.map(s => DIAS[s].dia)).size === 3, 'os tres dias nao sao diferentes');
  console.log(`ok  ${ID}: regras e agenda dos tres comodos`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30, 1 / 30, false); __jogo.desenhar(); }, seg);
const jogarSozinho = (p, seg = DURACAO + 8) => p.evaluate(s => { __jogo.robo(s); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
async function abrir(viewport, celular, hash = '', { antes, primeiraVez, manual = true } = {}) {
  const c = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, primeiraVez }); if (antes) await c.addInitScript(antes);
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(`${base}#${manual ? 'manual' : 'livre'}${SEM_IMAGEM}${hash}`); await pronto(p);
  return { p, fim: async () => { exigir(!erros.length, 'erros no console: ' + erros.join(' | ')); await c.close(); } };
}
/** Tudo dentro da tela, sem um item em cima do outro, e o que se toca com 44 px ou mais. */
async function conferirTela(p, onde, seletor) {
  const ruim = await p.evaluate(s => {
    const v = [...document.querySelectorAll(s)].filter(e => e.checkVisibility()).map(e => ({ n: e.id || e.textContent.trim().slice(0, 16) || e.tagName, b: e.matches('button, a'), r: e.getBoundingClientRect() })).filter(e => e.r.width), l = [];
    for (const e of v) { if (e.r.left < -1 || e.r.right > innerWidth + 1 || e.r.top < -1 || e.r.bottom > innerHeight + 1) l.push(e.n + ' fora da tela'); if (e.b && Math.min(e.r.height, e.r.width) < 43.5) l.push(e.n + ' pequeno demais'); }
    for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) { const a = v[i].r, b = v[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) l.push(`${v[i].n} sobre ${v[j].n}`); }
    return l;
  }, seletor); exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
const PAINEL = '.placar, #resta, #pausar, #botoes button', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 1); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#trocar-sala'); await p.waitForFunction(() => !__jogo.estado().ocupado, null, { timeout: 90000 }); await tocar('#jogar');
  let e = await estado(p); exigir(e.fase === 'jogo' && e.sala === 'desk' && e.pontos === 0 && e.toque === celular, 'a partida comecou errada: ' + JSON.stringify(e));
  const z0 = e.z, x0 = e.x, longe = q => Math.hypot(q.x - x0, q.z - z0);
  if (celular) {
    // O dedo esquerdo para cima rema.
    const d = await p.context().newCDPSession(p), de = { x: 70, y: 600 };
    await d.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [de] }); await d.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: de.x, y: de.y - 60 }] }); await passar(p, 1.2); await d.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else { await p.keyboard.down('w'); await passar(p, 1.2); await p.keyboard.up('w'); }
  e = await estado(p); exigir(longe(e) > 1, `nao andou: ${JSON.stringify(e)}`);
  if (!celular) { await p.keyboard.down('Space'); await passar(p, .3); await p.keyboard.up('Space'); await passar(p, .2); exigir((await estado(p)).estado !== 'ground', 'nao pulou'); await passar(p, 1); }
  await conferirTela(p, nome, PAINEL); await foto('2-jogo');
  await tocar('#pausar'); const antes = (await estado(p)).resta; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.resta === antes, 'o tempo correu na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); const m = await p.getAttribute('#agenda-fixa', 'aria-pressed'); await tocar('#agenda-fixa'); exigir(await p.getAttribute('#agenda-fixa', 'aria-pressed') !== m, 'a opcao da agenda nao muda');
  await tocar('#continuar'); await jogarSozinho(p); await passar(p, .2); e = await estado(p); exigir(e.fase === 'fim' && e.pontos > 1000 && e.flips > 0, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).includes(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado: ' + await p.textContent('#titulo') + ' ' + await p.getAttribute('#desafiar', 'href'));
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos === 0 && e.resta === DURACAO && e.metas === 0, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}: partida`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320], [1366, 768]]) {
    const { p, fim } = await abrir({ width, height }, width < 1000, '&meta=40'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 40)}`), 'o convite nao mostra a marca');
    await conferirTela(p, `${width}x${height} abertura`, TELA); await (width < 1000 ? p.tap('#jogar') : p.click('#jogar')); await passar(p, 1); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
  }
  console.log(`ok  ${ID} em telas pequenas e deitado`);
}
async function tutorial() { // abre sozinho so na primeira vez, com a meta, e nao volta
  const { p, fim } = await abrir({ width: 320, height: 568 }, true, `&direto=1&dia=${hoje}`, { primeiraVez: true }), alvo = lerValor(ID, desafioDe(ID, hoje).meta);
  exigir(await p.isVisible('#tutorial') && (await estado(p)).fase === 'abertura', 'a primeira partida comecou sem o tutorial'); exigir((await p.textContent('#tt-titulo')).endsWith(alvo), 'o tutorial nao mostra a meta: ' + await p.textContent('#tt-titulo'));
  await conferirTela(p, 'tutorial', '#tutorial button, #tutorial a'); await p.screenshot({ path: join(fotos, `${ID}-tutorial.png`) }); await p.tap('#tt-ok'); await passar(p, .1); exigir((await estado(p)).fase === 'jogo', 'o tutorial nao comecou a partida');
  await p.reload(); await pronto(p); exigir(await p.isHidden('#tutorial') && (await estado(p)).fase === 'jogo', 'o tutorial voltou na segunda vez');
  await p.keyboard.press('p'); await p.tap('#como-pausa'); exigir(await p.locator('#tt-passos li').count() === 4 && await p.isVisible('#tt-passos'), 'o tutorial completo nao abriu na pausa'); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa'), 'fechar o tutorial saiu da pausa'); await fim(); console.log(`ok  ${ID}: tutorial`);
}
async function dia() { // o mesmo comodo para todos, vencer vale, e o link de outro dia nao
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); exigir(await o.p.isHidden('#trocar-sala'), 'o desafio deixa trocar de comodo'); await o.p.tap('#jogar'); return { ...o, texto, sala: (await estado(o.p)).sala }; };
  const a = await inicio(hoje), c = await inicio(hoje - 1), { meta } = desafioDe(ID, hoje);
  exigir(a.sala === SALAS[hoje % 3] && c.sala !== a.sala, 'o comodo do dia nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)), 'a abertura nao explica o desafio: ' + a.texto);
  exigir((await a.p.textContent('#rotulo')).startsWith('de '), 'a meta nao aparece no placar');
  for (const o of [a, c]) await jogarSozinho(o.p);
  const n = (await estado(a.p)).pontos; exigir(await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'o desafio do dia nao foi guardado');
  if (n >= meta) exigir((await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!'), 'a vitoria do dia nao apareceu');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  await p.tap('#jogar'); await passar(p, 6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await passar(p, 1); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await passar(p, 1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, o som, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); await passar(p, 3); await jogarSozinho(p, 20);
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  const n = (await estado(p)).pontos; await p.click('#recomecar'); exigir((await estado(p)).pontos === 0 && n > 0 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos');
  await p.setViewportSize(EM_PE); await passar(p, .2); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(20); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); const a = await estado(p); exigir(a.fase === 'jogo', 'A nao comeca');
  await botao(0, true); await passar(p, 1.2); await botao(0, false); let e = await estado(p); exigir(Math.hypot(e.x - a.x, e.z - a.z) > 1, 'A nao rema');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  regras();
  // Um de cada vez: a cena pesa, e varias ao mesmo tempo estouram a espera.
  for (const prova of [() => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle]) await prova();
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
