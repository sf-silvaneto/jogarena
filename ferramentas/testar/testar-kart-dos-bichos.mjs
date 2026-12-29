// Joga uma partida inteira de Kart dos Bichos, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// Com numeros no fim, roda so essas provas (a lista esta no fim do arquivo). As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { BICHOS, CEUS, PERCURSOS, planoDoDia, RIVAIS } from '../../jogos/kart-dos-bichos/src/partida.ts';
import { REGRAS } from '../../jogos/cadastro.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { escolherProvas } from './provas.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'kart-dos-bichos';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

/** A corrida inteira dentro da pagina, sem desenhar: gente que so segura o acelerador e vira, o piloto, e quem roda em um lugar so. */
const correr = (p, plano, quem, dt = 1 / 60) => p.evaluate(([plano, quem, dt]) => {
  __jogo.ir(plano); const q = __jogo.partida(), k = q.eu, w = __jogo.cena.pista; let t = 0, lado = 0;
  for (let n = 0; n < 210 / dt && !q.acabou; n++) {
    if (quem === 'gente') { t = w.getSurfaceInfo(k.position, t).t; const a = w.getPointAt((t + 26 / w.length) % 1), d = Math.atan2(a.x - k.position.x, a.z - k.position.z) - k.heading; lado = -Math.max(-1, Math.min(1, Math.atan2(Math.sin(d), Math.cos(d)) * 2.4)); }
    q.passo(dt, quem === 'piloto' ? null : quem === 'parado' ? { lado: 0, frente: 0, derrapa: false, usa: false, atras: false } : quem === 'roda' ? { lado: 1, frente: 1, derrapa: q.tempo % 3 < 2.7, usa: false, atras: false } : { lado, frente: 1, derrapa: false, usa: false, atras: false });
  }
  const e = __jogo.estado(); return { ...e, bate: k.position.toArray().every(Number.isFinite) };
}, [plano, quem, dt]);
async function regras() {
  const planos = Array.from({ length: 8 }, (_, k) => planoDoDia(hoje + k));
  exigir(new Set(planos.map(p => p.percurso)).size === PERCURSOS.length && new Set(planos.map(p => p.ceu)).size === CEUS.length && new Set(planos.map(p => p.bicho)).size === BICHOS.length, 'em oito dias nao aparecem todos os percursos, ceus e bichos');
  const { p, fim } = await abrir({ width: 400, height: 300 }, false), { metas } = REGRAS[ID]; await p.click('#jogar');
  for (const d of planos.slice(0, 4)) {
    const onde = `${PERCURSOS[d.percurso].nome}, semente ${d.semente}`, a = await correr(p, d, 'piloto'), b = await correr(p, d, 'piloto');
    exigir(a.pontos === b.pontos && a.segundos === b.segundos, `${onde}: o mesmo dia deu duas corridas: ${a.pontos} e ${b.pontos}`);
    exigir(a.chegou && a.bate && a.lugar <= 3 && a.pontos >= Math.max(...metas) && a.turbos >= 4, `${onde}: quem dirige bem nao alcanca a maior meta: ${JSON.stringify(a)}`);
    exigir(a.pontos <= 9000 && a.segundos > a.pontos / 80, `${onde}: quem dirige bem passa do limite do servidor: ${a.pontos} em ${a.segundos.toFixed(0)} s`);
    const g = await correr(p, d, 'gente'); exigir(g.chegou && g.bate && g.pontos < a.pontos, `${onde}: quem so vira nao chega, ou ganha facil demais: ${JSON.stringify(g)}`);
  }
  // Um empurrao dos rivais pode levar o kart parado alguns metros a frente.
  const n = await correr(p, planos[0], 'parado'); exigir(n.acabou && !n.chegou && n.pontos < Math.min(...metas) / 20 && n.rivais === 0, `quem fica parado ganha pontos: ${n.pontos}`);
  const r = await correr(p, planos[1], 'roda'); exigir(r.pontos < Math.min(...metas) / 2, `rodar no mesmo lugar rende: ${r.pontos} com ${r.turbos} turbos`);
  // Uma tela mais rapida nao pode mudar o resultado para melhor.
  const x = await correr(p, planos[2], 'gente', 1 / 144), y = await correr(p, planos[2], 'gente'); exigir(Math.abs(x.segundos - y.segundos) < 14, `a tela rapida muda a corrida: ${x.segundos.toFixed(0)} e ${y.segundos.toFixed(0)} s`);
  await fim(); console.log(`ok  ${ID}: regras, percursos e rivais do dia`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo, null, { timeout: 90000 });
/** O piloto corre ate o fim, e o resultado abre. */
const ate = async p => { await p.evaluate(() => __jogo.robo(215)); await passar(p, .4); };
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
const PAINEL = '.placar, .painel, #objeto, #mapa, #recado, #pausar, #toque b, #manche', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 3); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  for (const qual of ['bicho', 'percurso']) { const antes = await p.textContent(`#${qual} strong`); await tocar(`#${qual} button:last-of-type`); exigir(await p.textContent(`#${qual} strong`) !== antes, `${qual}: a escolha nao troca`); }
  await tocar('#jogar'); await passar(p, 1.2); let e = await estado(p); exigir(e.fase === 'jogo' && !e.andando && e.percurso === 1 && e.bicho === 1 && !e.pontos && e.lugar === RIVAIS + 1, 'a corrida comecou errada, ou com outro bicho: ' + JSON.stringify(e)); await foto('2-largada');
  const reta = () => p.evaluate(() => __jogo.ir({ percurso: 0, ceu: 0, bicho: 0, semente: 5 })), virar = async (qual, solta) => { await reta(); const a = (await estado(p)).rumo; await qual(); await passar(p, 1); await solta(); return (await estado(p)).rumo - a; };
  if (celular) { // o carro acelera sozinho, arrastar do lado esquerdo vira, e os botoes respondem ao toque
    const dedo = await p.context().newCDPSession(p), toque = (type, touchPoints) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints }), solta = () => toque('touchEnd', []), arrastar = d => async () => { await toque('touchStart', [{ x: 100, y: 600 }]); await toque('touchMove', [{ x: 100 + d, y: 600 }]); };
    const meio = async s => { const b = await p.locator(s).boundingBox(); return [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }]; };
    await arrastar(1)(); await solta(); await reta(); await passar(p, 1.5); exigir((await estado(p)).velocidade > 15, 'no toque, o carro nao acelera sozinho');
    const a = await virar(arrastar(-60), solta), b = await virar(arrastar(60), solta); exigir(a > .1 && b < -.1, `arrastar nao vira o carro: ${a} e ${b}`);
    await reta(); await passar(p, 2); await toque('touchStart', await meio('#frear')); await passar(p, 1.2); await solta(); exigir((await estado(p)).velocidade < 8, 'o botao de frear nao freia');
    { // canhoto: a chave da pausa troca os lados, e o manche do lado direito vira para o lado certo
      const x = async s => (await p.locator(s).boundingBox()).x, antes = await x('#derrapar'); await p.tap('#pausar'); await p.tap('#canhoto'); await p.tap('#continuar'); await passar(p, .1);
      exigir(antes > 195 && await x('#derrapar') < 100 && await x('#manche') > 195, 'a chave nao troca os botoes de lado'); const [{ x: mx, y: my }] = await meio('#manche');
      const c = await virar(async () => { await toque('touchStart', [{ x: mx, y: my }]); await toque('touchMove', [{ x: mx + 40, y: my }]); }, solta); exigir(c < -.1, `com os lados trocados, arrastar para a direita nao vira para a direita: ${c}`); await foto('2-canhoto');
      await p.tap('#pausar'); await p.tap('#canhoto'); await p.tap('#continuar'); await passar(p, .1); exigir(await x('#derrapar') === antes, 'a chave nao volta os lados');
    }
    await reta(); await toque('touchStart', await meio('#tras')); await passar(p, .3); exigir(await p.evaluate(() => __jogo.partida().eu.input.lookBack), 'o botao do olho nao olha para tras'); await foto('2-tras'); await solta(); await passar(p, .1); exigir(!await p.evaluate(() => __jogo.partida().eu.input.lookBack), 'o olho ficou preso');
    await reta(); await passar(p, 1.6); const [d] = await meio('#derrapar'); await toque('touchStart', [{ x: 100, y: 600 }]); await toque('touchMove', [{ x: 160, y: 600 }]); await toque('touchStart', [{ x: 160, y: 600, id: 0 }, { ...d, id: 1 }]); await passar(p, .5); exigir((await estado(p)).derrapando, 'o botao Derrapar nao derrapa'); await foto('2-toque'); await solta();
    await reta(); await p.evaluate(() => { const k = __jogo.partida().eu; k.item = 'cana'; k.itemCount = 1; }); await passar(p, .1); exigir(await p.locator('#usar.tem svg').count() === 1, 'o objeto nao aparece no botao'); await p.tap('#usar'); await passar(p, .3); exigir((await estado(p)).usados === 1, 'o botao nao usa o objeto');
  } else {
    const tecla = k => [() => p.keyboard.down(k), () => p.keyboard.up(k)]; await p.keyboard.down('ArrowUp'); const a = await virar(...tecla('ArrowLeft')), b = await virar(...tecla('KeyD')); exigir(a > .1 && b < -.1, `as teclas nao viram o carro: ${a} e ${b}`);
    await reta(); await passar(p, 1.6); await p.keyboard.down('ArrowLeft'); await p.keyboard.down('Space'); await passar(p, .95); exigir((await estado(p)).derrapando, 'a barra de espaco nao derrapa'); await foto('2-derrapada'); await p.keyboard.up('Space'); await passar(p, .2); await p.keyboard.up('ArrowLeft'); exigir((await estado(p)).turbos === 1, 'soltar a derrapagem nao da turbo: ' + JSON.stringify(await estado(p)));
    await p.keyboard.up('ArrowUp'); await p.keyboard.down('KeyS'); await passar(p, 1.6); await p.keyboard.up('KeyS'); exigir((await estado(p)).velocidade < 8, 'S nao freia');
    await reta(); await p.evaluate(() => { const k = __jogo.partida().eu; k.item = 'coco'; k.itemCount = 1; }); await passar(p, .1); exigir(await p.locator('#objeto svg').count() === 1, 'o objeto nao aparece no painel'); await p.keyboard.press('e'); await passar(p, .3); exigir((await estado(p)).usados === 1, 'E nao usa o objeto');
  }
  await p.evaluate(() => __jogo.robo(20)); await passar(p, .1); await conferirTela(p, nome, PAINEL); await foto('2-jogo');
  await tocar('#pausar'); const parado = (await estado(p)).segundos; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.segundos === parado, 'o jogo andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); const { balanco } = e; await tocar('#balanco'); exigir((await estado(p)).balanco !== balanco, 'a opcao da pausa nao muda');
  await tocar('#continuar'); await ate(p); e = await estado(p); exigir(e.fase === 'fim' && e.chegou && e.pontos >= 1000, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos < 40 && e.segundos < 2, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=2700'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 2700)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, .2); await p.evaluate(() => { document.getElementById('pontos').textContent = '7890'; document.getElementById('recado').textContent = 'Na curva, segure Derrapar e solte: turbo!'; document.getElementById('recado').className = 'vivo'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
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
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, 1.5); return { ...o, texto, cena: await o.p.evaluate(() => JSON.stringify([__jogo.estado().percurso, __jogo.estado().ceu, __jogo.partida().karts.map(k => k.character.id)])) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=1500'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); exigir(await a.p.locator('#escolha').count() === 0, 'da para trocar o bicho ou o percurso do desafio'); for (const o of [a, c]) { await ate(o.p); }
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
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca'); const reta = () => p.evaluate(() => __jogo.ir({ percurso: 0, ceu: 0, bicho: 0, semente: 5 })), eixo = n => p.evaluate(n => { __eixos[0] = n; }, n), para = async n => { await reta(); const { rumo } = await estado(p); await eixo(n); await botao(0, true); await passar(p, 1); await eixo(0); await botao(0, false); return (await estado(p)).rumo - rumo; };
  const a = await para(-1), b = await para(1); exigir(a > .1 && b < -.1, `o analogico nao vira, ou A nao acelera: ${a} e ${b}`);
  await reta(); await botao(7, true); await passar(p, 1.6); await eixo(-1); await botao(5, true); await passar(p, .5); exigir((await estado(p)).derrapando, 'RB nao derrapa'); await botao(5, false); await botao(7, false); await eixo(0);
  await reta(); await p.evaluate(() => { const k = __jogo.partida().eu; k.item = 'cana'; k.itemCount = 1; }); await apertar(2); await passar(p, .2); exigir((await estado(p)).usados === 1, 'X nao usa o objeto');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); 
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  const provas = escolherProvas([regras, () => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else { const fila = [...provas], falhas = []; await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) await fila.shift()().catch(e => falhas.push(e.message)); })); if (falhas.length) throw new Error(falhas.join('\n  e: ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
