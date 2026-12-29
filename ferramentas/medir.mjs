// Mede a abertura e os quadros de um jogo, e diz se cabe nos alvos de docs/guias/otimizar.md. Usa a versao de teste, montada antes por construir-<id>.mjs --dev.
//   npm run medir <id>              mede no computador, no celular e em um celular simples (processador 4 vezes mais lento)
//   npm run medir <id> -- --anotar  o mesmo, e escreve os numeros na ficha, em "Desempenho medido", e em docs/desempenho.md
// Feche o que estiver pesado no computador: com ele ocupado, a medida nao vale.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const id = process.argv[2], anotar = process.argv.includes('--anotar');
if (!id || !/^[a-z0-9-]+$/.test(id)) { console.error('Use: npm run medir <id> [-- --anotar]'); process.exit(1); }
const { abrirTeste, raiz } = await import('./testar/jogo-de-teste.mjs'), { REGRAS } = await import('../jogos/cadastro.ts'), { ALVOS, escrever } = await import('./documento-de-desempenho.mjs');
// Defenda o Fogo e uma pagina so, aberta direto do arquivo.
const FOGO = id === 'defenda-o-fogo', pagina = join(raiz, 'jogos', id, FOGO ? 'dev.html' : 'teste/index.html');
if (!existsSync(pagina)) { console.error(`Falta a versao de teste: node ferramentas/montar/construir-${id}.mjs --dev`); process.exit(1); }

const CELULAR = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/143.0.0.0 Mobile' }, PC = { viewport: { width: 1366, height: 768 } };
const CASOS = [{ nome: 'Computador', tela: PC, lento: 1 }, { nome: 'Celular', tela: CELULAR, lento: 1 }, { nome: 'Celular simples', tela: CELULAR, lento: 4 }].map(c => ({ ...c, ...ALVOS[c.nome] }));
/** Programas de imagem que o jogo usou antes de a placa terminar: cada um para a tela enquanto ela termina. Muitos, mas rapidos, nao atrapalham. */
const SEM_PREPARO = 10, PARADO = 250;

/** Roda na pagina, antes do jogo: anota cada programa que foi usado sem estar pronto. */
function vigiar() {
  const G = WebGL2RenderingContext.prototype, vistos = new WeakSet(), m = window.__medida = { programas: 0, semPreparo: 0, espera: 0 }, PRONTO = 0x91B1, parametro = G.getProgramParameter, ligar = G.linkProgram;
  G.linkProgram = function (p) { m.programas++; return ligar.call(this, p); };
  const primeiroUso = (gl, p) => { if (vistos.has(p)) return 0; vistos.add(p); return gl.getExtension('KHR_parallel_shader_compile') && !parametro.call(gl, p, PRONTO) ? 1 : 0; };
  for (const nome of ['getProgramInfoLog', 'getProgramParameter', 'getUniformLocation']) {
    const original = G[nome];
    G[nome] = function (p, ...resto) {
      if (resto[0] === PRONTO) return original.call(this, p, ...resto);
      const parou = primeiroUso(this, p), antes = performance.now(), r = original.call(this, p, ...resto);
      if (parou) { m.semPreparo++; m.espera += performance.now() - antes; }
      return r;
    };
  }
}

const { nav, base, fechar } = await abrirTeste(id);
let fora = 0; const linhas = [], numero = n => n.toFixed(1).replace('.', ',');
try {
  // Jogo so de computador nao e medido no celular: la aparece so o aviso.
  for (const caso of CASOS.filter(c => c.tela === PC || (!REGRAS[id] || REGRAS[id].onde.celular))) {
    const c = await nav.newContext(caso.tela), p = await c.newPage(), d = await c.newCDPSession(p); await p.addInitScript(vigiar);
    await d.send('Emulation.setCPUThrottlingRate', { rate: caso.lento });
    const t0 = Date.now(); await p.goto(FOGO ? pathToFileURL(pagina).href + '#seed=4' : base + '#livre=1&direto=1');
    const abriu = await p.waitForFunction(() => document.getElementById('carga')?.hidden || document.getElementById('loading')?.hidden || window.__jogo || window.__cw, null, { timeout: 90000, polling: 50 }).then(() => (Date.now() - t0) / 1000, () => 0);
    if (!abriu) { console.log(`${caso.nome}: nao abriu em 90 s, ou o jogo nao funciona nele`); linhas.push(`| ${caso.nome} | não abre | | |`); await c.close(); continue; }
    await p.waitForTimeout(3000); // os primeiros quadros ainda assentam, e contam na espera
    const m = await p.evaluate(() => window.__medida);
    const q = await p.evaluate(() => new Promise(ok => { const l = []; let antes = performance.now(); const fim = antes + 4000, f = t => { l.push(t - antes); antes = t; if (t < fim) requestAnimationFrame(f); else ok(l.slice(1).sort((a, b) => a - b)); }; requestAnimationFrame(f); }));
    const quadros = Math.round(1000 * q.length / q.reduce((a, b) => a + b, 0)), pior = Math.round(q[Math.floor(q.length * .99)]), ruim = [abriu > caso.abre && `abrir em ate ${caso.abre} s`, quadros < caso.quadros && `${caso.quadros} quadros ou mais`, m.semPreparo > SEM_PREPARO && m.espera > PARADO && `ate ${SEM_PREPARO} programas sem preparo, ou ${PARADO} ms parado`].filter(Boolean);
    fora += ruim.length;
    console.log(`${caso.nome}: abre em ${abriu.toFixed(1)} s; ${quadros} quadros por segundo, e os piores levam ${pior} ms; ${m.programas} programas de imagem, ${m.semPreparo} sem preparo (${Math.round(m.espera)} ms parado)${ruim.length ? `\n   fora do alvo: ${ruim.join('; ')}` : ''}`);
    linhas.push(`| ${caso.nome} | ${numero(abriu)} s | ${quadros} | ${m.semPreparo} de ${m.programas}, ${numero(m.espera / 1000)} s parado |`);
    await c.close();
  }
} finally { await fechar(); }
if (anotar) {
  const ficha = join(raiz, 'docs/jogos', `${id}.md`), TITULO = '## Desempenho medido', texto = readFileSync(ficha, 'utf8'), fim = texto.includes('\r\n') ? '\r\n' : '\n';
  const tabela = [`| Medido em ${new Date().toLocaleDateString('sv')} | Abre em | Quadros por segundo | Programas sem preparo |`, '| --- | --- | --- | --- |', ...linhas];
  const l = texto.split(/\r?\n/); let i = l.indexOf(TITULO);
  if (i < 0) { i = l.findIndex(t => t === '## Como funciona por dentro' || t === '## Histórico'); if (i < 0) i = l.length; l.splice(i, 0, TITULO, '', '| |', ''); }
  // So a tabela e trocada: o que foi escrito em volta dela, como o motivo de estar fora do alvo, fica.
  let a = i + 1; while (a < l.length && !l[a].startsWith('|') && !l[a].startsWith('## ')) a++;
  let b = a; while (b < l.length && l[b].startsWith('|')) b++;
  l.splice(a, b - a, ...tabela, ...(a === b ? [''] : [])); writeFileSync(ficha, l.join(fim)); escrever(); console.log(`Anotado em docs/jogos/${id}.md e em docs/desempenho.md`);
}
console.log(fora ? '\nVeja docs/guias/otimizar.md. Se nao der para chegar no alvo sem mudar o jogo, escreva o motivo na ficha.' : `\nDentro dos alvos.${anotar ? '' : ' Para anotar na ficha, rode de novo com -- --anotar.'}`);
