// Roda na montagem: transforma cada página em HTML pronto.
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { LimiteDeErro } from './LimiteDeErro';
import { jogos } from './jogos';
import { paginas } from './paginas';

const SITE = 'https://jogarena.pages.dev';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function gerar(js: string, css: string[], fontes: string[]): { arquivo: string; conteudo: string }[] {
  const saida = Object.entries(paginas).map(([id, p]) => ({
    arquivo: p.arquivo,
    conteudo: `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.titulo)}</title>
<meta name="description" content="${esc(p.descricao)}">
<meta name="theme-color" content="#ffc933">
<script src="/tema.js"></script>
<script src="/aviso.js"></script>
${p.endereco ? `<link rel="canonical" href="${SITE}${p.endereco}">
<meta property="og:site_name" content="Jogarena">
<meta property="og:title" content="${esc(p.titulo)}">
<meta property="og:description" content="${esc(p.descricao)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}${p.endereco}">
<meta property="og:locale" content="pt_BR">
<meta property="og:image" content="${SITE}/${p.capa}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(p.capaTexto ?? '')}">
<meta name="twitter:card" content="summary_large_image">` : '<meta name="robots" content="noindex">'}
<link rel="icon" href="/icone.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/img/icone-180.png">
<link rel="manifest" href="/app.webmanifest">
${fontes.map(f => `<link rel="preload" href="/${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
${css.map(c => `<link rel="stylesheet" href="/${c}">`).join('\n')}
<script type="module" src="/${js}"></script>
</head>
<body>
<div id="raiz" data-pagina="${id}">${renderToString(<StrictMode><LimiteDeErro><p.Componente /></LimiteDeErro></StrictMode>)}</div>
</body>
</html>
`,
  }));
  const enderecos = [...Object.values(paginas).flatMap(p => p.endereco ?? []), ...jogos.flatMap(j => (j.situacao === 'pronto' ? j.endereco : []))];
  saida.push({
    arquivo: 'sitemap.xml',
    conteudo: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${enderecos.map(e => `  <url><loc>${SITE}${e}</loc></url>`).join('\n')}\n</urlset>\n`,
  });
  return saida;
}
