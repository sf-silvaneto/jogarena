# Sapo Estagiário

## Em resumo

| | |
| --- | --- |
| O que é | Um sapo sobe um paredão de 116 metros usando só a língua |
| Categoria | Aventura |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | 10 por metro, mais o bônus do topo. Cerca de 10 minutos |
| Peso | Cerca de 1,3 MB |
| Endereço | `/jogar/sapo-estagiario/` e página em `/jogos/sapo-estagiario/` |
| Tarefa | #369 |
| Situação | No ar desde 2026-12-31. Falta testar em celular de verdade (#7) |

## Origem e licença

- **Original:** Gary vs. Gravity, de UESTC-NAD: `AIhubmix/made-in-cloud`, pasta `games/gary-vs-gravity`, commit `7849812b20a4c3944452c57d4a4ac20004166324`
- **Licença:** MIT, conferida em 31/12/2026. Texturas de pedra do Poly Haven (CC0). Sons feitos em código. three.js, MIT
- **Caminho escolhido:** adaptar inteiro

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT e CC0 | Aviso em `public/licencas.txt` e crédito na página |
| Marcas | Piadas com empresas e botão de rede social | Traduzir sem nomes e tirar o botão |
| Conteúdo | Quedas de desenho animado | Manter |
| Dados | Nenhum | Nada |
| Peso | Texturas e three.js | Servir junto do jogo; baixar a resolução em aparelho fraco |
| Aparelhos | Mouse | Somar toque, teclado e controle |
| Pontuação | Só o tempo até o topo | Contar a altura, para toda partida pontuar |
| Código | Três arquivos | Separar em `src/morro/` |

## O que mudou

**Saiu**

- Botão de publicar em rede social, nome do site de origem na tela e textos em inglês

**Entrou**

- Toque, teclado e controle
- Ranking, desafio do dia, oito conquistas, missões, tutorial, volume e limite diário
- Modo com descanso, fora do ranking
- Nitidez que se ajusta ao aparelho

## Cara da Jogarena

- **Nome:** escolhido por nós em 2026-12-31: Sapo Estagiário; o sapo se chama Zé. Falta o dono confirmar e conferir no INPI.
- **Personagem do perfil:** o Zé, prêmio de quem faz 2.500 pontos em uma escalada.
- **Fora do padrão:** a partida não tem relógio de fim; acaba no topo ou quando a pessoa desiste.

## Fases

- [x] 0. Escolha: o número 298 da lista do dono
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

`npm run medir sapo-estagiario -- --anotar` preenche a tabela.

| Medido em 2026-12-31 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 1,9 s | 239 | 4 de 16, 0,4 s parado |
| Celular | 1,2 s | 238 | 4 de 16, 0,0 s parado |
| Celular simples | 4,6 s | 221 | 4 de 16, 0,0 s parado |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | Já vem do original: sombras, névoa, neve, poeira e nuvens |
| Comandos | Botão apertado um instante antes vale | Não cabe: a língua sai na hora do toque, e a mira mostra antes onde ela gruda |
| Resposta | Vibração, som e movimento em cada acerto e batida | Sons, falas e tremor do original, mais vibração nas quedas |
| Fluidez | Câmera e movimento sem tranco | A câmera do original, que acompanha o sapo sem salto |

## Como funciona por dentro

Em `jogos/sapo-estagiario/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `morro/montanha.js` | A forma do paredão, os objetos presos e as placas |
| `morro/escalada.js` | O sapo, a língua, a física, os pombos e as falas |
| `morro/sapo.js`, `morro/cena.js` | O desenho do sapo e da cena |
| `morro/som.js` | Sons do original |
| `partida.ts` | Pontos, cargo e sorte do dia |
| `comandos.ts` | Controle |
| `jogo.ts` | Telas, comandos, desafio, ranking e tempo |

- **Opções do endereço:** `#direto=1`, `#dia=NNNNN` e `#meta=NNNN`; nos testes, `#manual` e `#sem-cena=1`.
- **Chaves no aparelho:** `sapo-estagiario.recorde`, `.altura`, `.modo`, `.nitidez`, além das comuns.
- **Teste:** `ferramentas/testar/testar-sapo-estagiario.mjs`.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-31 | #369 | Jogo criado e no ar |
