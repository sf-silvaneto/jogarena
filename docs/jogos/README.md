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
| [Kart dos Bichos](kart-dos-bichos.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Rali na Chuva](rali-na-chuva.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Robôs no Subsolo](robos-no-subsolo.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Do Lago ao Farol](do-lago-ao-farol.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Saltos no Cânion](saltos-no-canion.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Duelo de Dragões](duelo-de-dragoes.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |
| [Vida na Ilha](vida-na-ilha.md) | Pronto | Pronto | Pronto | Pronto | Faltam aparelhos de verdade | No ar |

## Na fila

Quem for escolhido ganha uma ficha e começa pela fase 0.

| Ideia | De onde parte | Cuidado |
| --- | --- | --- |
| Surfe | Do zero | A referência não tem licença |
| Ladeira | Do zero | A referência não tem licença |

### Candidatos

O dono escolheu 12 jogos da [pesquisa de jogos abertos](../arquivo/Jogos-de-IA-para-a-Jogarena.docx) e, em 2026-12-27, liberou todos, **na ordem dos números**. Todos têm licença MIT. O conteúdo do original fica, e só o que imita outra marca é trocado.

| Nº | Original | O que é | Situação | Cuidado |
| --- | --- | --- | --- | --- |
| 5 | Turbo Kart Rally | Kart com objetos | Virou [Kart dos Bichos](kart-dos-bichos.md) | |
| 7 | Rainline | Rali na chuva | Virou [Rali na Chuva](rali-na-chuva.md) | |
| 9 | Hollowcore | Tiro visto de cima | Virou [Robôs no Subsolo](robos-no-subsolo.md) | |
| 11 | Strada — Passo Sera | Estrada de 24 km | Virou [Do Lago ao Farol](do-lago-ao-farol.md) | Baixa 72 MB e caiu em tamanho de celular |
| 12 | Pip & Pigment | Corrida sem fim | Virou [Axolote na Tinta](axolote-na-tinta.md) | |
| 13 | Lowtrace | Voo rente ao chão | Virou [Rasante na Montanha](rasante-na-montanha.md) | |
| 15 | Dustwake | Descida de bicicleta com saltos | Virou [Saltos no Cânion](saltos-no-canion.md) | Parecido com Bike na Ladeira |
| 17 | Cota Cero | Descida de bicicleta | Virou [Bike na Ladeira](bike-na-ladeira.md) | |
| 18 | Rimefall | Snowboard | Virou [Manobras na Neve](manobras-na-neve.md) | |
| 20 | Dragon Aces | Combate aéreo em dragão | Virou [Duelo de Dragões](duelo-de-dragoes.md) | Feito para computador, 13,5 MB; tirar a parte online |
| 21 | Puddlewick Isle | Vida em uma ilha | Virou [Vida na Ilha](vida-na-ilha.md) | Sem partida curta nem pontos; vale um minijogo |
| 29 | Tidewater | Pesca em uma ilha | **O próximo** | Mais de 32 MB, sem toque |

**Descartados pelo dono, de vez:** 4, 6, 8, 10, 14, 16, 19 e do 22 ao 28. Não analise nem sugira de novo. Os números de 1 a 3 já viraram jogos, e os depois do 29 ainda não foram vistos.

## Abrir uma ficha

`npm run novo-jogo <id> "Nome do Jogo"` cria a ficha junto com o jogo ([o molde](../guias/novo-jogo.md#o-molde)). Só a ficha, para uma ideia ainda em estudo: copie [_modelo.md](_modelo.md) para `<id>.md`. Nos dois casos, acrescente uma linha aqui.
