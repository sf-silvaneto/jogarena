// Joga uma partida inteira de Robôs no Subsolo, em computador e em celular, e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// Com numeros no fim, roda so essas provas (a lista esta no fim do arquivo). As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { REGRAS } from '../../jogos/cadastro.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { escolherProvas } from './provas.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'robos-no-subsolo';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

async function regras() {
  const { p, fim } = await abrir({ width: 400, height: 300 }, false), { metas, teto } = REGRAS[ID]; await p.click('#jogar'); await passar(p, .2);
  // Em trinta dias de desafio, nenhum andar pode ter sala ou elevador sem caminho.
  for (let d = 0; d < 30; d++) {
    const ruim = await p.evaluate(s => Array.from({ length: 9 }, (_, i) => [i + 1, __jogo.semCaminho(s, i + 1)]).filter(([, r]) => r.salas.length || !r.saida), Math.imul(hoje + d, 2654435761) >>> 2); exigir(!ruim.length, `dia ${hoje + d}: andar sem caminho: ${JSON.stringify(ruim)}`);
  }
  // Quem nao toca em nada nao pontua, e a partida nao anda sozinha.
  await p.evaluate(() => __jogo.comecar(5)); await passar(p, 20); let e = await estado(p); exigir(!e.robos && !e.pontos && e.fase === 'jogo', `parado, o jogo pontuou: ${JSON.stringify(e)}`);
  // Quem joga bem limpa o primeiro andar, passa da menor meta e respeita os limites do servidor.
  await p.evaluate(() => __jogo.comecar(5)); const seg = await jogar(p, Math.min(...metas)); e = await estado(p); exigir(e.pontos >= Math.min(...metas) && e.pontos <= teto && e.salas > 1 && e.robos > 15 && seg > e.pontos / 200, `quem joga bem nao chega a meta, ou passa do limite do servidor: ${JSON.stringify(e)} em ${seg} s`);
  // Sem protecao, quem erra muito cai, e o resultado aparece.
  await cair(p); exigir((await estado(p)).fase === 'fim', 'cair nao encerra a partida'); await fim(); console.log(`ok  ${ID}: regras e andares do dia`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) __jogo.avancar(1 / 30); __jogo.desenhar(); }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo, null, { timeout: 90000 });
