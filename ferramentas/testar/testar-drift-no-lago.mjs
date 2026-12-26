// Confere o Drift no Lago: aviso no celular, mapa, corrida inteira, controle, pausa e limite de tempo.
// Sem placa de video (GitHub), a pista em 3D nao abre em tempo razoavel: la so rodam o aviso, o mapa e os arquivos.
// As imagens ficam em ferramentas/fotos/.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';

const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const { nav, base, envios, fechar } = await abrirTeste('drift-no-lago');
const estado = p => p.evaluate(() => __lago.estado());
const dia = Math.floor((Date.now() - 3 * 3600000) / 86400000);

async function abrir(hash = '', antes, opcoes = { viewport: { width: 1280, height: 720 } }) {
  const ctx = await nav.newContext(opcoes), p = await ctx.newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  if (antes) await p.addInitScript(antes, dia);
  await p.goto(base + hash);
  return { p, pronto: () => p.waitForFunction(() => window.__lago && document.getElementById('loading').hidden, null, { timeout: 90000 }), fim: async () => { exigir(!erros.length, 'erros na pagina: ' + erros.join(' | ')); await ctx.close(); } };
}
async function celular() {
  const { p, fim } = await abrir('#direto=1', null, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36' });
  const pesados = []; p.on('request', r => { if (/\.(glb|bin|webp|avif)$/.test(r.url())) pesados.push(r.url()); });
  await p.getByText('Este jogo é só para computador').waitFor({ timeout: 5000 });
  exigir(await p.getAttribute('#aviso-acao', 'href') === '/jogar/drift-na-serra/', 'o aviso nao leva ao Drift na Serra');
  exigir(await p.evaluate(() => { const r = document.querySelector('#aviso > div').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && [...document.querySelectorAll('#aviso a')].every(a => a.getBoundingClientRect().height >= 44); }), 'o aviso nao cabe na tela');
  await p.waitForTimeout(600); exigir(!pesados.length, 'o celular baixou a pista: ' + pesados[0]);
  await p.screenshot({ path: join(fotos, 'drift-no-lago-celular.png') }); await fim(); console.log('ok  drift-no-lago: aviso no celular');
}
async function mapa() {
  const { p, fim } = await abrir('#meta=5000'), pesados = []; p.on('request', r => { if (/\.(glb|bin|webp|avif)$/.test(r.url()) && !/mapa/.test(r.url())) pesados.push(r.url()); }); await p.locator('#jogar').waitFor({ timeout: 10000 });
  exigir((await p.textContent('#convite')).includes('mais de 5.000 pontos'), 'o desafio nao mostra a meta');
  exigir(await p.evaluate(() => [...document.querySelectorAll('#tela button, #tela a, #convite')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; })), 'a abertura nao cabe na tela');
  exigir(await p.evaluate(() => { const r = document.getElementById('aerial').getBoundingClientRect(); return document.querySelector('#aerial polyline').getAttribute('points').split(' ').map(t => t.split(',').map(Number)).every(([x, y]) => document.elementFromPoint(r.left + x / 4608 * r.width, r.top + y / 3072 * r.height)?.closest('#map')); }), 'a abertura cobre um pedaco da estrada');
  const antes = await p.getAttribute('#marker', 'style');
  const [x, y] = await p.evaluate(() => { const r = document.getElementById('aerial').getBoundingClientRect(), [px, py] = document.querySelector('#aerial polyline').getAttribute('points').split(' ')[600].split(',').map(Number); return [r.left + px / 4608 * r.width, r.top + py / 3072 * r.height]; });
  await p.mouse.click(x, y); exigir(await p.getAttribute('#marker', 'style') !== antes, 'clicar na estrada nao muda a largada');
  await p.waitForTimeout(1200); exigir(!pesados.length, 'baixou a pista antes do Jogar: ' + pesados[0]); await p.screenshot({ path: join(fotos, 'drift-no-lago-mapa.png') }); await fim();
  // Nenhuma marca do carro original no que vai ao ar.
  const marcas = /nissan|skyline|gt-r|\br34\b|brembo|bayside|nismo/i, pasta = join(raiz, 'jogos', 'drift-no-lago', 'teste'), modelo = readFileSync(join(raiz, 'jogos/drift-no-lago/assets/carro/carro.glb'));
  exigir(!marcas.test(modelo.subarray(20, 20 + modelo.readUInt32LE(12)).toString()), 'marca no modelo do carro');
  for (const f of readdirSync(pasta, { recursive: true }).filter(f => /\.(html|css|js)$/.test(f) || marcas.test(f))) exigir(!marcas.test(f) && !marcas.test(readFileSync(join(pasta, f), 'utf8')), 'marca em ' + f);
  console.log('ok  drift-no-lago: mapa, largada e nenhuma marca');
}
async function corrida() { // teclado e controle, uma volta inteira
  const { p, pronto, fim } = await abrir('#direto=1', () => {
    window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__pad = false;
    navigator.getGamepads = () => window.__pad ? [{ connected: true, buttons: window.__b, axes: [0, 0, 0, 0] }] : [];
  });
  const apertar = async (i, ms = 120) => { await p.evaluate(i => { __pad = true; __b[i] = { pressed: true, value: 1 }; }, i); await p.waitForTimeout(ms); await p.evaluate(i => { __b[i] = { pressed: false, value: 0 }; }, i); await p.waitForTimeout(120); };
  const espera = (f, msg) => p.waitForFunction(f, null, { timeout: 8000 }).catch(() => { throw new Error(msg); });
  // Esc ja vale enquanto a pista carrega, e a corrida espera o menu fechar.
  await p.locator('#loading').waitFor({ timeout: 8000 }); await p.keyboard.press('Escape'); exigir(await p.isVisible('#pausa') && await p.isHidden('#recomecar'), 'Esc nao abre o menu durante a carga');
  await pronto(); await p.waitForTimeout(500); exigir((await estado(p)).pausado, 'a corrida comecou com o menu aberto'); await p.keyboard.press('Escape');
  await espera(() => document.getElementById('status').textContent.includes('Acelere'), 'o relogio nao esperou a primeira acelerada');
  let e = await estado(p); exigir(!e.pausado && e.fase === 'corrida' && !e.ticks && (await p.textContent('#status')).includes('Acelere'), 'o relogio nao esperou a primeira acelerada');
  await p.keyboard.down('ArrowUp'); await espera(() => __lago.estado().v > 5, 'a seta para cima nao acelera'); const y0 = (await estado(p)).giro;
  await p.keyboard.down('ArrowRight'); await p.waitForTimeout(500); await p.keyboard.up('ArrowRight'); await p.keyboard.up('ArrowUp'); exigir((await estado(p)).giro > y0, 'a seta para a direita nao vira');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir); await p.keyboard.press('Escape'); await conferirVolume(p, exigir); exigir(/^[\d.]+ pontos nesta volta/.test(await p.textContent('#pausa-estado')) && await p.evaluate(() => ['#pausar', '#speedometer'].every(s => getComputedStyle(document.querySelector(s)).visibility === 'hidden')), 'o menu nao diz os pontos ou deixou o painel do carro'); await p.keyboard.press('Escape');
  await p.keyboard.press('p'); exigir((await estado(p)).pausado && await p.isVisible('#continuar'), 'P nao pausa'); const parado = (await estado(p)).ticks;
  await p.waitForTimeout(700); exigir((await estado(p)).ticks === parado, 'o carro andou na pausa'); await p.screenshot({ path: join(fotos, 'drift-no-lago-pausa.png') });
  await apertar(13); exigir(await p.evaluate(() => document.activeElement.id) === 'recomecar', 'o direcional nao anda na pausa');
  await apertar(0); e = await estado(p); exigir(!e.pausado && !e.ticks, 'A nao recomecou a volta');
  await p.evaluate(() => { __b[7] = { pressed: true, value: 1 }; }); await espera(() => __lago.estado().v > 5, 'o gatilho nao acelera'); await p.evaluate(() => { __b[7] = { pressed: false, value: 0 }; });
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await p.waitForTimeout(600); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa');
  await p.evaluate(() => { __pad = false; }); await p.locator('#sem-controle').waitFor({ timeout: 3000 }).catch(() => { throw new Error('desconectar o controle nao pausou'); }); exigir((await estado(p)).pausado, 'avisou sem pausar'); await p.screenshot({ path: join(fotos, 'drift-no-lago-controle-caiu.png') });
  await p.evaluate(() => { __pad = true; }); await p.waitForTimeout(600); exigir(await p.isHidden('#sem-controle'), 'o aviso ficou depois de ligar de novo'); await apertar(0); exigir(!(await estado(p)).pausado, 'nao continuou depois de ligar de novo');
  await p.keyboard.press('Shift'); await p.evaluate(() => { __pad = false; }); await p.waitForTimeout(200); exigir(!(await estado(p)).pausado, 'parou quem estava no teclado');
  // Uma derrapada vale pontos; depois, a volta gravada vai ate o fim.
  await p.evaluate(() => { __lago.ir(2105); __lago.correr(9, true); }); e = await estado(p); exigir(e.pontos > 50, 'a derrapada nao pontuou: ' + JSON.stringify(e)); const pontos = e.pontos;
  await p.waitForTimeout(400); await p.screenshot({ path: join(fotos, 'drift-no-lago-corrida.png') });
  await p.keyboard.press('p'); await p.click('#encerrar'); await p.click('#encerrar'); const convite = decodeURIComponent(await p.getAttribute('#desafiar', 'href'));
  e = await estado(p); exigir(e.fase === 'fim' && e.pontos >= pontos && convite.endsWith(`/jogar/drift-no-lago/#meta=${e.pontos}`), 'encerrar perdeu os pontos ou o convite: ' + convite);
  exigir(await p.evaluate(() => localStorage.getItem('drift-no-lago.recorde')) === String(e.pontos), 'o recorde nao ficou guardado');
  await p.click('#de-novo'); await p.evaluate(() => __lago.correr(400)); e = await estado(p); exigir(e.fase === 'fim' && e.progresso > 3500, 'a volta nao terminou: ' + JSON.stringify(e)); exigir(await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('jogarena.album')).cartas; return 'drift-no-lago-volta' in c && !('drift-no-lago-limpa' in c); }), 'a volta completa nao deu a conquista certa');
  await p.waitForTimeout(400); await p.screenshot({ path: join(fotos, 'drift-no-lago-fim.png') });
  // Replay: abre pelo resultado, para, pula, troca a camera e volta para o mesmo resultado, com teclado e controle.
  const rp = () => p.evaluate(() => __lago.replay()), pts = (await p.textContent('#titulo')).split(' ')[0], volta = e.ticks, onde = await rp();
  await p.click('#ver-replay'); await p.waitForTimeout(700); let r = await rp(); exigir((await estado(p)).fase === 'replay' && r.tocando && r.instante > .2 && await p.isHidden('#fim') && await p.isHidden('#pausar'), 'o replay nao abriu: ' + JSON.stringify(r));
  exigir(Math.abs(r.total - volta / 120) < .02 && await p.evaluate(() => getComputedStyle(document.body).cursor) !== 'none', 'replay incompleto, ou sem a setinha do mouse');
  await p.locator('#rp-tocar').blur(); await p.keyboard.press('Space'); r = await rp(); await p.waitForTimeout(300); exigir(!r.tocando && (await rp()).instante === r.instante, 'Espaco nao para o replay');
  await p.keyboard.press('ArrowRight'); exigir(Math.abs((await rp()).instante - r.instante - 5) < .01, 'a seta nao pula 5 segundos'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('c'); await p.keyboard.press('c'); await p.waitForTimeout(400); exigir((await rp()).cam === 2 && (await p.textContent('#rp-camera')).includes('da pista'), 'C nao troca a camera'); await p.screenshot({ path: join(fotos, 'drift-no-lago-replay.png') });
  await p.locator('#rp-tempo').fill(String(Math.floor(r.total))); await p.keyboard.press('ArrowRight'); r = await rp(); exigir(!r.tocando && r.instante === r.total && Math.hypot(r.x - onde.x, r.z - onde.z) < 1e-6 && await p.textContent('#points') === pts, `o replay terminou em outro lugar: ${JSON.stringify([r, onde, pts])}`);
  await p.keyboard.press('Escape'); exigir((await estado(p)).fase === 'fim' && (await p.textContent('#titulo')).startsWith(pts + ' ') && await p.isHidden('#replay'), 'Esc nao volta ao resultado');
  await p.click('#ver-replay'); await p.waitForTimeout(700); await apertar(15); exigir((await rp()).instante > 5, 'o direcional nao pula no replay'); await apertar(1); exigir((await estado(p)).fase === 'fim', 'B nao sai do replay');
  await p.click('#de-novo'); e = { ...await estado(p), ticks: volta }; exigir(e.fase === 'corrida' && !(await rp()).total, 'jogar de novo guardou o replay antigo');
  await fim(); console.log(`ok  drift-no-lago: volta inteira em ${(e.ticks / 120).toFixed(0)} s, teclado e controle`);
}
async function gravacao() { // o replay refaz a volta passo a passo, tambem depois de voltar para a pista e indo para tras
  const [{ Gravacao }, { drive, spawn }, { drivers, simulateLap }] = await Promise.all(['replay', 'driving', 'laps'].map(m => import(`../../jogos/drift-no-lago/src/${m}.ts`)));
  const comandos = []; simulateLap(drivers.experienced, 1, false, (_, i) => comandos.push({ ...i }));
  const g = new Gravacao(), verdade = []; let car = spawn(0), n = 0;
  for (const c of comandos.slice(0, 6003)) {
    if (n === 2501) { car = Object.assign(spawn(car.s), { recovered: true }); g.saltar(car); }
    const antes = { ...car }; verdade.push(antes); drive(car, c); g.gravar(antes, c, () => ({ pontos: n, combo: 1, metros: 0, andou: 0, ms: 0 })); n++;
  }
  verdade.push({ ...car }); const igual = (a, b) => Object.keys(b).every(k => Object.is(a[k], b[k]));
  for (let i = 0; i <= n; i++) exigir(igual(g.estado(i), verdade[i]), `o replay saiu do caminho no passo ${i}`);
  for (const i of [n, 2501, 2500, 4007, 13, 0, n - 1]) exigir(igual(g.estado(i), verdade[i]), `pular para o passo ${i} mostra outro lugar`);
  const fim = g.em(1e9); exigir(igual(fim.carro, verdade[n]) && fim.placar.pontos === n - n % 8 && Math.abs(g.segundos - n / 120) < 1e-9, 'o fim do replay nao bate com a corrida');
  const meio = g.em(100.5 / 120).carro; exigir(meio.x > Math.min(verdade[100].x, verdade[101].x) - 1e-9 && meio.x < Math.max(verdade[100].x, verdade[101].x) + 1e-9, 'entre dois passos o carro pula');
  console.log(`ok  drift-no-lago: replay igual a corrida em ${n} passos`);
}
async function erro() { // erro no meio da volta guarda os pontos e explica
  const c = await nav.newContext({ viewport: { width: 960, height: 540 } }), p = await c.newPage(); await p.goto(base + '#direto=1'); await p.waitForFunction(() => window.__lago && document.getElementById('loading').hidden, null, { timeout: 90000 });
  await p.evaluate(() => { __lago.ir(2105); __lago.correr(9, true); }); const a = (await estado(p)).pontos; exigir(a > 0, 'o piloto nao fez pontos'); await erroNoMeio(p, join(fotos, 'erro-drift-no-lago.png')); exigir(await p.evaluate(() => Number(localStorage.getItem('drift-no-lago.recorde'))) >= a - 1, 'o erro perdeu os pontos'); await c.close(); console.log('ok  drift-no-lago: erro no meio da volta avisa');
}
/** Sem placa de video, avisa antes de baixar a pista; quem quiser tenta assim mesmo, e a carga tem saida. */
async function fraco() {
  const { p, fim } = await abrir('#fraco=1&direto=1'), pesados = []; p.on('request', r => { if (/\.(glb|bin|avif)$/.test(r.url())) pesados.push(r.url()); });
  await p.getByText('Este computador pode não aguentar').waitFor({ timeout: 8000 }); await p.waitForTimeout(500); exigir(!pesados.length && (await p.textContent('#aviso-texto')).includes('60 MB'), 'o computador fraco baixou a pista, ou o aviso nao diz o peso');
  await p.click('#aviso-acao'); await p.locator('#loading .c-peso a').waitFor({ timeout: 15000 }); exigir(await p.getAttribute('#loading .c-peso a', 'href') === '/jogos/drift-no-lago/' && await p.evaluate(() => document.querySelector('#loading .c-peso a').getBoundingClientRect().height >= 44), 'a carga nao tem como cancelar');
  await fim(); console.log('ok  drift-no-lago: aviso de video fraco e cancelar a carga');
}
async function limite() {
  const { p, pronto, fim } = await abrir(`#direto=1&dia=${dia}`, d => { localStorage.setItem('jogarena.mudo', '1'); if (!localStorage.getItem('jogarena.limite')) { localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${d}:898:0`); } }, { viewport: { width: 960, height: 540 } });
  await pronto(); await p.keyboard.down('ArrowUp'); await p.locator('#esgotou').waitFor({ timeout: 15000 }).catch(() => { throw new Error('o limite nao parou a corrida'); }); await p.keyboard.up('ArrowUp');
  await p.keyboard.press('p'); exigir((await estado(p)).pausado && !(await p.isVisible('#continuar')), 'a tecla P fura o limite'); exigir(await p.getAttribute('#som', 'aria-pressed') === 'false', 'o som desligado nao ficou');
  await p.click('#mais-tempo'); await p.waitForTimeout(500); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou');
  await p.evaluate(() => { __lago.ir(2105); __lago.correr(9, true); }); await p.evaluate(d => localStorage.setItem('jogarena.tempo', `${d}:1300:5`), dia); await p.locator('#encerrar').waitFor({ timeout: 8000 });
  exigir(!(await p.isVisible('#mais-tempo')), 'pediu mais tempo duas vezes'); await p.click('#encerrar');
  exigir((await estado(p)).fase === 'fim' && !(await p.isVisible('#de-novo')) && (await p.textContent('#fim-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia');
  exigir((await p.textContent('#ganhou')).includes('desafio de hoje') && (await p.getAttribute('#desafiar', 'href') ?? '').includes(encodeURIComponent(`&dia=${dia}`)) && await p.evaluate(d => localStorage.getItem('drift-no-lago.desafio').startsWith(d + ':') && localStorage.getItem('jogarena.ultimo') === 'drift-no-lago', dia), 'o desafio do dia nao foi guardado'); await p.screenshot({ path: join(fotos, 'drift-no-lago-desafio.png') });
  await entrarNoRanking(p, 'drift-no-lago', (await estado(p)).pontos, envios, fotos); await fim(); console.log('ok  drift-no-lago: limite de tempo, desafio do dia e ranking');
}
try {
  await gravacao(); await Promise.all([celular(), mapa(), fraco()]);
  if (process.env.SEM_GPU) console.log('--  drift-no-lago: corrida em 3D nao testada aqui (sem placa de video)'); else await Promise.all([corrida(), limite(), erro()]);
} catch (e) { console.error('FALHOU: drift-no-lago: ' + e.message); process.exitCode = 1; } finally { await fechar(); }
