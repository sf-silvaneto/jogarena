# Golfe das Capivaras

## Em resumo

| | |
| --- | --- |
| O que é | Golfe em três buracos curtos, com capivaras pelo campo |
| Categoria | Esporte |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | Birdie vale 160, par 100 e bogey 60; em uma tacada só, 400. Bola perto da bandeira soma até 30, e a última tacada de longe, até 40. Teto de 1.200 |
| Peso | De 1 a 1,5 MB por partida, conforme a paisagem |
| Endereço | `/jogar/golfe-das-capivaras/` e página em `/jogos/golfe-das-capivaras/` |
| Tarefa | #353 |
| Situação | No ar desde 2026-12-30. Falta testar em celular de verdade (#7) |

## Origem e licença

- **Original:** Fairway Golf Simulator 0.9.30, de Dustin Oberloh: `doberloh/fairway-golf-simulator`, commit `a9dfafb`
- **Licença:** MIT, conferida em 30/12/2026 no `LICENSE`. O `docs/ATTRIBUTION.md` do original diz que todos os modelos e texturas são do próprio autor: uma parte feita no Blender e outra, a das árvores, gerada no Meshy em plano que permite uso comercial
- **Caminho escolhido:** aproveitar partes. A física e o cenário são dele; as regras, os comandos, as capivaras e as telas são nossos

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT, com modelos do próprio autor | Aviso em `public/licencas.txt` e crédito na página |
| Marcas | Cita lançadores de bola de outras marcas | Tirar essa parte inteira |
| Conteúdo | Golfe, sem nada impróprio | Nada |
| Dados | Perfis, jogo online e arquivos no aparelho | Tirar; guardar pelas peças da Jogarena |
| Peso | 61 MB em um arquivo; de 4 a 10 milhões de triângulos por quadro | Gravar os campos prontos e simplificar os modelos |
| Aparelhos | Feito para computador; no celular, leva mais de um minuto para gerar o campo | Refazer os comandos para toque, teclado e controle |
| Pontuação | Tacadas: menos é melhor | Pontos contra o par, para caber no ranking |
| Código | Física separada da tela | Aproveitar em `src/bola/` |

## O que mudou

**Saiu**

- Torneios, jogo online, editor de campo, perfis, casas, estações do ano e os 18 buracos

**Entrou**

- **Partida curta:** três buracos, de par 3 e de par 4, em cerca de quatro minutos
- **Tacada em três toques:** começar, força e linha. O taco já vem escolhido
- **Capivara golfista**, de boné e camisa amarela, com madeira, ferro e putter na mão. O balanço acompanha a barra de força, e ela comemora a bola no buraco
- **Bandeira** de mastro listrado e número legível dos dois lados, que ondula com o vento. No putt ela fica até a bola chegar perto e então sobe
- **Capivaras** que pastam, sentam, olham a tacada e pulam quando a bola passa perto
- **Passeio** pelo buraco antes da primeira tacada, que dá para pular, e vista de cima
- Desafio do dia, ranking, oito conquistas com peças de avatar, missões, tutorial, volume e limite diário

A física da bola, o relevo, as cores, a luz e os modelos das plantas são os do original.

## Cara da Jogarena

- **Nome:** escolhido por nós em 2026-12-30. Falta o dono confirmar e conferir no INPI.
- **O que tem de nosso:** nome, capivaras, pontos, sons, textos e as telas no padrão do site.
- **Personagem do perfil:** a Bolinha de Golfe, prêmio de quem faz birdie nos três buracos.

## Fases

- [x] 0. Escolha: o número 19 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; falta celular de verdade
- [x] 7. Publicação: no ar

## Dificuldade

Pontos em 28 partidas simuladas por linha: o valor do meio e a faixa em que cai a metade das partidas.

| Quem joga | No meio | Metade das partidas |
| --- | --- | --- |
| Quem começa | 300 | de 210 a 320 |
| Quem já pratica | 400 | de 340 a 410 |
| Mão boa | 484 | de 410 a 500 |
| Craque | 495 | de 484 a 570 |

O tamanho do erro é uma estimativa nossa, e não medida em pessoas.

## Pendências

- Testar em celular de verdade, principalmente a Floresta Alta, a paisagem mais pesada (#7)
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

`npm run medir golfe-das-capivaras -- --anotar` preenche a tabela. Fora do alvo de [otimizar.md](../guias/otimizar.md)? Diga aqui por quê.

| Medido em 2026-12-30 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 1,0 s | 234 | 3 de 20, 0,0 s parado |
| Celular | 0,6 s | 239 | 3 de 20, 0,0 s parado |
| Celular simples | 1,4 s | 235 | 3 de 18, 0,0 s parado |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | Luz em degraus com sombra tingida, borda clara nas copas, listras de corte, areia com rastelo, tufos de mato e nuvens desenhadas. Longe, cada árvore é uma figura de dois triângulos |
| Comandos | Botão apertado um instante antes vale | A barra lê a hora do toque, e não a do quadro; vale no dedo, no mouse, no teclado e no controle |
| Resposta | Vibração, som e movimento em cada acerto e batida | Som e vibração na tacada, na mosca e no buraco; a câmera se aproxima um instante na batida; areia, água e grama respingam; confete no buraco; as capivaras pulam |
| Fluidez | Câmera e movimento sem tranco | A câmera desliza atrás da bola e deixa a bola sempre acima dos botões, em qualquer tela. As sombras saem uma vez por buraco, e as árvores trocam de modelo pelo tamanho na tela |

## Como funciona por dentro

Em `jogos/golfe-das-capivaras/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `bola/` | O voo, o quique e a rolagem do original. Não mude a conta: a mesma tacada tem de dar o mesmo resultado para todos |
| `campo.ts` | Lê um campo gravado e responde altura, chão, água e obstáculos |
| `partida.ts` | Os três buracos, os tacos, o vento, os pontos e os feitos |
| `barra.ts` | Os três toques |
| `cena.ts` | Chão, água, morros, árvores, tufos, bola e capivaras |
| `golfista.ts` | A capivara que joga, os três tacos e o balanço, que segue a barra |
| `pintura.ts` | Luz em degraus, curva de cor, nuvens e textura da grama |
| `camera.ts` | De onde se vê, a cada instante |
| `comandos.ts` | Mouse, dedo, teclado (Espaço ou Enter) e controle |
| `arquivos.ts` | Baixa só os três buracos e a paisagem da partida |
| `jogo.ts` | Telas, recados, placar, desafio, ranking e tempo |
| `som.ts` | Todos os sons, feitos em código |

- **Campos:** `ferramentas/campos-de-golfe.mjs` grava `assets/` e `campos.json` a partir da fonte do original. Leva cerca de um minuto.
- **Opções do endereço:** `#direto=1` começa a partida, `#dia=NNNNN` abre o desafio de um dia, `#meta=NNNN` abre um convite. Nos testes, `#manual` para o relógio.
- **Chaves no aparelho:** `golfe-das-capivaras.recorde`, `.passeio`, `.nitidez`, `.missoes`, `.desafio` e `.tutorial`, além das comuns.
- **Fotos:** `construir-golfe-das-capivaras.mjs --dev` e depois `fotos-golfe-das-capivaras.mjs`, `trailers.mjs`, `cenas-conquistas.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-golfe-das-capivaras.mjs`.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-30 | #353 | Jogo criado e no ar |
