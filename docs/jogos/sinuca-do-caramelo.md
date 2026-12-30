# Sinuca do Caramelo

## Em resumo

| | |
| --- | --- |
| O que é | Sinuca de bola 8 contra o computador ou contra um amigo no mesmo aparelho |
| Categoria | A decidir na fase 5: não há categoria de jogo de mesa |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | Cada bola sua vale 100, mais 50 por bola seguida; ganhar vale 500, mais 50 por bola que sobrou do adversário; falta tira 50 |
| Endereço | `/jogar/sinuca-do-caramelo/` |
| Tarefa | #349 |
| Situação | Em construção, na fase 2 de [novo-jogo.md](../guias/novo-jogo.md) |

## Origem e licença

- **Original:** 8-Ball Pool, da coleção GPTGames, de Tobias Müller: `TobiasMue91/tobiasmue91.github.io`, arquivo `games/8-ball.html`, commit `22b8dac`
- **Licença:** MIT, conferida em 30/12/2026 no `LICENSE.txt` do repositório. Imagens e sons são feitos em código. A letra vinha do Google Fonts e saiu
- **Caminho escolhido:** adaptar inteiro. A mesa, a física e os adversários são bons, leves e já funcionam no celular

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT, sem arquivo de terceiros | Aviso em `public/licencas.txt` e crédito na página |
| Marcas | O nome é marca de outro jogo | Nome próprio: Sinuca do Caramelo |
| Conteúdo | Um adversário se chama "The Barfly", o frequentador de bar | Novato, Veterano e Craque |
| Dados | Só guarda no aparelho; links para o site do autor | Tirar os links; guardar pelas peças da Jogarena |
| Peso | 126 KB, sem baixar mais nada | Nada a comprimir |
| Aparelhos | Mouse, toque e parte do teclado; em pé e deitado. Sem controle | Fazer o controle e completar o teclado |
| Pontuação | Só vitória ou derrota, em 13 a 43 tacadas | Criar os pontos e a mesa do dia |
| Código | Física separada da tela e igual com a mesma semente | Aproveitar como está, em `src/mesa/nucleo.js` |

## O que mudou

**Saiu:** nome, links e letra do original.

**Entrou:** pontuação e feitos, em `src/partida.ts`. O resto entra nas próximas fases.

## Cara da Jogarena

O que ele tem de nosso: o nome e, nas próximas fases, as telas, os textos e o desafio do dia.

O que foge de [padrao-dos-jogos.md](../guias/padrao-dos-jogos.md), e por quê: a decidir.

## Fases

- [x] 0. Escolha
- [x] 1. Análise do bruto
- [ ] 2. Base rodando
- [ ] 3. Melhorias
- [ ] 4. Cara da Jogarena
- [ ] 5. Portal
- [ ] 6. Testes
- [ ] 7. Publicação e depois

## Pendências

## Desempenho medido

`npm run medir sinuca-do-caramelo -- --anotar` preenche a tabela. Fora do alvo de [otimizar.md](../guias/otimizar.md)? Diga aqui por quê.

| Medido em | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | |
| Comandos | Botão apertado um instante antes vale | |
| Resposta | Vibração, som e movimento em cada acerto e batida | |
| Fluidez | Câmera e movimento sem tranco | |

## Como funciona por dentro

Montagem, arquivos principais, opções do endereço e chaves guardadas no aparelho.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
