// O cabecalho da pagina de cada jogo, a partir de jogos/cadastro.ts: titulo, descricao, link compartilhado e a cor das telas.
// Entra na montagem, no lugar da marca <!--CABECALHO-->. No resto da pagina, {{nome}} vira o nome do jogo e {{nome:<id>}}, o de outro.
import { MONTAGEM, REGRAS } from '../../jogos/cadastro.ts';

const SITE = 'https://jogarena.pages.dev';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Na versao de teste nao entra: ela abre sem o site em volta. */
const estado = process.argv.includes('--dev') ? '' : '<script src="/estado.js"></script>\n';

export function porCabecalho(html, id) {
  const m = MONTAGEM[id], nome = REGRAS[id]?.nome;
  if (!m) throw new Error(`cabecalho: ${id} nao esta em jogos/cadastro.ts`);
  if (html.split('<!--CABECALHO-->').length !== 2) throw new Error(`cabecalho: a marca precisa aparecer uma vez na pagina de ${id}`);
  const titulo = esc(`${nome}: ${m.titulo}`), endereco = `${SITE}/jogar/${id}/`;
  return html.replace('<!--CABECALHO-->', () => `${estado}<title>${titulo} | Jogarena</title>
<meta name="description" content="${esc(m.busca)}">
<meta name="theme-color" content="${m.barra ?? m.cor}">
<meta property="og:title" content="${titulo}">
<meta property="og:description" content="${esc(m.link)}">
<meta property="og:url" content="${endereco}">
<meta property="og:image" content="${SITE}/img/capa-${id}-link-3.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(m.linkTexto)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Jogarena">
<meta property="og:locale" content="pt_BR">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${endereco}">
<style>:root{--pausa:${m.cor}}</style>`).replace(/\{\{nome(?::([a-z0-9-]+))?\}\}/g, (_, outro) => {
    const r = REGRAS[outro ?? id];
    if (!r) throw new Error(`cabecalho: ${outro} nao esta em jogos/cadastro.ts`);
    return esc(r.nome);
  });
}
/** Para as paginas montadas pelo Vite. */
export const comCabecalho = id => ({ name: 'cabecalho', transformIndexHtml: { order: 'pre', handler: html => porCabecalho(html, id) } });
