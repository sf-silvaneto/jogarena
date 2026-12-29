# Bike na Ladeira

## Em resumo

| | |
| --- | --- |
| O que é | Uma descida de bicicleta por ruas de Valparaíso, com estrelas e manobras |
| Categoria | Corrida |
| Onde funciona | Computador. Celular e controle estão "em teste" |
| Pontuação | 30 por estrela, 150 por manobra, até 1.500 pela rapidez e 500 pelo caminho. O máximo possível é 6.350 |
| Peso | 0,9 MB |
| Endereço | `/jogar/bike-na-ladeira/` e página em `/jogos/bike-na-ladeira/` |
| Tarefa | #193 |
| Situação | No ar desde 2026-12-27. Falta testar em iPhone, Android simples e controle de verdade (#7) |

## Origem e licença

- **Original:** [Cota Cero](https://github.com/ammosu/cota-cero), de ammosu, commit `d742e89`
- **Licença do código:** MIT, conferida no repositório em 2026-12-27. Vai junto o three.js (MIT).
- **Licença do mapa:** ruas e casas são do OpenStreetMap, na ODbL. O crédito aparece na página do jogo, e a base em `src/mundo/data/` continua nessa licença. O relevo é do Terrain Tiles, de fontes públicas.
- **Avisos:** todos em `public/licencas.txt`.
- **Caminho escolhido:** adaptar, mantendo a cidade e a física.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT para o código e ODbL para o mapa; não há imagem nem som em arquivo | Avisos publicados |
| Conteúdo | O ciclista cai e balança. Nada violento | Manter |
| Pontos | Só o tempo da descida | Estrelas, manobras e rapidez |
| Percurso | Dois morros, sempre iguais | Cinco descidas, com ladeira e estrelas do dia |
| Comandos | Muitos: pedal, dois freios, peso e duas manobras | Virar, frear e manobra |
| Dados | Não envia nada nem usa endereço de fora | Manter |

## O que mudou

**Saiu**

- Replay, fantasma, editor de bicicleta, telas, textos e nome do original

**Entrou**

- **Estrelas:** cem por descida, em trilhas de cinco, nos lados da rua e longe de carros e portas.
- **Cinco descidas:** dois morros, com largadas em alturas diferentes. Na partida livre, a pessoa escolhe.
- **Desafio do dia:** ladeira, luz e estrelas iguais para todos.
- **Pedal sozinho e ajuda para virar:** a ajuda aumenta depois de uma queda e perto de portas estreitas.
- **Batidas mais leves:** raspar na parede só atrasa.
- **Avisos curtos:** "Salto!" e "Freie!" a tempo de reagir. As setas no chão ficam vermelhas em curva fechada.
- **Opções:** desligar a música e a câmera que balança.
- Controle, ranking, oito conquistas com peças de avatar, tutorial, pausa, volume e limite diário

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-27, com a liberação do dono para os jogos recomendados. Uma busca rápida não achou outro jogo com esse nome exato; falta conferir no INPI.
- **Visual:** a cidade é a do original. As faixas da prova, a camisa e a bicicleta levam o nome Jogarena. As telas são as nossas.

## Fases

- [x] 0. Escolha: o segundo recomendado entre os 12 do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [x] 7. Publicação: no ar

## Medições

Partidas simuladas em 25 desafios, com `node ferramentas/trechos-da-ladeira.mjs`:

| Quem joga | Duração | Quedas | Estrelas | Pontos |
| --- | --- | --- | --- | --- |
| Não mexe em nada | 79 s | 1 | 14 | 2.267 |
| Começando | 120 s | 6 | 57 | 2.653 |
| Comum | 108 s | 4 | 69 | 3.511 |
| Bom | 92 s | 2 | 83 | 4.656 |
| Ótimo | 87 s | 1 | 93 | 5.162 |

As metas do dia (3.200 a 3.900) saíram daí. São estimativas: ainda não houve gente jogando. Na memória, o jogo usa de 108 a 128 MB no computador e não cresce ao trocar de ladeira.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7). É um dos jogos mais pesados para a placa de vídeo
- Ajustar metas e quedas depois que mais gente jogar
- Conferir o nome no INPI
- Comparar em fotos com o original

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 5,6 s | 239 | 8 de 41, 1,3 s parado |
| Celular | 3,9 s | 240 | 8 de 41, 0,5 s parado |
| Celular simples | 13,5 s | 98 | 8 de 41, 0,4 s parado |

Fora do alvo no computador, por pouco. Segue na fila de otimização de [otimizar.md](../guias/otimizar.md).

## Como funciona por dentro

Em `jogos/bike-na-ladeira/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, avisos, desafio, ranking e tempo |
| `partida.ts` | As regras: trechos, estrelas, manobras, pontos e fim. Roda sem tela |
| `cena.js` | A imagem: cidade, luz, câmera e os quatro níveis de qualidade |
| `comandos.ts` | Toque, teclado e controle |
| `mundo/` | Cidade, bicicleta, física, torcida e som, vindos do Cota Cero |

- **Desafio:** `planoDoDia`, em `partida.ts`, escolhe a ladeira, a luz e as estrelas. Mudar isso, os pontos ou a física muda o desafio de quem já jogou hoje: faça de um dia para o outro.
- **Imagens:** `npm run construir:teste` e depois `fotos-bike-na-ladeira.mjs`, `artes.mjs`, `trailers.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-bike-na-ladeira.mjs`; com números no fim, roda só essas provas. Na versão de teste, `__jogo.robo(segundos)` desce sozinho.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-27 | #228 | Imagem mais nítida no celular (775x1677 em tela de 390x844) e bordas suaves; a nitidez cai, volta e fica lembrada pelo aparelho |
| 2026-12-27 | #193 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
| 2026-12-27 | #238 | Oito conquistas com cenas do jogo e só uma de pontos; a lendária dá o personagem: ciclista |
