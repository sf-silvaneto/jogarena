# Jogarena: orientações para agentes

- Português do Brasil em textos, commits e documentação. Público principal: celular.
- Edite `jogos/brasa/src/` e rode `npm run construir`. Nunca edite `public/jogar/brasa/index.html`, que é gerado.
- Os arquivos de `src/` são unidos em ordem alfabética em um só escopo, sem import/export.
- `src/63-partida.js` controla abertura, início, fim e o aviso ao portal (`postMessage` com `tipo: 'inicio' | 'fim'`).
- Atalhos que mudam a partida só existem com `DEV` (`npm run construir:teste`). Não libere na versão publicada.
- A fonte do jogo é desenhada em `src/70-pixelfont.js`. Letra nova precisa ser criada lá.
- Todo jogo de terceiros entra com licença conferida e aviso em `public/licencas.txt`.
- Sem chat, sem caixa de recompensa e com o mínimo de dados pessoais.
- Nunca versione senhas ou tokens.
