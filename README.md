# Jogarena

Jogos de navegador em português, com ranking e desafio do dia. O primeiro jogo é **Brasa**, uma defesa de torre em 3D.

**No ar:** https://jogarena.pages.dev

Enviar para a branch `main` publica o site sozinho. Veja `docs/publicar.md`.

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 22.18 ou mais novo. 

```bash
npm ci
npm run abrir
```

O terminal mostra um endereço para o computador e outro para testar no celular, no mesmo Wi-Fi.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run abrir` | Monta o jogo e abre o servidor de teste |
| `npm run construir` | Monta o portal e o jogo em `public/` |
| `npm run testar` | Joga uma partida inteira sozinho, em tamanho de computador e de celular, e confere as páginas do site |
| `npm run testar:site` | Confere só as páginas: links, largura, tamanho dos botões e página de erro |
| `npm run construir:teste` | Monta `jogos/brasa/dev.html`, com atalhos de teste |

## Pastas

| Pasta | Conteúdo |
| --- | --- |
| `site/` | Portal em React e TypeScript |
| `public/` | O site como vai ao ar |
| `jogos/brasa/src/` | Código do jogo Brasa |
| `servidor/`, `functions/` | Servidor do ranking, na Cloudflare |
| `ferramentas/` | Scripts de montagem e servidor de teste |
| `docs/` | Escopo, etapas, detalhes técnicos, análise de mercado e como publicar |

Não edite `public/jogar/brasa/index.html` à mão: ele é gerado a partir de `jogos/brasa/src/`.

## Licenças

Brasa é uma versão modificada de [Cinderwatch](https://github.com/kevintngo/cinderwatch), de kevintngo, sob licença MIT. Os avisos ficam em `public/licencas.txt` e precisam continuar publicados junto com o jogo.
