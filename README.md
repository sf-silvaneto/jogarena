# Jogarena

Jogos de navegador em português, com ranking e desafio do dia. O primeiro jogo é **Brasa**, uma defesa de torre em 3D.

**No ar:** https://jogarena.pages.dev

Enviar para a branch `main` publica o site sozinho. Veja `docs/publicar.md`.

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo. Não há dependências para instalar.

```bash
npm run abrir
```

O terminal mostra um endereço para o computador e outro para testar no celular, no mesmo Wi-Fi.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run abrir` | Monta o jogo e abre o servidor de teste |
| `npm run construir` | Monta a versão publicada em `public/jogar/brasa/` |
| `npm run testar` | Joga uma partida inteira sozinho, em tamanho de computador e de celular |
| `npm run construir:teste` | Monta `jogos/brasa/dev.html`, com atalhos de teste |

## Pastas

| Pasta | Conteúdo |
| --- | --- |
| `public/` | O site como vai ao ar |
| `jogos/brasa/src/` | Código do jogo Brasa |
| `ferramentas/` | Scripts de montagem e servidor de teste |
| `docs/` | Escopo, etapas, detalhes técnicos, análise de mercado e como publicar |

Não edite `public/jogar/brasa/index.html` à mão: ele é gerado a partir de `jogos/brasa/src/`.

## Licenças

Brasa é uma versão modificada de [Cinderwatch](https://github.com/kevintngo/cinderwatch), de kevintngo, sob licença MIT. Os avisos ficam em `public/licencas.txt` e precisam continuar publicados junto com o jogo.
