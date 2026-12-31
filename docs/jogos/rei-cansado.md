# Rei Cansado

## Em resumo

| | |
| --- | --- |
| O que é | Xadrez ao contrário: vence quem levar o xeque-mate |
| Categoria | Estratégia |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | Desafios: 100 ou 300 pontos, com bônus de sequência, em 3 minutos e 3 chances. O ranking conta só os desafios |
| Peso | Cerca de 0,4 MB |
| Endereço | `/jogar/rei-cansado/` e página em `/jogos/rei-cansado/` |
| Tarefa | #375 |
| Situação | No ar desde 2026-12-31. Falta testar em celular de verdade (#7) |

## Origem e licença

- **Original:** King Betrayer: Inverse Chess, de Tomazella Games: `TomazellaGames/inverse-chess`, commit `e21c3d77ff07112c762b4a3376eb28f99256179f`
- **Licença:** código MIT; a música e o logo ficam fora. three.js, MIT. Conferidas em 31/12/2026
- **Caminho escolhido:** só a ideia. Feito do zero, em TypeScript

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT no código; música e logo de fora | Não usar música nem logo |
| Marcas | Nome e logo do autor | Nome nosso |
| Conteúdo | Xadrez invertido | Manter a ideia |
| Dados | Só cores e volume no aparelho | Nada |
| Peso | Exportação do Godot, pesada para celular simples | Refazer em three.js |
| Aparelhos | Mouse e toque | Somar teclado e controle |
| Pontuação | Nenhuma | Criar os desafios |
| Código | GDScript | Reescrever |

## O que mudou

**Saiu**

- O código em Godot, a música, o logo e as cores à escolha

**Entrou**

- Desafios de mate ao contrário, gerados e conferidos, com desafio do dia
- Três níveis de computador e o modo com um amigo
- Peças torneadas em código e reis de touca de dormir
- Telas, tutorial, pausa, volume, limite diário, controle, ranking, conquistas e missões

## Cara da Jogarena

- **Nome:** escolhido por nós em 2026-12-31: Rei Cansado. Falta o dono confirmar e conferir no INPI.
- **Personagem do perfil:** o Rei Bocejo, prêmio de quem faz 3.000 pontos nos desafios.
- **Fora do padrão:** a partida contra o computador ou um amigo não tem pontuação no ranking.

## Fases

- [x] 0. Escolha: o número 43 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; falta celular de verdade
- [x] 7. Publicação: no ar

## Pendências

- Testar em celular de verdade (#7)
- Ajustar as metas e a força do computador com gente jogando
- Conferir o nome no INPI

## Desempenho medido

`npm run medir rei-cansado -- --anotar` preenche a tabela. Dentro dos alvos de [otimizar.md](../guias/otimizar.md); no celular simples fica em 42 quadros por segundo, por causa das peças com luz.

| Medido em 2026-12-31 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 2,5 s | 240 | 0 de 4, 0,0 s parado |
| Celular | 1,0 s | 239 | 0 de 4, 0,0 s parado |
| Celular simples | 4,2 s | 42 | 0 de 4, 0,0 s parado |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | Peças torneadas com luz e sombra pintada; madeira desenhada no carregamento |
| Comandos | Botão apertado um instante antes vale | Jogo por turnos: o toque vale pela casa, e o cursor lembra o lugar |
| Resposta | Vibração, som e movimento em cada acerto e batida | Som e vibração em escolher, jogar, capturar e xeque; a peça pula e a capturada tomba |
| Fluidez | Câmera e movimento sem tranco | Câmera parada, programas prontos na abertura e o computador em outro fio |

## Como funciona por dentro

Em `jogos/rei-cansado/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `regras/xadrez.ts` | As regras do xadrez |
| `regras/avesso.ts` | O mate obrigado dos desafios e o computador |
| `desafios.json` | Os desafios, gerados por `ferramentas/desafios-do-rei.mjs` |
| `partida.ts` | Modos, pontos e ordem dos desafios do dia |
| `tabuleiro.ts` | O tabuleiro e as peças em three.js |
| `maquina.worker.ts` | O computador, em outro fio |
| `jogo.ts` e `comandos.ts` | Telas, toque, teclado, controle, ranking e tempo |

- **Opções do endereço:** `#direto=1`, `#dia=NNNNN` e `#meta=NNNN`; nos testes, `#manual`.
- **Chaves no aparelho:** `rei-cansado.recorde`, `rei-cansado.modo`, `rei-cansado.rival` e as comuns.
- **Teste:** `ferramentas/testar/testar-rei-cansado.mjs`.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-31 | #375 | Jogo criado e no ar |
