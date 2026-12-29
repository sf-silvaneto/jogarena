# Axolote na Tinta

## Em resumo

| | |
| --- | --- |
| O que é | Um axolote corre por uma pista de tinta, desvia, pula e pinta bichos |
| Categoria | Aventura |
| Onde funciona | Computador. Celular e controle estão "em teste" |
| Pontuação | 1 por metro, 2 por cristal e 10 por bicho pintado. O máximo é 9.999 |
| Peso | 0,5 MB |
| Endereço | `/jogar/axolote-na-tinta/` e página em `/jogos/axolote-na-tinta/` |
| Tarefa | #191 |
| Situação | No ar desde 2026-12-27. Falta testar em iPhone, Android simples e controle de verdade (#7) |

## Origem e licença

- **Original:** [Pip & Pigment](https://github.com/LinusKon/pip-and-pigment), de LinusKon, commit `e1e594f`
- **Licença:** MIT, conferida no repositório em 2026-12-27. Vai junto o three.js (MIT). Os avisos estão em `public/licencas.txt`.
- **Caminho escolhido:** adaptar, mantendo a corrida e o visual.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT para tudo; não há imagem nem som em arquivo | Aviso publicado |
| Conteúdo | Tinta e bichos que espirram em cor. Nada violento | Manter |
| Percurso | Sempre os mesmos obstáculos | Um percurso por dia |
| Pontos | Distância e cristais, separados | Uma pontuação só |
| Comandos | Toque e teclado | Acrescentar controle |
| Dados | Não envia nada nem usa endereço de fora | Manter |

## O que mudou

**Saiu**

- Telas, textos e nome do original

**Entrou**

- **Percurso do dia:** obstáculos e mundo inicial iguais para todos, entre 366 percursos conferidos.
- **Partida livre:** cada tentativa começa em um dos dez mundos de largada, com outros obstáculos.
- **Pontos:** metros, cristais e bichos em um número só.
- **Avisos curtos:** no começo da partida, dizem quando pular, atirar ou desviar. A mão gigante avisa sempre.
- **Menu ao lado da cena:** na abertura e na pausa, a imagem se desloca para o axolote não ficar atrás do menu.
- **Opções:** desligar a música e a câmera que balança.
- Controle, desafio do dia, ranking, oito conquistas com peças de avatar, tutorial, pausa, volume e limite diário

**Ficou, por escolha do dono:** uma batida encerra a partida.

## Cara da Jogarena

- **Nome:** escolhido pelo dono em 2026-12-27. Uma busca rápida não achou outro jogo com ele; falta conferir no INPI.
- **Visual:** o personagem e os mundos são os do original. As telas são as nossas.

## Fases

- [x] 0. Escolha: o primeiro recomendado entre os 12 do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [x] 7. Publicação: no ar

## Medições

Partidas simuladas nos percursos do dia:

| Erra um obstáculo a cada | Duração | Pontos em uma partida | Melhor de dez partidas |
| --- | --- | --- | --- |
| 5 | 15 s | 358 | 1.108 |
| 8 | 23 s | 597 | 2.125 |
| 17 | 42 s | 1.156 | 4.141 |
| 33 | 76 s | 2.443 | 8.034 |

As metas do dia (700 a 1.100) saíram daí e contam com várias tentativas. São estimativas: ainda não houve gente jogando.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7)
- Ajustar metas depois que mais gente jogar, e ver se acabar em uma batida afasta quem começa
- Conferir o nome no INPI
- Comparar em fotos com o original

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 3,3 s | 201 | 1 de 89, 0,0 s parado |
| Celular | 1,6 s | 235 | 1 de 89, 0,0 s parado |
| Celular simples | 7,7 s | 199 | 1 de 89, 0,0 s parado |

## Como funciona por dentro

Em `jogos/axolote-na-tinta/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, avisos, desafio, ranking e tempo |
| `partida.ts` | As regras: pontos, mundos e fim. Roda sem tela |
| `comandos.ts` | Toque, teclado e controle |
| `som.js`, `musica.js` | Som e música gerados em código |
| `motor/` | Pista, obstáculos, batida e o piloto automático, vindos do Pip & Pigment |
| `visual/` | Mundos, personagem, tinta e câmera, vindos do Pip & Pigment |

- **Nitidez:** `criarNitidez`, em `jogos/comum/nitidez.ts`, baixa a resolução em aparelho lento e devolve quando sobra folga. Os degraus ficam em `visual/world.js`.
- **Percursos:** `percursos.json` sai de `ferramentas/percursos-do-dia.mjs`, que só aceita percurso que dá para vencer com e sem tinta. Mudar a lista, os pontos ou a física muda o desafio de quem já jogou hoje: faça de um dia para o outro.
- **Imagens:** `npm run construir:teste` e depois `fotos-axolote-na-tinta.mjs`, `artes.mjs`, `trailers.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-axolote-na-tinta.mjs`; com números no fim, roda só essas provas. Na versão de teste, `__jogo.robo(segundos)` corre sozinho.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #294 | Vibração no celular e no controle, com chave na pausa |
| 2026-12-27 | #230 | Imagem mais nítida no celular (775x1677 em tela de 390x844), com bordas suaves; a nitidez cai, volta e fica lembrada pelo aparelho |
| 2026-12-27 | #191 | Fases 0 a 5 e testes automáticos: o jogo completo |
| 2026-12-27 | #238 | Oito conquistas com cenas do jogo e só uma de pontos; a lendária dá o personagem: axolote |
| 2026-12-29 | #310 | Avanço da mão dito em segundos (1,3 s) e o aviso escrito na tela, na página e no tutorial |
