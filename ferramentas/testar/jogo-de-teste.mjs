// Abre a versao de teste de um jogo no Chrome. Usado pelos testes e pelas fotos.
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGRAS } from '../../jogos/cadastro.ts';
import { comTutorialVisto } from './tutorial-visto.mjs';

let chromium;
try { ({ chromium } = await import('playwright-core')); }
catch { console.error('Falta o playwright-core. Rode: npm install'); process.exit(1); }

export const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml' };
export async function abrirTeste(jogo = 'drift-na-serra') {
  const pasta = join(raiz, 'jogos', jogo, 'teste');
  /** O que os jogos mandaram ao ranking. */
  const envios = [];
  const servidor = createServer((q, r) => {
    // Ranking de mentira: aceita tudo e responde sempre os mesmos lugares.
    if (q.url === '/api/partidas' || q.url === '/api/pontos') {
      let t = ''; q.on('data', d => { t += d; }); q.on('end', () => {
        const corpo = JSON.parse(t), rota = q.url.slice(5); envios.push({ rota, corpo }); r.writeHead(201, { 'content-type': 'application/json' });
        r.end(JSON.stringify(rota === 'partidas' ? { ligado: true, partida: 'f'.repeat(32), apelidos: ['Tatu Veloz 42', 'Boto Feliz 33'] } : { ligado: true, conferindo: false, dia: envios.findLast(e => e.rota === 'partidas')?.corpo.semente, apelido: corpo.apelido, pontos: corpo.pontos, posicao: 2, total: 5, geral: { posicao: 3, pontos: 100, total: 9 } }));
      }); return;
    }
    // O resto, como o site sem banco.
    if (q.url.startsWith('/api/')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"ligado":false}'); }
    const c = normalize(decodeURIComponent(q.url.split('?')[0])), f = join(pasta, c.endsWith('/') || c.endsWith('\\') ? c + 'index.html' : c);
    if (!f.startsWith(pasta) || !existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': tipos[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f));
  });
  await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
  const args = process.env.SEM_GPU ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [];
  const nav = comTutorialVisto(await chromium.launch({ channel: 'chrome', args })), base = `http://127.0.0.1:${servidor.address().port}/`;
  return { nav, base, envios, fechar: async () => { await nav.close(); servidor.close(); } };
}
