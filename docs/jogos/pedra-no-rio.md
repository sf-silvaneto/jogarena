# Pedra no Rio

## Em resumo

| | |
| --- | --- |
| O que é | Atirar pedras chatas na água para elas quicarem, na beira de um rio ao pôr do sol |
| Categoria | Aventura |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | Soma dos quiques de cinco arremessos, cerca de 1 minuto |
| Peso | Menos de 1 MB |
| Endereço | `/jogar/pedra-no-rio/` e página em `/jogos/pedra-no-rio/` |
| Tarefa | #363 |
| Situação | No ar desde 2026-12-31. Falta testar em celular de verdade (#7) |

## Origem e licença

- **Original:** Skip It, de Alisina-ai: `Alisina-ai/skip-it`, commit `33c648e56f2f4be8858b6f214c6154319b826d7b`
- **Licença:** MIT, conferida em 31/12/2026 no `LICENSE`. Desenhos e sons são feitos em código. three.js, MIT
- **Caminho escolhido:** adaptar inteiro

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT | Aviso em `public/licencas.txt` e crédito na página |
| Marcas | Nenhuma | Nome próprio |
| Conteúdo | Um dinossauro esqueleto simpático atirando pedras | Manter |
| Dados | Ranking em servidor próprio e medição de visitas | Tirar os dois |
| Peso | Leve | Manter |
| Aparelhos | Toque e teclado | Somar controle |
| Pontuação | Um arremesso por vez | Partida de cinco arremessos |
| Código | JavaScript separado por assunto | Aproveitar a física, o rio, o personagem, as pedras e o som em `src/rio/` |

## O que mudou

**Saiu**

- Ranking, servidor e medição de visitas do original, e os textos em inglês

**Entrou**

- Cinco arremessos por partida, ranking, desafio do dia, oito conquistas, missões, tutorial, controle, volume e limite diário
- Nitidez que se ajusta ao aparelho

## Cara da Jogarena

- **Nome:** escolhido por nós em 2026-12-31: Pedra no Rio. Falta o dono confirmar e conferir no INPI.
- **Personagem do perfil:** o Ossinho, o dinossauro da margem, prêmio de quem faz 150 quiques em uma partida.
- **Fora do padrão:** as pedras raras são liberadas dentro do jogo pelo melhor arremesso, como no original.

## Fases

- [x] 0. Escolha: o número 122 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; falta celular de verdade
- [x] 7. Publicação: no ar

## Pendências

- Testar em celular de verdade (#7)
- Ajustar as metas com gente jogando
- Conferir o nome no INPI

## Desempenho medido

`npm run medir pedra-no-rio -- --anotar` preenche a tabela.

| Medido em 2026-12-31 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 1,0 s | 240 | 3 de 3, 0,3 s parado |
| Celular | 0,5 s | 240 | 3 de 3, 0,1 s parado |
| Celular simples | 0,9 s | 239 | 3 de 3, 0,0 s parado |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | Já vem do original: reflexos, respingos, céu que anoitece a cada arremesso e pedra com rastro |
| Comandos | Botão apertado um instante antes vale | Não cabe: a força começa quando o botão é apertado, e a mira pode ser mudada até soltar |
| Resposta | Vibração, som e movimento em cada acerto e batida | Sons do original, mais vibração no lançamento e em cada quique |
| Fluidez | Câmera e movimento sem tranco | A câmera do original |

## Como funciona por dentro

Em `jogos/pedra-no-rio/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `rio/fisica.js` | A conta de cada arremesso e a lista de pedras |
| `rio/rio.js`, `rio/cena.js`, `rio/personagem.js` | O desenho do rio, da margem e do personagem |
| `rio/pedras.js` | O desenho e a descrição das pedras, e a vitrine em 3D |
| `rio/som.js` | Sons e música do original |
| `partida.ts` | Cinco arremessos, soma e sorte do dia |
| `comandos.ts` | Controle |
| `jogo.ts` | Telas, arremesso, pedras, desafio, ranking e tempo |

- **Opções do endereço:** `#direto=1`, `#dia=NNNNN` e `#meta=NNNN`; nos testes, `#manual`.
- **Chaves no aparelho:** `pedra-no-rio.recorde`, `.melhor`, `.pedra`, `.nitidez`, além das comuns.
- **Teste:** `ferramentas/testar/testar-pedra-no-rio.mjs`.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-31 | #363 | Jogo criado e no ar |
| 2026-12-31 | #365 | Liberado em `public/_headers` o áudio silencioso que faz o iPhone tocar som com a chave de silencioso ligada |
