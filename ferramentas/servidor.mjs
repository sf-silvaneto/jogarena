// Servidor simples para testar no computador e no celular da mesma rede Wi-Fi.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, dirname, sep } from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const porta = Number(process.env.PORT) || 5173;
const tipos = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };

createServer(async (req, res) => {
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
