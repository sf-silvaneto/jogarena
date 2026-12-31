# Pingue-Pongue Relâmpago

## Em resumo

| | |
| --- | --- |
| O que é | Tênis de mesa em 3D contra o computador, em um ginásio de clube |
| Categoria | Esporte |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | Um set de 11: ponto, rebatida e vitória, vezes o adversário e a velocidade. Cerca de 3 minutos |
| Peso | Menos de 1 MB |
| Endereço | `/jogar/pingue-pongue-relampago/` e página em `/jogos/pingue-pongue-relampago/` |
| Tarefa | #367 |
| Situação | No ar desde 2026-12-31. Falta testar em celular de verdade (#7) |

## Origem e licença

- **Original:** Hyper Ping Pong, de Danji Tosaka: `danjitosaka/hyper-ping-pong`, commit `6e20530edb9fc1ec79f848e0eb56fe76e24d007b`
- **Licença:** MIT, conferida em 31/12/2026 no `LICENSE`. Desenhos e sons são feitos em código. three.js, MIT
- **Caminho escolhido:** adaptar inteiro

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT | Aviso em `public/licencas.txt` e crédito na página |
| Marcas | Nome de federação nos textos | Tirar; nome próprio |
| Conteúdo | Esporte, sem violência | Manter |
| Dados | Nenhum | Nada |
| Peso | three.js por CDN | Servir junto do jogo; baixar o brilho em aparelho fraco |
| Aparelhos | Mouse e toque | Somar teclado e controle |
| Pontuação | O adversário alcançava quase toda bola | Deixar que ele erre |
| Código | Um arquivo de 3.271 linhas | Separar em `src/arena/` |

## O que mudou

**Saiu**

- Modo de gravação de propaganda, mouse travado, nome da federação e textos em inglês

**Entrou**

- Ranking, desafio do dia, oito conquistas, missões, tutorial, teclado, controle, volume e limite diário
- Chance de o adversário errar, que cresce com a força, o ângulo e o tamanho do rali e diminui do iniciante ao relâmpago
- Nitidez que se ajusta ao aparelho e câmera que recua com a tela em pé

## Cara da Jogarena

- **Nome:** escolhido por nós em 2026-12-31: Pingue-Pongue Relâmpago. Falta o dono confirmar e conferir no INPI.
- **Personagem do perfil:** o Pingo, a bolinha de faixa na testa, prêmio de quem faz 5.000 pontos em uma partida.
- **Fora do padrão:** nada.

## Fases

- [x] 0. Escolha: o número 123 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; falta celular de verdade
- [x] 7. Publicação: no ar

## Pendências

- Testar em celular de verdade (#7)
- Ajustar a chance de erro e as metas com gente jogando
- Conferir o nome no INPI

## Desempenho medido

`npm run medir pingue-pongue-relampago -- --anotar` preenche a tabela.

| Medido em 2026-12-31 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 0,8 s | 240 | 7 de 32, 0,3 s parado |
| Celular | 0,3 s | 240 | 7 de 32, 0,0 s parado |
| Celular simples | 0,7 s | 233 | 7 de 32, 0,0 s parado |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | Já vem do original: sombras, brilho, rastro da bola, faíscas e ondas na mesa |
| Comandos | Botão apertado um instante antes vale | Não cabe: a raquete segue o dedo o tempo todo, e o saque espera a pessoa |
| Resposta | Vibração, som e movimento em cada acerto e batida | Sons e tremor do original, mais vibração na rebatida e no ponto |
| Fluidez | Câmera e movimento sem tranco | A câmera do original, que acompanha sem salto |

## Como funciona por dentro

Em `jogos/pingue-pongue-relampago/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `arena/mesa.js` | A partida na mesa: bola, raquetes, adversário e câmera |
| `arena/fisica.js` | A conta da bola e os quatro adversários |
| `arena/cenario.js`, `arena/texturas.js`, `arena/efeitos.js` | Ginásio, mesa, telão, faíscas e rastro |
| `arena/som.js` | Sons do original |
| `partida.ts` | Pontos, saque, sets e sorte do dia |
| `comandos.ts` | Controle |
| `jogo.ts` | Telas, comandos, desafio, ranking e tempo |

- **Opções do endereço:** `#direto=1`, `#dia=NNNNN` e `#meta=NNNN`; nos testes, `#manual` e `#sem-cena=1`.
- **Chaves no aparelho:** `pingue-pongue-relampago.recorde`, `.rali`, `.nivel`, `.velocidade`, `.modo`, `.camera`, `.nitidez`, além das comuns.
- **Teste:** `ferramentas/testar/testar-pingue-pongue-relampago.mjs`.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-31 | #367 | Jogo criado e no ar |
