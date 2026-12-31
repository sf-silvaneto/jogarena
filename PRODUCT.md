# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Todos os públicos, no Brasil. O dono do projeto não definiu uma faixa principal, então nenhuma tela deve supor idade, experiência com jogos ou um aparelho específico.

- **Situação:** a pessoa abre um link no navegador do celular ou do computador e quer jogar logo, sem cadastro nem instalação.
- **Tarefa:** começar uma partida com um toque, ver até onde chega e desafiar alguém a passar.
- **Menores de idade vão jogar.** Isso vale para qualquer decisão de texto, dados e recursos sociais.

## Product Purpose

Portal de jogos grátis de navegador, em português, com trinta e três jogos. Esta versão existe para descobrir se as pessoas voltam, antes de investir nos jogos mais caros de fazer. A ambição é ter vários jogos e ser um site completo.

## Positioning

Competir com amigos, em português: todo mundo recebe o mesmo desafio do dia em cada jogo, e o convite pelo WhatsApp leva o amigo à mesma partida, com a marca que ele precisa passar.

O ranking completa essa proposta. Está no ar desde 2026-12-25, é opcional e ainda tem pouca gente: nenhum texto deve sugerir uma lista cheia.

## Operating Context

- A pessoa pode chegar pela página inicial, pela página de um jogo ou por um convite do WhatsApp, que abre direto no jogo.
- O desafio do dia muda à meia-noite de Brasília e pode ser tentado quantas vezes a pessoa quiser.
- Recordes, cartas, favoritos e escolhas ficam guardados no aparelho. Só vai para o servidor o que a pessoa manda: apelido, avatar e pontos, ao entrar no ranking, e uma cópia do progresso por 24 horas, ao criar um código para outro aparelho. A contagem de partidas não diz de quem são.
- Site no ar: https://jogarena.pages.dev. Enviar para `main` publica na hora.

## Capabilities and Constraints

**Existe hoje**

- Trinta e três jogos, vinte e nove deles em 3D:

| Jogo | O que é | O que pontua | Onde funciona |
| --- | --- | --- | --- |
| Defenda o Fogo | Defesa de torre | Onda alcançada | Celular, computador e controle |
| Drift na Serra | Derrapagem na estrada de terra da serra | Pontos em uma volta | Celular, computador e controle |
| Drift no Lago | Derrapagem em volta de um lago, com cenário realista | Pontos em uma volta | Computador e controle; baixa cerca de 60 MB |
| Resgate no Temporal | Resgate de pescadores em um temporal | Pescadores levados ao farol | Celular, computador e controle |
| Desenhe e Corra | Corrida na pista que a pessoa desenha | Rivais que chegam atrás e melhor volta | Celular, computador e controle |
| Samurai Saltador | Pulos de bambu em bambu até o sino do templo | Bambus pulados | Celular, computador e controle |
| Voo na Costa | Voo de avião por dentro de aros | Pontos por aro, centro e rapidez | Celular, computador e controle |
| Axolote na Tinta | Corrida sem fim por mundos de tinta | Metros, cristais e bichos pintados | Celular, computador e controle |
| Bike na Ladeira | Descida de bicicleta por ruas de Valparaíso | Estrelas, manobras e rapidez | Celular, computador e controle |
| Rasante na Montanha | Voo com traje de asas, rente à montanha | Metros perto do chão, aros e giros | Celular, computador e controle |
| Manobras na Neve | Descida de snowboard, com saltos | Balões, giros, mortais e rapidez | Celular, computador e controle |
| Kart dos Bichos | Corrida de kart, com objetos | Rivais passados, turbos e acertos | Celular, computador e controle |
| Rali na Chuva | Rali visto de dentro do carro | Caminho, curvas limpas e tempo | Celular, computador e controle |
| Robôs no Subsolo | Ação e tiro visto de cima | Robôs destruídos, salas limpas e andares | Celular, computador e controle |
| Do Lago ao Farol | Corrida na serra | Caminho, posição, ritmo e direção sem bater | Celular, computador e controle |
| Saltos no Cânion | Descida de bicicleta | Nota dos juízes, mais a manobra da vez | Celular, computador e controle |
| Duelo de Dragões | Combate no ar | Dragões derrubados, ajudas e dano, em três minutos | Celular, computador e controle |
| Vida na Ilha | Vida em uma ilha | Pontos na gincana de três minutos; na ilha da pessoa, a coleção | Celular, computador e controle |
| Pesca em Alto-Mar | Pescaria em uma ilha tropical | Pontos na pescaria de quatro minutos; na vida de pescador, moedas e espécies | Computador e controle |
| Moto a Mil | Corrida de moto vista do capacete | Caminho, posição, ritmo e corrida sem quedas, até 8.000 | Celular, computador e controle |
| Monstro Guloso | Monstro que come a cidade em 45 segundos | Mordidas com sequência até 5 vezes e o hambúrguer que foge, até 8.000 | Celular, computador e controle |
| Sinuca do Caramelo | Sinuca de bola 8 | Bolas encaçapadas, seguidas e vitória, até 5.000 | Celular, computador e controle |
| Basquete no Terraço | Arremesso de basquete | Pontos das cestas em um minuto, até 140 | Celular, computador e controle |
| Golfe das Capivaras | Golfe | Pontos de três buracos, contra o par, até 1.200 | Celular, computador e controle |
| Trinca do Totó | Três peças iguais em linha | Pontos em 20 jogadas; nas fases, patinhas | Celular, computador e controle |
| Pula-Pula nas Nuvens | Corrida de obstáculos | Caminho, tempo que sobrou e lugar na chegada, até 4.000 | Celular, computador e controle |
| Skate no Expediente | Skate | Manobras em linha e compromissos cumpridos em dois minutos | Celular, computador e controle |
| Pedra no Rio | Mira e força | Quiques somados em cinco arremessos | Celular, computador e controle |
| Pingue-Pongue Relâmpago | Rebater e dar efeito | Pontos de um set de 11 | Celular, computador e controle |
| Sapo Estagiário | Lamber, puxar e soltar | Altura alcançada e chegada ao topo | Celular, computador e controle |
| Cata-Certo | Tocar ou arrastar cada item para a caçamba | Itens certos, sequência e estrelas | Celular, computador e controle |
| Xadrez de Caderno | Tocar na peça e na casa | Problemas resolvidos e sequência | Celular, computador e controle |
| Rei Cansado | Tocar na peça e na casa | Desafios resolvidos e sequência | Celular, computador e controle |

