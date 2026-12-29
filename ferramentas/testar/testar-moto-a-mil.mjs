// Joga uma partida inteira de Moto a Mil, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// Com numeros no fim, roda so essas provas (a lista esta no fim do arquivo). As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { Partida, PERCURSOS, planoDoDia, RIVAIS, VOLTA } from '../../jogos/moto-a-mil/src/partida.ts';
import { REGRAS } from '../../jogos/cadastro.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { escolherProvas } from './provas.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'moto-a-mil';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

/** A corrida inteira, sem imagem: o piloto (habil .94 dirige bem, .7 esta comecando) ou alguem apertando sempre a mesma coisa. */
const correr = (plano, quem, dt = 1 / 60, teto = 420) => { const q = new Partida(plano); q.adiantar(1); let n = 0; for (; n < teto / dt && !q.acabou; n++) q.passo(dt, typeof quem === 'number' ? null : { gas: 0, brake: 0, steer: 0, ...quem }, typeof quem === 'number' ? quem : 1); const p = q.corrida.player; return { pontos: q.pontos, segundos: q.tempo, lugar: q.lugar, acabou: q.acabou, quedas: q.quedas, partes: q.partes, inteiro: [p.s, p.x, p.v].every(Number.isFinite) }; };
async function regras() {
  const { metas, teto } = REGRAS[ID], dias = Array.from({ length: 36 }, (_, k) => hoje + k), planos = dias.map(planoDoDia), quantos = k => new Set(planos.map(p => p[k])).size;
  exigir(PERCURSOS.length === VOLTA + 1 && quantos('percurso') === VOLTA && quantos('rivais') === RIVAIS.length, 'em 36 dias nao aparecem todos os trechos e rivais');
  let vence = 0, solto = 0; const doze = dias.slice(0, 12);
  for (const d of doze) {
    const plano = planoDoDia(d), onde = JSON.stringify(plano), { meta } = desafioDe(ID, d), a = correr(plano, .94);
    exigir(a.acabou && a.inteiro && a.pontos <= teto && a.pontos <= 1000 + a.segundos * 130, `${onde}: quem dirige bem nao chega, ou passa do limite do servidor: ${JSON.stringify(a)}`); vence += a.pontos >= meta;
    const r = correr(plano, { gas: 1 }); exigir(r.inteiro && r.quedas > 2, `${onde}: a moto faz as curvas sozinha: ${JSON.stringify(r)}`); solto += r.pontos >= Math.min(...metas);
  }
  exigir(vence >= 11, `quem dirige bem so vence ${vence} de 12 dias`); exigir(solto <= 1, `so acelerar ja alcanca a menor meta em ${solto} de 12 dias`);
  const a = correr(planos[0], .94), b = correr(planos[0], .94); exigir(a.pontos === b.pontos && a.segundos === b.segundos, `o mesmo dia deu duas corridas: ${a.pontos} e ${b.pontos}`);
  const n = correr(planos[0], {}, 1 / 60, 60); exigir(n.pontos < 60, `parado tambem pontua: ${JSON.stringify(n)}`);
  // Uma tela mais rapida nao pode mudar o resultado: a corrida anda em passos fixos.
  const x = correr(planos[2], .94, 1 / 144), y = correr(planos[2], .94); exigir(Math.abs(x.segundos - y.segundos) < 1, `a tela rapida muda a corrida: ${x.segundos.toFixed(1)} e ${y.segundos.toFixed(1)} s`);
  console.log(`ok  ${ID}: regras e trechos do dia`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
// Sem placa de video, cada carga e mais lenta: 4 minutos bastam e sobram.
const pronto = p => p.waitForFunction(() => window.__jogo, null, { timeout: process.env.SEM_GPU ? 240000 : 120000 });
/** O piloto corre ate o fim, e o resultado abre. */
const ate = async p => { await p.evaluate(() => __jogo.robo(400)); await passar(p, 3.2); };
/** `cena` falso: tudo anda, mas nada e desenhado. Sem placa de video, como no GitHub, e sempre assim: um quadro levaria dez segundos. */
async function abrir(viewport, celular, hash = '', { antes, primeiraVez, manual = true, cena = true, densidade = 1 } = {}) {
  const c = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, deviceScaleFactor: densidade, primeiraVez }); c.setDefaultTimeout(120000); if (antes) await c.addInitScript(antes);
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(`${base}#${manual ? 'manual' : 'livre'}=1${cena && !process.env.SEM_GPU ? '' : '&sem-cena=1'}${hash}`); await pronto(p);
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
const PAINEL = '.lugar, .rival, .tempo, .curva, .sinal, .soma-agora, #recado, #pausar, .mini, .vel, #toque [data-lado], #toque [data-pedal]', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 1); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  for (const qual of ['percurso', 'rivais']) { const antes = await p.textContent(`#${qual} strong`); await tocar(`#${qual} button:last-of-type`); exigir(await p.textContent(`#${qual} strong`) !== antes, `${qual}: a escolha nao troca`); await p.waitForFunction(() => !__jogo.estado().preparando, null, { timeout: 60000 }); }
  await tocar('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await passar(p, 1); let e = await estado(p); exigir(!e.largou && e.falta > 0 && e.percurso === 1 && e.rivais === 1 && !e.pontos && !e.segundos, 'a corrida comecou errada: ' + JSON.stringify(e)); await foto('2-largada');
  const PLANO = { percurso: 6, rivais: 0 }, reta = (seg = 9) => p.evaluate(([o, s]) => __jogo.ir(o, s), [PLANO, seg]), virar = async (qual, solta) => { await reta(); const a = (await estado(p)).x; await qual(); await passar(p, .8); await solta(); return (await estado(p)).x - a; };
  if (celular) { // as setas e os pedais respondem ao toque, e dois dedos valem juntos
    const dedo = await p.context().newCDPSession(p), toque = (type, touchPoints) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints }), solta = () => toque('touchEnd', []);
    const meio = async s => { const b = await p.locator(s).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, seta = l => async () => toque('touchStart', [await meio(`[data-lado="${l}"]`)]);
    await reta(0); await toque('touchStart', [await meio('[data-pedal=gas]')]); await passar(p, 4); await solta(); exigir((await estado(p)).velocidade > 15, 'o pedal da direita nao acelera: ' + JSON.stringify(await estado(p)));
    const a = await virar(seta(-1), solta), b = await virar(seta(1), solta); exigir(Math.abs(b - a) > .5, `as setas da tela nao viram a moto: ${a} e ${b}`);
    await reta(); const v = (await estado(p)).velocidade; await toque('touchStart', [await meio('[data-pedal=brake]')]); await passar(p, 1); await solta(); exigir((await estado(p)).velocidade < v - 6, 'o pedal de frear nao freia');
    await reta(0); await toque('touchStart', [{ ...await meio('[data-pedal=gas]'), id: 1 }, { ...await meio('[data-lado="1"]'), id: 2 }]); await passar(p, 2.5); await foto('2-toque'); e = await estado(p); const acesos = await p.locator('#toque .aceso').count(); await solta(); exigir(e.velocidade > 8 && acesos === 2, 'acelerar e virar juntos nao funciona');
  } else {
    const tecla = k => [() => p.keyboard.down(k), () => p.keyboard.up(k)]; for (const k of ['ArrowUp', 'KeyW']) { await reta(0); await p.keyboard.down(k); await passar(p, 4); await p.keyboard.up(k); exigir((await estado(p)).velocidade > 15, `${k} nao acelera`); }
    const a = await virar(...tecla('ArrowLeft')), b = await virar(...tecla('KeyD')); exigir(Math.abs(b - a) > .5, `as teclas nao viram a moto: ${a} e ${b}`);
    for (const k of ['KeyS', 'ArrowDown']) { await reta(); const v = (await estado(p)).velocidade; await p.keyboard.down(k); await passar(p, 1); await p.keyboard.up(k); exigir((await estado(p)).velocidade < v - 6, `${k} nao freia`); }
  }
  // Quem entra na curva sem frear cai, a tela avisa e a moto volta sozinha.
  await reta(0); await p.evaluate(() => { for (let i = 0; i < 3600 && !__jogo.estado().caida; i++) { __jogo.partida().passo(1 / 60, { gas: 1, brake: 0, steer: .6 }); } }); e = await estado(p); exigir(e.caida > 0 && e.quedas === 1, 'sair da pista nao derruba: ' + JSON.stringify(e)); await foto('2-queda'); await passar(p, 4); e = await estado(p); exigir(!e.caida, 'a moto nao voltou depois da queda');
  await reta(0); await p.evaluate(() => __jogo.robo(14)); await passar(p, .1); await conferirTela(p, nome, PAINEL); await foto('2-jogo');
  // No celular a copia da estrada e das motos sai da memoria depois de subir para a placa. Eram 375 MB, e o celular fechava a pagina (#270).
  if (celular && !process.env.SEM_GPU) { const mb = await p.evaluate(() => { const v = new Set(); __jogo.cena.scene.traverse(o => { const g = o.geometry; if (g) for (const a of [g.index, ...Object.values(g.attributes)]) if (a?.array) v.add(a.array.buffer); }); return [...v].reduce((t, b) => t + b.byteLength, 0) / 1048576; }); exigir(mb < 120, `o celular guarda ${mb.toFixed(0)} MB de pecas na memoria`); console.log(`ok  ${ID}: ${mb.toFixed(0)} MB de pecas na memoria do celular`); }
  await tocar('#pausar'); const parado = (await estado(p)).segundos; await passar(p, 1); e = await estado(p); exigir(e.pausado && e.segundos === parado, 'o jogo andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); for (const o of ['dicas', 'mapa']) { const antes = e[o]; await tocar('#' + o); exigir((await estado(p))[o] !== antes, `a opcao ${o} nao muda`); await tocar('#' + o); }
  await tocar('#continuar'); await ate(p); e = await estado(p); exigir(e.fase === 'fim' && e.acabou && e.pontos >= 3000 && e.partes.caminho === 2000 && await p.locator('#soma li').count() === 4, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await passar(p, .1); e = await estado(p); exigir(e.fase === 'jogo' && !e.pontos && !e.segundos, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function telas() {
  { // No celular lento a imagem caia ate 195x422 pontos, um borrao que ficava guardado: nem o ultimo degrau pode ficar assim (#279).
    const { p, fim } = await abrir(EM_PE, true, '', { densidade: 3, antes: () => { localStorage.setItem('moto-a-mil.nitidez', '5'); localStorage.setItem('moto-a-mil.imagem', '3'); } });
    const [w, h] = await p.evaluate(() => { const c = document.getElementById('cena'); return [c.width, c.height]; }); exigir(w * h >= 6e5, `a imagem do celular lento fica borrada: ${w}x${h}`); await fim();
  }
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=3800'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 3800)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await p.evaluate(() => __jogo.robo(14)); await passar(p, .2); await p.evaluate(() => { document.getElementById('pontos').textContent = '7890'; document.getElementById('recado').textContent = 'Missão cumprida! Deixe 2 rivais para trás'; document.getElementById('recado').className = 'vivo'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
  }
  const { p, fim } = await abrir(EM_PE, true); await p.tap('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await passar(p, .2); await p.setViewportSize({ width: 844, height: 390 }); await p.locator('#continuar').waitFor({ timeout: 8000 }).catch(() => { throw new Error('girar o celular nao pausou'); }); await fim();
  console.log(`ok  ${ID} em telas pequenas, e girar pausa`);
}
async function tutorial() { // abre sozinho so na primeira vez, com a meta, e nao volta
  const { p, fim } = await abrir({ width: 320, height: 568 }, true, `&direto=1&dia=${hoje}`, { primeiraVez: true }), alvo = lerValor(ID, desafioDe(ID, hoje).meta);
  exigir(await p.isVisible('#tutorial') && (await estado(p)).fase === 'abertura', 'a primeira partida comecou sem o tutorial'); exigir((await p.textContent('#tt-titulo')).endsWith(alvo), 'o tutorial nao mostra a meta: ' + await p.textContent('#tt-titulo'));
  await conferirTela(p, 'tutorial', '#tutorial button, #tutorial a'); await p.screenshot({ path: join(fotos, `${ID}-tutorial.png`) }); await p.tap('#tt-ok'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); exigir((await estado(p)).fase === 'jogo', 'o tutorial nao comecou a partida');
  await p.reload(); await pronto(p); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); exigir(await p.isHidden('#tutorial') && (await estado(p)).fase === 'jogo', 'o tutorial voltou na segunda vez');
  await p.keyboard.press('p'); await p.tap('#como-pausa'); exigir(await p.locator('#tt-passos li').count() === 4 && await p.isVisible('#tt-passos'), 'o tutorial completo nao abriu na pausa'); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa'), 'fechar o tutorial saiu da pausa'); await fim(); console.log(`ok  ${ID}: tutorial`);
}
async function dia() { // a mesma partida para todos, vencer vale, e o link de outro dia nao
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`, { cena: false }), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await o.p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await passar(o.p, 1.5); return { ...o, texto, cena: await o.p.evaluate(() => JSON.stringify([__jogo.estado().percurso, __jogo.estado().rivais, __jogo.estado().referencia])) }; };
  // Sem placa de video, tres cargas ao mesmo tempo repartem o processador e cada uma passa do tempo: vao em fila.
  const [a, b, c] = process.env.SEM_GPU ? [await inicio(hoje), await inicio(hoje, '&meta=1500'), await inicio(hoje - 1)] : await Promise.all([inicio(hoje), inicio(hoje, '&meta=1500'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta}`, 'a meta nao aparece no placar'); exigir(await a.p.locator('#percurso').count() === 0, 'da para trocar o trecho do desafio'); for (const o of [a, c]) { await ate(o.p); }
  const e = await estado(a.p), n = e.pontos; exigir(n >= meta, `o piloto nao venceu o desafio: ${JSON.stringify(e)}`); exigir( (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { cena: false, antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  const correr = seg => p.evaluate(s => { for (let i = 0; i < s * 30; i++) { __jogo.robo(1 / 30); __jogo.avancar(1 / 1000, 1 / 30); } }, seg); // o piloto corre, e o relogio do dia anda junto
  await p.tap('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await correr(6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await correr(1); exigir((await estado(p)).fase === 'jogo' && !(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await correr(1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false, '', { cena: false }); await p.click('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); await p.evaluate(() => __jogo.robo(40)); const n = (await estado(p)).pontos; exigir(n > 0, 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); await p.waitForFunction(() => !__jogo.estado().preparando && !__jogo.estado().pontos, null, { timeout: 60000 }); exigir(!(await estado(p)).pontos && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }); const n = await p.evaluate(() => { __jogo.robo(30); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { cena: false, antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 60000 }).catch(() => { throw new Error('A nao comeca'); });
  const reta = (seg = 9) => p.evaluate(s => __jogo.ir({ percurso: 6, rivais: 0 }, s), seg), eixo = n => p.evaluate(n => { __eixos[0] = n; }, n), para = async n => { await reta(); const { x } = await estado(p); await eixo(n); await passar(p, .8); await eixo(0); return (await estado(p)).x - x; };
  const a = await para(-1), b = await para(1); exigir(Math.abs(b - a) > .5, `o analogico nao vira: ${a} e ${b}`); await reta(0); await botao(7, true); await passar(p, 4); await botao(7, false); exigir((await estado(p)).velocidade > 15, 'RT nao acelera');
  await reta(); const v = (await estado(p)).velocidade; await botao(6, true); await passar(p, 1); await botao(6, false); exigir((await estado(p)).velocidade < v - 6, 'LT nao freia');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); 
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  const provas = escolherProvas([regras, () => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else { const fila = [...provas], falhas = []; await Promise.all([0, 1, 2].map(async () => { while (fila.length) await fila.shift()().catch(e => falhas.push(e.message)); })); if (falhas.length) throw new Error(falhas.join('\n  e: ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
