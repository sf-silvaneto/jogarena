// Servidor simples para testar no computador e no celular da mesma rede Wi-Fi.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, dirname, sep } from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { abrirBanco } from './banco-local.mjs';
import { abrirCodigo, criarCodigo } from '../servidor/codigos.ts';
import { salvarMundo, verMundos } from '../servidor/mundos.ts';
import { abrirPelaConta, apagarConta, entrar, entrarNoPainel, sair, salvarConta, verConta, voltar } from '../servidor/conta.ts';
import { contarErro, contarVisita } from '../servidor/contagem.ts';
import { agirNoPainel, baixarPlanilha, verNomes, verNumeros, verPainel, verPessoas } from '../servidor/painel.ts';
import { denunciar, verPresentes, verSite } from '../servidor/site.ts';
import { contarJogada, verJogadas } from '../servidor/jogadas.ts';
import { apagarJogador, comecarPartida, enviarPontos, verRanking } from '../servidor/ranking.ts';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const porta = Number(process.env.PORT) || 5173;
const tipos = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };

// Aplica public/_headers como a Cloudflare: todas as regras que casam somam, e "! Nome" remove.
const regras = [];
for (const l of (await readFile(join(pasta, '_headers'), 'utf8')).split(/\r?\n/)) {
  if (!l.trim() || l.startsWith('#')) continue;
  if (/^\S/.test(l)) regras.push({ caminho: l.trim(), linhas: [] }); else regras.at(-1).linhas.push(l.trim());
}
function cabecalhos(caminho) {
  const h = {};
  for (const r of regras) {
    if (r.caminho.endsWith('*') ? !caminho.startsWith(r.caminho.slice(0, -1)) : caminho !== r.caminho) continue;
    for (const l of r.linhas) {
      if (l.startsWith('!')) { delete h[l.slice(1).trim().toLowerCase()]; continue; }
      const i = l.indexOf(':'), n = l.slice(0, i).toLowerCase(), v = l.slice(i + 1).trim();
      h[n] = h[n] ? `${h[n]}, ${v}` : v;
    }
  }
  delete h['cache-control']; // no servidor local, sempre a versao mais nova
  return h;
}

// Os mesmos enderecos de functions/api/. O ranking local some ao fechar; RANKING=desligado imita o site sem banco.
const env = process.env.RANKING === 'desligado' ? {} : { BANCO: abrirBanco(), RANKING: 'ligado', CONTAS: 'ligado', GOOGLE_ID: 'google-de-mentira', GOOGLE_SEGREDO: 'nenhum', DONO_EMAIL: 'dono@teste.local' };
const api = { 'POST /api/codigo': criarCodigo, 'POST /api/codigo/abrir': abrirCodigo, 'POST /api/partidas': comecarPartida, 'POST /api/pontos': enviarPontos, 'GET /api/ranking': verRanking, 'POST /api/jogadas': contarJogada, 'GET /api/jogadas': verJogadas, 'DELETE /api/jogador': apagarJogador, 'GET /api/conta': verConta, 'GET /api/conta/mundos': verMundos, 'PUT /api/conta/mundos': salvarMundo, 'PUT /api/conta': salvarConta, 'DELETE /api/conta': apagarConta, 'GET /api/conta/entrar': entrar, 'GET /api/conta/volta': voltar, 'POST /api/conta/sair': sair, 'GET /api/site': verSite, 'GET /api/presentes': verPresentes, 'POST /api/denuncias': denunciar, 'GET /api/painel': verPainel, 'POST /api/painel': agirNoPainel, 'GET /api/painel/pessoas': verPessoas, 'GET /api/painel/entrar': entrarNoPainel, 'POST /api/painel/abrir': abrirPelaConta, 'GET /api/painel/numeros': verNumeros, 'GET /api/painel/nomes': verNomes, 'GET /api/painel/planilha': baixarPlanilha, 'POST /api/visitas': contarVisita, 'POST /api/erros': contarErro };
// Google de mentira: a tela de escolher a conta volta na hora, sempre com a mesma pessoa. Só existe neste servidor local.
const deVerdade = globalThis.fetch;
globalThis.fetch = async (url, o) => {
  if (String(url) !== 'https://oauth2.googleapis.com/token') return deVerdade(url, o);
  const nonce = new URLSearchParams(o.body).get('code'), d = { iss: 'https://accounts.google.com', aud: env.GOOGLE_ID, sub: '1234567890', email: 'dono@teste.local', email_verified: true, nonce, exp: Date.now() / 1000 + 600 };
  return Response.json({ id_token: `x.${Buffer.from(JSON.stringify(d)).toString('base64url')}.x` });
};
function semGoogle(r) {
  const l = r.headers.get('location'); if (!l?.startsWith('https://accounts.google.com/')) return;
  const q = new URL(l).searchParams; r.headers.set('location', `${q.get('redirect_uri')}?state=${q.get('state')}&code=${q.get('nonce')}`);
}
async function responderApi(fazer, req, res) {
  const partes = []; for await (const p of req) partes.push(p);
  const request = new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, body: partes.length ? Buffer.concat(partes) : undefined });
  const r = await fazer({ request, env });
  semGoogle(r);
  res.writeHead(r.status, { ...Object.fromEntries(r.headers), 'set-cookie': r.headers.getSetCookie() }).end(Buffer.from(await r.arrayBuffer()));
}

createServer(async (req, res) => {
  const fazer = api[`${req.method} ${req.url.split('?')[0]}`];
  if (fazer) return responderApi(fazer, req, res).catch(e => { console.error(e); res.writeHead(500).end(); });
  for (const [n, v] of Object.entries(cabecalhos(req.url.split('?')[0]))) res.setHeader(n, v);
  try {
    let p = normalize(join(pasta, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (p !== pasta && !p.startsWith(pasta + sep)) throw 0;
    if ((await stat(p)).isDirectory()) p = join(p, 'index.html');
    const corpo = await readFile(p);
    res.writeHead(200, { 'content-type': tipos[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(corpo);
  } catch { res.writeHead(404, { 'content-type': tipos['.html'] }).end(await readFile(join(pasta, '404.html'))); }
}).listen(porta, () => {
  console.log(`No computador: http://localhost:${porta}`);
  for (const r of Object.values(networkInterfaces()).flat()) if (r.family === 'IPv4' && !r.internal) console.log(`No celular (mesmo Wi-Fi): http://${r.address}:${porta}`);
});
