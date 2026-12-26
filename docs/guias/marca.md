# Marca da Jogarena

**Ideia:** o site é a continuação dos menus dos jogos. A página inicial é um palco: um jogo por vez, com a arte grande, o painel na cor dele e a ação principal em amarelo. As miniaturas trocam o jogo.

As cartas de bichos são o prêmio do desafio do dia e das conquistas, na página Minhas cartas.

Não use pacotes surpresa, figurinhas sorteadas nem raridade: lembram caixa de recompensa, que o ECA Digital proíbe em jogos para menores.

## Mascote e logo

- O mascote é um vira-lata caramelo recortado em papel, em `public/img/caramelo.svg`: pelo de uma cor só, uma orelha em pé e mordida, outra caída, e lenço goiaba. A borda branca é o corte da figurinha. Ele se apoia no cartão da carta do dia e aparece quando algo dá errado.
- O logo (`site/src/Logo.tsx` e, em branco, `public/img/logo.svg`) é "jogarena" desenhado letra por letra, com cantos quadrados e macios. O "o" é o rosto do Caramelo, e o pingo do "j" é goiaba. Não escreva o nome com uma letra pronta no lugar do logo.
- O ícone (`public/icone.svg`) é o mesmo rosto, sozinho, para a aba do navegador e o celular. Precisa continuar legível em 16 px.
- Mudou o ícone ou o mascote? Rode `node ferramentas/imagens/gerar-imagens.mjs` para refazer os ícones do celular e as imagens de link.

## Cores

| Nome | Cor | Uso |
| --- | --- | --- |
| Jabuticaba | `#1c0b28` | Fundo do site; `#351a47` nos cartões |
| Ipê | `#ffc933` | Botão principal, item escolhido e, no escuro, títulos dentro dos textos (`#ffd25c`) |
| Lilás | `#f1e8f7` | Fundo do tema claro, com cartões brancos |
| Goiaba | `#d41f4c` | Lenço do mascote e, no tema claro, o botão principal |
| Uva | `#7a3fa6` | Alto das páginas de dentro e fundo da carta ganha. No tema claro, títulos dentro dos textos (`#7a2a94`) |
| Cor do jogo | `[data-jogo]` | Palco e fim da página, igual ao menu de cada jogo |

Cada texto tem a cor do papel que cumpre, nos dois temas:

| Papel | Variável | Escuro | Claro |
| --- | --- | --- | --- |
| Título e começo de frase | `--tinta` | branco | roxo quase preto |
| Texto corrido | `--texto` | lavanda clara | roxo acinzentado |
| Ajuda e detalhe | `--suave` | lavanda | lilás escuro |
| Título de seção, número e nome em destaque | `--titulo` | amarelo | uva |
| Link | `--link` | azul-claro | azul |
| Depois dos dois-pontos | `--depois` | branco apagado | roxo apagado |
| Não deu certo | `--erro` | rosa sobre vinho | vermelho sobre rosa |
| Deu certo | `--certo` | verde-claro | verde |

Para nenhuma área ficar em uma cor só (`site/src/Realce.tsx`):

- **Título de seção:** sem dois-pontos, com a parte principal em cor: "Tempo de jogo *em família*". Palavra sozinha, como "*Dúvidas*", vai toda em cor.
- **Nome e valor:** o nome em branco forte e, depois dos dois-pontos, um branco mais apagado, como em "Desafio de hoje: chegue à onda 6". O dono escolheu assim, no lugar do azul. Nos jogos, `colorir` (`jogos/comum/album.ts`) faz o mesmo com o rótulo do desafio e o nome da carta.
- **Parágrafo:** no máximo um trecho em negrito.

Erro e confirmação usam a peça `Recado.tsx`, sempre com desenho e texto junto da cor. Em uma lista longa, comece cada item com poucas palavras em negrito.

O site nasce escuro. O claro é uma escolha da pessoa, no botão do topo.

As cores ficam no começo de `site/src/site.css`. O teste do site mede o contraste dos textos nos dois temas.

## Letra

- **Rubik:** títulos (800), botões e menus (600), no portal e em todas as telas dos jogos.
- **Atkinson Hyperlegible Next:** textos corridos do portal. Foi feita para quem tem dificuldade de ler: l, I e 1 não se confundem. Não entra nos jogos.

Sobre a arte dos jogos, o texto é branco ou lavanda, nunca creme. Só o placar de Defenda o Fogo usa a letra de pixel do próprio jogo.

## Voz

- Fala como amigo, direto e sem gíria forçada: "Jogue e desafie seus amigos", "Duvido você passar!".
- Humor só onde não atrapalha, como na página de erro. Privacidade e regras são sempre sérias e claras.
- Sem urgência falsa, contagem para pressionar ou culpa por não voltar.

## Dentro dos jogos

Cada jogo tem o próprio visual. O tema claro ou escuro vale só no portal.
