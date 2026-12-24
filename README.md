# Jogarena

Jogos de navegador em português, com ranking e desafio do dia. São dois: **Brasa**, uma defesa de torre, e **Poeira**, uma corrida de derrapagem na terra.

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
| `npm run construir:teste` | Monta os jogos com atalhos de teste (`jogos/brasa/dev.html` e `jogos/poeira/teste/`) |

## Pastas

| Pasta | Conteúdo |
| --- | --- |
| `site/` | Portal em React e TypeScript |
| `public/` | O site como vai ao ar |
| `jogos/brasa/src/` | Código do jogo Brasa |
| `jogos/poeira/src/` | Código do jogo Poeira |
| `servidor/`, `functions/` | Servidor do ranking, na Cloudflare |
| `ferramentas/` | Scripts de montagem e servidor de teste |
| `docs/` | Escopo, etapas, detalhes técnicos, análise de mercado e como publicar |

Não edite `public/jogar/brasa/index.html` à mão: ele é gerado a partir de `jogos/brasa/src/`.

## Licenças

Brasa é uma versão modificada de [Cinderwatch](https://github.com/kevintngo/cinderwatch), de kevintngo, e Poeira usa partes do [Fuji Drift](https://github.com/diffusionstudio/fuji-drift), da Diffusion Studio, os dois sob licença MIT. Os avisos ficam em `public/licencas.txt` e precisam continuar publicados junto com os jogos.
