# Nitidez e desempenho no celular

Como saber se um jogo está borrado no celular, o que melhorar sem mudar o jogo e o que conferir antes de publicar. Faça esta análise em todo jogo novo, na fase 3 de [novo-jogo.md](novo-jogo.md).

## Por que a imagem fica ruim

Um celular comum tem 3 pontos de verdade para cada ponto da página: uma tela de 390x844 mostra 1170x2532. Desenhar todos pesa demais, então o jogo desenha menos e o navegador estica. Três coisas estragam a imagem:

1. **Teto baixo:** o jogo nunca passa de 1,25 ponto, mesmo em celular bom.
2. **Bordas sem suavização:** com poucos pontos, os contornos ficam em escada.
3. **Queda sem volta:** um engasgo baixa a nitidez, e ela não sobe mais até o fim.

## Retrato de 27/12/2026

Tamanho desenhado em uma tela de 390x844 com 3 pontos, simulada no Chrome do computador, alguns segundos depois da largada.

| Jogo | Desenha | Parte da tela | Suaviza bordas | Volta a subir | Avaliação |
| --- | --- | --- | --- | --- | --- |
| Voo na Costa | 920x1990 | 62% | Sim | Sim | Boa |
| Resgate no Temporal | 680x1471 | 34% | Sim | Sim | Aceitável; corrigido na #230 |
| Axolote na Tinta | 663x1434 | 32% | Não | Sim | Aceitável, falta suavizar; corrigido na #230 |
| Desenhe e Corra | 513x1111 | 19% | Sim | Sim | Baixa; sobe em aparelho que mede bem; corrigido na #230 |
| Drift na Serra | 497x1076 | 18% | Não | Sim | Baixa; corrigido na #230 |
| Samurai Saltador | 491x1063 | 18% | Sim | Sim | Baixa; corrigido na #230 |
| Bike na Ladeira | 488x1055 | 17% | Não | **Não** | Ruim; corrigido na #228 |
| Manobras na Neve | 488x1055 | 17% | Não | **Não** | Ruim; corrigido na #228 |
| Rasante na Montanha | 488x1055 | 17% | Sim | **Não** | Ruim; corrigido na #228 |
| Defenda o Fogo | 480x1039 | 17% | Não | Sim | Era de propósito; desde a #234, desenha 775x1677 |

Drift no Lago só abre no computador e ficou fora. Drift na Serra e Samurai estavam abaixo do próprio teto na hora da medida, porque o jogo baixou a nitidez no começo. Outros jogos rodavam ao mesmo tempo no computador, e isso pode ter ajudado na queda.

Falta medir em aparelho de verdade (#7): o computador mostra a nitidez, mas não diz se o celular aguenta.

Desde a #228 (Bike, Neve e Rasante) e a #230 (Resgate, Axolote, Desenhe, Drift na Serra e Samurai), esses oito jogos começam em 775x1677 ou mais (44% da tela), com bordas suavizadas. O Desenhe e Corra varia mais: ele mede o aparelho antes da corrida e pode começar menor em celular fraco.

## A regra

Já pronta no molde dos jogos novos (`criarNitidez`, em `jogos/comum/nitidez.ts`) e usada em Bike, Neve, Rasante, Drift na Serra, Samurai, Axolote e Defenda o Fogo. Dois jogos seguem a mesma ideia com controle próprio: o Resgate no Temporal, que também poupa o processador, e o Desenhe e Corra (`src/motor/render/governor.ts`). Voo na Costa já era nítido, e o Defenda o Fogo tem pontos grandes de propósito: os dois ficaram como estavam.

1. **Começar melhor e deixar cair.** Teto de 2 pontos no celular, com limite de cerca de 1,3 milhão de pontos no total (perto de 780x1688). Aparelho fraco desce sozinho.
2. **Ignorar o começo.** Não medir nos primeiros 3 segundos: a carga engasga e não diz nada sobre o aparelho.
3. **Deixar subir de novo**, um degrau por vez, quando o jogo anda liso por um tempo.
4. **Suavizar bordas.** Duas amostras no celular.
5. **Lembrar o que o aparelho aguentou**, para a partida seguinte já começar certa.
6. **Cortar primeiro o que ninguém nota:** sombra longe, reflexo, desfoque, partículas e distância do cenário. A nitidez é a última a cair.
7. **Devolver a nitidez se baixar não ajudar.** Um celular em economia de bateria fica preso em 30 quadros com qualquer imagem.

Não mexa em velocidade, regra, pontuação nem controle: melhorar a imagem não pode mudar a partida.

Os degraus do celular, do melhor ao mais leve:

| Degrau | Pontos no total | Teto por ponto da página | Bordas |
| --- | --- | --- | --- |
| 1 | 1,3 milhão | 2 | 2 amostras |
| 2 | 950 mil | 1,6 | 2 amostras |
| 3 | 650 mil | 1,25 | sem |
| 4 | 420 mil | 1 | sem |
| 5 | 240 mil | 0,8 | sem |

O computador tem um degrau antes, com todo o detalhe. Se pesar, ele perde o detalhe primeiro, e o detalhe só volta na próxima visita: remontar o cenário no meio da partida engasga.

## Passo a passo para um jogo novo

1. **Abra em tamanho de celular.** No Chrome, F12, ícone de celular, 390x844 e 3 pontos por ponto (DPR 3).
2. **Jogue 10 segundos e meça.** No console:

   ```js
   [...document.querySelectorAll('canvas')].map(c => `${c.width}x${c.height}, ${(c.width / c.clientWidth).toFixed(2)} por ponto`)
   ```

   Se o jogo desenha a cena em outro lugar e só copia para a tela, como o Defenda o Fogo, procure o tamanho no código.
3. **Olhe de perto.** Tire uma foto e amplie o personagem, um texto do cenário e uma linha inclinada.
4. **Confira que o jogo usa `criarNitidez`.** O molde já traz os degraus prontos. Em jogo adaptado de outro, ache o teto antigo: procure por `setPixelRatio`, `setSize`, `devicePixelRatio`, `antialias` e `samples`.
5. **Force a queda e a volta.** No F12, em Performance, deixe o processador 6 vezes mais lento por 20 segundos e depois normal. A nitidez precisa cair e voltar.
6. **Jogue 5 minutos em um celular de verdade.** Calor também derruba os quadros. Anote o aparelho em [testes-em-aparelhos.md](testes-em-aparelhos.md).
7. **Escreva o resultado na ficha do jogo**, com o tamanho desenhado e o aparelho.

**Passa se:**

- [ ] Desenha 1,7 ponto ou mais por ponto da página em celular comum, ou a ficha diz por que não
- [ ] Bordas suavizadas
- [ ] A nitidez cai em aparelho lento e volta quando sobra folga
- [ ] Os 3 primeiros segundos não contam
- [ ] Pelo menos 30 quadros por segundo no celular simples e perto de 60 em um comum
- [ ] Mesma velocidade, regras e pontuação com a imagem alta ou baixa
