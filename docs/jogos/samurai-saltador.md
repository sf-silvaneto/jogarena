# Samurai Saltador

## Em resumo

| | |
| --- | --- |
| O que é | Um samurai em um pula-pula vai de bambu em bambu até o sino do templo |
| Categoria | Aventura |
| Onde funciona | Celular, computador e controle. Celular e controle estão "em teste" |
| Pontuação | 1 por bambu novo e, para quem toca o sino, mais 1 por segundo que sobrar. A partida dura 2 minutos e meio |
| Endereço | `/jogar/samurai-saltador/` e página em `/jogos/samurai-saltador/` |
| Tarefa | #183 |
| Situação | No ar. Falta testar em iPhone, Android simples e controle de verdade (#7) |

## Origem e licença

- **Original:** [Bamboozled](https://github.com/vkhrystych/bamboozled), de Vladyslav Khrystych, commit `30e661e`
- **Licença:** MIT, conferida no repositório em 2026-12-26. Vai junto o three.js (MIT). Os avisos estão em `public/licencas.txt`.
- **Imagens e sons:** não há arquivos. Tudo é gerado em código.
- **Caminho escolhido:** adaptar, mantendo a física e o visual.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT | Aviso publicado |
| Conteúdo | Estacas, samurai espetado e "morte" em japonês | Trocar por queda em um lago |
| Dificuldade | Um erro volta ao começo; quem começa cai em 6 segundos | Pontos de retorno e ajuda na direção |
| Dados | Não envia nada | Manter |
| Caminho | Sempre o mesmo | Um por dia |
| Aparelhos | Toque, teclado e controle | Refazer os comandos no nosso padrão |

## O que mudou

**Saiu**

- Estacas, morte, letras japonesas, placar, menus e links do original

**Entrou**

- **Caminho do dia:** 366 caminhos prontos, iguais para todos. `ferramentas/caminhos-do-dia.mjs` sorteia cada um e joga nele antes de aceitar.
- **Ponto de retorno:** uma bandeira a cada 11 bambus. A queda custa tempo, não pontos.
- **Ajuda na direção:** perto do rumo do próximo bambu, ele se ajeita sozinho.
- **Dicas no caminho:** "Pulo alto!", "Corte a cerca!" e "Corte a lanterna!", duas vezes cada por partida
- **Câmera que balança:** dá para desligar na pausa
- Desafio do dia, ranking, oito conquistas com peças de avatar, tutorial, pausa, volume e limite diário

## Cara da Jogarena

- **Nome:** escolhido pelo dono em 2026-12-26. Uma busca simples não achou outro jogo com ele; falta conferir no INPI.
- **Visual:** o samurai e o bambuzal do original ficaram, por escolha do dono. As telas são as nossas.

## Fases

- [x] 0. Escolha: o segundo da pesquisa do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [ ] 7. Publicação e depois

## Medições

Partidas simuladas em 40 caminhos, com pontos de quem foi pior, do meio e de quem foi melhor:

| Quem joga | Pontos |
| --- | --- |
| Só segura para a frente | 2 |
| Solta em cima do bambu, sem pulo alto | 5, 6 e 11 |
| Solta, pula alto e corta | 22, 70 e 84 |
| Mãos perfeitas | 140 a 141, sempre com o sino |

As metas do dia (22 a 34) saíram daí. São estimativas: ainda não houve gente jogando.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7)
- Ajustar metas e a ajuda na direção depois que mais gente jogar
- Conferir o nome no INPI
- Comparar em fotos com o original

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 1,6 s | 239 | 5 de 23, 0,1 s parado |
| Celular | 1,1 s | 240 | 5 de 22, 0,0 s parado |
| Celular simples | 4,1 s | 82 | 5 de 22, 0,0 s parado |

## Como funciona por dentro

Em `jogos/samurai-saltador/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, desafio, ranking e tempo |
| `partida.ts` | As regras: pontos, relógio, retorno e ajuda na direção. Roda sem tela |
| `caminhos.json` | Os 366 caminhos do dia. Gerado: `node ferramentas/caminhos-do-dia.mjs` |
| `comandos.ts` | Toque, teclado, mouse e controle |
| `desenho.ts` e `visual/` | Câmera, cenário e samurai |
| `som.js` | Som gerado em código |
| `motor/` | O que veio do Bamboozled: caminho, física e piloto |

O caminho do dia é `caminhos.json[dia % 366]`. Mudar a lista ou a física muda o desafio de quem já jogou hoje: faça de um dia para o outro. Para as fotos: `npm run construir:teste` e depois `fotos-samurai-saltador.mjs`, `artes.mjs` e `trailers.mjs`, em `ferramentas/imagens/`.

O teste é `ferramentas/testar/testar-samurai-saltador.mjs`; com números no fim, roda só essas provas. Na versão de teste, `__jogo.robo(segundos)` joga sozinho e `__jogo.ir(n)` põe o samurai em um bambu.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #294 | Vibração em pousos, cortes, batidas e queda, no celular e no controle, com chave na pausa; bambu redondo também no celular |
| 2026-12-29 | #281 | Abre mais rápido, sem mudar o jogo: de 1,9 para 1,6 segundos no computador, com os programas de imagem preparados de uma vez |
| 2026-12-27 | #230 | Imagem mais nítida no celular (775x1677 em tela de 390x844); a nitidez cai, volta e fica lembrada pelo aparelho |
| 2026-12-26 | #183 | Fases 0 a 5 e testes automáticos: o jogo completo. O dono liberou para o site principal |
| 2026-12-27 | #238 | Oito conquistas com cenas do jogo e só uma de pontos; a lendária dá o personagem: samurai |
| 2026-12-29 | #312 | A página explica a ventania e o bambu rachado |
