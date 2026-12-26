# Storm Passage

- **Original:** [heldeneye/storm-passage](https://github.com/heldeneye/storm-passage), de Heldeneye, licença MIT
- **Nosso jogo:** [Resgate no Temporal](../jogos/resgate-no-temporal.md)
- **Partimos de:** `d19e7d5`, de 2026-12-13
- **Última versão conferida:** `d19e7d5`, em 2026-12-25

## O que o dono mudou depois

Nada até a última conferência.

## Perdemos qualidade?

**Pouco.** O céu, o barco e a espuma tinham piorado, por causa das imagens que refizemos, e foram redesenhados em 2026-12-25 (#115 e #117). Agora chegam perto do original, que ainda tem nuvens e espuma com mais detalhe fino. O mar, a física e a chuva continuam no mesmo nível. Comparado em 2026-12-25 (#113), com os dois jogos rodando:

| Parte | Resultado |
| --- | --- |
| Chuva, sombras, casco e desenho do céu | Código igual ao do original |
| Vidros e pintura do barco | **Corrigido no #115.** Pareciam queimados e encardidos, porque a nossa imagem de metal tinha manchas largas, que o jogo transforma em sujeira. Agora tem escorridos finos, como a do original |
| Espuma | **Melhorou no #115.** Parecia teia; agora parece água batida, um pouco mais suave que a do original |
| Céu | **Melhorou no #117.** Do lado da claridade tinha manchas claras; agora tem uma abertura entre nuvens escuras, com raios de luz. As nuvens do original ainda têm bordas mais recortadas |
| Respingos | A nossa imagem é mais fraca; em movimento, não foi comparada |
| Altura das ondas | 80% da do original no modo normal e 42% em "Mar mais calmo", por escolha nossa |
| Resolução | Um pouco menor, para rodar liso: até 2,3 milhões de pontos no computador (deles, 2,53) e 1 milhão no celular (deles, 1,31). O nosso ainda baixa sozinho em aparelho lento; o deles, não |
| Tempo por quadro | Parecido no computador do dono: 15 a 16 ms no nosso e 14 a 15 no deles; em tamanho de celular, 8 e 10 |
| Peso | Cerca de 230 KB comprimido; o deles, cerca de 1,35 MB, quase tudo nas quatro imagens |

Como foi visto: o código do repositório, montado neste computador com a versão do three.js que o autor usa, e o nosso, com o barco no mesmo lugar e no mesmo instante do mar, em quatro ângulos, em Full HD, em 4K e em tamanho de celular. O lado claro do céu foi visto depois, só em 4K. O site do autor não foi usado, porque é mais novo que o repositório.

| Cena, em 4K | Nosso, antes do #115 | Nosso, depois do #115 | Original |
| --- | --- | --- | --- |
| Barco de longe | 2,84 | 2,91 | 2,97 |
| Barco de perto | 2,82 | 2,97 | 3,10 |
| De frente para a proa | 2,39 | 2,45 | 2,30 |
| De cima, com a água | 2,29 | 2,47 | 2,72 |
| Só a água com espuma, na mesma cena | 1,15 | 1,12 | 1,60 |

Medido como no [Fuji Drift](fuji-drift.md). As cores do barco e o litoral são outros, então diferenças pequenas são esperadas. Na água, a espuma nova deixou de parecer teia, mas o detalhe medido não subiu: a do original ainda tem fios mais claros e marcados.

## O que tiramos de propósito

- As quatro imagens, porque o autor não diz de onde vieram
- A onda de mais de 100 m, a baleia, as águas-vivas e a ruína
- Relâmpagos fortes: o nosso é um clarão lento e fraco, por causa de quem tem epilepsia fotossensível
- Navegação automática e câmera livre

O resto está na [ficha de Resgate no Temporal](../jogos/resgate-no-temporal.md).
