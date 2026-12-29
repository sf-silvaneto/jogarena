# Saltos no Cânion

## Em resumo

| | |
| --- | --- |
| O que é | Uma descida de bicicleta por um cânion, vista de dentro do capacete, com saltos e manobras |
| Categoria | Corrida |
| Onde funciona | Celular, computador e controle, todos "em teste" |
| Pontuação | Nota de cinco juízes (até 9.000), mais 500 por manobra da vez, até duas, menos 200 por queda. Máximo de 10.000. Uma descida leva uns 80 segundos |
| Peso | Menos de 1 MB |
| Endereço | `/jogar/saltos-no-canion/` e página em `/jogos/saltos-no-canion/` |
| Tarefa | #249 |
| Situação | No ar desde 2026-12-27. Falta testar em iPhone, Android simples e controle de verdade (#7) |
| Comandos novos | #306: botão de voltar ao último ponto no celular |

## Origem e licença

- **Original:** [Dustwake](https://github.com/ammosu/dustwake), de ammosu, commit `f76814c`
- **Licença:** MIT, conferida no repositório em 2026-12-27. Não há imagem, modelo nem música de fora: tudo é feito em código. O three.js vai junto, na mesma licença.
- **Avisos:** em `public/licencas.txt`.
- **Caminho escolhido:** adaptar, mantendo o conteúdo do original.

## Análise do jogo bruto

- **O que era bom:** imagem muito bonita, pesa pouco, física boa e sensação forte de altura.
- **O que atrapalhava:** botões do celular pequenos, de 37 px, e um erro que devolvia sempre ao mesmo salto.
- **O que faltava:** português, desafio do dia e um motivo para voltar.

## O que mudou

**Saiu**

- As telas e os textos em inglês
- Os adversários inventados e o fantasma da própria descida

**Entrou**

- **Desafio do dia:** trilha, roupa e manobra da vez iguais para todos.
- **Manobra da vez:** cada partida pede uma, que vale 500 pontos a mais.
- **Queda:** a pessoa volta sozinha ao último ponto. Na terceira queda no mesmo lugar, segue adiante.
- **Treino:** dá para começar em qualquer salto, sem pontos.
- **Celular:** botões maiores, e os de manobra só aparecem perto dos saltos.
- **Opções:** música, piloto guia, setas com a velocidade certa e balanço da câmera.
- Ranking, oito conquistas com peças de avatar, missões, tutorial, pausa, volume, nitidez que se ajusta e limite diário

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-27, com a liberação do dono para os jogos da lista. Falta conferir no INPI.
- **Trilhas:** Colmeia, Lasca e Ventania, com nomes em português também nos saltos.
- **Placas da pista:** trazem o nome do jogo e da Jogarena.

## Fases

- [x] 0. Escolha: o número 15 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [x] 7. Publicação: no ar

## Medições

Descidas simuladas:

| Quem joga | Colmeia | Lasca | Ventania |
| --- | --- | --- | --- |
| Quem está começando, sem manobra | 4.800 | 2.600 | 1.100 |
| Bom, só com a manobra da vez | 6.400 a 6.700 | 6.900 a 7.200 | 7.400 a 7.700 |
| Muito bom, com várias manobras | 8.000 a 8.500 | 8.600 a 9.100 | 9.500 a 10.000 |
| Quem só segura Pedalar | 1.300 | 300 | 300 |

As metas do dia saíram daí: 3.600 ou 4.000 na Colmeia, 3.000 na Lasca e 2.600 na Ventania. São estimativas: ainda não houve gente jogando.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7)
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 4,2 s | 240 | 7 de 25, 0,1 s parado |
| Celular | 3,2 s | 240 | 7 de 25, 0,0 s parado |
| Celular simples | 14,2 s | 201 | 7 de 25, 0,0 s parado |

## Como funciona por dentro

Em `jogos/saltos-no-canion/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, escolhas, desafio, ranking e tempo |
| `partida.ts` | Pontos, quedas, desafio do dia, treino e o piloto dos testes |
| `comandos.ts` | Teclado, toque e controle |
| `jogo.css` | O painel, os botões do celular e as telas |
| `descida/` | O jogo do original: montanha, bicicleta, física, juízes, imagem e som |

- **Fotos:** `npm run construir:teste` e depois `fotos-saltos-no-canion.mjs`, `artes.mjs`, `trailers.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-saltos-no-canion.mjs`; com números no fim, roda só essas provas.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #281 | Abre mais rápido, sem mudar o jogo: de 4,2 para 3,8 segundos no computador, com os programas de imagem preparados de uma vez |
| 2026-12-27 | #249 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
| 2026-12-29 | #310 | Página e tutorial explicam o painel escrito (Pedale/Freie/velocidade certa) e quando segurar e soltar o embalo |
