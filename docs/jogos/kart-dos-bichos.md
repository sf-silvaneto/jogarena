# Kart dos Bichos

## Em resumo

| | |
| --- | --- |
| O que é | Uma corrida de kart em 3D: oito bichos brasileiros, duas voltas e objetos para usar nos rivais |
| Categoria | Corrida |
| Onde funciona | Computador. Celular e controle estão "em teste" |
| Pontuação | Até 1.000 pelo caminho, 500 por rival que chega depois, 40, 80 ou 130 por turbo de derrapagem e 60 por acerto. O servidor aceita até 9.000 |
| Peso | 0,4 MB |
| Endereço | `/jogar/kart-dos-bichos/` e página em `/jogos/kart-dos-bichos/` |
| Tarefa | #240 |
| Situação | No ar desde 2026-12-27. Falta testar em iPhone, Android simples e controle de verdade (#7) |
| Comandos novos | #306: botão do olho, no celular, para olhar para trás |

## Origem e licença

- **Original:** [Turbo Kart Rally](https://github.com/bridge-mind/turbo-kart-rally), da BridgeMind, commit `c52aca3`
- **Licença:** MIT, conferida no repositório em 2026-12-27. Vai junto o three.js (MIT).
- **Imagens e sons:** tudo é gerado em código. As fontes do Google que o original baixava não são usadas.
- **Avisos:** em `public/licencas.txt`.
- **Caminho escolhido:** adaptar, com personagens e objetos novos.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT | Aviso publicado |
| Personagens e objetos | Lembravam demais Mario Kart: bonés, casco, cogumelo, estrela e caixa com "?" | Trocar tudo por bichos e coisas do Brasil |
| Comandos | Só teclado e controle | Toque, com o carro acelerando sozinho |
| Partida | Três voltas em uma pista só | Duas voltas, quatro percursos |
| Pontos | Só a colocação | Caminho, rivais, turbos e acertos |
| Sorteio | Mudava a cada vez | Semente do dia, igual para todos |

## O que mudou

**Saiu**

- Os oito personagens, os objetos, a caixa com "?", o casco azul, as telas e os textos do original

**Entrou**

- **Oito bichos:** Caramelo, onça, capivara, tucano, jacaré, mico, tamanduá e arara, cada um com velocidade e curva diferentes.
- **Objetos:** caldo de cana (turbo), jaca (fica na pista), coco (vai reto), pião (persegue), confete (protege) e chuva (atrasa os rivais).
- **Percursos:** Praia do Farol, Lagoa Azul e os dois ao contrário, de dia ou no fim da tarde.
- **Rivais de ritmos diferentes:** do mais rápido ao mais lento, para quem está começando também ter quem passar.
- **Turbo só vale adiante:** rodar no mesmo lugar não rende pontos.
- **Desafio do dia:** percurso, bicho, hora e rivais iguais para todos. Na partida livre, a pessoa escolhe bicho e percurso.
- **Opções:** desligar a música e o balanço da câmera.
- Ranking, oito conquistas com peças de avatar, tutorial, pausa, volume e limite diário

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-27, com a liberação do dono para os jogos da lista. Falta conferir no INPI.
- **Visual:** a pista e o cenário são os do original. Bichos, objetos, placas e telas são nossos.

## Fases

- [x] 0. Escolha: o número 5 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [x] 7. Publicação: no ar

## Medições

Partidas simuladas, oito por tipo de jogador:

| Quem joga | Chega em | Pontos |
| --- | --- | --- |
| Começando, sem derrapar | 6º a 8º | 1.000 a 2.200 |
| Comum | 4º a 7º | 2.200 a 3.600 |
| Bom | 3º a 7º | 2.700 a 4.500 |
| Piloto do computador, sem errar | 1º | 4.800 a 5.400 |

As metas do dia (2.700 a 3.300) saíram daí. São estimativas: ainda não houve gente jogando.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7)
- Ajustar as metas e o ritmo dos rivais depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 2,3 s | 182 | 17 de 53, 0,6 s parado |
| Celular | 1,4 s | 196 | 17 de 44, 0,1 s parado |
| Celular simples | 4,3 s | 38 | 17 de 44, 0,0 s parado |

Abre dentro do alvo. No computador, ainda há programas usados sem preparo logo no começo. Segue na fila de otimização de [otimizar.md](../guias/otimizar.md).

## Como funciona por dentro

Em `jogos/kart-dos-bichos/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, avisos, desafio, ranking e tempo |
| `partida.ts` | As regras: bichos, percursos, pontos e fim |
| `cena.js` | A imagem: luz, câmera, efeitos e os cinco níveis de qualidade |
| `comandos.ts` | Toque, teclado e controle |
| `desenhos.ts` | O desenho de cada objeto no painel |
| `pista/` | Pista, carros, rivais, objetos e som, vindos do Turbo Kart Rally. `config.js` tem os bichos e a dificuldade; `cabecas.js`, a cara de cada um; `tracados.js`, os percursos |

- **Desafio:** `planoDoDia`, em `partida.ts`. Mudar isso, os pontos, a física ou os rivais muda o desafio de quem já jogou hoje: faça de um dia para o outro.
- **Sorteio:** tudo o que decide a corrida usa `pista/acaso.js`, que parte da semente do dia. Não use `Math.random` ali.
- **Imagens:** `npm run construir:teste` e depois `fotos-kart-dos-bichos.mjs`, `artes.mjs`, `trailers.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-kart-dos-bichos.mjs`; com números no fim, roda só essas provas. Na versão de teste, `__jogo.robo(segundos)` corre sozinho.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #281 | Abre mais rápido, sem mudar o jogo: de 2,7 para 2,3 segundos no computador, com os programas de imagem preparados de uma vez |
| 2026-12-27 | #240 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
