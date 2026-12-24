// Roda na montagem: transforma cada página em HTML pronto.
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { paginas } from './paginas';

const SITE = 'https://jogarena.pages.dev';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function gerar(js: string, css: string[]): { arquivo: string; conteudo: string }[] {
  const saida = Object.entries(paginas).map(([id, p]) => ({
    arquivo: p.arquivo,
    conteudo: `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.titulo)}</title>
<meta name="description" content="${esc(p.descricao)}">
<meta name="theme-color" content="#17121d">
${p.endereco ? `<link rel="canonical" href="${SITE}${p.endereco}">
<meta property="og:site_name" content="Jogarena">
<meta property="og:title" content="${esc(p.titulo)}">
<meta property="og:description" content="${esc(p.descricao)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}${p.endereco}">
<meta property="og:locale" content="pt_BR">
<meta property="og:image" content="${SITE}/capa-brasa.jpg">
<meta property="og:image:width" content="1600">
<meta property="og:image:height" content="900">
<meta property="og:image:alt" content="Cena do jogo Brasa: torres acesas ao longo de uma estrada de pedra, à noite">
<meta name="twitter:card" content="summary_large_image">` : '<meta name="robots" content="noindex">'}
<link rel="icon" href="/icone.svg" type="image/svg+xml">
${css.map(c => `<link rel="stylesheet" href="/${c}">`).join('\n')}
<script type="module" src="/${js}"></script>
</head>
<body>
<div id="raiz" data-pagina="${id}">${renderToString(<StrictMode><p.Componente /></StrictMode>)}</div>
</body>
</html>
`,
  }));
  const enderecos = [...Object.values(paginas).flatMap(p => p.endereco ?? []), '/jogar/brasa/'];
  saida.push({
    arquivo: 'sitemap.xml',
    conteudo: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${enderecos.map(e => `  <url><loc>${SITE}${e}</loc></url>`).join('\n')}\n</urlset>\n`,
  });
  return saida;
}
