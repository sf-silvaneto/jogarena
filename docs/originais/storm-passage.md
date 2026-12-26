# Storm Passage

- **Original:** [heldeneye/storm-passage](https://github.com/heldeneye/storm-passage), de Heldeneye, licença MIT
- **Nosso jogo:** [Resgate no Temporal](../jogos/mar-bravo.md)
- **Partimos de:** `d19e7d5`, de 2026-12-13
- **Última versão conferida:** `d19e7d5`, em 2026-12-25

## O que o dono mudou depois

Nada até a última conferência.

## Perdemos qualidade?

**Sim, no céu do lado da claridade.** O barco e a espuma também tinham piorado e foram redesenhados em 2026-12-25 (#115). O mar, a física e a chuva continuam no mesmo nível. Comparado em 2026-12-25 (#113), com os dois jogos rodando:

| Parte | Resultado |
| --- | --- |
| Chuva, sombras, casco e desenho do céu | Código igual ao do original |
| Vidros e pintura do barco | **Corrigido no #115.** Pareciam queimados e encardidos, porque a nossa imagem de metal tinha manchas largas, que o jogo transforma em sujeira. Agora tem escorridos finos, como a do original |
| Espuma | **Melhorou no #115.** Parecia teia; agora parece água batida, um pouco mais suave que a do original |
| Céu | **Pior no nosso, do lado da claridade.** O original tem nuvens com volume e raios de luz; o nosso tem manchas claras. Do lado escuro, só é um pouco mais claro e liso |
| Respingos | A nossa imagem é mais fraca; em movimento, não foi comparada |
| Altura das ondas | 80% da do original no modo normal e 42% em "Mar mais calmo", por escolha nossa |
| Resolução | Um pouco menor, para rodar liso: até 2,3 milhões de pontos no computador (deles, 2,53) e 1 milhão no celular (deles, 1,31). O nosso ainda baixa sozinho em aparelho lento; o deles, não |
| Tempo por quadro | Parecido no computador do dono: 15 a 16 ms no nosso e 14 a 15 no deles; em tamanho de celular, 8 e 10 |
| Peso | Cerca de 230 KB comprimido; o deles, cerca de 1,35 MB, quase tudo nas quatro imagens |

Como foi visto: o código do repositório, montado neste computador com a versão do three.js que o autor usa, e o nosso, com o barco no mesmo lugar e no mesmo instante do mar, em quatro ângulos, em Full HD, em 4K e em tamanho de celular. O lado claro do céu foi visto depois, só em 4K. O site do autor não foi usado, porque é mais novo que o repositório.

| Cena, em 4K | Nosso, antes do #115 | Nosso, agora | Original |
| --- | --- | --- | --- |
| Barco de longe | 2,84 | 2,91 | 2,97 |
| Barco de perto | 2,82 | 2,97 | 3,10 |
| De frente para a proa | 2,39 | 2,45 | 2,30 |
| De cima, com a água | 2,29 | 2,47 | 2,72 |
| Só a água com espuma, na mesma cena | 1,15 | 1,12 | 1,60 |

Medido como no [Fuji Drift](fuji-drift.md). As cores do barco e o litoral são outros, então diferenças pequenas são esperadas. Na água, a espuma nova deixou de parecer teia, mas o detalhe medido não subiu: a do original ainda tem fios mais claros e marcados.

## Sugestão, à espera do dono

Redesenhar em código o nosso céu, em `jogos/mar-bravo/src/texturas.ts`, com nuvens de volume e raios de luz. É o mais trabalhoso dos três. Não traz de volta as imagens do original nem aumenta o que se baixa.

## O que tiramos de propósito

- As quatro imagens, porque o autor não diz de onde vieram
- A onda de mais de 100 m, a baleia, as águas-vivas e a ruína
- Relâmpagos fortes: o nosso é um clarão lento e fraco, por causa de quem tem epilepsia fotossensível
- Navegação automática e câmera livre

O resto está na [ficha de Resgate no Temporal](../jogos/mar-bravo.md).
