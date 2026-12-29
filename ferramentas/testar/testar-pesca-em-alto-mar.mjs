// Joga partidas inteiras de Pesca em Alto-Mar e confere regras, telas, mouse, teclado, controle, pausa, ranking, loja e limite de tempo.
// O jogo pede WebGPU, que o GitHub nao tem. Por isso quase tudo roda com #sem-cena: a ilha, o pier, o barco e a pescaria de verdade, sem desenhar (ver src/semcena.ts).
// A ultima prova abre o jogo com a imagem, em computador com placa de video. As imagens ficam em ferramentas/fotos/.
import { escolherProvas } from './provas.mjs';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FISH } from '../../jogos/pesca-em-alto-mar/src/mar/game/FishTable.js';
import { DURACAO, Partida, ROTEIROS, pontosDe } from '../../jogos/pesca-em-alto-mar/src/partida.ts';
import { REGRAS } from '../../jogos/cadastro.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { ARQUIVO, origemDosProgramas } from '../programas-da-pesca.mjs';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'pesca-em-alto-mar';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

function regras() {
  exigir(JSON.parse(readFileSync(ARQUIVO, 'utf8')).origem === origemDosProgramas(), 'a lista de programas da placa ficou velha, e o jogo abre mais devagar. Rode: node ferramentas/programas-da-pesca.mjs');
  exigir(ROTEIROS.length === REGRAS[ID].metas.length, 'ha mais metas do que roteiros');
  // A tabela da pagina do jogo: cada especie no seu grupo, dentro dos pontos escritos ali, e todas as 18 citadas uma vez.
  const pagina = readFileSync(join(raiz, 'site/src/paginas/PescaEmAltoMar.tsx'), 'utf8'), citadas = [];
  for (const [, de, ate, nomes] of pagina.matchAll(/De (\d+) a (\d+) pontos: ([^.]+)\./g)) {
    const l = nomes.split(/, | e /).map(n => Object.keys(FISH).find(e => FISH[e].name.toLowerCase() === n) ?? exigir(false, 'a pagina cita um peixe que nao existe: ' + n)), v = l.map(e => FISH[e].kg.map(kg => pontosDe(e, kg))); citadas.push(...l);
    exigir(Math.min(...v.map(x => x[0])) === +de && Math.max(...v.map(x => x[1])) === +ate, `a pagina diz ${de} a ${ate} pontos, e o jogo da ${JSON.stringify(v)}: ${nomes}`);
  }
  exigir(citadas.length === 18 && new Set(citadas).size === 18 && pagina.includes(`entre ${Math.min(...REGRAS[ID].metas)} e ${Math.max(...REGRAS[ID].metas)} pontos`), 'a pagina nao cita as 18 especies uma vez, ou a meta mudou: ' + citadas);
  const p = new Partida(0), base = pontosDe('jack', 2); const a = p.pegar('jack', 2); exigir(a.dobro && a.nova && !a.grande && a.pontos === base * 2 + 15, 'o xareu do dia nao vale o dobro: ' + JSON.stringify(a));
  exigir(p.pegar('jack', 2).pontos === base * 2, 'a especie repetida ganhou bonus'); exigir(pontosDe('jack', 6) > base, 'peixe maior nao vale mais'); p.perder(); exigir(p.melhorSeguidos === 2 && p.seguidos === 0 && p.peixes === 2 && p.especies === 1, 'a conta de seguidos esta errada');
  const n = p.pontos; p.passo(DURACAO + 1); exigir(p.acabou && !p.pegar('tuna', 5).pontos && p.pontos === n, 'depois do fim ainda conta ponto'); console.log(`ok  ${ID}: regras da partida`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
async function abrir(viewport, hash = '', { antes, primeiraVez, manual = true, cena = false } = {}) {
  const c = await nav.newContext({ viewport, primeiraVez }); if (antes) await c.addInitScript(antes);
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(`${base}#${cena ? '' : 'sem-cena&'}${manual ? 'manual' : 'livre'}${hash}`); await pronto(p);
  return { p, fim: async () => { exigir(!erros.length, 'erros no console: ' + erros.join(' | ')); await c.close(); } };
}
/** Tudo dentro da tela, sem um item em cima do outro, e o que se clica com 44 px ou mais. */
async function conferirTela(p, onde, seletor) {
  const ruim = await p.evaluate(s => {
    const v = [...document.querySelectorAll(s)].filter(e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map(e => ({ n: e.id || e.className || e.tagName, b: e.matches('button, a'), r: e.getBoundingClientRect() })).filter(e => e.r.width), l = [];
    for (const e of v) { if (e.r.left < -1 || e.r.right > innerWidth + 1 || e.r.top < -1 || e.r.bottom > innerHeight + 1) l.push(e.n + ' fora da tela'); if (e.b && Math.min(e.r.height, e.r.width) < 43.5) l.push(e.n + ' pequeno demais'); }
    for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) { const a = v[i].r, b = v[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) l.push(`${v[i].n} sobre ${v[j].n}`); }
    return l;
  }, seletor); exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
const PAINEL = '.placar, #resta, #pausar, #recado, #conselho, #acao, .gm-map, .gm-purse, .gm-fight', TELA = '#tela button, #tela a, #fim button, #fim a', PC = { width: 1280, height: 720 };

async function partida(viewport) { // a pescaria rapida inteira, com mouse e teclado
  const nome = viewport.width, { p, fim } = await abrir(viewport), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura'); await p.click('#escolha button:last-child'); await p.click('#jogar'); await passar(p, .3); let e = await estado(p);
  exigir(e.fase === 'jogo' && e.doDia && e.equipada && e.vara === 'idle', 'a pescaria comecou errada: ' + JSON.stringify(e)); await conferirTela(p, nome, PAINEL);
  // cada lugar tem um parapeito de um lado: basta andar para algum
  let andou = 0; for (const t of ['KeyD', 'ArrowLeft', 'KeyS']) { const a = await estado(p); await p.keyboard.down(t); await passar(p, .4); await p.keyboard.up(t); const d = await estado(p); if (Math.hypot(d.x - a.x, d.z - a.z) > .3) andou++; } exigir(andou >= 2, 'as teclas de andar nao respondem: ' + andou);
  // segurar puxa a vara, soltar lanca
  { const { yaw } = await estado(p); await p.keyboard.down('KeyH'); await passar(p, .5); await p.keyboard.up('KeyH'); exigir(Math.abs((await estado(p)).yaw - yaw) > .1, 'H nao olha para o lado'); await p.keyboard.down('KeyF'); await passar(p, .5); await p.keyboard.up('KeyF'); }
  await p.mouse.move(viewport.width / 2, viewport.height / 2); await p.mouse.down(); await passar(p, .8); exigir((await estado(p)).vara === 'windup', 'segurar o botao nao puxa a vara'); await p.mouse.up(); await passar(p, 2.5); exigir((await estado(p)).vara === 'floating', 'soltar nao lanca: ' + (await estado(p)).vara);
  await p.mouse.down({ button: 'right' }); await passar(p, .1); await p.mouse.up({ button: 'right' }); await passar(p, 7); exigir((await estado(p)).vara === 'idle', 'o botao direito nao recolhe: ' + (await estado(p)).vara);
  await p.evaluate(() => { const r = __jogo.criarRobo(); for (let i = 0; i < 3000 && !__jogo.app.game.fight; i++) { r(1 / 30); __jogo.avancar(1 / 30); } for (let i = 0; i < 15; i++) { r(1 / 30); __jogo.avancar(1 / 30); } }); await p.waitForTimeout(400); await conferirTela(p, nome + ' briga', PAINEL); await foto('2-briga');
  await p.keyboard.press('Escape'); const parado = (await estado(p)).resta; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.resta === parado, 'o tempo correu na pausa'); await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); await p.click('#continuar');
  await p.evaluate(() => __jogo.robo(300)); e = await estado(p); exigir(e.fase === 'fim' && e.pontos > 150 && e.pontos < 1600 && e.feitos.peixes > 2, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado'); exigir(!(await p.evaluate(id => localStorage.getItem(id + '.ilha'), ID) ?? '').includes('"count"'), 'a pescaria rapida mexeu na vida de pescador');
  await p.click('#de-novo'); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos === 0 && e.resta > DURACAO - 1, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}x${viewport.height}`);
}
async function lugares() { // os quatro roteiros dao peixe, o barco nao afunda, e a mesma semente da as mesmas mordidas
  const { p, fim } = await abrir(PC); await p.click('#escolha button:last-child'); await p.click('#jogar');
  const pescar = (r, s, o) => p.evaluate(([r, s, o]) => { __jogo.ir(r, s); let baixo = 9; const q = __jogo.criarRobo(o), v = []; const g = __jogo.app.game; let ant = 0; for (let i = 0; i < 2700; i++) { q(1 / 30); __jogo.avancar(1 / 30); baixo = Math.min(baixo, __jogo.app.boatCtl.position.y); const n = __jogo.partida().peixes; if (n > ant) { v.push(g.state.lastCatch.species.id ?? g.state.lastCatch.species); ant = n; } } return { v, baixo, pontos: __jogo.partida().pontos, modo: __jogo.estado().modo }; }, [r, s, o]);
  for (const r of [0, 1, 2, 3]) { const a = await pescar(r, 5, {}), b = await pescar(r, 5, { reacao: .5 }); exigir(a.v.length >= 2 && a.pontos > 40, `roteiro ${r} quase nao da peixe: ` + JSON.stringify(a)); exigir(a.v[0] === b.v[0] && a.v[1] === b.v[1], `roteiro ${r}: as mordidas mudam entre pessoas: ${a.v} e ${b.v}`); exigir(a.baixo > -1.5, `roteiro ${r}: o barco afundou`); exigir((r === 1 || r === 2) === (a.modo === 'deck'), `roteiro ${r}: lugar errado: ${a.modo}`); }
  await fim(); console.log(`ok  ${ID}: os quatro lugares do dia`);
}
async function vida() { // vender, comprar, guardar e voltar; Esc fecha a banca antes de pausar
  const { p, fim } = await abrir(PC); await p.click('#jogar'); await passar(p, .3); let e = await estado(p); exigir(e.fase === 'jogo' && !e.doDia && !e.equipada, 'a vida de pescador comecou errada');
  await p.keyboard.press('KeyR'); await passar(p, .1); await p.keyboard.press('KeyR'); await passar(p, .2);
  await p.evaluate(() => { const s = __jogo.app.game.state; s.addFish('redSnapper', 6, 9); s.addFish('jack', 3, 9); }); await passar(p, .2);
  await p.keyboard.press('KeyI'); await passar(p, .2); exigir((await estado(p)).painel && (await p.textContent('.gm-panel.is-open')).includes('Pargo'), 'a caixa nao abre com I'); await p.waitForTimeout(300); await conferirTela(p, 'caixa', '.gm-panel.is-open button'); await p.keyboard.press('Escape'); await passar(p, .1); e = await estado(p); exigir(!e.painel && !e.pausado, 'Esc nao fechou a caixa');
  await p.evaluate(() => { const g = __jogo.app.game; g.hud.openStand(g.vendors[0]); }); await p.waitForTimeout(300); await p.getByRole('button', { name: /Vender tudo/ }).click(); const ganhou = await p.evaluate(() => __jogo.app.game.state.money); exigir(ganhou > 100 && !(await p.evaluate(() => __jogo.app.game.state.inventory.length)), 'vender tudo nao pagou: ' + ganhou);
  await p.evaluate(() => { const g = __jogo.app.game; g.hud.closeStand(); g.hud.openStand(g.vendors[1]); }); await p.waitForTimeout(300); await conferirTela(p, 'loja', '.gm-panel.is-open'); await p.getByRole('button', { name: /^60 moedas/ }).click(); e = await p.evaluate(() => [__jogo.app.game.state.money, __jogo.app.game.state.upgrades.line]); exigir(e[0] === ganhou - 60 && e[1] === 1, 'a compra saiu errada: ' + e); await p.screenshot({ path: join(fotos, `${ID}-loja.png`) });
  await p.keyboard.press('Escape'); await passar(p, .1); await p.keyboard.press('Escape'); exigir((await estado(p)).pausado && await p.isHidden('#recomecar') && await p.isVisible('#dia-passa'), 'o segundo Esc nao pausou'); await p.click('#encerrar'); await p.click('#encerrar').catch(() => {}); await passar(p, .1);
  exigir((await estado(p)).fase === 'fim' && (await p.textContent('#texto')).includes('2 de 18') && await p.isHidden('#desafiar'), 'encerrar nao mostrou a pescaria guardada'); await p.reload(); await pronto(p); exigir((await p.textContent('#escolha')).includes(`${ganhou - 60} moedas e 2 de 18`), 'a vida nao ficou guardada: ' + await p.textContent('#escolha'));
  // jogo salvo estragado: comeca outra, sem quebrar
  await p.evaluate(id => { const guardar = localStorage.setItem.bind(localStorage); guardar(id + '.ilha', '{quebrado'); Storage.prototype.setItem = () => {}; }, ID); await p.reload(); await pronto(p); exigir((await p.textContent('#escolha')).includes('sem pressa'), 'jogo salvo estragado quebrou'); await fim(); console.log(`ok  ${ID}: vida de pescador`);
}
async function telas() { // janelas pequenas de computador, com o desafio de um amigo
  for (const [width, height] of [[1024, 600], [1366, 640], [1920, 1080]]) {
    const { p, fim } = await abrir({ width, height }, '&meta=40'); exigir((await p.textContent('#inicio-texto')).includes(`mais de ${lerValor(ID, 40)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA); await p.click('#jogar'); await passar(p, 1); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
  }
  // no celular o jogo nao baixa nada e explica
  const c = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36' }), q = await c.newPage(); let pesados = 0; q.on('request', r => { if (/\.(glb|bin|ogg)$/.test(r.url())) pesados++; });
  await q.goto(base); await q.locator('#carga[role=alert]').waitFor(); exigir((await q.textContent('#carga')).includes('abre no computador') && !pesados, 'no celular o jogo tentou abrir'); await c.close(); console.log(`ok  ${ID}: janelas pequenas e aviso no celular`);
}
async function tutorial() {
  const { p, fim } = await abrir(PC, `&direto=1&dia=${hoje}`, { primeiraVez: true }), alvo = lerValor(ID, desafioDe(ID, hoje).meta);
  exigir(await p.isVisible('#tutorial') && (await estado(p)).fase === 'abertura', 'a primeira partida comecou sem o tutorial'); exigir((await p.textContent('#tt-titulo')).endsWith(alvo), 'o tutorial nao mostra a meta: ' + await p.textContent('#tt-titulo')); await conferirTela(p, 'tutorial', '#tutorial button, #tutorial a'); await p.click('#tt-ok'); await passar(p, .1); exigir((await estado(p)).fase === 'jogo', 'o tutorial nao comecou a partida');
  await p.reload(); await pronto(p); exigir(await p.isHidden('#tutorial') && (await estado(p)).fase === 'jogo', 'o tutorial voltou na segunda vez'); await p.keyboard.press('p'); await p.click('#como-pausa'); exigir(await p.locator('#tt-passos li').count() === 4 && await p.isVisible('#tt-passos'), 'o tutorial completo nao abriu na pausa'); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa'), 'fechar o tutorial saiu da pausa'); await fim(); console.log(`ok  ${ID}: tutorial`);
}
async function dia() {
  const inicio = async (d, extra = '') => { const o = await abrir(PC, `&dia=${d}${extra}`), texto = await o.p.textContent('#inicio-texto'); await o.p.click('#jogar'); await passar(o.p, .5); return { ...o, texto, cena: (await estado(o.p)).roteiro }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje); exigir(a.cena === b.cena && a.cena !== c.cena && REGRAS[ID].metas[a.cena] === meta, 'o desafio nao e igual para todos, ou a meta e de outro lugar');
  exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto); exigir(await a.p.textContent('#rotulo') === `de ${meta.toLocaleString('pt-BR')}`, 'a meta nao aparece no placar');
  for (const o of [a, c]) await o.p.evaluate(() => __jogo.robo(300)); const n = (await estado(a.p)).pontos; exigir(n >= meta && (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, `a vitoria do dia nao foi guardada: ${n} de ${meta}`);
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking'); exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(PC, '&pescaria=1', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  await p.click('#jogar'); await passar(p, 6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.click('#mais-tempo'); await passar(p, 1); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await passar(p, 1); await p.click('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#de-novo') && (await p.textContent('#fim-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() {
  const { p, fim } = await abrir(PC, '&pescaria=1'); await p.click('#jogar'); const n = await p.evaluate(() => __jogo.robo(80)); exigir(n > 0, 'o robo nao pontuou'); await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir((await estado(p)).pontos === 0 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 1024, height: 600 }, '&pescaria=1', { manual: false }); await p.click('#jogar'); const n = await p.evaluate(() => __jogo.robo(80));
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, '&pescaria=1', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); const a = await estado(p); exigir(a.fase === 'jogo', 'A nao comeca'); await passar(p, .2); exigir((await p.textContent('#acao')).startsWith('RT'), 'o aviso nao mostra o botao do controle: ' + await p.textContent('#acao'));
  await p.evaluate(() => { __eixos[2] = 1; }); await passar(p, .3); await p.evaluate(() => { __eixos[2] = 0; __eixos[0] = 1; }); await passar(p, .5); await p.evaluate(() => { __eixos[0] = 0; }); const b = await estado(p); exigir(Math.abs(b.yaw - a.yaw) > .1 && Math.hypot(b.x - a.x, b.z - a.z) > .3, 'os analogicos nao olham ou nao andam');
  await botao(7, true); await passar(p, .8); await botao(7, false); await passar(p, 2.5); exigir(['floating', 'idle'].includes((await estado(p)).vara) && await p.evaluate(() => __jogo.app.game.rod.equipped), 'RT nao lanca'); await botao(6, true); await passar(p, .1); await botao(6, false); await passar(p, 7); exigir((await estado(p)).vara === 'idle', 'LT nao recolhe: ' + (await estado(p)).vara);
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); await apertar(8); exigir((await estado(p)).painel, 'Select nao abre a caixa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).painel, 'B nao fecha a caixa');
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
async function imagem() { // o jogo com a imagem de verdade: abre, desenha e pesca. So em computador com WebGPU.
  if (process.env.SEM_GPU) return console.log(`pulado  ${ID}: a imagem precisa de WebGPU`);
  const { p, fim } = await abrir(PC, '&pescaria=1', { cena: true }); await p.click('#jogar');
  const r = await p.evaluate(async () => { const o = []; for (const k of [2, 0, 1, 3]) { __jogo.ir(k, 4); const q = __jogo.criarRobo(); let baixo = 9; for (let i = 0; i < 240; i++) { q(1 / 30); __jogo.avancar(1 / 30); baixo = Math.min(baixo, __jogo.app.boatCtl.position.y); await new Promise(f => setTimeout(f)); } o.push(baixo); } return o; }); exigir(r.every(y => y > -1.5), 'o barco afundou: ' + r);
  await p.screenshot({ path: join(fotos, `${ID}-imagem.png`) }); const cores = new Set((await p.screenshot({ clip: { x: 200, y: 150, width: 300, height: 200 } })).subarray(200, 4000)).size; exigir(cores > 100, 'a tela saiu lisa'); await fim(); console.log(`ok  ${ID}: imagem de verdade`);
}
try {
  const provas = escolherProvas([regras, () => partida(PC), () => partida({ width: 1024, height: 600 }), telas, tutorial, dia, limite, menu, erro, controle, vida, lugares, imagem], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else await Promise.all(provas.map(f => f()));
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
