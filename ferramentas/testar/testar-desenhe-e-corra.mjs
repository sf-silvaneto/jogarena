// Joga o Desenhe e Corra inteiro, em computador e em celular: desenha uma pista, corre nela e confere regras, telas, toque, controle, pausa, ranking e limite de tempo.
// A corrida anda sem desenhar (robo e passar), para caber em computador sem placa de video. As imagens ficam em ferramentas/fotos/.
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { REGRAS } from '../../jogos/cadastro.ts';
import { cartaDoDia, desafioDe, diaDeHoje, lerValor } from '../../jogos/comum/album.ts';
import { montarMotor } from '../pistas-do-dia.mjs';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { escolherProvas } from './provas.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'desenhe-e-corra', fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje(), PISTAS = JSON.parse(readFileSync(join(raiz, 'jogos', ID, 'src/pistas.json'), 'utf8'));

async function regras() {
  const { motor, limpar } = await montarMotor(), m = await import(motor); exigir(PISTAS.length === 366 && new Set(PISTAS).size === 366, 'faltam pistas do dia, ou ha repetidas');
  for (const d of [hoje, hoje + 1, hoje + 97, hoje + 211]) {
    const pista = PISTAS[d % 366], a = await m.correr(pista, 2, 'club', d), b = await m.correr(pista, 2, 'club', d), c = await m.correr(pista, 2, 'club', d, 1 / 120);
    exigir(a.terminou && a.pontos === b.pontos && a.segundos === b.segundos, 'a mesma pista deu outra corrida'); exigir(a.posicao === c.posicao && Math.abs(a.volta - c.volta) < .1, `tela mais rapida rende outra corrida: ${JSON.stringify([a, c])}`);
    // O servidor segura para conferir acima de 10 mil pontos ou abaixo de 60 segundos: corrida honesta nao pode cair ali.
    exigir(a.pontos >= 1000 && a.pontos <= REGRAS[ID].teto && a.segundos > 60 && a.segundos < 180, `pista do dia ${d} fora do esperado: ${JSON.stringify(a)}`);
  }
  // As metas do dia estao ao alcance de quem reage como uma pessoa comum.
  const gente = await Promise.all([0, 1, 2, 3, 4, 5, 6].map(i => m.correrComoGente(PISTAS[(hoje + i * 40) % 366], hoje + i * 40, .2))), bons = gente.filter(g => g.pontos >= 3000).length;
  exigir(gente.every(g => g.terminou) && bons >= 4, 'as metas ficaram dificeis demais: ' + gente.map(g => g.pontos)); limpar(); console.log(`ok  ${ID}: regras, pistas do dia e metas`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 30; i++) { __jogo.avancar(1 / 30); if (!__jogo.estado().pausado) __jogo.jogo?.quadroSemImagem(1 / 30); } }, seg);
