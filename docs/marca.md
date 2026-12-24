# Marca da Jogarena

**Ideia:** um álbum de figurinhas. Cada jogo é uma figurinha colada; o que ainda não existe é um espaço vazio com a etiqueta "Em breve".

Não use pacotes surpresa, figurinhas sorteadas nem raridade: lembram caixa de recompensa, que o ECA Digital proíbe em jogos para menores.

## Mascote e logo

- O mascote é um vira-lata caramelo, em `public/img/caramelo.svg`. Ele espia por cima do álbum e aparece quando algo dá errado.
- O logo é a cabeça dele em um quadrado goiaba (`public/icone.svg`) ao lado de "jogarena", em minúsculas, na letra Londrina Solid.
- Mudou o ícone ou o mascote? Rode `node ferramentas/gerar-imagens.mjs` para refazer os ícones do celular e as imagens de link.

## Cores

| Nome | Cor | Uso |
| --- | --- | --- |
| Ipê | `#ffc933` | Fundo do tema claro, títulos sobre escuro |
| Jabuticaba | `#2b0f3a` | Texto no claro; `#1c0b28` é o fundo do tema escuro |
| Goiaba | `#d41f4c` | Só botões e o logo |

As cores ficam no começo de `site/src/site.css`. O teste do site mede o contraste dos textos nos dois temas.

## Letra

Londrina Solid nos títulos, nome e números. Ela vem do desenho de letras das ruas de São Paulo. No resto, a letra do próprio aparelho.

## Voz

- Fala como amigo, direto e sem gíria forçada: "Escolha a figurinha e jogue", "Duvido você passar!".
- Humor só onde não atrapalha, como na página de erro. Privacidade e regras são sempre sérias e claras.
- Sem urgência falsa, contagem para pressionar ou culpa por não voltar.

## Dentro dos jogos

Cada jogo tem o próprio visual. O tema claro ou escuro vale só no portal.
