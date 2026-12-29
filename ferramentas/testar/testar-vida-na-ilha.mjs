// Joga uma partida inteira de Vida na Ilha, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// Sao dois modos: a gincana, que vale pontos, e a ilha da pessoa, que fica guardada. As imagens ficam em ferramentas/fotos/.
import { escolherProvas } from './provas.mjs';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DURACAO, Partida, TEMAS, quandoE, vale } from '../../jogos/vida-na-ilha/src/partida.ts';
import { REGRAS } from '../../jogos/cadastro.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { lerMundo } from '../../jogos/comum/mundos.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'vida-na-ilha';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

function regras() {
  // o que vale o dobro muda com o dia, na mesma ordem das metas
  exigir(TEMAS.length === REGRAS[ID].metas.length, 'ha mais metas do que temas');
  const p = new Partida(1); exigir(p.pegar('peixe', { p: 500 }) === 120 && p.pegar('inseto', { p: 100 }) === 20 && p.pegar('peixe', { p: 5000 }, true, true) === 240 && p.pontos === 380 && p.peixes === 2 && p.gigantes === 1 && p.especies === 1, 'os pontos do dia de pesca estao errados');
  const t = new Partida(3); exigir(t.pegar('fossil') === 60 && t.pegar('praia') === 20 && t.pegar('fruta') === 5, 'a caca ao tesouro nao dobra fossil e praia'); exigir(vale('fossil') < vale('peixe'), 'fossil vale mais que peixe');
  t.passo(DURACAO + 1); exigir(t.acabou && !t.pegar('peixe') && t.pontos === 85, 'depois do fim ainda conta ponto');
  for (let s = 1; s < 400; s++) { const q = new Date(quandoE(s)), h = q.getHours(); exigir(h >= 8 && h <= 20 && q.getDate() <= 6, 'dia ou hora ruim na gincana ' + s); }
  console.log(`ok  ${ID}: regras da partida`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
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
    const v = [...document.querySelectorAll(s)].filter(e => e.checkVisibility()).map(e => ({ n: e.id || e.className || e.tagName, b: e.matches('button, a, b'), r: e.getBoundingClientRect() })).filter(e => e.r.width), l = [];
    for (const e of v) { if (e.r.left < -1 || e.r.right > innerWidth + 1 || e.r.top < -1 || e.r.bottom > innerHeight + 1) l.push(e.n + ' fora da tela'); if (e.b && Math.min(e.r.height, e.r.width) < 43.5) l.push(e.n + ' pequeno demais'); }
    for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) { const a = v[i].r, b = v[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) l.push(`${v[i].n} sobre ${v[j].n}`); }
    return l;
  }, seletor); exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
const PAINEL = '#placar, #toolchip, #pausar, #hint, #stick, #tbtns button', TELA = '#tela button, #tela a, #fim button, #fim a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