const pronto = p => p.waitForFunction(() => window.__jogo, null, { timeout: 90000 });
async function abrir(viewport, celular, hash = '', { antes, primeiraVez, manual = true } = {}) {
  const c = await nav.newContext({ viewport, hasTouch: celular, isMobile: celular, primeiraVez }); c.setDefaultTimeout(120000); /* sem placa de video, montar a corrida prende a pagina por mais de 30 s */ if (antes) await c.addInitScript(antes);
  const p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(`${base}#${manual ? 'manual' : 'livre'}${hash}`); await pronto(p);
  return { p, fim: async () => { exigir(!erros.length, 'erros no console: ' + erros.join(' | ')); await c.close(); } };
}
/** Do papel ate o carro solto na pista. O voo e pulado, como faz quem tem pressa. */
async function largar(p) {
  const fim = Date.now() + 150000;
  while (Date.now() < fim) {
    const motor = await p.evaluate(() => { const j = __jogo; for (let i = 0; i < 4 && j.jogo?.phase !== 'race'; i++) { j.avancar(1 / 30); j.jogo?.quadroSemImagem(1 / 30); } if (j.jogo?.phase === 'reveal') dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); return j.jogo?.phase; });
    if (motor === 'race') { await passar(p, .1); return; } await p.waitForTimeout(40);
  }
  throw new Error('a corrida nao largou: ' + JSON.stringify(await estado(p)));
}
async function ateOFim(p) { await p.evaluate(() => __jogo.robo(400)); await passar(p, 12); const e = await estado(p); exigir(e.fase === 'fim', 'a corrida nao terminou: ' + JSON.stringify(e)); return e; }
/** Uma volta fechada, com o mouse ou o dedo. oito: cruza com ela mesma. */
async function desenhar(p, { width: w, height: h }, dedo, oito = false) {
  await p.waitForFunction(() => { const e = document.querySelector('.sh'); return e && !e.inert; }); const cx = w / 2, cy = h * .42, rx = w * .34, ry = h * .24, em = i => { const a = i / 80 * 2 * Math.PI, d = 1 + .2 * Math.sin(3 * a); return oito ? [cx + Math.sin(a) * rx, cy + Math.sin(2 * a) * ry] : [cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d]; };
  if (dedo) {
    const c = await p.context().newCDPSession(p), toque = (type, i) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: em(i)[0], y: em(i)[1] }] });
    await toque('touchStart', 5); for (let i = 6; i <= 85; i++) await toque('touchMove', i); await toque('touchEnd');
  } else { await p.mouse.move(...em(5)); await p.mouse.down(); for (let i = 6; i <= 85; i++) await p.mouse.move(...em(i)); await p.mouse.up(); }
  await p.locator('.sh-acts .btn').waitFor({ timeout: 30000 }).catch(() => { throw new Error(`o desenho nao virou pista em ${w}x${h}`); }); await p.waitForTimeout(700);
}
/** Tudo dentro da tela, sem um item em cima do outro, e o que se toca com 44 px ou mais. */
async function conferirTela(p, onde, seletor) {
  const ruim = await p.evaluate(s => {
    const v = [...document.querySelectorAll(s)].filter(e => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })).map(e => ({ n: e.id || e.className || e.tagName, b: e.matches('button, a'), r: e.getBoundingClientRect() })).filter(e => e.r.width), l = [];
    for (const e of v) { if (e.r.left < -1 || e.r.right > innerWidth + 1 || e.r.top < -1 || e.r.bottom > innerHeight + 1) l.push(e.n + ' fora da tela'); if (e.b && Math.min(e.r.height, e.r.width) < 43.5) l.push(`${e.n} pequeno demais (${Math.round(e.r.width)}x${Math.round(e.r.height)})`); }
    for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) { const a = v[i].r, b = v[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) l.push(`${v[i].n} sobre ${v[j].n}`); }
    return l;
  }, seletor); exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
const PAINEL = '.pph .slip, #pausar, .touch button', TELA = '#tela button, #tela a', FOLHA = '.sh-ui button', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

