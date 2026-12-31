// Joga partidas inteiras de Golfe das Capivaras, em computador e em celular, e confere campos, regras, barra da tacada, pontos, telas,
// teclado, controle, pausa, ranking e limite de tempo. As imagens ficam em ferramentas/fotos/.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { criarBarra, ERRO, MOSCA } from '../../jogos/golfe-das-capivaras/src/barra.ts';
import { PAISAGENS, PUTTER, roteiro } from '../../jogos/golfe-das-capivaras/src/partida.ts';
import { diaDeHoje, desafioDe, lerValor } from '../../jogos/comum/album.ts';
import { campo, jogar, novaPartida } from './campos-no-node.mjs';
import { erroNoMeio } from './erro-de-teste.mjs';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirMenu, conferirVolume } from './menu-de-pausa.mjs';
import { entrarNoRanking } from './ranking-de-teste.mjs';

const ID = 'golfe-das-capivaras';
const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const hoje = diaDeHoje();

function regras() {
  // Os 28 campos: a bola sai da area de saida, a bandeira fica no green, e o par combina com o comprimento.
  for (const p of PAISAGENS) for (let n = 0; n < 4; n++) {
    const c = campo(p, n), [x, z] = c.dados.tee; exigir(c.chao(x, z) === 'tee', `${p} ${n}: a bola nao sai da area de saida, e sim de ${c.chao(x, z)}`); exigir(c.par === (n < 2 ? 3 : 4) && c.comprimento > 100 && c.comprimento < 380, `${p} ${n}: par ou comprimento errado`);
    c.dados.bandeiras.forEach(([a, b], i) => exigir(c.chao(a, b) === 'green', `${p} ${n}: bandeira ${i} fora do green`)); exigir(c.plantas.length > 20, `${p} ${n}: campo sem plantas`);
  }
  // O jogador automatico vence qualquer dia da semana, e a mesma semente da sempre a mesma partida.
  for (let d = hoje; d < hoje + 7; d++) { const a = jogar(novaPartida(d, d)); exigir(a.pontos >= 380 && a.pontos <= 1500 && a.cartao.length === 3 && a.feitos.pares === 3, `dia ${d}: o piloto fez ${a.pontos}`); if (d === hoje) exigir(JSON.stringify(jogar(novaPartida(d, d)).cartao) === JSON.stringify(a.cartao), 'a mesma semente deu outra partida'); }
  exigir(new Set(Array.from({ length: 7 }, (_, i) => roteiro(hoje + i, hoje + i).paisagem)).size === 7, 'a semana repete paisagem');
  // Quem so toca de leve nao pontua, e o buraco acaba no limite de tacadas.
  { const p = novaPartida(hoje, hoje); while (!p.acabou) { p.taco = PUTTER - 1; p.bater(.02, 1); if (p.cartao.length > p.buraco) p.proximo(); } exigir(p.pontos === 0 && p.cartao.every(c => c.desistiu && c.tacadas <= c.par + 5), 'quem nao joga pontua: ' + JSON.stringify(p.cartao)); }
  // Cedo sai para a esquerda, tarde para a direita, e a forca anda em metros.
  { const lado = erro => { const p = novaPartida(1, 1), { mira, bola: { x, z } } = p; p.capivaras = []; p.atual.vento.fill(0); const [a] = p.bater(.8, erro); return { lado: (a.r.fim.x - x) * -Math.cos(mira) + (a.r.fim.z - z) * Math.sin(mira), longe: a.r.total }; }, c = lado(0); exigir(lado(-1).lado < c.lado - 4 && lado(1).lado > c.lado + 4, `o erro nao desvia: ${lado(-1).lado}, ${c.lado}, ${lado(1).lado}`); }
  // Agua e fora do campo custam uma tacada, e a bola volta para o campo.
  { let molhou = 0; for (const p of PAISAGENS) for (let n = 0; n < 4; n++) { const c = campo(p, n), l = c.dados.lagos.find(([x, z]) => c.dentro(x, z) && c.chao(x, z) === 'water'); if (!l) continue; for (let s = 1; s < 60; s++) { const r = roteiro(s, 0); if (r.paisagem !== p || r.buracos[0].n !== n) continue; const j = novaPartida(s); j.bola = { x: l[0], z: l[1] - l[3] - 25 }; if (!c.dentro(j.bola.x, j.bola.z)) break; j.mira = 0; j.taco = 6; const a = j.bater(.85, 0); if (a.some(q => q.tipo === 'agua')) { molhou++; exigir(j.tacadas === 2 && c.chao(j.bola.x, j.bola.z) !== 'water', `${p} ${n}: a bola ficou na agua`); } break; } } exigir(molhou, 'nenhuma bola caiu na agua'); }
  // A barra: trava, acerta na mosca, cancela sozinha e nao conta toque dobrado.
  { const b = criarBarra(); b.comecar(0, false); exigir(b.tocar(920) === null && Math.abs(b.forca - .8) < .001 && b.tocar(960) === null, 'a barra nao trava a forca'); const volta = Math.max(620, .8 * 950); let t = b.tocar(920 + volta + MOSCA); exigir(t.erro === 0 && Math.abs(t.parte - .8) < .001, 'na mosca nao vale zero'); b.comecar(0, false); b.tocar(1150); t = b.tocar(1150 + 950 - ERRO); exigir(t.erro === -1, 'cedo demais nao e -1'); b.comecar(0, false); exigir(b.passar(2310) === 'cancelou' && b.fase === 'parada', 'a barra nao cancela'); b.comecar(0, false); b.tocar(1150); exigir(b.passar(2150) === null && b.passar(2300).erro === 1, 'sem o terceiro toque a bola nao sai'); }
  console.log(`ok  ${ID}: regras da partida`);
}

