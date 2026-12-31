# Cata-Certo

## Em resumo

| | |
| --- | --- |
| O que é | Separar o lixo reciclável que chega por uma esteira, em cinco caçambas |
| Categoria | Aventura |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | Pontos por item certo, com multiplicador de sequência. Um turno dura de 90 segundos a 2 minutos |
| Peso | Cerca de 0,8 MB |
| Endereço | `/jogar/cata-certo/` e página em `/jogos/cata-certo/` |
| Tarefa | #371 |
| Situação | No ar desde 2026-12-31. Falta testar em celular de verdade (#7) |

## Origem e licença

- **Original:** Recycling Sorter (PRESORT), de Jared Friedman: `snowmaker/recycling-sorter`, commit `69d4d2c64dc93c977b435c5912c9c06219dd7bc7`
- **Licença:** código MIT; arte e sons CC BY 4.0, conferidas em 31/12/2026. three.js, MIT. Sem fontes, imagens ou áudio de terceiros: tudo é desenhado e sintetizado em código
- **Caminho escolhido:** adaptar inteiro

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT e CC BY 4.0 | Aviso com as mudanças em `public/licencas.txt` e crédito na página |
| Marcas | Golden Gate, São Francisco e a empresa de coleta de lá | Trocar por uma cooperativa brasileira |
| Conteúdo | Separação de lixo, sem violência | Manter |
| Dados | Só o progresso no aparelho | Nada |
| Peso | three.js e código | Montar junto do jogo |
| Aparelhos | Mouse, teclado e toque | Somar controle |
| Pontuação | Pontos por turno | Levar ao ranking |
| Código | Módulos em JavaScript | Guardar em `src/usina/` e ligar por `jogo.ts` |

## O que mudou

**Saiu**

- Textos em inglês, referências a São Francisco e o atalho próprio de som

**Entrou**

- Telas, tutorial, pausa, volume e limite diário da Jogarena
- Controle, ranking, desafio do dia, oito conquistas e missões
- Shaders preparados no carregamento, para o turno não travar

## Cara da Jogarena

- **Nome:** escolhido por nós em 2026-12-31: Cata-Certo; o lugar é a Cooperativa Rio Limpo. Falta o dono confirmar e conferir no INPI.
- **Personagem do perfil:** a Dora, prêmio de quem faz 5.000 pontos em um turno.
- **Fora do padrão:** o álbum de achados e o quadro de turnos são os do original, abertos por botões na abertura.

## Fases

- [x] 0. Escolha: o número 125 da lista do dono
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

`npm run medir cata-certo -- --anotar` preenche a tabela. No computador ficam cerca de 17 programas de imagem sem preparo (menos de meio segundo somado, em paradas curtas), acima do alvo de 10 ou 250 ms: são a lupa, os efeitos da equipe e variações de itens que o original só monta quando aparecem. Preparar todos pediria mudar o motor. No celular a meta é cumprida.

| Medido em 2026-12-31 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 3,8 s | 190 | 17 de 69, 0,4 s parado |
| Celular | 1,5 s | 221 | 17 de 67, 0,0 s parado |
| Celular simples | 6,3 s | 39 | 17 de 67, 0,0 s parado |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | Já vem do original: sombras suaves, luz quente, reflexos e brilho no item aceso |
| Comandos | Botão apertado um instante antes vale | Já vem do original: o item aceso espera a escolha e o arrasto perdoa soltar perto da caçamba |
| Resposta | Vibração, som e movimento em cada acerto e batida | Sons, faíscas e reação das caçambas, do original |
| Fluidez | Câmera e movimento sem tranco | Câmera parada e esteira contínua, com os programas preparados no carregamento |

## Como funciona por dentro

Em `jogos/cata-certo/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `usina/` | O jogo do original: esteira, itens, turnos, álbum, equipe e sons |
| `jogo.ts` | Liga a usina às telas, ao ranking, ao desafio e ao tempo |
| `comandos.ts` | Controle |
| `partida.ts` | Pontos e sorte do dia |

- **Opções do endereço:** `#direto=1`, `#dia=NNNNN` e `#meta=NNNN`; nos testes, `#manual` e `#toque`.
- **Chaves no aparelho:** `cata-certo.recorde` e as demais com o prefixo `cata-certo.`, além das comuns.
- **Teste:** `ferramentas/testar/testar-cata-certo.mjs`.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-31 | #371 | Jogo criado e no ar |
