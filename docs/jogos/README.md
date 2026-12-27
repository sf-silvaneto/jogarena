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

## Na fila

Quem for escolhido ganha uma ficha e começa pela fase 0.

| Ideia | De onde parte | Cuidado |
| --- | --- | --- |
| Surfe | Do zero | A referência não tem licença |
| Ladeira | Do zero | A referência não tem licença |

### Candidatos

Escolhidos entre os 56 da [pesquisa de jogos abertos](../arquivo/Jogos-de-IA-para-a-Jogarena.docx) por acrescentar um tipo que ainda não temos e pedir pouco trabalho. **Nenhum foi aprovado nem testado**: a licença e o peso são os da pesquisa de 24/12/2026 e precisam ser conferidos de novo na fase 1.

| Ordem | Original | O que é | Por que combina | Cuidado |
| --- | --- | --- | --- | --- |
| 1 | Bunbetsu Beat | Separar o lixo no ritmo da música, em 90 segundos | Ritmo; já aceita semente, boa para o desafio do dia | Regras de reciclagem do Brasil; está em japonês |
| 2 | Pip & Pigment | Corrida sem fim por mundos de tinta | Fácil de entender, baixa cerca de 0,3 MB | Cenário próprio, para não parecer o original |
| 3 | Cafe Rush | Atender clientes antes que percam a paciência | Culinária; pontuação clara | Virar padaria ou lanchonete brasileira |
| 4 | Lamplight | Acertar o tempo com um botão só | Partida de 1 a 2 minutos, bom em celular simples | Mecânica simples: precisa de variedade |
| 5 | Disc Dogs | Frisbee de cachorros contra gatos | Esporte; dá para usar o Caramelo | Vitória por placar: criar uma pontuação que se compare |

## Abrir uma ficha

`npm run novo-jogo <id> "Nome do Jogo"` cria a ficha junto com o jogo ([o molde](../guias/novo-jogo.md#o-molde)). Só a ficha, para uma ideia ainda em estudo: copie [_modelo.md](_modelo.md) para `<id>.md`. Nos dois casos, acrescente uma linha aqui.
