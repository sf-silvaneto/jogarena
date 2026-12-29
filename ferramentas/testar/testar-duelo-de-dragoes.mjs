// Joga uma partida inteira de Duelo de Dragoes, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// Com numeros no fim, roda so essas provas (a lista esta no fim do arquivo). As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DRAGOES, Partida, planoDoDia } from '../../jogos/duelo-de-dragoes/src/partida.ts';
import { REGRAS } from '../../jogos/cadastro.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { escolherProvas } from './provas.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'duelo-de-dragoes';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

/** Uma batalha inteira sem imagem, com a pessoa parada no ceu. Volta os pontos dela e os dos cinco rivais, na mesma conta. */
const batalha = (plano, dt = 1 / 30) => { const q = new Partida(plano); for (let n = 0; n < 200 / dt && !q.acabou; n++) q.passo(dt); return { pontos: q.pontos, acabou: q.acabou, segundos: q.segundos, rivais: [...q.sala.ents.values()].filter(e => e !== q.eu).map(e => Math.floor(e.score * 10 + e.dmgDealt * 2)) }; };
async function regras() {
  const { metas, teto } = REGRAS[ID], planos = Array.from({ length: 12 }, (_, k) => planoDoDia(hoje + k)), rivais = [];
  exigir(new Set(planos.map(p => p.dragao)).size === DRAGOES.length && planos.every((p, k) => !k || p.dragao !== planos[k - 1].dragao) && planos.every(p => p.modo === 0), 'os quatro dragoes nao aparecem, ou um se repete no dia seguinte');
  for (const d of planos) { const a = batalha(d); exigir(a.acabou && Math.abs(a.segundos - 180) < 1 && a.rivais.length === 5 && a.pontos < Math.min(...metas), `quem fica parado ganha o desafio, ou a batalha nao fecha em tres minutos: ${JSON.stringify(a)}`); rivais.push(...a.rivais); }
  // Os rivais jogam como gente comum: boa parte deles tem de alcancar as metas, e nenhum passa do teto.
  rivais.sort((a, b) => a - b); const meio = rivais[rivais.length >> 1]; exigir(meio >= Math.min(...metas) && rivais.at(-1) >= Math.max(...metas) * 1.5 && rivais.at(-1) < teto, `as metas nao combinam com as batalhas: meio ${meio}, maior ${rivais.at(-1)}`);
  const a = batalha(planos[0]), b = batalha(planos[0]); exigir(JSON.stringify(a) === JSON.stringify(b), 'o mesmo dia deu duas batalhas diferentes');
  console.log(`ok  ${ID}: regras e dragoes do dia`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo, null, { timeout: 90000 });
/** O piloto luta ate o fim, e o resultado abre. */
const ate = async p => { await p.evaluate(() => __jogo.robo(200)); await passar(p, 3); };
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
const PAINEL = '.plaque, .radar-wrap, .gauge.hp, #recado, #lockwarn, #pausar, .stick, .tb', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };
/** Uma batalha nova, ja com alguns segundos de piloto, e os comandos de volta com a pessoa. */
const ir = (p, seg = 1) => p.evaluate(s => { __jogo.ir({ dragao: 0, modo: 0, semente: 7 }); __jogo.robo(s); __jogo.solto(); __jogo.avancar(1 / 30); }, seg);
/** Meio segundo de jogo, quadro a quadro: soltou bola de fogo? soprou? */
const viu = (p, o) => p.evaluate(o => { let v = false; for (let i = 0; i < 15; i++) { __jogo.avancar(1 / 30); v ||= o === 'fogo' ? __jogo.jogo().firingVis > 0 : !!__jogo.jogo().breathing; } __jogo.desenhar(); return v; }, o), atirou = p => viu(p, 'fogo'), soprou = p => viu(p, 'sopro'), giro = (a, b) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 1); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  for (const qual of ['dragao', 'modo']) { const antes = await p.textContent(`#${qual} strong`); await tocar(`#${qual} button:last-of-type`); exigir(await p.textContent(`#${qual} strong`) !== antes, `${qual}: a escolha nao troca`); } await tocar('#modo button:first-of-type');
  await tocar('#jogar'); await passar(p, 1); let e = await estado(p); exigir(e.fase === 'jogo' && e.dragao === 1 && e.modo === 0 && e.dragoes === 6 && e.vivo && !e.pontos && e.falta > 175, 'a batalha comecou errada: ' + JSON.stringify(e)); await foto('2-comeco');
  await ir(p);
  if (celular) { // mirar arrastando, os botoes e dois dedos juntos
    const dedo = await p.context().newCDPSession(p), toque = (type, touchPoints) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints }), solta = () => toque('touchEnd', []);
    const meio = async s => { const b = await p.locator(s).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, ceu = { x: viewport.width * .5, y: viewport.height * .42 };
    const [y0, p0] = (await estado(p)).mira; await toque('touchStart', [{ ...ceu, id: 1 }]); for (let i = 1; i <= 6; i++) { await toque('touchMove', [{ x: ceu.x + i * 14, y: ceu.y, id: 1 }]); await passar(p, 1 / 30); } await solta(); e = await estado(p); exigir(giro(y0, e.mira[0]) > .1, `arrastar nao vira o dragao: ${y0}, ${p0} e ${e.mira}`);
    await toque('touchStart', [await meio('.b-fire')]); exigir(await atirou(p), 'o botao Fogo nao atira'); await solta(); await passar(p, 1);
    await toque('touchStart', [await meio('.b-breath')]); exigir(await soprou(p), 'o botao Sopro nao sopra'); await foto('2-sopro'); await solta(); await passar(p, .5);
    const olho = await meio('.b-look'), m0 = (await estado(p)).mira[0]; await toque('touchStart', [{ ...olho, id: 1 }]); for (let i = 1; i <= 6; i++) { await toque('touchMove', [{ x: olho.x + i * 14, y: olho.y, id: 1 }]); await passar(p, 1 / 30); } const vista = await p.evaluate(() => __jogo.jogo().freeLook.x); exigir(Math.abs(vista) > .1 && Math.abs(giro(m0, (await estado(p)).mira[0])) < .03, `Olhar nao olha em volta, ou vira o dragao: ${vista}`); await solta(); await passar(p, .8);
    const v = (await estado(p)).velocidade; await toque('touchStart', [{ ...await meio('.b-boost'), id: 1 }, { ...ceu, id: 2 }]); await passar(p, 1.2); exigir((await estado(p)).velocidade > v + 5, 'o botao Correr nao acelera'); await solta();
  } else {
    const virar = async k => { const [a] = (await estado(p)).mira; await p.keyboard.down(k); await passar(p, .6); await p.keyboard.up(k); const [b] = (await estado(p)).mira; return Math.atan2(Math.sin(b - a), Math.cos(b - a)); }, a = await virar('ArrowLeft'), b = await virar('ArrowRight'); exigir(Math.abs(a) > .1 && Math.sign(a) === -Math.sign(b), `as setas nao viram: ${a} e ${b}`);
    await p.keyboard.down('KeyJ'); exigir(await atirou(p), 'J nao atira'); await p.keyboard.up('KeyJ'); await passar(p, 1); await p.keyboard.down('KeyK'); exigir(await soprou(p), 'K nao sopra'); await foto('2-sopro'); await p.keyboard.up('KeyK'); await passar(p, .5);
    const v = (await estado(p)).velocidade; await p.keyboard.down('Space'); await passar(p, 1.2); await p.keyboard.up('Space'); exigir((await estado(p)).velocidade > v + 5, 'Espaco nao acelera');
  }
  await p.evaluate(() => __jogo.robo(20)); await passar(p, .1); await conferirTela(p, nome, PAINEL); await foto('3-batalha');
  // no computador o mouse fica preso a mira, e a pausa e pelo teclado
  if (celular) await p.tap('#pausar'); else await p.keyboard.press('p'); const parado = (await estado(p)).falta; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.falta === parado, 'o jogo andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('4-pausa'); for (const o of ['musica', 'inverte', 'balanco']) { const antes = e[o]; await tocar('#' + o); exigir((await estado(p))[o] !== antes, `a opcao ${o} nao muda`); await tocar('#' + o); }
  await tocar('#continuar'); await ate(p); e = await estado(p); exigir(e.fase === 'fim' && e.pontos >= 6000 && e.quedas > 3 && await p.locator('#soma li').count() === 5, 'a partida nao terminou bem: ' + JSON.stringify(e));
  exigir(e.pontos <= 40000 && e.pontos <= 4000 + 180 * 200, 'uma partida possivel passa do limite do servidor: ' + e.pontos);
  await conferirTela(p, nome + ' fim', TELA); await foto('5-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && !e.pontos && e.falta > 178, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function times() { // tres contra tres, com a mesma conta de pontos
  const { p, fim } = await abrir(PC, false); await p.click('#modo button:last-of-type'); await p.click('#jogar'); await passar(p, .3); let e = await estado(p); exigir(e.modo === 1 && await p.evaluate(() => { const q = __jogo.partida(), t = [...q.sala.ents.values()].filter(x => x.team === q.eu.team); return t.length === 3; }), 'os times nao sao de tres: ' + JSON.stringify(e));
  await ate(p); e = await estado(p); exigir(e.fase === 'fim' && /time|Empate/.test(await p.textContent('#texto')), 'o resultado nao fala do time: ' + await p.textContent('#texto')); await fim(); console.log(`ok  ${ID}: em times`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=3000'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 3000)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, .2); await ir(p, 4); await p.waitForTimeout(250); await p.evaluate(() => { document.getElementById('pontos').textContent = '17890'; document.getElementById('recado').textContent = 'Missão cumprida! Derrube um com o poder do dragão'; document.getElementById('recado').className = 'vivo'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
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
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, 1.5); return { ...o, texto, cena: await o.p.evaluate(() => JSON.stringify([__jogo.estado().dragao, __jogo.estado().semente])) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=1500'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); exigir(await a.p.locator('#dragao').count() === 0, 'da para trocar o dragao do desafio'); for (const o of [a, c]) { await ate(o.p); }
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
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, mapping: 'standard', buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca'); const eixo = n => p.evaluate(n => { __eixos[0] = n; }, n), para = async n => { await ir(p); const [a] = (await estado(p)).mira; await eixo(n); await passar(p, .6); await eixo(0); const [b] = (await estado(p)).mira; return Math.atan2(Math.sin(b - a), Math.cos(b - a)); };
  const a = await para(-1), b = await para(1); exigir(Math.abs(a) > .1 && Math.sign(a) === -Math.sign(b), `o analogico nao vira: ${a} e ${b}`);
  await botao(7, true); exigir(await atirou(p), 'RT nao atira'); await botao(7, false); await passar(p, 1); await botao(6, true); exigir(await soprou(p), 'LT nao sopra'); await botao(6, false); await passar(p, .5);
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); 
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  const provas = escolherProvas([regras, () => partida('pc', PC, false), () => partida('celular', EM_PE, true), times, telas, tutorial, dia, limite, menu, erro, controle], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else { const fila = [...provas], falhas = []; await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) await fila.shift()().catch(e => falhas.push(e.message)); })); if (falhas.length) throw new Error(falhas.join('\n  e: ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
