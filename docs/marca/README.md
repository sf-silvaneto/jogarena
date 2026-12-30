# Identidade visual da Jogarena

![Logo, mascote, ícone, cores e letras da Jogarena](previa.png)

## Arquivos

Cada arte existe em SVG, que aumenta sem perder qualidade, e em PNG, para onde o SVG não abre, como WhatsApp e Word.

| Arte | Quando usar |
| --- | --- |
| `logo-fundo-escuro` ([SVG](logo-fundo-escuro.svg), [PNG](logo-fundo-escuro.png)) | A principal: sobre roxo, preto ou foto escura |
| `logo-fundo-claro` ([SVG](logo-fundo-claro.svg), [PNG](logo-fundo-claro.png)) | Sobre branco, lilás ou papel |
| `logo-uma-cor` ([SVG](logo-uma-cor.svg), [PNG](logo-uma-cor.png)) | Impressão em preto, carimbo, bordado |
| `simbolo` ([SVG](simbolo.svg), [PNG](simbolo.png)) | Só o rosto, quando o nome já aparece perto |
| `icone` ([SVG](icone.svg), [PNG](icone.png)) | Foto de perfil, ícone de aplicativo e aba do navegador |
| `mascote` ([SVG](mascote.svg), [PNG](mascote.png)) | Cartaz, postagem e recado de erro |

Ao usar o logo:

- Deixe em volta um espaço livre do tamanho do rosto do Caramelo.
- Não use com menos de 90 px de largura. Abaixo disso, use o ícone.
- Não estique, incline, troque as cores nem coloque contorno ou sombra.
- Sobre foto clara ou cheia de detalhe, ponha um fundo roxo atrás.

Não edite esses arquivos à mão: eles saem do desenho que o site usa, com `node ferramentas/imagens/marca.mjs`, que refaz tudo, inclusive a prévia. O logo, o nome e o mascote são de uso exclusivo, conforme a [licença](../../LICENSE).

## Ideia

O site é a continuação dos menus dos jogos. A página inicial é um palco: um jogo por vez, com a arte grande, o painel na cor dele e a ação principal em amarelo. A fila de miniaturas e o arrasto trocam o jogo, e a lista com todos fica logo abaixo. A página de cada jogo é uma vitrine: fotos grandes, painel com o que importa para escolher e o resto em abas.

As cartas de bichos são o prêmio do desafio do dia e das conquistas, na página Minhas cartas.

Não use pacotes surpresa, figurinhas sorteadas nem raridade: lembram caixa de recompensa, que o ECA Digital proíbe em jogos para menores.

## Mascote e logo

- O mascote é um vira-lata caramelo recortado em papel, em `public/img/caramelo.svg`: pelo de uma cor só, uma orelha em pé e mordida, outra caída, e lenço goiaba. A borda branca é o corte da figurinha. Ele se apoia no cartão da carta do dia e aparece quando algo dá errado.
- O logo (`site/src/Logo.tsx` e, em branco, `public/img/logo.svg`) é "jogarena" desenhado letra por letra, com cantos quadrados e macios. O "o" é o rosto do Caramelo, e o pingo do "j" é goiaba. Não escreva o nome com uma letra pronta no lugar do logo.
- O ícone (`public/icone.svg`) é o mesmo rosto, sozinho, para a aba do navegador e o celular. Precisa continuar legível em 16 px.
- Mudou o logo, o ícone ou o mascote? Rode `node ferramentas/imagens/gerar-imagens.mjs`, que refaz os ícones do celular e as imagens de link, e `node ferramentas/imagens/marca.mjs`, que refaz esta pasta.

## Cores

| Nome | Cor | Uso |
| --- | --- | --- |
| Jabuticaba | `#1c0b28` | Fundo do site; `#351a47` nos cartões |
| Ipê | `#ffc933` | Botão principal, item escolhido e, no escuro, títulos dentro dos textos (`#ffd25c`) |
| Lilás | `#f1e8f7` | Fundo do tema claro, com cartões brancos |
| Goiaba | `#d41f4c` | Lenço do mascote e, no tema claro, o botão principal |
| Uva | `#7a3fa6` | Alto das páginas de dentro e fundo da carta ganha. No tema claro, títulos dentro dos textos (`#7a2a94`) |
| Cor do jogo | `[data-jogo]` | Sempre escura, para o texto branco por cima. Palco e fim da página, e carregamento do jogo; dentro da partida, as telas são escuras e transparentes |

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

As cores ficam no começo de `site/src/site.css`: `--jabuticaba`, `--casca` (`#2b0f3a`, a letra sobre o ipê e o branco), `--ipe`, `--ipe-claro`, `--goiaba` e `--uva`. No estilo, use sempre o nome. O teste do site mede o contraste dos textos nos dois temas.

## Letra

- **Rubik:** títulos (800), botões e menus (600), no portal e em todas as telas dos jogos.
- **Atkinson Hyperlegible Next:** textos corridos do portal. Foi feita para quem tem dificuldade de ler: l, I e 1 não se confundem. Não entra nos jogos.

Sobre a arte dos jogos, o texto é branco ou lavanda, nunca creme. O placar de todos os jogos usa a Rubik ou a letra do próprio jogo, sempre lisa.

## Voz

- Fala como amigo, direto e sem gíria forçada: "Jogue e desafie seus amigos", "Duvido você passar!".
- Humor só onde não atrapalha, como na página de erro. Privacidade e regras são sempre sérias e claras.
- Sem urgência falsa, contagem para pressionar ou culpa por não voltar.

## Dentro dos jogos

Cada jogo tem o próprio visual. O tema claro ou escuro vale só no portal.
