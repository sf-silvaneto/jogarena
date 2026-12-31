// Joga Sapo Estagiário em computador e em celular, e confere regras, língua, topo, telas, toque, teclado, controle, pausa, ranking e limite de tempo. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { cargoDe, pontuar, sorteDe } from '../../jogos/sapo-estagiario/src/partida.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'sapo-estagiario';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

/** As regras, sem tela: pontos por metro, bônus do topo, cargo e a mesma sorte para o mesmo dia. */
function regras() {
  exigir(pontuar(0, false, 0) === 0 && pontuar(22.4, false, 999) === 220 && pontuar(116, true, 300) === 1160 + 1000 + 1500 && pontuar(116, true, 9000) === 2160, 'a pontuacao errou');
  exigir(cargoDe(0) === 'Estagiário sem bolsa' && cargoDe(22) === 'Visitante da sala dos servidores' && cargoDe(116) === 'Sapo-presidente', 'o cargo errou');
  const a = sorteDe(hoje), b = sorteDe(hoje); exigir([1, 2, 3].every(() => a() === b()) && sorteDe(1)() !== sorteDe(2)(), 'a sorte do dia nao e igual para todos');
  console.log(`ok  ${ID}: regras da pontuacao`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 180000 });
async function abrir(viewport, celular, hash = '', { antes, primeiraVez, manual = true } = {}) {
  const c = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, primeiraVez }); if (antes) await c.addInitScript(antes);
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(`${base}#${manual ? 'manual' : 'livre'}${process.env.SEM_GPU ? '&sem-cena=1' : ''}${hash}`); await pronto(p);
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
const PAINEL = '.placar, #quanto, #pausar', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };
const guardado = (p, chave) => p.evaluate(c => localStorage.getItem(c), `${ID}.${chave}`);
/** Lambe o chão logo abaixo, pelo teclado. */
async function lamber(p) { await p.keyboard.down('ArrowDown'); await passar(p, .8); await p.keyboard.up('ArrowDown'); await p.keyboard.down('Space'); await passar(p, .2); }

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 2); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#jogar'); await passar(p, 1); let e = await estado(p); exigir(e.fase === 'jogo' && e.modo === 'semvolta' && e.pontos === 0 && e.lambidas === 0 && e.toque === celular, 'a partida comecou errada: ' + JSON.stringify(e));
  await conferirTela(p, nome, PAINEL); await foto('2-chao');
  const chao = { x: viewport.width * .45, y: viewport.height * .85 };
  if (celular) {
    const dedo = await p.context().newCDPSession(p), toque = (type, ponto) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints: ponto ? [ponto] : [] });
    await toque('touchStart', chao); await passar(p, .3); e = await estado(p); exigir(e.lambidas === 1 && e.lingua === 'on', 'segurar o dedo na pedra nao gruda a lingua: ' + JSON.stringify(e));
    await toque('touchMove', { x: viewport.width * .5, y: viewport.height * .2 }); await passar(p, .4); exigir((await estado(p)).y > e.y + .3, 'arrastar o dedo nao puxa o sapo'); await toque('touchEnd');
  } else {
    await p.mouse.move(chao.x, chao.y); await p.mouse.down(); await passar(p, .3); e = await estado(p); exigir(e.lambidas === 1 && e.lingua === 'on', 'segurar o mouse na pedra nao gruda a lingua: ' + JSON.stringify(e));
    await p.mouse.move(viewport.width * .5, viewport.height * .2); await passar(p, .4); exigir((await estado(p)).y > e.y + .3, 'arrastar o mouse nao puxa o sapo'); await p.mouse.up();
  }
  await passar(p, 3); exigir((await estado(p)).lingua === '', 'soltar nao largou a lingua');
  await tocar('#pausar'); e = await estado(p); await passar(p, 1); exigir(e.pausado && JSON.stringify(await estado(p)) === JSON.stringify(e), 'a pausa nao parou a partida');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); await tocar('#continuar');
  // No topo, a partida termina sozinha com o cartao.
  await p.evaluate(() => __jogo.ir(-1.6, 116.8)); await passar(p, 6); e = await estado(p); exigir(e.fase === 'fim' && e.topo && e.pontos > 3000, 'chegar ao topo nao encerrou: ' + JSON.stringify(e));
  await foto('4-fim'); await conferirTela(p, nome + ' fim', '#jogar'); // o cartão e o resto rolam na própria tela
  exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && (await p.textContent('#texto')).includes('Sapo-presidente') && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir((await p.getAttribute('#cartao', 'src')).startsWith('data:image/png') && await p.isVisible('#salvar'), 'o cartao do resultado nao apareceu');
  const baixado = p.waitForEvent('download'); await tocar('#salvar'); exigir((await baixado).suggestedFilename() === 'sapo-estagiario.png', 'salvar a imagem falhou');
  exigir(await guardado(p, 'recorde') === String(e.pontos) && await guardado(p, 'altura') === '116', 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .5); e = await estado(p); exigir(e.fase === 'jogo' && e.pontos === 0 && !e.topo && e.lambidas === 0, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}: lingua, topo e cartao`);
}
async function quedas() { // sem volta a queda leva ate embaixo; com descanso volta ao trecho, e nada vale para o ranking
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); await p.evaluate(() => __jogo.ir(0, 60)); await passar(p, 8); let e = await estado(p); exigir(e.quedas === 1 && e.altura < 40, 'a queda nao levou para baixo: ' + JSON.stringify(e)); await fim();
  const o = await abrir(PC, false); await o.p.click('#op-modo'); await o.p.reload(); await pronto(o.p); exigir((await o.p.textContent('#op-modo')) === 'Com descanso', 'a escolha nao ficou guardada'); await o.p.click('#jogar'); await passar(o.p, 2);
  await o.p.evaluate(() => __jogo.ir(-1.6, 24)); await passar(o.p, 4); const antes = await estado(o.p);
  await o.p.evaluate(() => Object.assign(__jogo.escalada.p, { x: 0, y: 60, peak: 60, air: 1, ground: false })); await passar(o.p, 8); // cai de longe sem mudar o ponto de volta e = await estado(o.p); exigir(e.quedas === 1 && Math.abs(e.y - antes.y) < 3, 'o descanso nao devolveu ao trecho: ' + JSON.stringify(e));
  const enviados = envios.length; await lamber(o.p); await o.p.keyboard.up('Space'); await o.p.keyboard.press('p'); await o.p.click('#encerrar'); await o.p.locator('#encerrar').click(); await passar(o.p, .1);
  e = await estado(o.p); exigir(e.fase === 'fim' && !(await guardado(o.p, 'recorde')) && envios.slice(enviados).every(s => s.corpo?.pontos !== e.pontos), 'a escalada com descanso valeu ranking: ' + JSON.stringify(e)); await o.fim(); console.log(`ok  ${ID}: quedas e pontos de descanso`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320], [1366, 768]]) {
    const celular = width < 1000, { p, fim } = await abrir({ width, height }, celular, '&meta=900'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 900)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await (celular ? p.tap('#jogar') : p.click('#jogar')); await passar(p, 1); await p.evaluate(() => { document.getElementById('pontos').textContent = '3959'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
  }
  const { p, fim } = await abrir(EM_PE, true); await p.tap('#jogar'); await passar(p, .2); await p.setViewportSize({ width: 844, height: 390 }); await p.locator('#continuar').waitFor({ timeout: 8000 }).catch(() => { throw new Error('girar o celular nao pausou'); }); await fim();
  console.log(`ok  ${ID} em telas pequenas e deitado, e girar pausa`);
}
async function tutorial() { // abre sozinho so na primeira vez, com a meta, e nao volta
  const { p, fim } = await abrir({ width: 320, height: 568 }, true, `&direto=1&dia=${hoje}`, { primeiraVez: true }), alvo = lerValor(ID, desafioDe(ID, hoje).meta);
  exigir(await p.isVisible('#tutorial') && (await estado(p)).fase === 'abertura', 'a primeira partida comecou sem o tutorial'); exigir((await p.textContent('#tt-titulo')).endsWith(alvo), 'o tutorial nao mostra a meta: ' + await p.textContent('#tt-titulo'));
  await conferirTela(p, 'tutorial', '#tutorial button, #tutorial a'); await p.screenshot({ path: join(fotos, `${ID}-tutorial.png`) }); await p.tap('#tt-ok'); await passar(p, .1); exigir((await estado(p)).fase === 'jogo', 'o tutorial nao comecou a partida');
  await p.reload(); await pronto(p); exigir(await p.isHidden('#tutorial') && (await estado(p)).fase === 'jogo', 'o tutorial voltou na segunda vez');
  await p.keyboard.press('p'); await p.tap('#como-pausa'); exigir(await p.locator('#tt-passos li').count() === 4 && await p.isVisible('#tt-passos'), 'o tutorial completo nao abriu na pausa'); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa'), 'fechar o tutorial saiu da pausa'); await fim(); console.log(`ok  ${ID}: tutorial`);
}
async function dia() { // sem volta para todos, vencer vale, e o link de outro dia nao
  const inicio = async (d, extra = '') => {
    const o = await abrir(EM_PE, true, `&dia=${d}${extra}`, { antes: () => localStorage.setItem('sapo-estagiario.modo', 'descanso') });
    const texto = await o.p.textContent('#texto'), travado = await o.p.isDisabled('#op-modo'); await o.p.tap('#jogar'); return { ...o, texto, travado };
  };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  for (const o of [a, b, c]) exigir(o.travado && (await estado(o.p)).modo === 'semvolta', 'o desafio nao e igual para todos');
  exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); for (const o of [a, c]) { await o.p.evaluate(() => __jogo.ir(-1.6, 116.8)); await passar(o.p, 6); }
  const n = (await estado(a.p)).pontos; exigir(n >= meta && (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await guardado(a.p, 'desafio') === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas' && e.corpo.jogo === ID && e.corpo.semente).every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await guardado(c.p, 'desafio')), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  await p.tap('#jogar'); await passar(p, 6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await passar(p, 1); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await passar(p, 1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
/** Sobe um pouco (com uma lambida, para a partida contar). */
const subir = async p => { await lamber(p); await p.keyboard.up('Space'); await p.evaluate(() => __jogo.ir(-1.6, 24)); await passar(p, 3); return (await estado(p)).pontos; };
async function menu() { // o mesmo menu dos outros jogos, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); const n = await subir(p); exigir(n > 0, 'subir nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir((await estado(p)).pontos === 0 && Number(await guardado(p, 'recorde')) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); await p.keyboard.press('Space'); await p.evaluate(() => __jogo.ir(-1.6, 24)); await p.waitForTimeout(800); const n = (await estado(p)).pontos;
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(n > 0 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca'); await passar(p, 1);
  await p.evaluate(() => { __eixos[1] = 1; }); await passar(p, .2); await botao(0, true); await passar(p, .3); let e = await estado(p); exigir(e.lingua === 'on', 'o analogico e o A nao grudam a lingua: ' + JSON.stringify(e));
  await p.evaluate(() => { __eixos[1] = -1; }); await passar(p, .4); exigir((await estado(p)).y > e.y + .3, 'o analogico nao puxa o sapo'); await botao(0, false); await p.evaluate(() => { __eixos[1] = 0; }); await passar(p, 2); exigir((await estado(p)).lingua === '', 'soltar o A nao larga a lingua');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  regras();
  const provas = [() => partida('pc', PC, false), () => partida('celular', EM_PE, true), quedas, telas, tutorial, dia, limite, menu, erro, controle];
  if (process.env.SEM_GPU) for (const f of provas) await f(); else for (let i = 0; i < provas.length; i += 4) await Promise.all(provas.slice(i, i + 4).map(f => f()));
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
