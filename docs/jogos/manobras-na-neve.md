# Manobras na Neve

## Em resumo

| | |
| --- | --- |
| O que é | Uma descida de snowboard, com balões para estourar e manobras nos saltos |
| Categoria | Aventura |
| Onde funciona | Computador. Celular e controle estão "em teste" |
| Pontuação | 30 por balão, 60 por meia volta, 150 por mortal, 300 por chegar, até 300 por não cair e até 600 pela rapidez. O servidor aceita até 8.000 |
| Peso | 0,5 MB |
| Endereço | `/jogar/manobras-na-neve/` e página em `/jogos/manobras-na-neve/` |
| Tarefa | #197 |
| Situação | No ar desde 2026-12-27. Falta testar em iPhone, Android simples e controle de verdade (#7) |

## Origem e licença

- **Original:** [Rimefall](https://github.com/ammosu/rimefall), de ammosu, commit `8ac6164`
- **Licença:** MIT, conferida no repositório em 2026-12-27. Vai junto o three.js (MIT).
- **Imagens, sons e mapa:** tudo é gerado em código, e a montanha é inventada. Não há dado de fora para creditar.
- **Avisos:** em `public/licencas.txt`.
- **Caminho escolhido:** adaptar, mantendo a montanha e a física.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT; não há imagem nem som em arquivo | Aviso publicado |
| Conteúdo | Uma queda acaba a descida | Voltar de pé |
| Pontos | Notas de juízes, difíceis de entender | Balões, manobras e rapidez |
| Percurso | Uma montanha com três descidas fixas | Três descidas, três tempos e balões do dia |
| Comandos | Um para cada giro, mortal e pegada | Um manche e um botão |
| Dados | Não envia nada nem usa endereço de fora | Manter |

## O que mudou

**Saiu**

- Esqui, adversários, juízes, replay, fotos, editor de descidas, telas e textos do original
- As marcas inventadas das placas, trocadas por Jogarena e pelos nossos bichos

**Entrou**

- **Balões:** sessenta por descida, em fileiras de cinco, para mostrar por onde ir.
- **Um botão:** no chão, segurar e soltar pula. No ar, segurar gira; com o comando para cima ou para baixo, dá um mortal. A manobra só começa se houver tempo de pousar e termina sozinha.
- **Volta de pé:** quem cai perde 60 do bônus de 300 e cerca de um segundo.
- **Ninguém fica preso:** quem para em uma pedra ou na grade volta para a descida, e a prancha puxa para o portão da chegada.
- **Três descidas:** Encosta Aberta, Fenda Azul e Crista dos Saltos. Na partida livre, a pessoa escolhe.
- **Desafio do dia:** descida, tempo e balões iguais para todos.
- **Opções:** desligar a música e a câmera que balança.
- Controle, ranking, oito conquistas com peças de avatar, tutorial, pausa, volume e limite diário

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-27, com a liberação do dono para os jogos recomendados. Uma busca rápida não achou outro jogo com esse nome; falta conferir no INPI.
- **Visual:** a montanha e a pessoa são as do original. Os balões, as placas e as telas são nossos.

## Fases

- [x] 0. Escolha: o quarto recomendado entre os 12 do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [x] 7. Publicação: no ar

## Medições

Valor do meio de 30 partidas simuladas por tipo de jogador:

| Quem joga | Pontos |
| --- | --- |
| Não mexe em nada | 1.630 |
| Começando | 2.110 |
| Comum | 2.770 |
| Bom | 3.685 |
| Ótimo | 4.568 |

As metas do dia (2.600 a 3.200) saíram daí. São estimativas: ainda não houve gente jogando.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7). É um dos jogos mais pesados para a placa de vídeo
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI
- Comparar em fotos com o original

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 3,2 s | 183 | 4 de 37, 0,1 s parado |
| Celular | 2,2 s | 213 | 4 de 35, 0,0 s parado |
| Celular simples | 7,6 s | 81 | 4 de 35, 0,0 s parado |

## Como funciona por dentro

Em `jogos/manobras-na-neve/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, avisos, desafio, ranking e tempo |
| `partida.ts` | As regras: descidas, balões, manobras, quedas, pontos e fim. Roda sem tela |
| `cena.js` | A imagem: montanha, luz, câmera, balões e os quatro níveis de qualidade |
| `comandos.ts` | Toque, teclado e controle |
| `mundo/` | Montanha, pessoa, física e som, vindos do Rimefall |

- **Desafio:** `planoDoDia`, em `partida.ts`, escolhe a descida, o tempo e os balões. Mudar isso, os pontos ou a física muda o desafio de quem já jogou hoje: faça de um dia para o outro.
- **Imagens:** `npm run construir:teste` e depois `fotos-manobras-na-neve.mjs`, `artes.mjs`, `trailers.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-manobras-na-neve.mjs`; com números no fim, roda só essas provas. Na versão de teste, `__jogo.robo(segundos)` desce sozinho.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #281 | Abre mais rápido, sem mudar o jogo: de 3,6 para 2,7 segundos no computador, com os programas de imagem preparados de uma vez |
| 2026-12-27 | #228 | Imagem mais nítida no celular (775x1677 em tela de 390x844) e bordas suaves; a nitidez cai, volta e fica lembrada pelo aparelho |
| 2026-12-27 | #197 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
| 2026-12-27 | #238 | Oito conquistas com cenas do jogo e só uma de pontos; a lendária dá o personagem: snowboarder |