/** Desenha, corre, pausa, chega e corre de novo. */
async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) });
  await passar(p, .5); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#jogar'); exigir((await estado(p)).fase === 'papel', 'jogar nao abriu o papel'); await desenhar(p, viewport, celular, !celular); await conferirTela(p, nome + ' papel', FOLHA); await foto('2-papel');
  await tocar('.sh-acts .btn'); await largar(p); let e = await estado(p); exigir(e.fase === 'corrida' && e.propria, 'a corrida comecou errada: ' + JSON.stringify(e));
  const v = e.vel; await p.keyboard.down('ArrowUp'); await passar(p, 2); await p.keyboard.up('ArrowUp'); e = await estado(p); exigir(e.vel > v + 5, `o carro nao anda: ${v} -> ${e.vel}`);
  if (celular) { await p.touchscreen.tap(20, viewport.height * .6); await passar(p, .1); } exigir((await estado(p)).toque === celular, 'os botoes de toque nao seguem o aparelho'); await conferirTela(p, nome + ' corrida', PAINEL);
  await tocar('#pausar'); const antes = await p.evaluate(() => __jogo.jogo.corrida.time); await passar(p, 1); exigir((await estado(p)).pausado && await p.evaluate(() => __jogo.jogo.corrida.time) === antes, 'a corrida andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('3-pausa'); await tocar('#continuar');
  e = await ateOFim(p); exigir(e.pontos > 1000 && e.pontos <= REGRAS[ID].teto, 'pontos fora do esperado: ' + e.pontos); await conferirTela(p, nome + ' fim', TELA); await foto('4-fim');
  const link = decodeURIComponent(await p.getAttribute('#desafiar', 'href')); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && link.includes(`/jogar/${ID}/#meta=${e.pontos}&jeito=2.7.club&pista=`), 'resultado ou convite errado: ' + link);
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  const cartas = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('jogarena.album')).cartas)); exigir(cartas.includes(`${ID}-traco`) && cartas.includes(`${ID}-ponte`) === !celular, 'cartas do desenho erradas: ' + cartas);
  await tocar('#jogar'); await largar(p); e = await estado(p); exigir(e.fase === 'corrida' && !e.terminou && e.volta === 0, 'correr de novo nao zerou'); await fim();
  // O amigo abre o convite e corre no mesmo desenho.
  const a = await abrir(viewport, celular, '&' + link.split('#')[1]); exigir((await a.p.textContent('#texto')).includes('na pista que seu amigo desenhou'), 'o convite nao fala da pista do amigo');
  await a.p.waitForFunction(() => __jogo.estado().pista, null, { timeout: 60000 }); exigir((await estado(a.p)).pista === new URLSearchParams(link.split('#')[1]).get('pista'), 'o amigo recebeu outra pista'); await a.fim(); console.log(`ok  ${ID} ${nome}`);
}
async function telas() {
  await Promise.all([[320, 568], [844, 390], [568, 320]].map(async ([width, height]) => {
    const { p, fim } = await abrir({ width, height }, true, `&dia=${hoje}&meta=4000`), onde = `${width}x${height}`; exigir((await p.textContent('#texto')).includes('mais de 4.000 pontos'), 'o desafio nao mostra a meta'); await conferirTela(p, onde + ' abertura', TELA);
    await p.tap('#jogar'); await largar(p); await p.touchscreen.tap(20, height * .6); await passar(p, .5); await conferirTela(p, onde, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) });
    if (width === 844) { await p.setViewportSize(EM_PE); await p.locator('#continuar').waitFor({ timeout: 8000 }).catch(() => { throw new Error('girar o celular nao pausou'); }); } await fim();
  }));
  const { p, fim } = await abrir({ width: 320, height: 568 }, true); await p.tap('#jogar'); await desenhar(p, { width: 320, height: 568 }, true); await conferirTela(p, 'papel em 320', FOLHA); await p.screenshot({ path: join(fotos, `${ID}-papel-320.png`) }); await fim(); console.log(`ok  ${ID} em telas pequenas, e girar pausa`);
}
async function tutorial() { // abre sozinho so na primeira vez, com a meta, e nao volta
  const { p, fim } = await abrir({ width: 320, height: 568 }, true, `&direto=1&dia=${hoje}`, { primeiraVez: true }), alvo = lerValor(ID, desafioDe(ID, hoje).meta);
  exigir(await p.isVisible('#tutorial') && (await estado(p)).fase === 'abertura', 'a primeira partida comecou sem o tutorial'); exigir((await p.textContent('#tt-titulo')).endsWith(alvo), 'o tutorial nao mostra a meta: ' + await p.textContent('#tt-titulo'));
  await conferirTela(p, 'tutorial', '#tutorial button, #tutorial a'); await p.tap('#tt-ok'); await largar(p);
  await p.reload(); await pronto(p); exigir(await p.isHidden('#tutorial') && (await estado(p)).fase !== 'abertura', 'o tutorial voltou na segunda vez'); await largar(p);
  await p.keyboard.press('p'); await p.tap('#como-pausa'); exigir(await p.locator('#tt-passos li').count() === 4 && await p.isVisible('#tt-passos'), 'o tutorial completo nao abriu na pausa'); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa'), 'fechar o tutorial saiu da pausa'); await fim(); console.log(`ok  ${ID}: tutorial`);
}
async function dia() { // a mesma pista para todos, vencer vale, e o link de outro dia nao
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await largar(o.p); return { ...o, texto, pista: (await estado(o.p)).pista }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.pista === PISTAS[hoje % 366] && a.pista === b.pista && a.pista !== c.pista, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto === `Desafio do dia: faça ${lerValor(ID, meta)} e ganhe a carta ${cartaDoDia(hoje).nome}.` && b.texto.includes('mais de 3 pontos'), 'a abertura nao explica o desafio: ' + a.texto);
  exigir((await a.p.textContent('.pph-lap')).includes(`Meta${meta.toLocaleString('pt-BR')}`), 'a meta nao aparece no placar'); const { pontos: n } = await ateOFim(a.p); await ateOFim(c.p);
  exigir(n >= meta && (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, `&dia=${hoje}`, { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:860:0`); } });
  await p.tap('#jogar'); await largar(p); await passar(p, 45); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a corrida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await passar(p, 1); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await passar(p, 1); await p.tap('#encerrar'); await passar(p, .5); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && await p.isHidden('#outra-pista') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false, `&dia=${hoje}`); await p.click('#jogar'); await largar(p);
  // O volume vale com o carro andando: o som de cada quadro nao pode trazer o cheio de volta.
  await p.waitForFunction(() => __jogo.som?.context?.state === 'running', null, { timeout: 60000, polling: 100 });
  const saida = async v => { await p.evaluate(v => { const c = document.getElementById('volume'); c.value = v; c.dispatchEvent(new Event('input')); }, v); for (let i = 0; i < 3; i++) { await p.waitForTimeout(250); await p.evaluate(() => __jogo.jogo.quadro(1 / 60)); } await p.waitForTimeout(250); return p.evaluate(() => __jogo.som.saida); }, cheio = await saida(100), baixo = await saida(20);
  exigir(cheio > .1 && Math.abs(baixo / cheio - .04) < .02, `o volume nao muda o som da corrida: ${cheio} em 100%, ${baixo} em 20%`); await saida(50);
  // O H muda o placar e avisa. Escondido, o aviso diz como voltar, e a escolha nao fica para a proxima visita.
  const placar = async () => { await p.keyboard.press('KeyH'); await p.evaluate(() => { __jogo.jogo.quadro(1 / 60); __jogo.jogo.quadro(1 / 60); }); return p.evaluate(() => { const r = document.querySelector('.pph'), a = r.querySelector('.pph-msg'); return [r.dataset.mode, a.getClientRects().length > 0 && a.textContent, JSON.parse(localStorage.getItem('desenhe-e-corra.imagem')).hud].join(); }); };
  await placar(); const sumiu = await placar(); exigir(sumiu.startsWith('off,Placar escondido'), 'o placar sumiu sem avisar: ' + sumiu); const voltou = await placar(); exigir(voltou === 'full,Placar completo,full', 'o placar nao voltou com H: ' + voltou);
  await p.evaluate(() => __jogo.robo(75)); await passar(p, .1); exigir((await estado(p)).volta > 0 && !(await estado(p)).terminou, 'o piloto nao fechou uma volta');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); const n = await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID); exigir((await estado(p)).volta === 0 && n > 500 && n <= 3000, 'recomecar perdeu os pontos da volta: ' + n); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, `&dia=${hoje}`); await p.click('#jogar'); await largar(p); await p.evaluate(() => { __jogo.robo(75); __jogo.rodar(); });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) > 500, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, `&dia=${hoje}`, { antes: () => { window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, id: 'teste', index: 0, mapping: 'standard', buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await passar(p, .1); await botao(i, false); await passar(p, .1); };
  await passar(p, .7); await apertar(0); exigir((await estado(p)).fase !== 'abertura', 'A nao comeca'); await largar(p); const { vel } = await estado(p); await botao(7, true); await passar(p, 2); await botao(7, false); exigir((await estado(p)).vel > vel + 5, 'o gatilho nao acelera');
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  const provas = escolherProvas([regras, () => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, controle], process.argv[2]);
  if (process.env.SEM_GPU) for (const f of provas) await f(); else { const fila = [...provas], falhas = []; await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) await fila.shift()().catch(e => falhas.push(e.message)); })); if (falhas.length) throw new Error(falhas.join('\n  e: ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
