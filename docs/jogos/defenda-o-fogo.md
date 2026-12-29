# Defenda o Fogo

## Em resumo

| | |
| --- | --- |
| O que é | Defesa de torre: construa torres e não deixe os monstros apagarem o fogo |
| Categoria | Estratégia |
| Onde funciona | Celular, computador e controle |
| Pontuação | Onda alcançada; a partida vai até o fogo apagar |
| Endereço | `/jogar/defenda-o-fogo/` |
| Tarefa | Anterior à numeração |
| Situação | No ar, na fase 6 |

## Origem e licença

- **Original:** [Cinderwatch](https://github.com/kevintngo/cinderwatch), de kevintngo. Partimos do commit `6640b81`, descoberto depois por comparação ([lado a lado](../originais/cinderwatch.md)).
- **Licença:** MIT. O aviso está em `public/licencas.txt` e em `jogos/defenda-o-fogo/LICENSE-cinderwatch.txt`, e não pode sair. O three.js, também MIT, vai embutido.
- **Caminho escolhido:** adaptar inteiro. É leve, tudo é gerado em código e já rodava no celular.

## Análise do jogo bruto

| Olhei | O que encontrei | O que foi feito |
| --- | --- | --- |
| Licença | MIT | Aviso publicado |
| Marcas | Nenhuma conhecida; nome do original | Nome próprio |
| Conteúdo | Combate de fantasia, sem sangue | Mantido |
| Dados | Só o recorde no aparelho | Mantido |
| Peso | Cerca de 1 MB, em um arquivo | Mantido |
| Aparelhos | Toque, teclado e controle na partida | Controle também nos menus |
| Pontuação | Onda; o jogo se defendia sozinho | Só vale partida comandada pela pessoa |
| Código | JavaScript em um só escopo; letra sem acento; atalhos de trapaça no endereço | Continua em JavaScript; letras criadas; atalhos só no modo de teste |

## O que mudou

**Saiu**
- Comandante automático durante a partida: ele só joga ao fundo da abertura
- Atalhos de trapaça na versão publicada

**Entrou**
- Português com acentos, abertura, pausa e resultado
- Opções na pausa: música, clarões mais fracos e vibração
- Mapa do dia, convite pelo WhatsApp, cartas e ranking
- Tutorial, limite de tempo e controle do começo ao fim
- Câmera girada no celular em pé, para o mapa caber inteiro
- Encerrar com confirmação, sem aparecer como derrota

## Cara da Jogarena

O nome diz o que se faz (até 2026-12-25 era Defenda o Fogo), e os textos seguem o nosso modo de falar. O cenário ainda é o do original, com cinco terras de fantasia; nada nele é brasileiro.

## Fases

- [x] 0. Escolha
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: funcionou no celular e no controle do dono; faltam iPhone e Android simples
- [x] 7. Publicação e depois: no ar

## Pendências

- Testar em iPhone e em Android simples (#7)
- Conferir se o mapa de neve está escuro demais no celular
- Saber se as metas do desafio (ondas 6 a 8) estão fáceis ou difíceis

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 1,0 s | 238 | 21 de 21, 2,6 s parado |
| Celular | 0,6 s | 240 | 25 de 25, 0,1 s parado |
| Celular simples | 2,5 s | 231 | 25 de 25, 0,1 s parado |

Abre dentro do alvo. No computador, ainda há programas usados sem preparo logo no começo. Segue na fila de otimização de [otimizar.md](../guias/otimizar.md).

## Como funciona por dentro

### Montagem

`ferramentas/montar/construir-defenda-o-fogo.mjs` junta `jogos/defenda-o-fogo/src/*.js`, em ordem alfabética, com o three.js e a página `shell.html`. O resultado é um arquivo único, sem dependências externas. Tudo no jogo (modelos, texturas, sons) é gerado em código.

| Arquivo | Cuida de |
| --- | --- |
| `00-util.js` | Matemática, sorteio e opções do endereço (`HASH`, `DEV`) |
| `10-gfx.js`, `20-post.js` | Texturas, materiais, renderização e efeitos de tela |
| `29-biome.js` a `33-flora.js` | As cinco terras, estrada, terreno e cenário |
| `40-fx.js`, `41-weather.js` | Partículas, luzes e clima |
| `50-rig.js`, `51-bestiary.js` | Corpos e animação dos monstros |
| `60-towers.js`, `61-monsters.js` | Torres e monstros: nomes, custos, vida, dano |
| `62-game.js` | Ondas, dificuldade, fases da partida |
| `61-album.js` | Desafio, cartas e convites; preenchido na montagem com `jogos/comum/album.ts` |
| `63-partida.js` | Abertura, início, fim, recorde e aviso ao portal |
| `64-ranking.js` | Ranking do desafio do dia |
| `65-tempo.js` | Tempo de jogo e limite do dia |
| `66-controle.js` | Controle nas telas de início, pausa e resultado; as setas do teclado vêm de `jogos/comum/menu-de-pausa.ts` |
| `67-tutorial.js` | Tutorial: o código vem de `jogos/comum/tutorial.ts`, na montagem |
| `70-letras.js` | Letras (Rubik) e ícones do placar, desenhados em código |
| `72-ui.js` | Painéis, menus, toque, teclado e controle. Pausa se o controle em uso some (nas corridas, `jogos/comum/controle-caiu.ts`) |
| `80-audio.js` | Sons sintetizados |
| `90-main.js` | Câmera, laço principal e ajuste de qualidade |

### Partida

- `G.demo` é verdadeiro na abertura e depois da derrota: o comandante automático joga ao fundo. Em partida de verdade ele não age.
- A pontuação é a onda alcançada, `waveNumber()`.
- Fases: `rise` (mapa sobe) → `play` → `clear` (chefe vencido, a cada 5 ondas) ou `defeat` → `crumble` (mapa cai).
- O recorde fica em `localStorage`, na chave `defenda-o-fogo.recorde`.

### Controle

| Botão | Na partida |
| --- | --- |
| Direcional | Escolhe a base |
| A ou ✕ | Abre as torres e confirma |
| B ou ○ | Fecha |
| X ou □ | Melhora a torre, com o menu fechado |
| Y ou △ | Chama a próxima onda, com o menu fechado |
| LB ou L1 | Aproxima da base escolhida e afasta |
| RB ou R1 | Muda a velocidade |
| Start ou Options | Pausa |

### Semente

`#semente=N` no endereço fixa a terra, o mapa e o sorteio dos monstros de cada onda. É a base do desafio do dia e do convite.

- **Desafio do dia:** a semente é o número de dias desde 1970, no horário de Brasília. A conta existe em `site/src/desafio.ts` e em `63-partida.js`; mude nos dois. O melhor resultado do dia fica em `defenda-o-fogo.desafio`, como `semente:onda`, e é salvo no começo de cada onda.
- **Convite:** `#semente=N&meta=M` abre o mesmo mapa e mostra a onda a passar. O texto da mensagem existe em `site/src/desafio.ts` e em `63-partida.js`; mude nos dois. Qualquer pessoa pode mudar `meta` no endereço; é brincadeira entre amigos e não vale para ranking.

- **Começo direto:** `direto=1` pula a abertura. Os links do portal usam; o convite do WhatsApp não, porque a abertura mostra a onda a passar.

Duas ressalvas:

- A quantidade de monstros também depende de como a pessoa joga (`G.press`), então as ondas são parecidas, não idênticas.
- Efeitos e combate usam outro sorteio (`rnd`), que varia entre aparelhos. Refazer a partida no servidor a partir da semente ainda não é possível.

### Aviso ao portal

Quando o jogo roda dentro de um `iframe` da mesma origem, envia por `postMessage`:

```js
{ origem: 'jogarena', jogo: 'defenda-o-fogo', tipo: 'inicio', semente }
{ origem: 'jogarena', jogo: 'defenda-o-fogo', tipo: 'fim', onda, abates, semente, segundos, recorde }
```

Hoje a página inicial leva direto a `/jogar/defenda-o-fogo/`, sem `iframe`, então nada recebe esses avisos. O ranking não depende deles: o jogo fala com o servidor por conta própria.

`segundos` é tempo de relógio, com pausas incluídas, e o jogador pode acelerar até 3x. O servidor deve medir o próprio tempo e considerar a aceleração ao julgar se a pontuação é possível.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-26 | #156 | Aviso de clarões antes de jogar, menos movimento pelo site, velocidade no V e onda, ouro, vida e escolha ditos a leitores de tela. Pasta e endereço com o nome atual |
| 2026-12-26 | #156 | 8 segundos de preparo antes da primeira onda, bônus escrito ao chamar a onda, aviso em desafio de outro dia e página com alcance, melhorias, quem voa e quem é pesado |
| 2026-12-24 | #31 | Velocidade e zoom pelo controle |
| 2026-12-24 | #29 | Pausa quando o controle desconecta |
| 2026-12-24 | #27 | Mapa inteiro em pé, encerrar com confirmação e aviso de carregamento |
| 2026-12-24 | #21 | Cartas e conquistas |
| 2026-12-24 | #17 | Resumo e tutorial |
| 2026-12-24 | #11 | Menus pelo controle |
| 2026-12-24 | #3 | Limite de tempo do dia |
| 2026-12-24 | antes da numeração | Entrada no site, desafio do dia e ranking |
| 2026-12-24 | #51 | Bases visíveis na neve, Rio de Lava mais claro, velocidade não tira da pausa, atalhos do navegador ignorados e meta do dia na abertura |
| 2026-12-25 | #53 | Avisa a 5 minutos e a 1 minuto do limite do dia; o som desligado vale para todos os jogos |
| 2026-12-25 | #55 | Pausa e abertura gastam menos, regras do fogo e do ouro explicadas e passagem que só acaba com o chefe fora |
| 2026-12-25 | #59 | Volta pausado de outro aplicativo; erro no meio da partida ou placa de vídeo que para mostra o que fazer |
| 2026-12-25 | #61 | Partida inteira só pelo teclado: setas e Enter escolhem, WASD move o mapa, Esc pausa |
| 2026-12-25 | #75 | Nome escolhido no ranking, clarões suaves na pausa e imagem do convite mais leve |
| 2026-12-25 | #63 | Vibração que desliga na pausa, e tela acesa só com a partida andando |
| 2026-12-25 | #67 | Girar o celular no meio da partida pausa |
| 2026-12-25 | #69 | Volume na abertura e na pausa |
| 2026-12-25 | #71 | Convite do desafio de hoje diz também a meta que dá a carta |
| 2026-12-25 | #79 | Ranking próprio e geral, com os quatro jogos |
| 2026-12-25 | #85 | Botão para chamar amigos no WhatsApp depois de entrar no ranking |
| 2026-12-25 | #93 | Meta do dia no painel durante a partida, "Recorde" só para quem já tem um, e tutorial curto com saída na primeira partida |
| 2026-12-25 | #97 | Menu de pausa igual ao dos outros, com Recomeçar; as setas andam nele, e sair da tela cheia com Esc também pausa |
| 2026-12-25 | #98 | Commit de partida do original identificado |
| 2026-12-26 | #123 | Menu de pausa redesenhado ao lado do mapa, com a onda, a meta e volume de 0 a 100% |
| 2026-12-26 | #125 | Abertura, tutoriais e resultado no mesmo desenho do menu de pausa |
| 2026-12-26 | #142 | Oito conquistas com níveis: chefes, abates e ondas sem perder fogo passam a contar |
| 2026-12-27 | #234 | Imagem nítida no lugar dos pontos grandes, bordas lisas, cores um pouco mais vivas, letra Rubik, ícones novos e placar em vidro escuro. Regras, mapas, monstros e pontos não mudaram |
| 2026-12-27 | #238 | Oito conquistas com cenas do jogo e só uma de pontos; a lendária dá o personagem: Rei Enterrado |
