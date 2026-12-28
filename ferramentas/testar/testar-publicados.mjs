// Abre a versao publicada de cada jogo com as regras de seguranca do site: o desafio de hoje aparece, sem erro e sem atalho de teste.
//   node ferramentas/testar/testar-publicados.mjs [0,1,2 ou 8+]     (precisa do Chrome e de npm run construir)
// Cada jogo abre em uma aba so dele: sem placa de video, o anterior ainda aberto deixava o seguinte lento demais. Jogo novo entra sozinho.
// Defenda o Fogo, Drift na Serra, Resgate no Temporal e Drift no Lago abrem em testar-site.mjs, que tambem confere a contagem de partidas.
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { IDS } from '../../jogos/cadastro.ts';
import { diaDeHoje } from '../../jogos/comum/album.ts';
import { escolherProvas } from './provas.mjs';
import { NO_SITE } from './partes.mjs';
import { comTutorialVisto } from './tutorial-visto.mjs';

/** Sem placa de video, estes nao abrem: precisam explicar isso, em vez de ficar carregando. */
const PRECISA_DE_PLACA = ['pesca-em-alto-mar'];
/** Estes abrem sem placa de video, mas demoram mais que o normal para carregar. */
const ESPERA_SEM_PLACA = ['moto-a-mil', 'monstro-guloso'];
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), semPlaca = !!process.env.SEM_GPU, porta = 5230 + Number(process.argv[2]?.[0] ?? 0), base = `http://localhost:${porta}`;
const servidor = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(raiz, 'ferramentas', 'servidor.mjs')], { env: { ...process.env, PORT: String(porta) }, stdio: ['ignore', 'pipe', 'inherit'] });
let nav, jogo = '';
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
try {
  await new Promise(ok => servidor.stdout.once('data', ok));
  nav = comTutorialVisto(await chromium.launch({ channel: 'chrome', args: semPlaca ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [] }));
  const lista = escolherProvas(IDS.filter(id => !NO_SITE.includes(id)), process.argv[2]);
  for (jogo of lista) {
    const p = await nav.newPage(), erros = []; p.setDefaultTimeout(120000);
    p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
    await p.goto(`${base}/jogar/${jogo}/#dia=${diaDeHoje()}`, { timeout: 120000 });
    if (semPlaca && PRECISA_DE_PLACA.includes(jogo)) await p.locator('#carga[role=alert] a').waitFor();
    else {
      // Sem placa de video, um jogo grande leva mais tempo para montar a cena: espera mais, sem mudar o que e conferido.
      const folga = semPlaca && ESPERA_SEM_PLACA.includes(jogo) ? 300000 : 120000;
      await p.locator('#jogar').waitFor({ timeout: folga }); await p.locator('#carga').waitFor({ state: 'hidden', timeout: folga });
      // No Desenhe e Corra, a pista do dia ainda precisa chegar ao papel.
      if (jogo === 'desenhe-e-corra') await p.locator('.sh-plate.in').waitFor({ state: 'attached' });
      exigir(!erros.length, erros.join(' | '));
    }
    exigir(await p.evaluate(() => !('__jogo' in window)), 'publicado com atalhos de teste');
    await p.close();
  }
  console.log(`ok  publicados: ${lista.length} jogos abrem o desafio de hoje`);
} catch (e) { console.error(`FALHOU: ${jogo} publicado: ${e.message}`); process.exitCode = 1; }
finally { await nav?.close(); servidor.kill(); }
