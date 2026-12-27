# Cinderwatch

- **Original:** [kevintngo/cinderwatch](https://github.com/kevintngo/cinderwatch), de kevintngo, licença MIT
- **Nosso jogo:** [Defenda o Fogo](../jogos/defenda-o-fogo.md)
- **Partimos de:** `6640b81`, de 2026-11-24. O commit não tinha sido anotado; é o que menos difere da nossa primeira versão
- **Última versão conferida:** `6640b81`, em 2026-12-25

## O que o dono mudou depois

Nada até a última conferência.

## Perdemos qualidade?

**Não.** Comparado em 2026-12-25 (#113), com os dois jogos rodando:

| Parte | Resultado |
| --- | --- |
| Chão, plantas, clima, monstros e versão do three.js | Código igual ao do original |
| Torres e monstros | Mesmo código e mesmos números; só os textos mudaram |
| Nitidez e efeitos de imagem | A nossa é mais nítida desde a #234: um ponto desenhado por ponto da tela, sem a grade de pontos grandes. Os efeitos são os mesmos, com menos desfoque |
| Tempo por quadro | Parecido: de 5 a 7 ms nos dois, no computador do dono |
| Celular em pé | **Melhor no nosso:** o mapa cabe inteiro e o fogo aparece. No original, na mesma cena, ele fica fora da tela |
| Neve | As bases escuras se destacam; no original, somem no branco |
| Lava | Um pouco mais clara, de propósito |
| Peso | 318 KB comprimido; o deles, 296 KB |

Como foi visto: o mesmo mapa (semente 77), 8 segundos depois de abrir, nas cinco terras em Full HD e em 4K, e em duas delas em tamanho de celular. A imagem dos jogos foi comparada sem os painéis.

| Terra, em 4K | Detalhe da imagem, nosso | Original |
| --- | --- | --- |
| Passo das Cinzas | 3,84 | 3,83 |
| Vale Gelado | 4,46 | 4,42 |
| Brejo Sombrio | 3,72 | 3,71 |
| Rio de Lava | 3,96 | 3,83 |
| Dunas do Poente | 3,99 | 3,97 |

Medido como no [Fuji Drift](fuji-drift.md): quanto cada linha da imagem difere da de cima. Mais alto é mais detalhe.

## O que tiramos de propósito

- O comandante automático no meio da partida. Ele só joga ao fundo da abertura
- Os atalhos do endereço que mudam a partida, na versão publicada

O resto está na [ficha de Defenda o Fogo](../jogos/defenda-o-fogo.md).