- Desafio do dia em todos os jogos, cartas do mês, conquistas e avatar.
- Ranking por jogo e geral, por dia, semana, mês e desde o começo.
- Convite pelo WhatsApp, limite de tempo por dia, progresso em outro aparelho por código e modo claro e escuro.
- Login opcional com Google, só para guardar o progresso, e até quatro perfis no mesmo navegador.
- Menos movimento e começar sem som, para todos os jogos.
- Página de cada jogo, Sobre, Termos e Privacidade.

**Limites**

- Tudo cabe no plano gratuito da Cloudflare.
- Sem chat, caixa de recompensa, prêmio em dinheiro, compras ou anúncios nesta fase, e com o mínimo de dados pessoais.
- Jogo, código ou arte de terceiros só entra com licença conferida e aviso em `public/licencas.txt`.
- Cada jogo tem o próprio visual; o tema claro ou escuro vale só no portal.

**Termos:** desafio do dia, partida livre (a que não vale carta nem ranking), carta (prêmio por vencer o desafio do dia ou uma conquista), onda (etapa da partida em Defenda o Fogo).

**Em aberto**

- Faixa de público prioritária.
- Nome Jogarena: falta conferir a marca no INPI, o domínio jogarena.com.br e o @ nas redes.
- Meta de sucesso: há só uma sugestão no escopo, de 100 jogadores na primeira semana e 20 voltando em outro dia.
- Revisão jurídica da privacidade, dos termos e do ECA Digital: ainda não foi feita. É recomendada, porque o ranking e o login já estão abertos.

## Brand Commitments

**Aprovado, não mudar sem perguntar**

- Nome: Jogarena.
- Página inicial como palco: um jogo por vez, com a arte grande. As setas e o arrasto trocam o jogo, e a lista com todos fica logo abaixo.
- Cartas de bichos como prêmio, sem pacote surpresa, sorteio ou raridade.
- Jeito de falar: como amigo, direto, sem gíria forçada, urgência falsa ou culpa por não voltar. Privacidade e regras são sempre sérias e claras.

O visual de hoje está descrito em `docs/marca/README.md`.

## Evidence on Hand

- Imagens dos jogos em `public/img/`, tiradas deles mesmos.
- Créditos e licenças em `public/licencas.txt`.
- **Não existem:** depoimentos, número de jogadores, notas, prêmios ou imprensa. Não invente.
- **Já testado pelo dono:** Defenda o Fogo e Resgate no Temporal no celular dele; Defenda o Fogo, Drift no Lago e Resgate no Temporal com controle.
- **Ainda não testado:** iPhone, Safari, Android simples e Drift na Serra com controle de verdade. Não prometa compatibilidade além do que foi conferido.

## Product Principles

1. **Jogar vem primeiro.** Nada fica entre a pessoa e a partida.
2. **Toda partida pode virar um desafio.** Competir com alguém conhecido é o motivo para voltar.
3. **Serve para qualquer pessoa.** Se exige explicação, experiência ou aparelho bom, precisa ser simplificado.
4. **Seguro para menores por padrão.** O recurso que exige expor alguém não entra.
5. **Só prometer o que existe.** O que ainda não existe não aparece como pronto.

## Accessibility & Inclusion

- Celular primeiro: conferir em 390x844, com alvos de toque de 44 px ou mais.
- Funcionar em aparelhos simples, por teclado e com leitor de tela.
- Contraste conferido nos dois temas pelo teste do site.
