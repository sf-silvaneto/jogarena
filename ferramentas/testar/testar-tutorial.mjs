// Primeira vez em cada jogo: o tutorial curto abre antes da partida, com a meta e a saida, cabe na tela e nao volta sozinho. O completo reabre pelos botoes.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { abrirTeste, raiz } from './jogo-de-teste.mjs';
import { conferirAbertura } from './menu-de-pausa.mjs';
import { TUTORIAIS } from './partes.mjs';
import { escolherProvas } from './provas.mjs';
import { BICHOS, dataDe, desafioDe, diaDeHoje, lerValor } from '../../jogos/comum/album.ts';

const fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const p1 = await abrirTeste(), p2 = await abrirTeste('drift-no-lago'), p3 = await abrirTeste('resgate-no-temporal'), p4 = await abrirTeste('desenhe-e-corra'), p5 = await abrirTeste('samurai-saltador'), p6 = await abrirTeste('voo-na-costa'), p7 = await abrirTeste('axolote-na-tinta'), p8 = await abrirTeste('bike-na-ladeira'), p9 = await abrirTeste('rasante-na-montanha'), p10 = await abrirTeste('manobras-na-neve'), p11 = await abrirTeste('kart-dos-bichos'), p12 = await abrirTeste('rali-na-chuva'), p13 = await abrirTeste('robos-no-subsolo'), p14 = await abrirTeste('do-lago-ao-farol'), p15 = await abrirTeste('saltos-no-canion'), p16 = await abrirTeste('duelo-de-dragoes'), p17 = await abrirTeste('vida-na-ilha'), p18 = await abrirTeste('pesca-em-alto-mar'), p19 = await abrirTeste('moto-a-mil'), p20 = await abrirTeste('monstro-guloso'), p21 = await abrirTeste('sinuca-do-caramelo'), p22 = await abrirTeste('basquete-no-terraco'), p23 = await abrirTeste('golfe-das-capivaras'), p24 = await abrirTeste('trinca-do-toto'), p25 = await abrirTeste('pula-pula-nas-nuvens'), p26 = await abrirTeste('skate-no-expediente'), p27 = await abrirTeste('pedra-no-rio'), p28 = await abrirTeste('pingue-pongue-relampago'), p29 = await abrirTeste('sapo-estagiario'), p30 = await abrirTeste('cata-certo'), p31 = await abrirTeste('xadrez-de-caderno'), p32 = await abrirTeste('rei-cansado');
const JOGOS = {
  'defenda-o-fogo': { url: pathToFileURL(join(raiz, 'jogos/defenda-o-fogo/dev.html')).href + '#manual=1&noscale=1&direto=1', pronto: () => window.__cw, jogando: () => !__cw.G.demo, andar: () => { for (let i = 0; i < 20; i++) __cw.avancar(1 / 30, 1 / 30); } },
  'resgate-no-temporal': { url: p3.base + '#manual=1&direto=1', pronto: () => window.__mar, jogando: () => __mar.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __mar.avancar(1 / 30); } },
  // A partida livre comeca no papel; a pausa e com o carro na pista, e quem a confere e testar-desenhe-e-corra.mjs.
  'desenhe-e-corra': { url: p4.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase !== 'abertura', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'manobras-na-neve': { url: p10.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'kart-dos-bichos': { url: p11.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'rali-na-chuva': { url: p12.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'robos-no-subsolo': { url: p13.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'do-lago-ao-farol': { url: p14.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'saltos-no-canion': { url: p15.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'duelo-de-dragoes': { url: p16.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'vida-na-ilha': { url: p17.base + '#manual=1&direto=1&gincana=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'pesca-em-alto-mar': { url: p18.base + '#manual=1&sem-cena=1&pescaria=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'moto-a-mil': { url: p19.base + '#manual=1&sem-cena=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'monstro-guloso': { url: p20.base + '#manual=1&sem-cena=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'sinuca-do-caramelo': { url: p21.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'basquete-no-terraco': { url: p22.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'golfe-das-capivaras': { url: p23.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'trinca-do-toto': { url: p24.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().etapa === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'pula-pula-nas-nuvens': { url: p25.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'skate-no-expediente': { url: p26.base + '#manual=1&sem-cena=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'pedra-no-rio': { url: p27.base + '#manual=1&direto=1', pronto: () => window.__jogo && document.getElementById('carga').hidden, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'pingue-pongue-relampago': { url: p28.base + '#manual=1&direto=1', pronto: () => window.__jogo && document.getElementById('carga').hidden, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'sapo-estagiario': { url: p29.base + '#manual=1&sem-cena=1&direto=1', pronto: () => window.__jogo && document.getElementById('carga').hidden, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'cata-certo': { url: p30.base + '#manual=1&direto=1', pronto: () => window.__jogo && document.getElementById('carga').hidden, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'xadrez-de-caderno': { url: p31.base + '#manual=1&direto=1', pronto: () => window.__jogo && document.getElementById('carga').hidden, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'rei-cansado': { url: p32.base + '#manual=1&direto=1', pronto: () => window.__jogo && document.getElementById('carga').hidden, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'rasante-na-montanha': { url: p9.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'bike-na-ladeira': { url: p8.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'axolote-na-tinta': { url: p7.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'voo-na-costa': { url: p6.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'samurai-saltador': { url: p5.base + '#manual=1&direto=1', pronto: () => window.__jogo, jogando: () => __jogo.estado().fase === 'jogo', andar: () => { for (let i = 0; i < 20; i++) __jogo.avancar(1 / 30); } },
  'drift-na-serra': { url: p1.base + '#manual=1&direto=1', pronto: () => window.__serra, jogando: () => ['largada', 'corrida'].includes(__serra.estado().fase), andar: () => { for (let i = 0; i < 20; i++) __serra.avancar(1 / 30); } },
};
/** Estes nao abrem no celular, entao so passam pelos tamanhos de computador. */
const SO_COMPUTADOR = ['pesca-em-alto-mar'];
async function caber(p, onde, curto) {
  const r = await p.evaluate(() => {
    const t = document.getElementById('tutorial'), b = document.getElementById('tt-ok').getBoundingClientRect(), fora = [...t.querySelectorAll('h2,p,li,dt,dd,button,a')].filter(e => { const q = e.getBoundingClientRect(); return q.left < 0 || q.right > innerWidth || e.scrollWidth > e.clientWidth + 1; }).map(e => e.textContent);
    return { fora, botao: b.top >= 0 && b.bottom <= innerHeight + 1 && b.height >= 44, itens: [...t.querySelectorAll('li')].filter(e => e.checkVisibility()).length, inteiro: [t, t.firstElementChild, t.querySelector('.p-topo')].every(e => e.scrollHeight <= e.clientHeight + 1), sair: (() => { const e = document.getElementById('tt-sair'), q = e.getBoundingClientRect(); return e.checkVisibility() && q.height >= 44 && q.bottom <= innerHeight + 1 && document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2) === e && e.getAttribute('href') === '/'; })(), atras: ['tela', 'pausa'].some(i => { const e = document.getElementById(i); return e && e.checkVisibility({ visibilityProperty: true }); }), comandos: t.querySelectorAll('dt').length, frente: t.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)) };
  });
  exigir(!r.fora.length && r.botao && r.frente && !r.atras && r.sair === !!curto && r.itens === (curto ? 0 : 4) && (!curto || r.inteiro) && r.comandos >= 2, `${onde}: ${JSON.stringify(r)}`);
}
async function abertura(jogo, nav, url) {
  const p = await (await nav.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); await p.goto(url); await conferirAbertura(p, exigir, jogo); await p.context().close();
}
/** Enquanto a tela de carregamento esta aberta, nenhum botao da partida pode aparecer por cima dela. */
const vigiarCarga = () => {
  window.__soltos = []; const ver = () => {
    const c = document.querySelector('.carga');
    if (c?.checkVisibility()) for (const e of document.querySelectorAll('button, [id^=toque] b, [class*=stick]')) if (!e.closest('.carga, #tela, #tutorial, #pausa, #fim, #criar') && e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) { const n = e.id || e.className; if (!window.__soltos.includes(n)) window.__soltos.push(n); }
    requestAnimationFrame(ver);
  }; ver();
};
async function primeira(jogo, viewport, celular) {
  const onde = `${jogo} ${viewport.width}x${viewport.height}`, { url, pronto, jogando, andar } = JOGOS[jogo], ctx = await p1.nav.newContext({ viewport, hasTouch: celular, isMobile: celular, primeiraVez: true }), p = await ctx.newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message)); const tocar = s => celular ? p.tap(s) : p.click(s), carregar = async () => { await p.goto('about:blank'); await p.goto(url); await p.waitForFunction(pronto, null, { timeout: 90000 }); await p.evaluate(andar); };
  await ctx.addInitScript(vigiarCarga); await carregar(); const soltos = await p.evaluate(() => window.__soltos); exigir(!soltos.length, `${onde}: aparece por cima do carregamento: ${soltos.join(', ')}`);
  exigir(await p.isVisible('#tutorial') && !(await p.evaluate(jogando)), `${onde}: a partida comecou sem o tutorial`);
  exigir((await p.textContent('#tt-comandos')).includes(celular ? { 'defenda-o-fogo': 'Move o mapa', 'drift-na-serra': 'acelera sozinho', 'resgate-no-temporal': 'anda sozinho', 'desenhe-e-corra': 'Acelerar', 'samurai-saltador': 'Pulo alto', 'voo-na-costa': 'Rápido e Devagar', 'axolote-na-tinta': 'Botão Tinta', 'bike-na-ladeira': 'Botão Manobra', 'rasante-na-montanha': 'Botão Giro', 'manobras-na-neve': 'Botão Pular', 'kart-dos-bichos': 'acelera sozinho', 'rali-na-chuva': 'Freia antes da curva', 'robos-no-subsolo': 'Rola e escapa dos tiros', 'do-lago-ao-farol': 'Acelera; o do lado freia', 'saltos-no-canion': 'Barra', 'duelo-de-dragoes': 'Aponta o dragão', 'vida-na-ilha': 'Usa a ferramenta, pega e conversa', 'moto-a-mil': 'Acelera; o do lado freia', 'monstro-guloso': 'Toque no chão', 'sinuca-do-caramelo': 'Barra do taco, ao lado', 'basquete-no-terraco': 'Deslizar', 'golfe-das-capivaras': 'Botão Tacada', 'trinca-do-toto': 'Arrastar uma peça', 'pula-pula-nas-nuvens': 'Botão PULO', 'skate-no-expediente': 'Dedo direito', 'pedra-no-rio': 'Botão Lançar', 'pingue-pongue-relampago': 'Arrastar o dedo', 'sapo-estagiario': 'Segurar na pedra', 'cata-certo': 'Tocar na caçamba', 'xadrez-de-caderno': 'Tocar na peça', 'rei-cansado': 'Tocar na peça' }[jogo] : jogo === 'desenhe-e-corra' ? '↑ ou W' : jogo === 'pesca-em-alto-mar' ? 'Clique' : jogo === 'moto-a-mil' ? 'W S' : jogo === 'cata-certo' || jogo === 'xadrez-de-caderno' || jogo === 'rei-cansado' ? 'Mouse' : 'Espaço'), `${onde}: comandos de outro aparelho`);
  await caber(p, onde, true); exigir(await p.textContent('#tt-titulo') === 'Como jogar' && await p.isHidden('#tt-meta'), `${onde}: partida livre com meta`); await p.screenshot({ path: join(fotos, `tutorial-${jogo}-${viewport.width}.png`) });
  await p.locator('#tutorial').press('p'); exigir(await p.isVisible('#tutorial'), `${onde}: uma tecla fechou o tutorial`);
  const foco = () => p.evaluate(() => document.activeElement.id); await p.focus('#tt-ok'); await p.keyboard.press('ArrowDown'); exigir(await foco() === 'tt-sair', `${onde}: a seta nao anda no tutorial: ${await foco()}`); await p.keyboard.press('ArrowUp'); exigir(await foco() === 'tt-ok', `${onde}: a seta nao volta no tutorial`);
  await tocar('#tt-ok'); await p.waitForFunction(jogando, null, { timeout: 8000 }); exigir(await p.isHidden('#tutorial'), `${onde}: o tutorial nao fechou`);
  if (jogo !== 'desenhe-e-corra') {
  await p.evaluate(andar); await p.evaluate(j => { if (j === 'defenda-o-fogo') __cw.G.paused = true; }, jogo); if (jogo !== 'defenda-o-fogo') await p.keyboard.press('p'); await p.evaluate(andar);
  await tocar('#como-pausa'); await p.locator('#tutorial').waitFor(); await caber(p, onde + ' completo'); await p.screenshot({ path: join(fotos, `tutorial-${jogo}-${viewport.width}-completo.png`) }); await p.keyboard.press('Escape'); exigir(await p.isHidden('#tutorial') && await p.isVisible('#pausa'), `${onde}: fechar o tutorial saiu da pausa`);
  }
  await carregar(); exigir(await p.isHidden('#tutorial') && await p.evaluate(jogando), `${onde}: o tutorial voltou na segunda vez`);
  exigir(!erros.length, `${onde}: ${erros.join(' | ')}`); await ctx.close();
}
/** Quem chega pelo desafio ou pelo convite de um amigo ve a meta antes de comecar. */
async function comMeta(jogo) {
  const dia = diaDeHoje(), alvo = lerValor(jogo, desafioDe(jogo, dia).meta), { url, pronto } = JOGOS[jogo], bicho = BICHOS[dataDe(dia).diaDoMes - 1].nome, chave = jogo === 'defenda-o-fogo' ? 'semente' : 'dia';
  const p = await (await p1.nav.newContext({ ...(SO_COMPUTADOR.includes(jogo) ? { viewport: { width: 1024, height: 600 } } : { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }), primeiraVez: true })).newPage();
  for (const [fim, titulo, texto] of [[`&${chave}=${dia}`, alvo, 'vale uma carta surpresa.'], [`&${chave}=${dia}&meta=9`, lerValor(jogo, 9), 'Você foi desafiado!']]) {
    await p.goto('about:blank'); await p.goto(url + fim); await p.waitForFunction(pronto, null, { timeout: 90000 }); await p.locator('#tutorial').waitFor();
    const t = await p.textContent('#tt-titulo'), m = await p.textContent('#tt-meta'); exigir(t.includes(titulo) && m.includes(texto) && !m.includes(bicho), `${jogo}: meta errada no tutorial, ou o bicho apareceu antes de ganhar: ${t} / ${m}`); exigir(await p.locator('#tt-meta .rotulo').count() === 1 && await p.locator('#tt-meta .carta').count() === 0, `${jogo}: meta do tutorial em uma cor so, ou com o nome do bicho`); await caber(p, `${jogo} com meta`, true);
    await p.screenshot({ path: join(fotos, `tutorial-${jogo}-${fim.includes('meta') ? 'amigo' : 'desafio'}.png`) });
  }
  await p.context().close();
}
async function lago() {
  const p = await (await p2.nav.newContext({ viewport: { width: 1280, height: 720 }, primeiraVez: true })).newPage(); await p.goto(p2.base);
  await p.click('#como-jogar'); await p.locator('#tutorial').waitFor(); await caber(p, 'drift-no-lago'); await p.screenshot({ path: join(fotos, 'tutorial-drift-no-lago-1280.png') });
  await p.keyboard.press('Enter'); exigir(await p.isHidden('#tutorial') && await p.isVisible('#jogar') && await p.isHidden('#loading'), 'drift-no-lago: voltar do tutorial comecou o jogo');
  if (process.env.SEM_GPU) return;
  await p.evaluate(() => localStorage.clear()); await p.goto('about:blank'); await p.goto(p2.base + '#direto=1'); await p.locator('#tutorial').waitFor(); exigir(await p.isVisible('#loading'), 'drift-no-lago: a pista nao abre durante o tutorial'); await caber(p, 'drift-no-lago direto', true);
  await p.waitForFunction(() => window.__lago && document.getElementById('loading').hidden, null, { timeout: 90000 }); await p.locator('#tutorial').press('ArrowUp', { delay: 400 });
  exigir(await p.isVisible('#tutorial') && !(await p.evaluate(() => __lago.estado().ticks)), 'drift-no-lago: a corrida comecou atras do tutorial');
  await p.click('#tt-ok'); await p.keyboard.down('ArrowUp'); await p.waitForFunction(() => __lago.estado().v > 3, null, { timeout: 8000 }); await p.keyboard.up('ArrowUp');
}
/** O programa do jogo nao chega: aparece o aviso com as duas saidas, e tentar de novo abre o jogo. */
const SERVIDORES = { 'drift-na-serra': p1, 'drift-no-lago': p2, 'resgate-no-temporal': p3, 'desenhe-e-corra': p4, 'samurai-saltador': p5, 'voo-na-costa': p6, 'axolote-na-tinta': p7, 'bike-na-ladeira': p8, 'rasante-na-montanha': p9, 'manobras-na-neve': p10, 'kart-dos-bichos': p11, 'rali-na-chuva': p12, 'robos-no-subsolo': p13, 'do-lago-ao-farol': p14, 'saltos-no-canion': p15, 'duelo-de-dragoes': p16, 'vida-na-ilha': p17, 'pesca-em-alto-mar': p18, 'moto-a-mil': p19, 'monstro-guloso': p20, 'sinuca-do-caramelo': p21, 'basquete-no-terraco': p22, 'golfe-das-capivaras': p23, 'trinca-do-toto': p24, 'pula-pula-nas-nuvens': p25, 'skate-no-expediente': p26, 'pedra-no-rio': p27, 'pingue-pongue-relampago': p28, 'sapo-estagiario': p29, 'cata-certo': p30, 'xadrez-de-caderno': p31, 'rei-cansado': p32 };
async function semArquivo(jogo) {
  const s = SERVIDORES[jogo]; if (!s) return; // o Defenda o Fogo e um arquivo so
  const p = await (await s.nav.newContext({ viewport: { width: 320, height: 568 } })).newPage(); await p.route('**/assets/*.js', r => r.abort()); await p.goto(s.base + '#manual=1');
  await p.getByText('O jogo não abriu').waitFor({ timeout: 8000 }).catch(() => { throw new Error(jogo + ': sem o arquivo do jogo, nada avisa'); });
  exigir(await p.evaluate(() => [...document.querySelectorAll('#sem-abrir button, #sem-abrir a')].every(e => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })), jogo + ': o aviso nao cabe');
  if (jogo === 'drift-na-serra') await p.screenshot({ path: join(fotos, 'sem-abrir.png') });
  await p.unroute('**/assets/*.js'); await p.click('#sem-abrir button'); await p.waitForFunction(() => document.documentElement.hasAttribute('data-abriu'), null, { timeout: 30000 }); exigir(await p.locator('#sem-abrir').count() === 0, jogo + ': o aviso ficou depois de abrir'); await p.context().close();
}
try {
  const provas = TUTORIAIS.map(j => async () => {
    if (j === 'drift-no-lago') { await lago(); await abertura(j, p2.nav, p2.base); }
    else { for (const [l, a, c] of SO_COMPUTADOR.includes(j) ? [[1024, 600, false], [1280, 720, false]] : [[320, 568, true], [390, 844, true], [844, 390, true], [1280, 720, false]]) await primeira(j, { width: l, height: a }, c); await comMeta(j); await abertura(j, p1.nav, JOGOS[j].url.replace('&direto=1', '')); }
    await semArquivo(j); console.log(`ok  tutorial: ${j}`);
  });
  const escolhidas = escolherProvas(provas, process.argv[2]);
  if (process.env.SEM_GPU) for (const f of escolhidas) await f(); else await Promise.all(escolhidas.map(f => f()));
} catch (e) { console.error('FALHOU: tutorial: ' + e.message); process.exitCode = 1; } finally { await Promise.all([p1.fechar(), p2.fechar(), p3.fechar(), p4.fechar(), p5.fechar(), p6.fechar(), p7.fechar(), p8.fechar(), p9.fechar(), p10.fechar(), p11.fechar(), p12.fechar(), p13.fechar(), p14.fechar(), p15.fechar(), p16.fechar(), p17.fechar(), p18.fechar(), p19.fechar(), p20.fechar(), p21.fechar(), p22.fechar(), p23.fechar(), p24.fechar(), p25.fechar(), p26.fechar(), p27.fechar(), p28.fechar(), p29.fechar(), p30.fechar(), p31.fechar(), p32.fechar()]); }