const ONDE = p => p.evaluate(() => { const { G, W } = __jogo.ilha.interno; return JSON.stringify([G.px, G.py, W.obj.map((o, i) => o?.k === 'dig' ? i : 0).filter(Boolean)]); });
async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 1); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura'); await tocar('#escolha button:last-child');
  await tocar('#jogar'); await passar(p, .3); let e = await estado(p); exigir(e.fase === 'jogo' && e.gincana && e.toque === celular, 'a gincana comecou errada');
  const x = e.x; let depois;
  if (celular) {
    const dedo = await p.context().newCDPSession(p), r = await p.locator('#stick').boundingBox(), y = r.y + r.height / 2;
    await dedo.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x + r.width / 2, y }] }); await dedo.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: r.x + 6, y }] }); await passar(p, .3); depois = (await estado(p)).x; await dedo.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else { await p.keyboard.down('ArrowLeft'); await passar(p, .3); depois = (await estado(p)).x; await p.keyboard.up('ArrowLeft'); }
  exigir(depois < x - 8, `o comando nao leva para a esquerda: ${x} -> ${depois}`); await passar(p, .3); exigir(Math.abs((await estado(p)).x - depois) < 2, 'o comando ficou preso');
  const qual = () => p.textContent('#tName'), antes = (await passar(p, .5), await qual()); if (celular) await p.tap('#bT'); else await p.keyboard.press('KeyR'); await passar(p, .5); exigir(await qual() !== antes, 'a ferramenta nao troca: ' + antes);
  // a rede balanca com o botao de acao
  await p.evaluate(() => { __jogo.ilha.interno.S.eq = 0; }); if (celular) await p.tap('#bA'); else await p.keyboard.press('Space'); exigir(await p.evaluate(() => __jogo.ilha.interno.G.swing > 0), 'o botao de acao nao usa a rede');
  await p.evaluate(() => __jogo.robo(60, 1)); await passar(p, 3); await conferirTela(p, nome, PAINEL); await foto('2-jogo');
  await tocar('#pausar'); const parado = (await estado(p)).resta; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.resta === parado, 'o tempo correu na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa');
  await tocar('#continuar'); await p.evaluate(() => __jogo.robo(200, 1)); await passar(p, .1); e = await estado(p); exigir(e.fase === 'fim' && e.pontos > 250 && e.pontos < 4000, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado'); exigir(!(await p.evaluate(id => localStorage.getItem(id + '.ilha'), ID)), 'a gincana gravou uma ilha');
  await tocar('#de-novo'); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos === 0 && e.resta > DURACAO - 1, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function minhaIlha() { // a ilha da pessoa: criar, conversar, menus, guardar e voltar a ela
  const { p, fim } = await abrir(EM_PE, true); await p.tap('#jogar'); exigir((await estado(p)).criando && await p.isVisible('#criar'), 'a ficha do morador nao abriu'); await conferirTela(p, 'ficha', '#criar-sair, #morar, #fName, #fIsle'); await p.screenshot({ path: join(fotos, `${ID}-ficha.png`) });
  await p.fill('#fName', 'Duda'); await p.fill('#fIsle', 'Araponga'); await p.locator('#swHair button').nth(4).tap(); await p.tap('#morar'); await passar(p, 2); let e = await estado(p); exigir(e.fase === 'jogo' && !e.gincana && !e.criando, 'a ilha nao comecou');
  exigir(await p.isVisible('#dlg'), 'ninguem da as boas-vindas'); for (let i = 0; i < 40 && await p.isVisible('#dlg'); i++) { const o = p.locator('#dCh button').last(); if (await o.isVisible()) await o.tap(); else await p.tap('#dlgBox'); await passar(p, .6); } exigir(await p.isHidden('#dlg'), 'a conversa nao termina'); await passar(p, 6);
  await conferirTela(p, 'ilha', '#clock, #wallet, #pausar, #dock button, #stick, #tbtns button'); await p.screenshot({ path: join(fotos, `${ID}-ilha.png`) });
  await p.tap('#bPhone'); await p.waitForTimeout(250); exigir(await p.locator('#pBody .app').count() === 12, 'o celular da ilha nao tem os 12 menus'); await p.keyboard.press('Escape'); exigir(await p.isHidden('#panel') && !(await estado(p)).pausado, 'Esc nao fechou o menu da ilha'); await p.keyboard.press('Escape'); exigir((await estado(p)).pausado && await p.isHidden('#recomecar'), 'o segundo Esc nao pausou');
  await p.tap('#continuar'); await p.evaluate(() => { const { S } = __jogo.ilha.interno; S.coins = 4321; S.houseLv = 1; }); await p.keyboard.press('p'); await p.tap('#encerrar'); await p.tap('#encerrar').catch(() => {}); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && (await p.textContent('#texto')).includes('Araponga') && await p.isHidden('#desafiar') && await p.isHidden('#recorde'), 'encerrar nao mostrou a ilha guardada');
  exigir(await p.evaluate(() => (localStorage.getItem('jogarena.album') ?? '') + (localStorage.getItem('jogarena.conquistas') ?? '')).then(t => t.includes('vida-na-ilha-casa')), 'a conquista da casa nao entrou');
  await p.reload(); await pronto(p); exigir((await p.textContent('#escolha')).includes('Ilha Araponga'), 'a abertura nao mostra a ilha guardada'); await p.tap('#jogar'); await passar(p, 1); const s = await p.evaluate(() => { const { S } = __jogo.ilha.interno; return [S.name, S.coins, S.houseLv, S.look.hair]; }); exigir(s[0] === 'Duda' && s[1] === 4321 && s[2] === 1, 'a ilha voltou diferente: ' + s);
  // tudo que se vende tem preco: o original tinha dois moveis com o codigo repetido, e comprar um deles estragava as moedas
  exigir(await p.evaluate(() => Object.values(__jogo.ilha.interno.IT).filter(i => i.id !== 'flowers').filter(i => ('buy' in i && !(i.buy >= 0)) || !(i.p >= 0) || (i.ms && i.c === 'furn' && !(i.buy > 0))).map(i => i.id).join()).then(t => t || null) === null, 'ha item sem preco');
  // jogo salvo estragado: vale a copia
  // Ilha de verdade em arquivo (jogos/comum/mundos.ts): chega igual, e o proprio jogo a abre de volta.
  const salva = await p.evaluate(() => { __jogo.ilha.guardar(); return localStorage.getItem('vida-na-ilha.ilha'); }), lida = lerMundo(salva); exigir(lida?.mundo === ID && lida.texto === salva, 'a ilha em arquivo sai diferente da salva');
  await p.setInputFiles('#fileIn', { name: 'ilha.json', mimeType: 'application/json', buffer: Buffer.from(lida.texto) }); await p.getByText('Ilha aberta!').first().waitFor({ state: 'attached', timeout: 10000 }); exigir(await p.evaluate(() => JSON.parse(localStorage.getItem('vida-na-ilha.ilha')).seed) === JSON.parse(salva).seed, 'o jogo nao abriu a ilha do arquivo');
  await p.evaluate(() => { __jogo.ilha.guardar(); __jogo.ilha.fechar(); localStorage.setItem('vida-na-ilha.ilha', '{quebrado'); }); exigir(await p.evaluate(() => { const g = __jogo.ilha.guardada(); return !g || g.nome === 'Duda'; }), 'jogo salvo estragado quebrou'); await fim(); console.log(`ok  ${ID}: a ilha da pessoa`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=40'); exigir((await p.textContent('#inicio-texto')).includes(`mais de ${lerValor(ID, 40)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, 5); await p.evaluate(() => { document.getElementById('pontos').textContent = '1.888'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
  }
  const { p, fim } = await abrir(EM_PE, true, '&gincana=1'); await p.tap('#jogar'); await passar(p, .2); await p.setViewportSize({ width: 844, height: 390 }); await p.locator('#continuar').waitFor({ timeout: 8000 }).catch(() => { throw new Error('girar o celular nao pausou'); }); await fim();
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
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#inicio-texto'); await o.p.tap('#jogar'); await passar(o.p, 1.5); return { ...o, texto, cena: await ONDE(o.p) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta.toLocaleString('pt-BR')}`, 'a meta nao aparece no placar'); for (const o of [a, c]) { await o.p.evaluate(() => __jogo.robo(200, 2)); await passar(o.p, .1); }
  const n = (await estado(a.p)).pontos; exigir(n >= meta && (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '&gincana=1', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  await p.tap('#jogar'); await passar(p, 6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await passar(p, 1); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await passar(p, 1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#de-novo') && (await p.textContent('#fim-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false, '&gincana=1'); await p.click('#jogar'); await p.evaluate(() => __jogo.robo(60, 2)); const n = (await estado(p)).pontos; exigir(n > 0, 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir((await estado(p)).pontos === 0 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '&gincana=1', { manual: false }); await p.click('#jogar'); const n = await p.evaluate(async () => { await __jogo.robo(60, 2); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '&gincana=1', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); const a = await estado(p); exigir(a.fase === 'jogo', 'A nao comeca'); await p.evaluate(() => { __eixos[0] = 1; }); await passar(p, .3); await p.evaluate(() => { __eixos[0] = 0; }); exigir((await estado(p)).x > a.x + 8, 'o analogico nao leva'); await apertar(5); await passar(p, .3); exigir(await p.evaluate(() => __jogo.ilha.interno.S.eq) === 1, 'RB nao troca a ferramenta');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); await p.evaluate(() => { __eixos[0] = 1; }); await passar(p, .1);
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  const provas = escolherProvas([regras, () => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle, minhaIlha], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else await Promise.all(provas.map(f => f()));
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
