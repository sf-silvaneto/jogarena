# Xadrez de Caderno

## Em resumo

| | |
| --- | --- |
| O que é | Problemas de xadrez contra o relógio, ou uma partida de xadrez ou xadrez chinês |
| Categoria | Estratégia |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | Problemas: 100 a 300 pontos, com bônus de sequência, em 3 minutos e 3 chances. O ranking conta só os problemas |
| Peso | Cerca de 0,7 MB |
| Endereço | `/jogar/xadrez-de-caderno/` e página em `/jogos/xadrez-de-caderno/` |
| Tarefa | #373 |
| Situação | No ar desde 2026-12-31. Falta testar em celular de verdade (#7) |

## Origem e licença

- **Original:** Paper Generals, de hehehai: `hehehai/papergenerals`, commit `5d720493b1f7946b33a0a9d9d1b37aba87cfcf1e`
- **Licença:** código Apache-2.0 (com NOTICE); peças Forest Friends CC BY 4.0; chess.js BSD-2; problemas do Lichess CC0; three.js MIT. Conferidas em 31/12/2026
- **Caminho escolhido:** aproveitar partes. Os outros conjuntos de peças, adesivos, ilustrações, textos, nome e logo são reservados

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | Apache-2.0, CC BY 4.0 e partes reservadas | Trazer só o que é livre, com avisos |
| Marcas | Nome e logo próprios | Nome nosso |
| Conteúdo | Xadrez e xadrez chinês | Manter |
| Dados | Contas e salas on-line | Não trazer |
| Peso | App web grande | Recortar regras e computador |
| Aparelhos | Mouse e toque | Somar teclado e controle |
| Pontuação | Nenhuma | Criar os problemas contra o relógio |
| Código | TypeScript | Guardar o recorte em `src/regras/` |

## O que mudou

**Saiu**

- Salas on-line, contas, conversa, textos e artes reservadas

**Entrou**

- Tabuleiro 3D em folha de caderno
- Problemas contra o relógio, com desafio do dia igual para todos
- Telas, tutorial, pausa, volume, limite diário, controle, ranking, conquistas e missões

## Cara da Jogarena

- **Nome:** escolhido por nós em 2026-12-31: Xadrez de Caderno. Falta o dono confirmar e conferir no INPI.
- **Personagem do perfil:** a Nina, prêmio de quem faz 3.000 pontos nos problemas.
- **Fora do padrão:** a partida contra o computador ou um amigo não tem pontuação no ranking.

## Fases

- [x] 0. Escolha: o número 48 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; falta celular de verdade
- [x] 7. Publicação: no ar

## Pendências

- Testar em celular de verdade (#7)
- Ajustar as metas e a ordem dos problemas com gente jogando
- Conferir o nome no INPI

## Desempenho medido

`npm run medir xadrez-de-caderno -- --anotar` preenche a tabela. Dentro dos alvos de [otimizar.md](../guias/otimizar.md).

| Medido em 2026-12-31 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 0,9 s | 240 | 4 de 4, 0,2 s parado |
| Celular | 0,4 s | 240 | 4 de 4, 0,1 s parado |
| Celular simples | 0,8 s | 240 | 4 de 4, 0,0 s parado |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | Peças em pé com sombra, papel riscado e hachura desenhados no carregamento |
| Comandos | Botão apertado um instante antes vale | Jogo por turnos: o toque vale pela peça desenhada ou pela casa, e o cursor lembra o lugar |
| Resposta | Vibração, som e movimento em cada acerto e batida | Som e vibração em escolher, jogar, capturar e xeque; a peça pula até a casa |
| Fluidez | Câmera e movimento sem tranco | Câmera parada, o computador pensa em outro fio e só redesenha quando algo muda |

## Como funciona por dentro

Em `jogos/xadrez-de-caderno/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `regras/` | Recorte do original: regras dos dois xadrezes e o computador |
| `problemas.json` | Os problemas do Lichess escolhidos pelo original |
| `partida.ts` | Modos, pontos e ordem dos problemas do dia |
| `tabuleiro.ts` | O tabuleiro e as peças em three.js |
| `maquina.worker.ts` | O computador, em outro fio |
| `jogo.ts` e `comandos.ts` | Telas, toque, teclado, controle, ranking e tempo |

- **Opções do endereço:** `#direto=1`, `#dia=NNNNN` e `#meta=NNNN`; nos testes, `#manual`.
- **Chaves no aparelho:** `xadrez-de-caderno.recorde`, `xadrez-de-caderno.modo`, `xadrez-de-caderno.rival` e as comuns.
- **Teste:** `ferramentas/testar/testar-xadrez-de-caderno.mjs`.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-31 | #373 | Jogo criado e no ar |
