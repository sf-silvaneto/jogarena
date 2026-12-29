# Do Lago ao Farol

## Em resumo

| | |
| --- | --- |
| O que é | Uma corrida contra cinco rivais em uma estrada de serra, com vilas, túneis, pontes e chuva |
| Categoria | Corrida |
| Onde funciona | Celular, computador e controle, todos "em teste" |
| Pontuação | Caminho (2.000), rivais deixados para trás (5.000), ritmo (2.000) e direção sem bater (1.000). Máximo de 10.000 |
| Peso | Cerca de 40 MB; no celular, cerca de 33 MB |
| Endereço | `/jogar/do-lago-ao-farol/` e página em `/jogos/do-lago-ao-farol/` |
| Tarefa | #246 |
| Situação | No ar desde 2026-12-27. Falta testar em iPhone, Android simples e controle de verdade (#7) |
| Comandos novos | #306: botão de consertar e voltar à pista no celular |

## Origem e licença

- **Original:** [Strada](https://github.com/Leonxlnx/Strada), de Leonxlnx e colaboradores, commit `49c6e86`
- **Licença:** MIT, conferida no repositório em 2026-12-27. Vale também para os modelos, as imagens e as duas músicas. O three.js vai junto, na mesma licença.
- **Avisos:** em `public/licencas.txt`.
- **Caminho escolhido:** adaptar, mantendo o conteúdo do original.

## Análise do jogo bruto

- **O que era bom:** imagem muito bonita, 60 quadros por segundo no computador e comandos de toque prontos.
- **O que pesava:** 80 MB para abrir e corridas de mais de 10 minutos.
- **O que faltava:** português, pontos, desafio e um motivo para voltar.

## O que mudou

**Saiu**

- As telas e os textos em inglês
- O modo foto, a garagem e a partida a dois

**Entrou**

- **Trechos:** a estrada de 24 km virou seis corridas de 4 km. A viagem inteira e o passeio continuam na partida livre.
- **Desafio do dia:** trecho, carro e clima iguais para todos.
- **Metade do peso:** modelos comprimidos sem perda e imagens menores no celular.
- **Opções:** música, marcha manual, rivais mais fortes e desfoque da velocidade.
- Ranking, oito conquistas com peças de avatar, missões, tutorial, pausa, volume, nitidez que se ajusta e limite diário

- **Ajuda nas curvas:** na corrida, o carro faz sozinho 40% da curva, e não 89%, como no original. No passeio, continua como era.

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-27, com a liberação do dono para os jogos da lista. Falta conferir no INPI.
- **Marca nos carros:** os modelos trazem escrito "Verona", marca inventada pelo original. Já existiu um carro com esse nome no Brasil, então ele não aparece em nenhum texto nosso.
- **Carro "Corsa 6S":** virou "Lince 6S", porque Corsa é nome de carro de verdade.

## Fases

- [x] 0. Escolha: o número 11 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [x] 7. Publicação: no ar

## Medições

Corridas simuladas, de 4 km:

| Quem joga | Pontos | Lugar |
| --- | --- | --- |
| Quem está começando | 3.400 a 5.000 | 5º ou 6º |
| Bom | 5.100 a 7.600 | 3º a 5º |
| Muito bom, com o carro mais rápido | 6.600 a 9.900 | 1º a 4º |

As metas do dia (3.500 a 4.000) saíram daí. São estimativas: ainda não houve gente jogando. Passo delle Aquile é o trecho mais difícil de vencer.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7)
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 7,8 s | 235 | 0 de 63, 0,0 s parado |
| Celular | 2,3 s | 240 | 0 de 63, 0,0 s parado |
| Celular simples | 9,2 s | 120 | 0 de 63, 0,0 s parado |

Fora do alvo no computador, por abrir em mais de 5 s. Segue na fila de otimização de [otimizar.md](../guias/otimizar.md).

## Como funciona por dentro

Em `jogos/do-lago-ao-farol/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, escolhas, desafio, ranking e tempo |
| `partida.ts` | Trechos, pontos, desafio do dia e o piloto dos testes |
| `comandos.ts` | Teclado, toque e controle |
| `jogo.css` | O painel do original, preso a `#painel`, e as telas |
| `estrada/` | O jogo do original: física, rivais, estrada, imagem, som e painel |

- **Modelos:** cada arquivo de `assets/modelos/` tem os bytes reordenados e comprimidos. Quem lê é `estrada/asset.js`.
- **Imagens:** no celular entram as que terminam em `-meia.webp`.
- **Fotos:** `npm run construir:teste` e depois `fotos-do-lago-ao-farol.mjs`, `artes.mjs`, `trailers.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-do-lago-ao-farol.mjs`; com números no fim, roda só essas provas.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-28 | #261 | A ajuda nas curvas caiu de 89% para 40% na corrida. Segurar só o acelerador passava da meta em quase metade dos desafios; agora, em 2 das 72 combinações de trecho, carro e clima |
| 2026-12-27 | #246 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
| 2026-12-29 | #310 | Regra publicada: o bônus sem bater zera e não fica negativo |
