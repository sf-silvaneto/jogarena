# Robôs no Subsolo

## Em resumo

| | |
| --- | --- |
| O que é | Um jogo de tiro visto de cima. A agente Rin desce nove andares, limpa as salas e enfrenta guardiões |
| Categoria | Aventura |
| Onde funciona | Computador. Celular e controle estão "em teste" |
| Pontuação | Robôs destruídos, sequências, salas limpas e andares. O servidor aceita até 300.000 |
| Peso | Cerca de 20 MB até o segundo andar; no celular, cerca de 14 MB |
| Endereço | `/jogar/robos-no-subsolo/` e página em `/jogos/robos-no-subsolo/` |
| Tarefa | #244 |
| Situação | No ar desde 2026-12-27. Falta testar em iPhone, Android simples e controle de verdade (#7) |
| Comandos novos | #306: "Mira automática" na pausa, para mouse e touchpad, desligada de início |

## Origem e licença

- **Original:** [Hollowcore](https://github.com/kevintngo/hollowcore), de Kevin Ngo, commit `7d97fb5`
- **Licença:** MIT, conferida no repositório em 2026-12-27. Vão junto o three.js e três trechos de desenho da imagem, todos MIT.
- **Imagens e sons:** vêm do original, na mesma licença.
- **Avisos:** em `public/licencas.txt`.
- **Caminho escolhido:** adaptar, mantendo o conteúdo do original.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT, com três trechos de outros autores | Avisos publicados |
| Idioma | Tudo em inglês | Tudo em português |
| Conteúdo | Tiros e explosões contra robôs, sem sangue | Fica como está, e a página avisa os pais |
| Partida | Nove andares, sem limite de tempo | A meta do dia cabe em poucos minutos |
| Celular | Já tinha comandos de toque, mas os quadros se amontoavam em telas pequenas | Painel refeito para celular em pé e deitado |
| Peso | Cerca de 70 MB | Sai o que não é usado, cada zona baixa na hora, e o celular recebe imagens menores |

## O que mudou

**Saiu**

- As telas, os textos e as letras do original
- As imagens e os sons que a partida vista de cima não usava

**Entrou**

- **Tudo em português:** a voz escrita da Central, as salas, as armas e os implantes.
- **Desafio do dia:** andares e implantes iguais para todos.
- **Celular:** um polegar anda e o outro atira. Em pé, os comandos ficam embaixo; deitado, em volta da cena.
- **Tentar o andar de novo:** na partida livre, quem cai volta para o andar em que estava.
- **Opções:** música, ajuda na mira e tremor da câmera.
- Ranking, oito conquistas com peças de avatar, missões, tutorial, pausa, volume, nitidez que se ajusta e limite diário

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-27, com a liberação do dono para os jogos da lista. Uma busca rápida não achou outro jogo com ele. Falta conferir no INPI.
- **Visual:** andares, robôs, armas e painel seguem o original. As telas são nossas.

## Fases

- [x] 0. Escolha: o número 9 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [x] 7. Publicação: no ar

## Medições

Em 18 partidas simuladas:

| Quem joga | Pontos |
| --- | --- |
| Nos primeiros 2 minutos | 2.800 a 8.300 |
| Comum | 6.000 a 17.000 |
| Bom | 14.000 a 52.000 |

As metas do dia (4.000 a 6.000) saíram daí. São estimativas: ainda não houve gente jogando. Em 30 dias seguidos de desafio, todas as salas e o elevador têm caminho nos nove andares.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7)
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 2,4 s | 240 | 11 de 24, 0,5 s parado |
| Celular | 0,9 s | 240 | 8 de 22, 0,0 s parado |
| Celular simples | 4,0 s | 77 | 8 de 22, 0,0 s parado |

Abre dentro do alvo. No computador, ainda há programas usados sem preparo logo no começo. Segue na fila de otimização de [otimizar.md](../guias/otimizar.md).

## Como funciona por dentro

Em `jogos/robos-no-subsolo/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, implantes, desafio, ranking e tempo |
| `comandos.ts` | O que a Jogarena acrescenta aos comandos do original |
| `sozinho.ts` | O robô que joga nos testes e nas fotos. Não vai para o site |
| `jogo.css` | O painel do original e as telas |
| `descida/` | O jogo do original: andares em `gen/`, combate em `game/`, imagem em `render/`, painel em `ui/` |

- **Desafio:** a semente vem do dia, em `jogo.ts`. Mudar a geração dos andares muda o desafio de quem já jogou hoje: faça de um dia para o outro.
- **Combate:** usa sorteio na hora. Por isso os testes não conferem pontos exatos.
- **Imagens:** `npm run construir:teste` e depois `fotos-robos-no-subsolo.mjs`, `artes.mjs`, `trailers.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-robos-no-subsolo.mjs`; com números no fim, roda só essas provas.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-27 | #244 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
| 2026-12-29 | #310 | Página dá exemplos de implante e diz que a escolha espera e não se troca depois |
