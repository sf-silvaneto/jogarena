# Marca da Jogarena

**Ideia:** um álbum de figurinhas. Cada jogo é uma figurinha colada na página, com a legenda ao lado; o que ainda não existe é um espaço tracejado, com desenho de uma cor só e "Em breve". O desafio do dia não é figurinha: é um convite com canhoto, acima do álbum, e é o destaque da página inicial.

As cartas de bichos são o prêmio do desafio do dia e das conquistas, na página Minhas cartas. Figurinha é jogo; carta é o que a pessoa ganha.

Não use pacotes surpresa, figurinhas sorteadas nem raridade: lembram caixa de recompensa, que o ECA Digital proíbe em jogos para menores.

## Mascote e logo

- O mascote é um vira-lata caramelo recortado em papel, em `public/img/caramelo.svg`: pelo de uma cor só, uma orelha em pé e mordida, outra caída, e lenço goiaba. A borda branca é o corte da figurinha. Ele se apoia no convite do dia e aparece quando algo dá errado.
- O logo (`public/icone.svg`) é uma figurinha com o canto descolado, que também é a cara do cachorro. Fica ao lado de "jogarena", em minúsculas, na letra Londrina Solid. Precisa continuar legível em 16 px.
- Mudou o ícone ou o mascote? Rode `node ferramentas/gerar-imagens.mjs` para refazer os ícones do celular e as imagens de link.

## Cores

| Nome | Cor | Uso |
| --- | --- | --- |
| Ipê | `#ffc933` | Fundo do tema claro, títulos sobre escuro |
| Jabuticaba | `#2b0f3a` | Texto no claro; `#1c0b28` é o fundo do tema escuro |
| Goiaba | `#d41f4c` | Botão principal, lenço do mascote e chamada final |

As cores ficam no começo de `site/src/site.css`. O teste do site mede o contraste dos textos nos dois temas.

## Letra

Londrina Solid nos títulos, nome e números. Ela vem do desenho de letras das ruas de São Paulo. No resto, a letra do próprio aparelho.

## Voz

- Fala como amigo, direto e sem gíria forçada: "Jogue e desafie seus amigos", "Duvido você passar!".
- Humor só onde não atrapalha, como na página de erro. Privacidade e regras são sempre sérias e claras.
- Sem urgência falsa, contagem para pressionar ou culpa por não voltar.

## Dentro dos jogos

Cada jogo tem o próprio visual. O tema claro ou escuro vale só no portal.
