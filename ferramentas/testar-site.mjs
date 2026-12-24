// Abre as paginas do site em tamanho de celular e de computador e falha se algo quebrar.
//   npm run testar:site     (precisa do Chrome)
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

let chromium;
try { ({ chromium } = await import('playwright-core')); }
catch { console.error('Falta o playwright-core. Rode: npm install'); process.exit(1); }

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const fotos = join(raiz, 'jogos', 'brasa', 'tools', 'shots');
mkdirSync(fotos, { recursive: true });
const porta = 5199, base = `http://localhost:${porta}`;
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const servidor = spawn(process.execPath, [join(raiz, 'ferramentas', 'servidor.mjs')], { env: { ...process.env, PORT: String(porta) }, stdio: ['ignore', 'pipe', 'inherit'] });
let nav;

async function pagina(caminho, nome, viewport) {
  const celular = viewport.width < 600;
  const p = await nav.newPage({ viewport, hasTouch: celular, isMobile: celular }), erros = [], links = new Set();
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) erros.push(m.text()); });
  if (nome === 'inicio') await p.addInitScript(() => localStorage.setItem('brasa.recorde', '7'));
  p.on('response', r => { if (r.status() >= 400 && !(nome === 'erro' && r.url().endsWith(caminho))) erros.push(`${r.status()} ${r.url()}`); });
  const resp = await p.goto(base + caminho), onde = `${caminho} em ${viewport.width}px`;
  exigir(resp.status() === (nome === 'erro' ? 404 : 200), `${onde}: resposta ${resp.status()}`);
  // Carrega as imagens que so abrem ao rolar a pagina.
  await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; await i.decode(); } });
  if (nome === 'inicio') {
    // So aparece se o React assumiu a pagina.
    await p.getByText('Seu recorde: onda 7').waitFor({ timeout: 5000 });
    exigir(await p.locator('.cartao a[href="/jogar/brasa/"]').count() === 1, `${onde}: o quadradinho do Brasa nao abre o jogo`);
  }
  const d = await p.evaluate(() => ({
    sobra: document.documentElement.scrollWidth - innerWidth,
    h1: document.querySelectorAll('h1').length,
    baixos: [...document.querySelectorAll('header a:not(.pular), footer a, .botao')].filter(a => a.getBoundingClientRect().height < 44).map(a => a.textContent),
    links: [...document.querySelectorAll('a:not(.pular)')].map(a => a.href),
  }));
  exigir(d.sobra <= 0, `${onde}: passa ${d.sobra}px da largura da tela`);
  exigir(d.h1 === 1, `${onde}: deveria ter um titulo principal`);
  exigir(!d.baixos.length, `${onde}: toque menor que 44px em ${d.baixos.join(', ')}`);
  exigir(!erros.length, `${onde}: ${erros.join(' | ')}`);
  for (const l of d.links) if (l.startsWith(base)) links.add(l);
  await p.screenshot({ path: join(fotos, `site-${nome}-${viewport.width}.png`), fullPage: true });
  await p.close();
  return links;
}

try {
  await Promise.race([
    new Promise(ok => servidor.stdout.once('data', ok)),
    new Promise((_, no) => servidor.once('exit', () => no(new Error(`o servidor nao abriu; a porta ${porta} esta em uso?`)))),
  ]);
  nav = await chromium.launch({ channel: 'chrome' });
  const paginas = [['/', 'inicio'], ['/jogos/brasa/', 'brasa'], ['/sobre/', 'sobre'], ['/endereco-errado', 'erro']], links = new Set();
  for (const viewport of [{ width: 360, height: 740 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1280, height: 720 }])
    for (const l of (await Promise.all(paginas.map(([c, n]) => pagina(c, n, viewport)))).flatMap(s => [...s])) links.add(l);
  for (const l of links) {
    const r = await fetch(l), corpo = await r.text(), ancora = new URL(l).hash.slice(1);
    exigir(r.ok, `link quebrado: ${l}`);
    exigir(!ancora || corpo.includes(`id="${ancora}"`), `ancora nao encontrada: ${l}`);
  }
  // O jogo publicado precisa abrir com a politica de seguranca ligada.
  const p = await nav.newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await p.goto(base + '/jogar/brasa/');
  await p.locator('#jogar').click({ timeout: 40000 });
  await p.locator('#tela').waitFor({ state: 'hidden' });
  exigir(!erros.length, `jogo publicado: ${erros.join(' | ')}`);
  // Teclado: o primeiro Tab mostra o atalho e ele leva ao conteudo.
  await p.goto(base + '/'); await p.keyboard.press('Tab');
  exigir(await p.locator('.pular').evaluate(a => a === document.activeElement && a.getBoundingClientRect().height >= 44), 'o atalho para o conteudo nao apareceu');
  await p.keyboard.press('Enter');
  exigir(await p.evaluate(() => document.activeElement?.id) === 'conteudo', 'o atalho nao levou ao conteudo');
  console.log(`ok  site: ${paginas.length} paginas e ${links.size} links`);
} catch (e) { console.error('FALHOU:', e.message); process.exitCode = 1; }
finally { await nav?.close(); servidor.kill(); }
