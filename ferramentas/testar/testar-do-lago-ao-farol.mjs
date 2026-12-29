// Joga uma partida inteira de Do Lago ao Farol, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// Com numeros no fim, roda so essas provas (a lista esta no fim do arquivo). As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { CARROS, CLIMAS, Partida, planoDoDia } from '../../jogos/do-lago-ao-farol/src/partida.ts';
import { REGRAS } from '../../jogos/cadastro.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { escolherProvas } from './provas.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'do-lago-ao-farol';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

/** A corrida inteira, sem imagem: o piloto (habil 1 dirige bem, .5 esta comecando) ou alguem apertando sempre a mesma coisa. */
const correr = (plano, quem, dt = 1 / 60, teto = 400) => { const q = new Partida(plano); let n = 0; for (; n < teto / dt && !q.acabou; n++) q.passo(dt, typeof quem === 'number' ? null : { turn: 0, throttle: 0, brake: 0, hand: 0, ...quem }, typeof quem === 'number' ? quem : 1); return { pontos: q.pontos, segundos: q.tempo, lugar: q.lugar, acabou: q.acabou, batidas: q.batidas, largou: q.largou, partes: q.partes, inteiro: [q.carro.d, q.carro.l, q.carro.vel].every(Number.isFinite) }; };
async function regras() {
  const { metas, teto } = REGRAS[ID], planos = Array.from({ length: 12 }, (_, k) => planoDoDia(hoje + k)), quantos = k => new Set(planos.map(p => p[k])).size;
  exigir(quantos('percurso') === 6 && quantos('carro') === CARROS.length && quantos('clima') === CLIMAS.length, 'em doze dias nao aparecem todos os trechos, carros e climas'); const bons = [];
  for (const d of planos) {
    const onde = JSON.stringify(d), a = correr(d, 1); bons.push(a.pontos); exigir(a.acabou && a.inteiro && a.pontos <= teto && a.segundos > a.pontos / 120, `${onde}: quem dirige bem nao chega, ou passa do limite do servidor: ${JSON.stringify(a)}`);
  }
  exigir(bons.filter(n => n >= Math.max(...metas)).length >= 10, `quem dirige bem quase nunca alcanca a maior meta: ${bons}`);
  const a = correr(planos[0], 1), b = correr(planos[0], 1); exigir(a.pontos === b.pontos && a.segundos === b.segundos, `o mesmo dia deu duas corridas: ${a.pontos} e ${b.pontos}`);
  const otimo = correr({ percurso: 2, carro: 1, clima: 1 }, 1.4); exigir(otimo.lugar === 1 && otimo.pontos > 9000 && otimo.pontos <= teto && otimo.segundos > otimo.pontos / 120, `ninguem consegue vencer: ${JSON.stringify(otimo)}`);
  const n = correr(planos[0], {}, 1 / 60, 60); exigir(!n.largou && !n.pontos && !n.segundos, `o relogio ou os pontos andam com o carro parado: ${JSON.stringify(n)}`);
  // Raspando na mureta, um trecho ou outro ainda pode dar certo por sorte. O normal e ficar longe da menor meta.
  const soltos = planos.map(d => correr(d, { throttle: 1 }, 1 / 60, 240)); exigir(soltos.every(r => r.inteiro) && soltos.filter(r => r.pontos >= Math.min(...metas)).length <= 1, `o carro faz as curvas sozinho: ${soltos.map(r => r.pontos)}`);
  // Uma tela mais rapida nao pode mudar o resultado para melhor.
  const x = correr(planos[2], 1, 1 / 144), y = correr(planos[2], 1); exigir(Math.abs(x.segundos - y.segundos) < 6, `a tela rapida muda a corrida: ${x.segundos.toFixed(0)} e ${y.segundos.toFixed(0)} s`);
  console.log(`ok  ${ID}: regras e trechos do dia`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo, null, { timeout: 90000 });
/** O piloto corre ate o fim, e o resultado abre. */
const ate = async p => { await p.evaluate(() => __jogo.robo(260)); await passar(p, 3.2); };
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
const PAINEL = '.objective, #timer, .soma-agora, #recado, #pausar, .quick button, .navigator, .instruments, #touch button', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 1); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  for (const qual of ['percurso', 'carro', 'clima']) { const antes = await p.textContent(`#${qual} strong`); await tocar(`#${qual} button:last-of-type`); exigir(await p.textContent(`#${qual} strong`) !== antes, `${qual}: a escolha nao troca`); if (qual === 'carro') await p.waitForFunction(() => !document.getElementById('jogar').disabled, null, { timeout: 60000 }); }
  await tocar('#jogar'); await p.waitForFunction(() => __jogo.som.motor || __jogo.som.simple, null, { timeout: 30000 }); exigir(await p.evaluate(() => !!__jogo.som.motor && !__jogo.som.motorError), 'o som do motor caiu no plano B: ' + await p.evaluate(() => __jogo.som.motorError)); await passar(p, 1.2); let e = await estado(p); exigir(e.fase === 'jogo' && !e.largou && e.percurso === 1 && e.carro === 1 && e.clima === 1 && !e.pontos && !e.segundos, 'a corrida comecou errada: ' + JSON.stringify(e)); await foto('2-largada');
  const reta = (seg = 7) => p.evaluate(async s => { await __jogo.ir({ percurso: 1, carro: 1, clima: 1 }, s, 0); }, seg), virar = async (qual, solta) => { await reta(); const a = (await estado(p)).l; await qual(); await passar(p, .7); await solta(); return (await estado(p)).l - a; };
  if (celular) { // o volante e os pedais respondem ao toque, e dois dedos valem juntos
    const dedo = await p.context().newCDPSession(p), toque = (type, touchPoints) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints }), solta = () => toque('touchEnd', []);
    const meio = async (s, fx = .5) => { const b = await p.locator(s).boundingBox(); return { x: b.x + b.width * fx, y: b.y + b.height / 2 }; }, volante = fx => async () => toque('touchStart', [await meio('.handSlide', fx)]);
    await reta(0); await toque('touchStart', [await meio('[data-hold=throttle]')]); await passar(p, 2.5); await solta(); exigir((await estado(p)).velocidade > 8, 'o pedal da direita nao acelera');
    const a = await virar(volante(.12), solta), b = await virar(volante(.88), solta); exigir(b > a + .3, `o volante da tela nao vira o carro: ${a} e ${b}`);
    await reta(); const v = (await estado(p)).velocidade; await toque('touchStart', [await meio('[data-hold=brake]')]); await passar(p, 1); await solta(); exigir((await estado(p)).velocidade < v - 4, 'o pedal de frear nao freia');
    await p.tap('.quick [data-do=recover]'); await passar(p, .2); exigir((await p.textContent('#recado')) === 'Carro consertado', 'o botao de consertar nao responde: ' + await p.textContent('#recado') + JSON.stringify(await estado(p)));
    await reta(0); await toque('touchStart', [{ ...await meio('[data-hold=throttle]'), id: 1 }, { ...await meio('.handSlide', .88), id: 2 }]); await passar(p, 2.5); await foto('2-toque'); e = await estado(p); await solta(); exigir(e.velocidade > 8, 'acelerar e virar juntos nao funciona');
    const { camera } = e; await p.tap('.quick [data-do=camera]'); await passar(p, .1); exigir((await estado(p)).camera !== camera, 'o botao da camera nao troca'); await p.evaluate(() => { __jogo.ir({ percurso: 1, carro: 1, clima: 1 }, 0, 0); });
  } else {
    const tecla = k => [() => p.keyboard.down(k), () => p.keyboard.up(k)]; await reta(0); await p.keyboard.down('ArrowUp'); await passar(p, 2.5); exigir((await estado(p)).velocidade > 8, 'a seta para cima nao acelera'); const a = await virar(...tecla('ArrowLeft')), b = await virar(...tecla('KeyD')); exigir(b > a + .3, `as teclas nao viram o carro: ${a} e ${b}`); await p.keyboard.up('ArrowUp');
    const frear = async k => { await reta(); const v = (await estado(p)).velocidade; await p.keyboard.down(k); await passar(p, 1); await p.keyboard.up(k); return v - (await estado(p)).velocidade; }; exigir(await frear('KeyS') > 4, 'S nao freia'); exigir(await frear('Space') > 2, 'o freio de mao nao segura o carro');
    const { camera } = await estado(p); await p.keyboard.press('c'); await passar(p, .1); exigir((await estado(p)).camera !== camera, 'C nao troca a camera'); await reta(); await p.keyboard.press('r'); await passar(p, .1); exigir((await estado(p)).velocidade < 10, 'R nao conserta o carro');
  }
  await p.evaluate(async () => { await __jogo.ir({ percurso: 1, carro: 1, clima: 1 }, 0, 0); });
  await p.evaluate(() => __jogo.robo(20)); await passar(p, .1); await conferirTela(p, nome, PAINEL); await foto('2-jogo');
  await tocar('#pausar'); const parado = (await estado(p)).segundos; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.segundos === parado, 'o jogo andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); for (const o of ['musica', 'manual', 'fortes', 'balanco']) { const antes = e[o]; await tocar('#' + o); exigir((await estado(p))[o] !== antes, `a opcao ${o} nao muda`); await tocar('#' + o); }
  await tocar('#continuar'); await ate(p); e = await estado(p); exigir(e.fase === 'fim' && e.chegou && e.pontos >= 3000 && e.partes.caminho === 2000 && await p.locator('#soma li').count() === 4, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && !e.pontos && !e.segundos, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=3800'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 3800)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, .2); await p.evaluate(() => { document.getElementById('pontos').textContent = '7890'; document.getElementById('recado').textContent = 'Missão cumprida! Deixe 2 rivais para trás'; document.getElementById('recado').className = 'vivo'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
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
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, 1.5); return { ...o, texto, cena: await o.p.evaluate(() => JSON.stringify([__jogo.estado().percurso, __jogo.estado().carro, __jogo.estado().clima, __jogo.estado().referencia])) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=1500'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); exigir(await a.p.locator('#percurso').count() === 0, 'da para trocar o trecho do desafio'); for (const o of [a, c]) { await ate(o.p); }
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
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca'); const reta = (seg = 7) => p.evaluate(async s => { await __jogo.ir({ percurso: 1, carro: 0, clima: 1 }, s, 0); }, seg), eixo = n => p.evaluate(n => { __eixos[0] = n; }, n), para = async n => { await reta(); const { l } = await estado(p); await eixo(n); await passar(p, .7); await eixo(0); return (await estado(p)).l - l; };
  const a = await para(-1), b = await para(1); exigir(b > a + .3, `o analogico nao vira: ${a} e ${b}`); await reta(0); await botao(7, true); await passar(p, 2.5); await botao(7, false); exigir((await estado(p)).velocidade > 8, 'RT nao acelera');
  await reta(); const v = (await estado(p)).velocidade; await botao(6, true); await passar(p, 1); await botao(6, false); exigir((await estado(p)).velocidade < v - 4, 'LT nao freia'); const { camera } = await estado(p); await apertar(3); exigir((await estado(p)).camera !== camera, 'Y nao troca a camera');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); 
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  const provas = escolherProvas([regras, () => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else { const fila = [...provas], falhas = []; await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) await fila.shift()().catch(e => falhas.push(e.message)); })); if (falhas.length) throw new Error(falhas.join('\n  e: ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
