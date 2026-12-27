# Jogos

Uma ficha por jogo. O caminho completo, com o que cada fase pede, está em [novo-jogo.md](../guias/novo-jogo.md).

## No ar

| Jogo | 0 a 2: base | 3: melhorias | 4: nossa cara | 5: portal | 6: testes | 7: publicação |
| --- | --- | --- | --- | --- | --- | --- |
| [Defenda o Fogo](defenda-o-fogo.md) | Pronto | Pronto | Pronto | Pronto | Faltam iPhone e Android simples | No ar |
| [Drift na Serra](drift-na-serra.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Drift no Lago](drift-no-lago.md) | Pronto | Pronto | Em parte: cenário e carro são do original | Pronto | Faltam outros computadores | No ar |
| [Resgate no Temporal](resgate-no-temporal.md) | Pronto | Pronto | Pronto | Pronto | Faltam iPhone e Android simples | No ar |
| [Desenhe e Corra](desenhe-e-corra.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Samurai Saltador](samurai-saltador.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Voo na Costa](voo-na-costa.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Axolote na Tinta](axolote-na-tinta.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Bike na Ladeira](bike-na-ladeira.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Rasante na Montanha](rasante-na-montanha.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Manobras na Neve](manobras-na-neve.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |

## Na fila

Quem for escolhido ganha uma ficha e começa pela fase 0.

| Ideia | De onde parte | Cuidado |
| --- | --- | --- |
| Surfe | Do zero | A referência não tem licença |
| Ladeira | Do zero | A referência não tem licença |

### Candidatos

O dono escolheu 12 jogos da [pesquisa de jogos abertos](../arquivo/Jogos-de-IA-para-a-Jogarena.docx) e descartou os outros até o 29. Foram analisados em 2026-12-27: todos têm licença MIT e foram abertos em tamanho de computador e de celular, só até a tela de abertura. O Pip & Pigment (12) virou [Axolote na Tinta](axolote-na-tinta.md), o Cota Cero (17), [Bike na Ladeira](bike-na-ladeira.md), o Lowtrace (13), [Rasante na Montanha](rasante-na-montanha.md), e o Rimefall (18), [Manobras na Neve](manobras-na-neve.md). Eram os quatro recomendados, já liberados pelo dono. **Os outros só entram com o sim dele.**

| Ordem | Nº | Original | O que é | Baixa | Cuidado |
| --- | --- | --- | --- | --- | --- |
| Depois | 15 | Dustwake | Descida de bicicleta com saltos | | Parecido com Bike na Ladeira |
| Depois | 7 | Rainline | Rali na chuva | | Está em chinês; já há três corridas |
| Depois | 5 | Turbo Kart Rally | Kart com itens | | Lembra demais Mario Kart; falta toque |
| Depois | 21 | Puddlewick Isle | Vida em uma ilha | | Sem partida curta nem pontos; vale só um minijogo |
| Depois | 20 | Dragon Aces | Combate aéreo em dragão | 13,5 MB | Feito para computador; tirar a parte online |
| Não | 9 | Hollowcore | Tiro visto de cima | | Armas e mortes, e crianças vão jogar |
| Não | 11 | Strada — Passo Sera | Estrada de 24 km | 72 MB | Caiu em tamanho de celular |
| Não | 29 | Tidewater | Pesca em uma ilha | Mais de 32 MB | Sem toque; pede placa de vídeo boa |

## Abrir uma ficha

`npm run novo-jogo <id> "Nome do Jogo"` cria a ficha junto com o jogo ([o molde](../guias/novo-jogo.md#o-molde)). Só a ficha, para uma ideia ainda em estudo: copie [_modelo.md](_modelo.md) para `<id>.md`. Nos dois casos, acrescente uma linha aqui.
