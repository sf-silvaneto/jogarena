# Sinuca do Caramelo

## Em resumo

| | |
| --- | --- |
| O que é | Sinuca de bola 8 contra o computador ou contra um amigo no mesmo aparelho |
| Categoria | Esporte, a primeira |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | Cada bola sua vale 100, mais 50 por bola seguida; ganhar vale 300, 500 ou 800, conforme o adversário, mais 50 por bola que sobrou dele; falta tira 50. Teto de 5.000 |
| Peso | Cerca de 0,15 MB. Tudo é gerado em código |
| Endereço | `/jogar/sinuca-do-caramelo/` e página em `/jogos/sinuca-do-caramelo/` |
| Tarefa | #349 |
| Situação | No ar desde 2026-12-30. Falta testar em celular de verdade (#7) |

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

**Saiu**

- O nome, os links e a letra do original, e os nomes dos adversários em inglês
- A partida guardada para continuar depois: quem sai no meio fica com os pontos que já fez

**Entrou**

- **Pontos:** cada bola, as seguidas, a vitória e a falta, em `src/partida.ts`
- **Controle**, inclusive para mover a branca e dar efeito, e o teclado completo
- **Recados** em português: falta e motivo, vez, grupo de cada um e pontos da jogada. No celular em pé, eles ficam acima da mesa
- **O computador pensa à parte** (`pensador.worker.ts`), e a tela não trava na vez dele
- Desafio do dia, ranking, oito conquistas com peças de avatar, missões, tutorial, volume e limite diário

Física, regras, adversários, desenho e sons são os do original.

## Cara da Jogarena

- **Nome:** aprovado pelo dono em 2026-12-30. Falta conferir no INPI.
- **O que tem de nosso:** nome, textos, pontos, a mesa do dia e as telas no padrão do site.
- **Personagem do perfil:** a Bola Oito, prêmio de ganhar do Craque.
- **Fora do padrão:** a setinha do mouse fica à vista, porque é com ela que se mira.

## Fases

- [x] 0. Escolha: o número 193 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; falta celular de verdade
- [x] 7. Publicação: no ar

## Dificuldade

Em 28 partidas simuladas contra o Veterano, por jeito de jogar:

| Quem joga | Ganha | Pontos, do pior ao melhor | Chega a 400 | Chega a 600 |
| --- | --- | --- | --- | --- |
| Como o Novato | 1 de 28 | 50 a 1.100 | 14 | 9 |
| Como o Veterano | 14 de 28 | 250 a 2.600 | 27 | 24 |
| Como o Craque | 22 de 28 | 100 a 3.300 | 27 | 27 |

Uma partida tem de 13 a 43 tacadas.

## Pendências

- Testar em celular de verdade: a mira com o dedo, a barra do taco e o tempo que o computador leva para pensar (#7)
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

`npm run medir sinuca-do-caramelo -- --anotar` preenche a tabela. Fora do alvo de [otimizar.md](../guias/otimizar.md)? Diga aqui por quê.

| Medido em 2026-12-30 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 0,8 s | 239 | 0 de 0, 0,0 s parado |
| Celular | 0,4 s | 238 | 0 de 0, 0,0 s parado |
| Celular simples | 1,0 s | 237 | 0 de 0, 0,0 s parado |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | Já vem do original: bolas que giram, com sombra e brilho, e a luz do lustre no pano. A nitidez chega a 2,5 pontos no celular |
| Comandos | Botão apertado um instante antes vale | A mira já começa na bola mais fácil, e a seta ajusta fino antes de acelerar. Apertar antes da hora não vale de propósito: bateria sem mirar |
| Resposta | Vibração, som e movimento em cada acerto e batida | Vibra na tacada, na bola que cai, na falta e na vitória; cada batida soa conforme a força |
| Fluidez | Câmera e movimento sem tranco | O computador pensa à parte, e só é pintado de novo o que se mexe |

## Como funciona por dentro

Em `jogos/sinuca-do-caramelo/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `mesa/nucleo.js` | Física, regras e adversários do original. A mesma semente dá a mesma partida: não mude a conta |
| `mesa/cena.js` | O desenho da mesa, das bolas e do taco |
| `partida.ts` | De quem é a vez, os pontos e os feitos |
| `jogo.ts` | Telas, vez do computador, recados, placar, desafio, ranking e tempo |
| `comandos.ts` | Mouse, dedo, teclado e controle |
| `pensador.worker.ts` | A escolha da tacada do computador, fora da tela |

- **Opções do endereço:** `#direto=1` começa a partida, `#dia=NNNNN` abre o desafio de um dia, `#meta=NNNN` abre um convite. Nos testes, `#manual` para o relógio.
- **Chaves no aparelho:** `sinuca-do-caramelo.recorde`, `.nivel`, `.guia`, `.pano`, `.nitidez`, `.missoes`, `.desafio` e `.tutorial`, além das comuns.
- **Fotos:** `construir-sinuca-do-caramelo.mjs --dev` e depois `fotos-sinuca-do-caramelo.mjs`, `trailers.mjs`, `cenas-conquistas.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-sinuca-do-caramelo.mjs`.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-30 | #349 | Jogo criado e no ar |