const { nav, base, envios, fechar } = await abrirTeste(ID);
const estado = p => p.evaluate(() => __jogo.estado());
const passar = (p, seg) => p.evaluate(s => { for (let i = 0; i < s * 60; i++) __jogo.avancar(1 / 60); __jogo.desenhar(); }, seg);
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
    const v = [...document.querySelectorAll(s)].filter(e => e.checkVisibility()).map(e => ({ n: e.id || e.className || e.tagName, b: e.matches('button, a'), r: e.getBoundingClientRect() })).filter(e => e.r.width), l = [];
    for (const e of v) { if (e.r.left < -1 || e.r.right > innerWidth + 1 || e.r.top < -1 || e.r.bottom > innerHeight + 1) l.push(e.n + ' fora da tela'); if (e.b && Math.min(e.r.height, e.r.width) < 43.5) l.push(e.n + ' pequeno demais'); }
    for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) { const a = v[i].r, b = v[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) l.push(`${v[i].n} sobre ${v[j].n}`); }
    return l;
  }, seletor); exigir(!ruim.length, `${onde}: ${ruim.join(', ')}`);
}
const PAINEL = '.placar, #vento, #recado, #pausar, #ver, #aula, #mira-esq, #mira-dir, #escolha, #barra, #tacar', TELA = '#tela button, #tela a', PC = { width: 1280, height: 720 }, EM_PE = { width: 390, height: 844 };

/** A mesma semente em toda partida livre: o teste nao depende da sorte. */
const SEMENTE = () => { crypto.getRandomValues = l => l.fill(5); };
/** Passa o tempo ate a hora de mirar. */
const ateMirar = async p => { for (let i = 0; i < 90; i++) { const e = await estado(p); if (e.fase === 'fim' || (e.momento === 'mira' && e.barra === 'parada')) return e; await passar(p, .5); } throw new Error('a vez de mirar nao chegou'); };
/** Os toques de verdade, na hora certa: forca na marca e linha no zero. `apertar` pode ser tecla, botao ou controle. */
async function tacada(p, apertar, forca) {
  await apertar(); await passar(p, 1 / 60); let e = await estado(p); exigir(e.barra === 'forca', 'o primeiro toque nao comeca a barra: ' + JSON.stringify(e)); const alvo = forca ?? Math.min(.99, e.marca);
  await p.evaluate(a => { while (__jogo.estado().barra === 'forca' && __jogo.estado().lugar < a - .005) __jogo.avancar(1 / 120); }, alvo); await apertar(); e = await estado(p); if (e.barra !== 'linha') return e;
  await p.evaluate(() => { while (__jogo.estado().barra === 'linha' && __jogo.estado().lugar > .008) __jogo.avancar(1 / 120); }); await apertar(); return estado(p);
}

