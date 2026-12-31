# Skate no Expediente

## Em resumo

| | |
| --- | --- |
| O que é | Skate em um banheiro, uma mesa e uma cozinha vinte vezes maiores que o personagem |
| Categoria | Aventura |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | Manobras emendadas em linha, mais 1.000 por compromisso, em dois minutos |
| Peso | Cerca de 9 MB na primeira fase, contando o motor de física |
| Endereço | `/jogar/skate-no-expediente/` e página em `/jogos/skate-no-expediente/` |
| Tarefa | #361 |
| Situação | No ar desde 2026-12-31. Falta testar em celular de verdade (#7) |

## Origem e licença

- **Original:** Big Butt Skateboarding, de Vladyslav Khrystych: `vkhrystych/big-butt-skateboarding`, commit `b111655`
- **Licença:** MIT, conferida em 31/12/2026 no `LICENSE`. Texturas, modelos e sons são feitos em código. Física Rapier, Apache 2.0
- **Caminho escolhido:** adaptar inteiro

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT | Aviso em `public/licencas.txt` e crédito na página |
| Marcas | Nenhuma | Nome próprio |
| Conteúdo | A piada é um traseiro enorme; tombos sem sangue | Reduzir o quadril (pedido do dono) |
| Dados | Só preferências no aparelho | Nada |
| Peso | 20 MB de modelos e luz, mais a física | Malha menos densa e compressão |
| Aparelhos | Teclado, controle e toque, em pé e deitado | Manter |
| Celular simples | 19 quadros por segundo | Aliviar |
| Pontuação | Linha de manobras, sem fim de partida | Partida de dois minutos |

## O que mudou

**Saiu**

- O traseiro gigante, o nome e os textos em inglês

**Entrou**

- Partida de dois minutos, ranking, desafio do dia, oito conquistas, missões, tutorial, volume e limite diário
- **Agenda na tela**, que abre e fecha

Os cômodos, a física, as manobras, os tombos, a roupa, a câmera e os sons são os do original.

## Cara da Jogarena

- **Nome:** escolhido por nós em 2026-12-31: Skate no Expediente. O personagem é o Seu Osvaldo. Falta o dono confirmar e conferir no INPI.
- **Personagem do perfil:** o Seu Osvaldo, prêmio de quem faz 15.000 pontos.
- **Fora do padrão:** os comandos da partida são os do original (dois polegares, mouse, teclado e controle).

## Fases

- [x] 0. Escolha: o número 93 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; falta celular de verdade
- [x] 7. Publicação: no ar

## Dificuldade

É o jogo mais difícil de dominar do site. O piloto dos testes, que rema e solta flips, faz uns 13 mil pontos com linhas muito longas; as metas do dia vão de 6 a 8 mil e precisam ser ajustadas com gente jogando.

## Pendências

- Testar em celular de verdade (#7)
- Ajustar as metas
- Conferir o nome no INPI

## Desempenho medido

`npm run medir skate-no-expediente -- --anotar` preenche a tabela. A abertura no computador passa dos 5 s (de 6 a 8 s nas medições): na primeira vez a placa compila uma centena de materiais, e reduzir isso mudaria o desenho do original.

| Medido em 2026-12-31 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 7,5 s | 110 | 33 de 105, 0,9 s parado |
| Celular | 1,7 s | 222 | 17 de 89, 0,0 s parado |
| Celular simples | 5,5 s | 35 | 17 de 89, 0,0 s parado |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | Já vem do original: luz indireta calculada, sombra do sol, reflexos, brilho e grão de filme |
| Comandos | Botão apertado um instante antes vale | Já vem do original: toque curto não se perde, e o pulo vale até um pouco depois da borda |
| Resposta | Vibração, som e movimento em cada acerto e batida | Sons sintetizados do original, mais vibração em manobra, compromisso e tombo |
| Fluidez | Câmera e movimento sem tranco | A câmera e a interpolação do original |

## Como funciona por dentro

Em `jogos/skate-no-expediente/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `motor/core/` | Os cômodos, a física do skate, as manobras e o tombo, sem desenho |
| `motor/gfx/` | Os cômodos, o personagem, a roupa, a luz e as texturas |
| `motor/cena.js` | Junta física, imagem, câmera e sons |
| `motor/input.js`, `motor/audio.js` | Comandos e sons do original |
| `regras/dias.js` | A agenda de cada cômodo |
| `partida.ts` | Tempo e pontos |
| `jogo.ts` | Telas, placar, desafio, ranking e tempo |

- **Opções do endereço:** `#direto=1`, `#dia=NNNNN` e `#meta=NNNN`; nos testes, `#manual`.
- **Chaves no aparelho:** `skate-no-expediente.recorde`, `.sala`, `.agenda`, `.nitidez`, além das comuns.
- **Modelos:** `node ferramentas/modelos-do-skate.mjs`.
- **Teste:** `ferramentas/testar/testar-skate-no-expediente.mjs`.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-31 | #361 | Jogo criado e no ar |