/** O robo dos testes joga sem levar dano ate somar `pontos`, escolhendo o primeiro implante entre os andares. Devolve os segundos de jogo. */
const jogar = async (p, pontos, max = 600) => {
  for (let s = 0; s < max; s += 5) {
    const e = await p.evaluate(() => { __jogo.robo(5, true); if (__jogo.estado().escolhendo) __jogo.instalar(); return __jogo.estado(); }); if (e.pontos >= pontos && e.modo === 'play' && !e.escolhendo && !e.descendo) return s + 5; await p.waitForTimeout(e.descendo || e.escolhendo ? 400 : 1);
  } throw new Error(`o robo nao chegou a ${pontos} pontos: ${JSON.stringify(await estado(p))}`);
};
/** Tira a vida toda e espera o resultado. */
// Logo depois de um andar ou de um golpe, o original protege quem joga por um instante: tenta ate valer.
// No elevador e na escolha do implante o jogo tambem nao aceita dano: segue ate a partida voltar a deixar ferir.
const cair = async p => { for (let n = 0; n < 12 && (await estado(p)).fase === 'jogo'; n++) { const e = await estado(p); if (e.escolhendo) { await p.evaluate(() => __jogo.instalar()); await p.waitForTimeout(400); } else if (e.descendo || e.modo !== 'play') await passar(p, 1); else { await p.evaluate(() => { __jogo.ferir(9999); __jogo.ferir(9999); }); await passar(p, 3); } } };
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
const PAINEL = '.portrait, .bars, .arms, .radar, .lockinfo, .radio, #recado.vivo, #pausar, .tdash, .tspell', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, 3); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#jogar'); await passar(p, 1); let e = await estado(p); exigir(e.fase === 'jogo' && !e.pontos && e.andar === 1, 'a partida comecou errada: ' + JSON.stringify(e)); await foto('2-largada');
  const quem = () => p.evaluate(() => { const g = __jogo.partida(), q = g.player; return { x: q.x, z: q.z, tiros: g.stats.shots, rola: q.dashCd, raio: g.arcCd, fogo: g.flareCd }; }), andou = async (vai, solta) => { const a = await quem(); await vai(); await passar(p, .5); await solta(); const b = await quem(); return [b.x - a.x, b.z - a.z]; };
  if (celular) { // o polegar esquerdo anda, o direito mira e atira, e os botoes respondem ao toque
    const dedo = await p.context().newCDPSession(p), toque = (type, touchPoints) => dedo.send('Input.dispatchTouchEvent', { type, touchPoints }), solta = () => toque('touchEnd', []), arrastar = (x, y, dx, dy) => async () => { await toque('touchStart', [{ x, y }]); await toque('touchMove', [{ x: x + dx, y: y + dy }]); };
    const [ax] = await andou(arrastar(80, 750, 45, 0), solta), [bx] = await andou(arrastar(80, 750, -45, 0), solta); exigir(ax > .1 && bx < -.1 && ax - bx > 1.5, `o polegar esquerdo nao anda: ${ax} e ${bx}`);
    const antes = (await quem()).tiros; await arrastar(310, 750, 0, -45)(); await passar(p, 1); await solta(); exigir((await quem()).tiros > antes, 'o polegar direito nao atira'); await foto('2-toque');
    await p.evaluate(() => document.body.classList.add('canhoto')); const [cx] = await andou(arrastar(310, 750, 45, 0), solta); exigir(cx > .1, `com os lados trocados, o polegar direito nao anda: ${cx}`); const tiros = (await quem()).tiros; await arrastar(80, 750, 0, -45)(); await passar(p, 1); await solta(); exigir((await quem()).tiros > tiros, 'com os lados trocados, o polegar esquerdo nao atira'); await p.evaluate(() => document.body.classList.remove('canhoto'));
    await p.tap('.tdash'); await passar(p, .1); exigir((await quem()).rola > 0, 'o botao Rolar nao rola');
  } else {
    const [ax] = await andou(() => p.keyboard.down('KeyD'), () => p.keyboard.up('KeyD')), [bx] = await andou(() => p.keyboard.down('ArrowLeft'), () => p.keyboard.up('ArrowLeft')); exigir(ax > .1 && bx < -.1 && ax - bx > 1.5, `as teclas nao andam: ${ax} e ${bx}`);
    const antes = (await quem()).tiros; await p.mouse.move(800, 300); await p.mouse.down(); await passar(p, 1); await p.mouse.up(); exigir((await quem()).tiros > antes, 'o mouse nao atira');
    await p.keyboard.press('Space'); await passar(p, .1); exigir((await quem()).rola > 0, 'Espaco nao rola'); await passar(p, .8); await p.keyboard.press('KeyQ'); await passar(p, .1); await p.keyboard.press('KeyE'); await passar(p, .1); const q = await quem(); exigir(q.fogo > 0, 'E nao usa o Fogo');
  }
  await p.evaluate(() => __jogo.robo(12, true)); await passar(p, .1); await conferirTela(p, nome, PAINEL); await foto('2-jogo');
  await tocar('#pausar'); const parado = await p.evaluate(() => __jogo.partida().time); await passar(p, 1); e = await estado(p); exigir(e.pausado && await p.evaluate(() => __jogo.partida().time) === parado, 'o jogo andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); for (const o of [celular ? 'mira' : 'miraMouse', 'tremor']) { const antes = e[o]; await tocar('#' + (o === 'miraMouse' ? 'mira-mouse' : o)); exigir((await estado(p))[o] !== antes, `a opcao ${o} nao muda`); }
  await tocar('#continuar'); await passar(p, .1);
  // Desce um andar: escolhe um implante e chega ao andar 2, com os pontos.
  // O combate sorteia: se o robo demorar demais em um andar, tenta outro.
  for (const s of [4, 6, 12, 9]) { await p.evaluate(s => __jogo.comecar(s), s); await passar(p, .2); for (let i = 0; i < 60 && !(await estado(p)).escolhendo; i++) await p.evaluate(() => __jogo.robo(5, true)); if ((await estado(p)).escolhendo) break; } exigir((await estado(p)).escolhendo && await p.isVisible('#implante'), 'o robo nao chegou ao elevador'); await passar(p, .6); await p.waitForTimeout(700); await conferirTela(p, nome + ' implante', '#cartas button, #implante h2'); await foto('3-implante');
  const quantos = () => p.evaluate(() => Object.values(__jogo.partida().player.implants).reduce((a, b) => a + b, 0)), tinha = await quantos(); await tocar('#cartas button:last-child'); await p.waitForFunction(() => { __jogo.avancar(1 / 30); const e = __jogo.estado(); return e.andar === 2 && !e.descendo; }, null, { timeout: 90000 }); exigir(await quantos() === tinha + 1, 'o implante nao entrou');
  await p.evaluate(() => __jogo.robo(3, true)); await cair(p); e = await estado(p); exigir(e.fase === 'fim' && e.pontos >= 1000, 'a partida nao terminou bem: ' + JSON.stringify(e)); exigir(await p.isVisible('#andar-de-novo'), 'nao da para tentar o andar 2 de novo');
  await conferirTela(p, nome + ' fim', TELA); await foto('4-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#andar-de-novo'); await p.waitForFunction(() => { const e = __jogo.estado(); return e.fase === 'jogo' && !e.descendo; }, null, { timeout: 90000 }); e = await estado(p); exigir(e.andar === 2 && e.vida > 0, 'tentar o andar de novo voltou para o comeco'); await cair(p); await tocar('#jogar'); await p.waitForFunction(() => { const e = __jogo.estado(); return e.fase === 'jogo' && !e.descendo; }, null, { timeout: 90000 }); await passar(p, .1); e = await estado(p); exigir(e.andar === 1 && !e.pontos, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function telas() {
  for (const [width, height] of [[320, 568], [844, 390], [568, 320]]) {
    const { p, fim } = await abrir({ width, height }, true, '&meta=3800'); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 3800)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, .2); await p.evaluate(() => { document.getElementById('pontos').textContent = '52.340'; document.getElementById('recado').textContent = 'Missão cumprida! Limpe 2 salas'; document.getElementById('recado').className = 'vivo'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) }); await fim();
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
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, 1.5); return { ...o, texto, cena: await o.p.evaluate(() => JSON.stringify([__jogo.estado().semente, __jogo.partida().plan.rooms.map(r => [r.cx, r.cz, r.waves.length])])) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=1500'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir(await a.p.textContent('#rotulo') === `de ${meta.toLocaleString('pt-BR')}`, 'a meta nao aparece no placar'); await jogar(a.p, meta); await c.p.evaluate(() => __jogo.robo(40, true)); for (const o of [a, c]) await cair(o.p); exigir(await a.p.isHidden('#andar-de-novo'), 'o desafio deixa repetir o andar');
  const e = await estado(a.p), n = e.pontos; exigir(n >= meta, `o piloto nao venceu o desafio: ${JSON.stringify(e)}`); exigir( (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  const correr = seg => p.evaluate(s => { for (let i = 0; i < s * 30; i++) { __jogo.robo(1 / 30, true); __jogo.avancar(1 / 1000, 1 / 30); } }, seg); // o piloto corre, e o relogio do dia anda junto
  await p.tap('#jogar'); await correr(6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await correr(1); exigir((await estado(p)).fase === 'jogo' && !(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await correr(1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false); await p.click('#jogar'); await p.evaluate(() => __jogo.robo(30, true)); const n = (await estado(p)).pontos; exigir(n > 0, 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir(!(await estado(p)).pontos && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(30, true); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase === 'jogo', 'A nao comeca'); const quem = () => p.evaluate(() => { const g = __jogo.partida(), q = g.player; return { x: q.x, tiros: g.stats.shots, rola: q.dashCd }; }), eixo = (i, n) => p.evaluate(([i, n]) => { __eixos[i] = n; }, [i, n]);
  await passar(p, .6); const a = (await quem()).x; await eixo(0, 1); await passar(p, .6); const b = (await quem()).x; await eixo(0, -1); await passar(p, .6); await eixo(0, 0); const c = (await quem()).x; exigir(b > a + .1 && c < b - 1, 'o analogico nao anda'); const { tiros } = await quem(); await eixo(2, 1); await botao(7, true); await passar(p, 1); await botao(7, false); await eixo(2, 0); exigir((await quem()).tiros > tiros, 'RT nao atira'); await apertar(0); exigir((await quem()).rola > 0, 'A nao rola');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); 
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  const provas = escolherProvas([regras, () => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else { const fila = [...provas], falhas = []; await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) await fila.shift()().catch(e => falhas.push(e.message)); })); if (falhas.length) throw new Error(falhas.join('\n  e: ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
