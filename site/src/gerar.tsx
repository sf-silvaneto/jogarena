// Roda na montagem: transforma cada página em HTML pronto.
import { StrictMode } from 'react';
import type { ComponentType } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { Avatar } from './Avatar';
import { LimiteDeErro } from './LimiteDeErro';
import { prontos } from './jogos';
import { padrao } from './MeuAvatar';
import { paginas } from './paginas';

const SITE = 'https://jogarena.pages.dev';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** O que o Google le sobre a pagina (schema.org). So o que ja esta escrito nela: nada de nota, avaliacao ou numero de jogadores. */
function dados(endereco: string): object[] {
  if (endereco === '/') return [{ '@type': 'WebSite', name: 'Jogarena', url: `${SITE}/`, inLanguage: 'pt-BR', description: paginas.inicio?.descricao },
    { '@type': 'ItemList', name: 'Jogos da Jogarena', itemListElement: prontos.map((j, i) => ({ '@type': 'ListItem', position: i + 1, name: j.nome, url: SITE + j.detalhes })) }];
  const jogo = prontos.find(j => j.detalhes === endereco);
  if (!jogo) return [];
  const plataformas = [jogo.onde.celular && 'Celular', jogo.onde.computador && 'Computador'].filter(Boolean);
  return [
    {
      '@type': ['VideoGame', 'WebApplication'], name: jogo.nome, description: jogo.resumo, genre: jogo.genero, url: SITE + jogo.detalhes, image: SITE + jogo.imagem,
      inLanguage: 'pt-BR', applicationCategory: 'GameApplication', operatingSystem: 'Navegador', gamePlatform: plataformas, playMode: 'SinglePlayer',
      isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'BRL' },
    },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Jogarena', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: jogo.nome, item: SITE + jogo.detalhes }] },
  ];
}
const blocoDeDados = (endereco?: string) => {
  const d = endereco ? dados(endereco) : [];
  return d.length ? `\n<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': d }).replace(/</g, '\\u003c')}</script>` : '';
};

/** O arquivo de cada tela em site/src/paginas/, que tem o mesmo nome do que ele exporta. */
const telas = Object.entries(import.meta.glob<Record<string, ComponentType>>('./paginas/*.tsx', { eager: true }));
function telaDe(id: string, Componente: ComponentType): string {
  for (const [arquivo, m] of telas) { const nome = arquivo.slice('./paginas/'.length, -'.tsx'.length); if (m[nome] === Componente) return nome; }
  throw new Error(`a página ${id} precisa de um arquivo em site/src/paginas/ com o mesmo nome do componente`);
}

/** `partes` diz os arquivos que a tela usa: o de entrada, e o que ele importa, para o navegador pedir todos de uma vez. */
export function gerar(partes: (tela: string) => { js: string; junto: string[]; css: string[] }, fontes: string[]): { arquivo: string; conteudo: string }[] {
  padrao.desenho = renderToStaticMarkup(<Avatar valor="" />);
  const saida = Object.entries(paginas).map(([id, p]) => {
    const { js, junto, css } = partes(telaDe(id, p.Componente));
    return { arquivo: p.arquivo, conteudo: `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.titulo)}</title>
<!-- (c) 2026 Silva Neto. Todos os direitos reservados. Avisos de terceiros: /licencas.txt -->
<meta name="description" content="${esc(p.descricao)}">
<meta name="theme-color" content="#1c0b28">
<script src="/tema.js"></script>
<script src="/estado.js"></script>
<script src="/aviso.js"></script>
${p.pessoal ? '<meta name="robots" content="noindex">\n' : ''}${p.endereco ? `<link rel="canonical" href="${SITE}${p.endereco}">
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
<meta name="twitter:card" content="summary_large_image">` : '<meta name="robots" content="noindex">'}${blocoDeDados(p.endereco)}
<link rel="icon" href="/icone.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/img/icone-180.png">
<link rel="manifest" href="/app.webmanifest">
${fontes.map(f => `<link rel="preload" href="/${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
${css.map(c => `<link rel="stylesheet" href="/${c}">`).join('\n')}
${junto.map(f => `<link rel="modulepreload" href="/${f}">`).join('\n')}
<script type="module" src="/${js}"></script>
</head>
<body>
<div id="raiz" data-pagina="${id}">${renderToString(<StrictMode><LimiteDeErro><p.Componente /></LimiteDeErro></StrictMode>)}</div>
</body>
</html>
` };
  });
  for (const j of prontos) if (!Object.values(paginas).some(p => p.endereco === j.detalhes)) throw new Error(`falta a página de ${j.nome} em site/src/paginas.ts`);
  // Só o que faz sentido achar em uma busca: a tela do jogo repete a página dele, e o progresso é de cada pessoa.
  const enderecos = Object.values(paginas).flatMap(p => (p.endereco && !p.pessoal ? p.endereco : []));
  saida.push({
    arquivo: 'sitemap.xml',
    conteudo: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${enderecos.map(e => `  <url><loc>${SITE}${e}</loc></url>`).join('\n')}\n</urlset>\n`,
  });
  return saida;
}
