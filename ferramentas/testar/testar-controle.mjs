// O site pelo controle, sem mouse nem teclado, e o avatar que nao pode piscar ao abrir a pagina. Precisa do Chrome.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
const porta = 5213, base = `http://localhost:${porta}`, servidor = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(raiz, 'ferramentas', 'servidor.mjs')], { env: { ...process.env, PORT: String(porta) }, stdio: ['ignore', 'pipe', 'inherit'] });
let nav; const erros = [];
const abrir = async (viewport = { width: 1280, height: 800 }) => { const c = await nav.newContext({ viewport }), p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load')) erros.push(m.text()); }); return p; };

/** O avatar guardado aparece desde o primeiro desenho, antes de o programa do site chegar, e o padrao nunca aparece. */
async function avatar() {
  const p = await abrir(), figura = () => p.locator('.topo .meu-avatar image').getAttribute('href');
  await p.addInitScript(() => {
    window.__vistos = new Set();
    const olhar = () => { for (const e of document.querySelectorAll('.meu-avatar')) if (getComputedStyle(e).visibility === 'visible') window.__vistos.add(e.querySelector('image')?.getAttribute('href')); requestAnimationFrame(olhar); };
    requestAnimationFrame(olhar);
  });
  await p.goto(base + '/'); await p.waitForFunction(() => window.__vistos.size); exigir((await figura()).endsWith('caramelo.svg'), 'sem avatar guardado, deveria ser o Caramelo');
  await p.evaluate(() => { localStorage.setItem('jogarena.avatar', 'gato.mar.nada.papel'); localStorage.setItem('jogarena.nome', 'Boto Feliz 33'); });
  const semPadrao = async (caminho, onde) => { await p.goto(base + caminho); await p.waitForFunction(() => window.__vistos.size); await p.waitForTimeout(400); const v = await p.evaluate(() => [...window.__vistos]); exigir(v.length === 1 && v[0].endsWith('gato.svg'), `${onde}: apareceu ${v.join(' e ')}`); };
  await semPadrao('/', 'primeira visita depois da troca'); await semPadrao('/', 'atualizar'); await semPadrao('/progresso/', 'Meu progresso'); await semPadrao('/jogos/drift-na-serra/', 'pagina de jogo');
  exigir(await p.evaluate(() => !document.documentElement.hasAttribute('data-espera')), 'Meu progresso ficou escondido');
  // Com o programa do site atrasado, o avatar certo ja esta na tela.
  await p.route('**/assets/cliente-*.js', async r => { await new Promise(ok => setTimeout(ok, 1500)); await r.continue().catch(() => {}); });
  await p.goto(base + '/progresso/', { waitUntil: 'commit' }); await p.waitForFunction(() => window.__vistos.size, null, { timeout: 1400 }); exigir((await figura()).endsWith('gato.svg'), 'o avatar esperou o programa chegar');
  exigir(await p.locator('.quem-sou h1').evaluate(e => getComputedStyle(e).visibility) === 'hidden', 'o texto sem o nome apareceu antes');
  await p.locator('.quem-sou h1', { hasText: 'Boto Feliz 33' }).waitFor(); await p.unroute('**/assets/cliente-*.js');
  // Trocar o avatar muda no topo na hora e continua certo ao atualizar.
  await p.getByRole('button', { name: 'Mudar avatar e apelido' }).click(); await p.locator('.pecas button', { hasText: 'Galinha' }).click(); await p.waitForFunction(() => document.querySelector('.topo .meu-avatar image').getAttribute('href').endsWith('galinha.svg'));
  await p.reload(); await p.waitForTimeout(400); exigir((await p.evaluate(() => [...window.__vistos])).every(h => h.endsWith('galinha.svg')), 'o avatar antigo piscou');
  await p.context().close(); console.log('ok  avatar: certo desde o primeiro desenho');
}

async function controle(id, letra) {
  const p = await abrir();
  await p.addInitScript(id => {
    window.__b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__eixos = [0, 0, 0, 0]; window.__pad = sessionStorage.getItem('teste.pad') === '1';
    navigator.getGamepads = () => window.__pad ? [{ connected: true, index: 0, id, mapping: 'standard', buttons: window.__b, axes: window.__eixos }] : [];
  }, id);
  const quadros = () => p.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(ok)))));
  const apertar = async (i, vezes = 1) => { for (let n = 0; n < vezes; n++) { await p.evaluate(i => { window.__b[i] = { pressed: true, value: 1 }; }, i); await quadros().catch(() => {}); await p.evaluate(i => { window.__b[i] = { pressed: false, value: 0 }; }, i).catch(() => {}); await quadros().catch(() => {}); } };
  const foco = () => p.evaluate(() => { const e = document.activeElement; return e === document.body ? '' : e.getAttribute('aria-label') || e.textContent.trim(); });
  /** Anda ate o foco cair no que se procura; se nao chega, a tela nao da para alcancar. */
  const ate = async (seletor, passos) => { for (const i of passos) { if (await p.evaluate(s => document.activeElement.matches(s), seletor)) return; await apertar(i); } exigir(await p.evaluate(s => document.activeElement.matches(s), seletor), `nao chegou a ${seletor}; parou em "${await foco()}"`); };
  /** Como uma pessoa: olha onde esta o alvo e vai para aquele lado; se nao andar ou passar do alvo, tenta de lado. */
  const irPara = async (seletor, maximo = 40) => {
    let travou = 0, antesY = 0, volta = 0;
    for (let n = 0; n < maximo; n++) {
      const rumo = await p.evaluate(s => { const a = document.activeElement, e = document.querySelector(s), r = a.getBoundingClientRect(), q = e.getBoundingClientRect(); if (a === e) return -1; const x = q.left + q.width / 2 - r.left - r.width / 2, y = q.top + q.height / 2 - r.top - r.height / 2; return { x: x > 0 ? 15 : 14, y: y > 0 ? 13 : 12, linha: q.top < r.bottom && q.bottom > r.top }; }, seletor);
      if (rumo === -1) return;
      // Passou do alvo: volta um passo e, de la, vai para o lado.
      if (volta) { volta = 0; travou = rumo.linha ? 0 : 1; } else if (antesY && rumo.y !== antesY && !rumo.linha) { volta = 1; travou = 0; } antesY = rumo.y;
      const de = await foco(); await apertar((rumo.linha ? 1 : 0) ^ travou ? rumo.x : rumo.y); travou = await foco() === de ? travou ^ 1 : 0;
    }
    throw new Error(`nao chegou a ${seletor}; parou em "${await foco()}"`);
  };
  const pronto = () => p.locator('.barra-do-controle').waitFor();

  await p.goto(base + '/'); await p.locator('.palco').waitFor(); await p.waitForTimeout(200);
  exigir(!await p.locator('.barra-do-controle').count(), 'a barra apareceu sem controle');
  await p.evaluate(() => { sessionStorage.setItem('teste.pad', '1'); window.__pad = true; dispatchEvent(new Event('gamepadconnected')); });
  await pronto(); await p.locator('.aviso-do-controle', { hasText: `escolha com ${letra}` }).waitFor(); await p.waitForTimeout(100);
  if (letra !== 'A') { await p.screenshot({ path: join(fotos, 'controle-ps.png') }); await p.context().close(); return; }

  // Palco: comeca no botao de jogar, os botoes de cima e as miniaturas passam de jogo.
  await apertar(13); exigir((await foco()).startsWith('Jogar '), `comecou em "${await foco()}"`);
  const nome = () => p.locator('.palco h2').textContent(), um = await nome(); await apertar(5); await p.waitForTimeout(100); const dois = await nome(); exigir(um !== dois && (await foco()).includes(dois), `RB: de ${um} para ${dois}, foco em "${await foco()}"`); await apertar(4); await p.waitForTimeout(100); exigir(await nome() === um, 'LB nao voltou');
  await apertar(3); await p.waitForFunction(() => !!localStorage.getItem('jogarena.favoritos'));
  await irPara('.miniaturas-do-palco [aria-pressed=true]'); const antes = await nome(); await apertar(15, 2); await apertar(0); await p.waitForTimeout(400); exigir(await nome() !== antes && await foco() === await nome(), 'a miniatura nao trocou o palco ou perdeu o foco');
  await p.screenshot({ path: join(fotos, 'controle-inicio.png') });
  { const f = await p.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { cabe: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight - 40, seta: getComputedStyle(document.activeElement).outlineWidth }; }); exigir(f.cabe && f.seta === '4px', `o foco saiu da tela: ${JSON.stringify(f)}`); }
  // Desce a pagina inteira ate o rodape: nada prende o foco. Depois volta ao menu do alto.
  await ate('.rodape a', Array(70).fill(13)); await ate('.topo a', Array(110).fill(12));
  // Ajuda abre, prende o foco e fecha.
  await apertar(8); await p.getByRole('dialog', { name: 'Botões do controle' }).waitFor(); await p.waitForTimeout(80); exigir(await foco() === 'Entendi', 'a ajuda nao pegou o foco'); await p.screenshot({ path: join(fotos, 'controle-ajuda.png') }); await apertar(1); await p.getByRole('dialog').waitFor({ state: 'detached' });
  // Analogico direito rola.
  const y = await p.evaluate(() => scrollY); await p.evaluate(() => { window.__eixos[3] = 1; }); await p.waitForTimeout(300); await p.evaluate(() => { window.__eixos[3] = 0; }); exigir(await p.evaluate(() => scrollY) > y + 60, 'o analogico direito nao rolou');

  // Outra pagina pelo gatilho; a barra ja vem; lista de opcoes sem mouse.
  await Promise.all([p.waitForURL('**/tempo/'), apertar(6)]); await pronto(); await p.waitForTimeout(150);
  await irPara('.limites button:nth-of-type(3)'); await apertar(0); await p.waitForFunction(() => Number(localStorage.getItem('jogarena.limite')) > 0);
  // Escrever o apelido pelo teclado na tela.
  await Promise.all([p.waitForURL('**/progresso/'), apertar(6)]); await pronto(); await p.waitForTimeout(150);
  await irPara('.quem-sou .botao'); await apertar(0); await p.locator('#meu-nome').waitFor(); await p.waitForTimeout(100); await irPara('#meu-nome'); await apertar(0); await p.locator('.teclas').first().waitFor(); await p.waitForTimeout(80);
  const tecla = async t => { await p.locator('.teclas button').filter({ hasText: new RegExp(`^${t}$`, 'i') }).first().evaluate(e => e.focus()); await apertar(0); };
  await apertar(13); exigir(/^[QqWw]$/.test(await foco()), `o teclado nao anda: "${await foco()}"`); await p.screenshot({ path: join(fotos, 'controle-teclado.png') });
  for (const t of 'tatux') await tecla(t); await apertar(2); await apertar(3); await tecla('7'); await tecla('8'); exigir(await p.locator('#meu-nome').inputValue() === 'Tatu 78', `escreveu "${await p.locator('#meu-nome').inputValue()}"`);
  await apertar(9); await p.locator('.janela-do-controle').waitFor({ state: 'detached' }); await p.waitForTimeout(80); exigir(await p.evaluate(() => document.activeElement.id) === 'meu-nome', 'o foco nao voltou ao campo');
  await irPara('.apelido button');
  // Uma lista de opcoes sem mouse: as conquistas de outro jogo.
  await p.goto(base + '/cartas/'); await pronto(); await p.waitForTimeout(150); const grupo = await p.locator('#conquistas-de').inputValue(); await irPara('#conquistas-de'); await apertar(0); await p.locator('.janela-do-controle .opcoes').waitFor(); await p.waitForTimeout(80); await p.screenshot({ path: join(fotos, 'controle-lista.png') }); await apertar(13, 2); await apertar(0); await p.waitForFunction(g => document.querySelector('#conquistas-de').value !== g, grupo);
  // Voltar, pagina de jogo, trocar de jogo e jogar.
  await p.goto(base + '/jogos/drift-na-serra/'); await pronto(); await p.waitForTimeout(150); await Promise.all([p.waitForURL('**/jogos/drift-no-lago/'), apertar(5)]); await pronto(); await p.waitForTimeout(150);
  await Promise.all([p.waitForURL('**/jogos/drift-na-serra/'), apertar(4)]); await pronto(); await p.waitForTimeout(150); await Promise.all([p.waitForURL('**/jogar/drift-na-serra/**'), apertar(9)]);
  await p.goto(base + '/cartas/'); await pronto(); await p.waitForTimeout(150); await Promise.all([p.waitForURL(base + '/**'), apertar(1)]); await p.locator('.palco, main').first().waitFor();
  // Mexer o mouse volta ao site de sempre; o botao traz de volta; desconectar avisa.
  await p.goto(base + '/'); await pronto(); await p.waitForTimeout(150); await p.mouse.move(200, 200); await p.mouse.move(300, 300); await p.locator('.barra-do-controle').waitFor({ state: 'detached' }); await apertar(13); await pronto();
  await p.evaluate(() => { window.__pad = false; }); await p.getByText('O controle desconectou').waitFor(); await p.locator('.barra-do-controle').waitFor({ state: 'detached' });
  await p.context().close(); console.log('ok  controle: site inteiro sem mouse nem teclado');
}

try {
  await new Promise((ok, nao) => { servidor.stdout.once('data', ok); servidor.once('exit', () => nao(new Error(`a porta ${porta} esta ocupada?`))); });
  nav = await chromium.launch({ channel: 'chrome' });
  await avatar();
  await controle('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', '✕'); await controle('Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'A');
  exigir(!erros.length, `erros na pagina: ${erros.join(' | ')}`);
} catch (e) { console.error('FALHOU: controle:', e.stack ?? e); process.exitCode = 1; } finally { await nav?.close(); servidor.kill(); }