async function partida(nome, viewport, celular) {
  const { p, fim } = await abrir(viewport, celular, '', { antes: SEMENTE }), tocar = s => celular ? p.tap(s) : p.click(s), foto = n => p.screenshot({ path: join(fotos, `${ID}-${nome}-${n}.png`) }), ver = () => estado(p);
  await passar(p, 1.4); await conferirTela(p, nome + ' abertura', TELA); await foto('1-abertura');
  await tocar('#jogar'); await passar(p, 1.6); let e = await ver(); exigir(e.fase === 'jogo' && e.toque === celular && e.momento === 'passeio' && e.tacadas === 0, 'a partida comecou errada: ' + JSON.stringify(e)); await conferirTela(p, nome + ' passeio', PAINEL); await foto('2-passeio');
  await tocar('#cena'); await passar(p, .1); e = await ver(); exigir(e.momento === 'mira' && e.barra === 'parada', 'o toque nao pula o passeio: ' + JSON.stringify(e)); await conferirTela(p, nome + ' mira', PAINEL); await foto('3-mira');
  // Arrastar vira a mira para o lado do dedo, sem comecar a barra; de cima, a mira e a mesma.
  const { mira } = e, x = viewport.width / 2, y = viewport.height * .4; await p.mouse.move(x, y); if (celular) { const c = await p.context().newCDPSession(p); for (const [type, a] of [['touchStart', 0], ['touchMove', 30], ['touchMove', 60]]) await c.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x: x + a, y }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else { await p.mouse.down(); await p.mouse.move(x + 30, y); await p.mouse.move(x + 60, y); await p.mouse.up(); }
  await passar(p, .3); e = await ver(); exigir(e.mira < mira - .02 && e.barra === 'parada', `arrastar nao mira: ${mira} -> ${e.mira} ${e.barra}`); await tocar('#ver'); await passar(p, .1); exigir((await ver()).deCima, 'nao ve de cima'); await conferirTela(p, nome + ' de cima', PAINEL); await foto('4-de-cima'); await tocar('#ver');
  // Sem o segundo toque, a barra volta e nada se perde. Trocar de taco muda o alcance.
  await tocar('#tacar'); await passar(p, .5); exigir((await ver()).barra === 'forca', 'o botao nao comeca a barra'); await foto('5-barra'); await passar(p, 2.2); e = await ver(); exigir(e.barra === 'parada' && e.tacadas === 0, 'a barra nao cancela: ' + JSON.stringify(e)); const { taco } = e; await tocar('#taco-mais'); exigir((await ver()).taco === taco - 1, 'o taco nao trocou'); await tocar('#taco-menos'); exigir((await ver()).taco === taco, 'o taco nao voltou');
  await p.evaluate(m => { __jogo.partida().mira = m; }, mira); e = await tacada(p, () => tocar('#tacar')); exigir(e.momento === 'voo' && e.tacadas === 1 && e.erro === 0, 'a tacada certa nao saiu na mosca: ' + JSON.stringify(e)); await passar(p, 1.6); await conferirTela(p, nome + ' voo', PAINEL); await foto('6-voo'); exigir((await ver()).bola.y > 1, 'a bola nao voou');
  e = await ateMirar(p); exigir(e.distancia < 60, 'a primeira tacada, no alvo, ficou longe: ' + e.distancia); await passar(p, .3); await foto('7-segunda');
  await tocar('#pausar'); e = await ver(); await passar(p, 2); exigir(e.pausado && JSON.stringify({ ...await ver(), nivel: 0 }) === JSON.stringify({ ...e, nivel: 0 }), 'o jogo andou na pausa');
  await conferirTela(p, nome + ' pausa', '#pausa button, #pausa a'); await foto('8-pausa'); const { passeia } = await ver(); await tocar('#passeio'); exigir((await ver()).passeia !== passeia, 'a opcao do voo nao muda'); await tocar('#passeio');
  await tocar('#continuar'); await p.evaluate(() => { for (let i = 0; i < 40 && __jogo.estado().momento !== 'buraco'; i++) __jogo.robo(1); }); await passar(p, .1); e = await ver(); exigir(e.momento === 'buraco' && e.mostrados > 0, 'o primeiro buraco nao fechou: ' + JSON.stringify(e)); await conferirTela(p, nome + ' buraco', PAINEL); await foto('9-buraco');
  await p.evaluate(() => __jogo.robo(400, .3)); await passar(p, .1); e = await ver(); exigir(e.fase === 'fim' && e.pontos > 150 && e.feitos.buracos === 3, 'a partida nao terminou bem: ' + JSON.stringify(e));
  await conferirTela(p, nome + ' fim', TELA); await foto('10-fim'); exigir(await p.textContent('#titulo') === lerValor(ID, e.pontos) && decodeURIComponent(await p.getAttribute('#desafiar', 'href')).endsWith(`/jogar/${ID}/#meta=${e.pontos}`), 'resultado ou convite errado');
  exigir(await p.evaluate(id => localStorage.getItem(id + '.recorde'), ID) === String(e.pontos), 'o recorde nao ficou guardado');
  await tocar('#jogar'); await p.waitForFunction(() => __jogo.estado().fase === 'jogo', null, { timeout: 20000 }); await passar(p, .1); e = await ver(); exigir(e.pontos === 0 && !e.tacadas && e.buraco === 0, 'jogar de novo nao zerou'); await fim(); console.log(`ok  ${ID} ${nome}`);
}
async function telas() {
  await Promise.all([[320, 568], [844, 390], [568, 320]].map(async ([width, height]) => {
    const { p, fim } = await abrir({ width, height }, true, '&meta=240', { antes: SEMENTE }); exigir((await p.textContent('#texto')).includes(`mais de ${lerValor(ID, 240)}`), 'o desafio nao mostra a meta'); await conferirTela(p, `${width}x${height} abertura`, TELA);
    await p.tap('#jogar'); await passar(p, 5.2); await p.evaluate(() => { document.getElementById('pontos').textContent = '1080'; document.getElementById('taco').textContent = 'Cunha de areia'; }); await conferirTela(p, `${width}x${height}`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}.png`) });
    await p.evaluate(() => { for (let i = 0; i < 40 && __jogo.estado().momento !== 'buraco'; i++) __jogo.robo(1); }); await passar(p, .1); await conferirTela(p, `${width}x${height} buraco`, PAINEL); await p.screenshot({ path: join(fotos, `${ID}-tela-${width}-buraco.png`) }); await fim();
  }));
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
  const inicio = async (d, extra = '') => { const o = await abrir(EM_PE, true, `&dia=${d}${extra}`), texto = await o.p.textContent('#texto'); await o.p.tap('#jogar'); await passar(o.p, .5); return { ...o, texto, cena: JSON.stringify(await o.p.evaluate(() => { const p = __jogo.partida(); return [p.roteiro, p.capivaras.map(k => k.x.toFixed(3))]; })) }; };
  const [a, b, c] = await Promise.all([inicio(hoje), inicio(hoje, '&meta=3'), inicio(hoje - 1)]), { meta } = desafioDe(ID, hoje);
  exigir(a.cena === b.cena && a.cena !== c.cena, 'o desafio nao e igual para todos, ou nao muda com o dia'); exigir(a.texto.startsWith('Desafio do dia:') && a.texto.includes(lerValor(ID, meta)) && b.texto.includes('mais de'), 'a abertura nao explica o desafio: ' + a.texto);
  await Promise.all([a, c].map(async o => { await o.p.evaluate(() => __jogo.robo(400)); await passar(o.p, .1); }));
  const n = (await estado(a.p)).pontos; exigir(n >= meta && (await a.p.textContent('#ganhou')).startsWith('Você venceu o desafio de hoje!') && await a.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID) === `${hoje}:${n}`, 'a vitoria do dia nao foi guardada');
  await entrarNoRanking(a.p, ID, n, envios, fotos); exigir(envios.filter(e => e.rota === 'partidas').every(e => e.corpo.semente === hoje), 'desafio de outro dia falou com o ranking');
  exigir(!(await c.p.evaluate(id => localStorage.getItem(id + '.desafio'), ID)), 'o link de ontem valeu para hoje'); for (const o of [a, b, c]) await o.fim(); console.log(`ok  ${ID}: desafio do dia e ranking`);
}
async function limite() {
  const { p, fim } = await abrir(EM_PE, true, '', { antes: () => { if (localStorage.getItem('jogarena.limite')) return; localStorage.setItem('jogarena.limite', '15'); localStorage.setItem('jogarena.tempo', `${Math.floor((Date.now() - 3 * 3600000) / 86400000)}:896:0`); } });
  await p.tap('#jogar'); await passar(p, 6); exigir((await estado(p)).pausado && await p.isVisible('#esgotou') && await p.isHidden('#continuar'), 'o limite do dia nao parou a partida'); await p.keyboard.press('p'); exigir((await estado(p)).pausado, 'a tecla P fura o limite');
  await p.tap('#mais-tempo'); await passar(p, 1); exigir(!(await estado(p)).pausado, 'mais 5 minutos nao funcionou'); await p.evaluate(() => { const [d, , x] = localStorage.getItem('jogarena.tempo').split(':'); localStorage.setItem('jogarena.tempo', `${d}:1300:${x}`); });
  await passar(p, 1); await p.tap('#encerrar'); await passar(p, .1); exigir((await estado(p)).fase === 'fim' && await p.isHidden('#jogar') && (await p.textContent('#tela-tempo')).includes('Até amanhã'), 'encerrar nao fechou o dia'); await fim(); console.log(`ok  ${ID}: limite de tempo`);
}
async function menu() { // o mesmo menu dos outros jogos, e recomecar guarda os pontos
  const { p, fim } = await abrir(PC, false, '', { antes: SEMENTE }); await p.click('#jogar'); await p.evaluate(() => __jogo.robo(60)); const n = (await estado(p)).pontos; exigir(n > 0, 'o piloto nao pontuou');
  await conferirMenu(p, async () => (await estado(p)).pausado, exigir, true); await p.keyboard.press('p'); await conferirVolume(p, exigir);
  await p.click('#recomecar'); exigir((await estado(p)).pontos === 0 && await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) === n, 'recomecar perdeu os pontos'); await fim(); console.log(`ok  ${ID}: menu de pausa e som`);
}
async function erro() {
  const { p, fim } = await abrir({ width: 320, height: 568 }, false, '', { manual: false, antes: SEMENTE }); await p.click('#jogar'); const n = await p.evaluate(() => { __jogo.robo(60); return __jogo.estado().pontos; });
  await erroNoMeio(p, join(fotos, `${ID}-erro.png`)); exigir(await p.evaluate(id => Number(localStorage.getItem(id + '.recorde')), ID) >= n, 'o erro perdeu os pontos'); await fim().catch(e => { if (!e.message.includes('quebra de teste')) throw e; }); console.log(`ok  ${ID}: erro no meio avisa`);
}
async function teclado() {
  const { p, fim } = await abrir(PC, false, '', { antes: SEMENTE }), espaco = () => p.keyboard.press('Space'); await p.click('#jogar'); await passar(p, .5); await espaco(); await passar(p, .1); let e = await estado(p); exigir(e.momento === 'mira', 'Espaco nao pula o passeio');
  const { mira } = e; await p.keyboard.down('ArrowRight'); await passar(p, .4); await p.keyboard.up('ArrowRight'); const vez = (await estado(p)).mira; exigir(vez < mira - .02, 'a seta direita nao mira para a direita'); await passar(p, .3); exigir((await estado(p)).mira === vez, 'a mira ficou presa'); await p.evaluate(m => { __jogo.partida().mira = m; }, mira);
  const { taco } = e; await p.keyboard.press('ArrowUp'); exigir((await estado(p)).taco === taco - 1, 'seta para cima nao pega o taco mais longo'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('v'); exigir((await estado(p)).deCima && (await estado(p)).taco === taco, 'V nao mostra de cima'); await p.keyboard.press('v');
  e = await tacada(p, espaco); exigir(e.momento === 'voo' && e.erro === 0, 'Espaco tres vezes nao da a tacada: ' + JSON.stringify(e));
  // Enter vale o mesmo que Espaco.
  { const o = await abrir(PC, false, '', { antes: SEMENTE }); await o.p.click('#jogar'); await passar(o.p, .5); await o.p.keyboard.press('Enter'); await passar(o.p, .1); const f = await tacada(o.p, () => o.p.keyboard.press('Enter')); exigir(f.momento === 'voo' && f.erro === 0, 'Enter tres vezes nao da a tacada: ' + JSON.stringify(f)); await o.fim(); }
  // Segurar durante o voo adianta a bola.
  const andar = async () => { const a = await p.evaluate(() => __jogo.estado().bola.z); await passar(p, .3); return await p.evaluate(() => __jogo.estado().bola.z) - a; }; await passar(p, .5); const normal = await andar(); await p.keyboard.down('Space'); const rapido = await andar(); await p.keyboard.up('Space'); exigir(rapido > normal * 1.6, `segurar nao acelera: ${normal} e ${rapido}`);
  // Ate o fim do buraco, so com o teclado: o putt sai com dois toques.
  for (let i = 0; i < 12; i++) { e = await ateMirar(p); if (e.buraco) break; if (e.taco === PUTTER) { await p.evaluate(() => { const q = __jogo.piloto(); __jogo.alvoDoPutt = q.parte; }); e = await tacada(p, espaco, await p.evaluate(() => __jogo.alvoDoPutt)); exigir(e.momento === 'voo', 'o putt nao saiu com dois toques'); } else await tacada(p, espaco); }
  exigir(e.buraco === 1 && e.pontos >= 60, 'pelo teclado o buraco nao fechou: ' + JSON.stringify(e)); await fim(); console.log(`ok  ${ID}: teclado`);
}
async function controle() {
  const { p, fim } = await abrir(PC, false, '', { antes: () => { crypto.getRandomValues = l => l.fill(5); window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = true; navigator.getGamepads = () => [window.__pad && { connected: true, buttons: window.__b, axes: window.__eixos }]; } });
  const botao = (i, on) => p.evaluate(([i, on]) => { __b[i] = { pressed: on, value: Number(on) }; }, [i, on]), apertar = async i => { await botao(i, true); await p.evaluate(() => __jogo.avancar(1 / 120)); await botao(i, false); await p.evaluate(() => __jogo.avancar(1 / 120)); };
  // O A que confirma a tela continua apertado: nao pode pular o passeio.
  await passar(p, .7); await botao(0, true); await passar(p, .8); let e = await estado(p); exigir(e.fase === 'jogo' && e.momento === 'passeio', 'A nao comeca, ou ja pula o passeio'); await botao(0, false); await passar(p, .1); await apertar(0); e = await estado(p); exigir(e.momento === 'mira' && e.barra === 'parada', 'A nao pula o passeio');
  const { mira, taco } = e; await p.evaluate(() => { __eixos[0] = 1; }); await passar(p, .3); await p.evaluate(() => { __eixos[0] = 0; }); exigir((await estado(p)).mira < mira - .02, 'o analogico nao mira'); await p.evaluate(m => { __jogo.partida().mira = m; }, mira); await apertar(5); exigir((await estado(p)).taco === taco - 1, 'RB nao troca o taco'); await apertar(4); await apertar(3); exigir((await estado(p)).deCima, 'Y nao mostra de cima'); await apertar(3);
  e = await tacada(p, () => apertar(0)); exigir(e.momento === 'voo' && Math.abs(e.erro) < .2, 'A tres vezes nao da a tacada: ' + JSON.stringify(e));
  await apertar(9); exigir((await estado(p)).pausado, 'Start nao pausa'); await passar(p, .6); await apertar(1); exigir(!(await estado(p)).pausado, 'B nao volta da pausa'); await passar(p, .1);
  await p.evaluate(() => { __pad = false; }); await passar(p, .1); exigir((await estado(p)).pausado && await p.isVisible('#sem-controle'), 'desconectar o controle nao pausou'); await fim(); console.log(`ok  ${ID}: controle`);
}
try {
  regras();
  const provas = [() => partida('pc', PC, false), () => partida('celular', EM_PE, true), telas, tutorial, dia, limite, menu, erro, teclado, controle];
  if (process.env.SEM_GPU) for (const f of provas) await f();
  // Junto, e contando todas as falhas de uma vez.
  else { const ruins = (await Promise.allSettled(provas.map(f => f()))).filter(r => r.status === 'rejected').map(r => r.reason.message); exigir(!ruins.length, ruins.join('\n  ')); }
} catch (e) { console.error(`FALHOU: ${ID}: ${e.message}`); process.exitCode = 1; } finally { await fechar(); }
