# Rali na Chuva

## Em resumo

| | |
| --- | --- |
| O que é | Um rali em 3D visto de dentro do carro, em uma estrada molhada, com chuva no vidro e um copiloto que avisa as curvas |
| Categoria | Corrida |
| Onde funciona | Computador. Celular e controle estão "em teste" |
| Pontuação | Até 2.000 pelo caminho, 3.000 pelas curvas limpas e 3.000 pelo tempo. O servidor aceita até 8.000 |
| Peso | 0,3 MB |
| Endereço | `/jogar/rali-na-chuva/` e página em `/jogos/rali-na-chuva/` |
| Tarefa | #242 |
| Situação | No ar desde 2026-12-27. Falta testar em iPhone, Android simples e controle de verdade (#7) |
| Comandos novos | #306: botões de voltar para a estrada e de trocar a câmera no celular |

## Origem e licença

- **Original:** [Rainline](https://github.com/ammosu/rainline), de ammosu, commit `4f2ebce`
- **Licença:** MIT, conferida no repositório em 2026-12-27. Vai junto o three.js (MIT).
- **Imagens e sons:** tudo é gerado em código.
- **Avisos:** em `public/licencas.txt`.
- **Caminho escolhido:** adaptar.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT | Aviso publicado |
| Idioma | Telas, avisos e voz em chinês | Tudo em português |
| Partida | Etapas longas, só com o tempo | Uma estrada de 2,3 km, de um minuto e meio a dois minutos |
| Dificuldade | Quem começa sai da estrada a cada curva | Ajuda nas curvas e volta automática para a estrada |
| Celular em pé | O painel cobria quase tudo | A câmera começa na frente do carro |
| Peso para o aparelho | Chuva, reflexo e borrão pesados | Cinco níveis de qualidade |

## O que mudou

**Saiu**

- As telas, os textos e a voz do original

**Entrou**

- **Curvas limpas:** cada curva feita sem sair da estrada vale pontos, e as fechadas valem mais.
- **Copiloto em português:** mostra as três próximas curvas com palavras simples e diz em voz alta, se o aparelho tiver voz em português.
- **Ajuda nas curvas:** freia por quem entra rápido demais e puxa o volante só um pouco. Dá para desligar.
- **Volta para a estrada:** sozinha ou pela tecla R, com 3 segundos a mais no tempo.
- **Três lugares:** Mata da Neblina, Campo Alto e Serra ao Anoitecer. Na partida livre, a estrada muda a cada corrida.
- **Três câmeras:** do lado do piloto, no volante e na frente do carro.
- **Desafio do dia:** lugar e estrada iguais para todos.
- **Opções:** ajuda, voz do copiloto e balanço da câmera.
- Ranking, oito conquistas com peças de avatar, tutorial, pausa, volume e limite diário

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-27, com a liberação do dono para os jogos da lista. Uma busca não achou outro jogo com ele. Falta conferir no INPI.
- **Visual:** a estrada, a mata e o carro são os do original. Telas, avisos e painel são nossos.

## Fases

- [x] 0. Escolha: o número 7 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [x] 7. Publicação: no ar

## Medições

Partidas simuladas, seis por tipo de jogador:

| Quem joga | Curvas limpas | Pontos |
| --- | --- | --- |
| Começando | 1 a 5 | 2.300 a 3.500 |
| Comum | 9 a 14 | 5.100 a 6.600 |
| Bom, sem a ajuda | 13 a 20 | 6.400 a 7.600 |
| Piloto do computador, sem errar | Todas | 7.500 a 7.600 |

Cada estrada tem de 19 a 22 curvas. As metas do dia (3.800 a 4.600) saíram daí. São estimativas: ainda não houve gente jogando. Em 150 dias seguidos, o piloto chegou ao fim de todas as estradas.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7)
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 3,4 s | 169 | 10 de 33, 0,7 s parado |
| Celular | 1,7 s | 240 | 7 de 20, 0,0 s parado |
| Celular simples | 7,9 s | 164 | 7 de 20, 0,0 s parado |

## Como funciona por dentro

Em `jogos/rali-na-chuva/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, copiloto, desafio, ranking e tempo |
| `partida.ts` | As regras: curvas limpas, tempo, ajuda, volta para a estrada e fim |
| `cena.js` | A imagem: câmeras, luz e os cinco níveis de qualidade |
| `comandos.ts` | Toque, teclado e controle |
| `estrada/` | Estrada, mata, carro, vidro, chuva e som, vindos do Rainline. `track.js` tem os lugares; `car.js`, a física |

- **Desafio:** `planoDoDia`, em `partida.ts`. Mudar isso, os pontos, a física ou a estrada muda o desafio de quem já jogou hoje: faça de um dia para o outro.
- **Passo fixo:** as regras andam em passos de 1/120 de segundo, para a mesma estrada dar o mesmo resultado em qualquer tela.
- **Imagens:** `npm run construir:teste` e depois `fotos-rali-na-chuva.mjs`, `artes.mjs`, `trailers.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-rali-na-chuva.mjs`; com números no fim, roda só essas provas. Na versão de teste, `__jogo.robo(segundos)` corre sozinho.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #294 | Vibração no celular e no controle, com chave na pausa |
| 2026-12-29 | #281 | Abre mais rápido, sem mudar o jogo: de 3,2 para 2,9 segundos no computador, com os programas de imagem preparados de uma vez |
| 2026-12-28 | #276 | three.js 0.188; com o celular deitado, o aviso do meio da tela não encosta mais na nota da curva |
| 2026-12-27 | #242 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
