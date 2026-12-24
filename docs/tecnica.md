# Detalhes técnicos

## Como o Brasa é montado

`ferramentas/construir-brasa.mjs` junta `jogos/brasa/src/*.js`, em ordem alfabética, com o three.js e a página `shell.html`. O resultado é um arquivo único, sem dependências externas. Tudo no jogo (modelos, texturas, sons) é gerado em código.

| Arquivo | Cuida de |
| --- | --- |
| `00-util.js` | Matemática, sorteio e opções do endereço (`HASH`, `DEV`) |
| `10-gfx.js`, `20-post.js` | Texturas, materiais, renderização e efeitos de tela |
| `29-biome.js` a `33-flora.js` | As cinco terras, estrada, terreno e cenário |
| `40-fx.js`, `41-weather.js` | Partículas, luzes e clima |
| `50-rig.js`, `51-bestiary.js` | Corpos e animação dos monstros |
| `60-towers.js`, `61-monsters.js` | Torres e monstros: nomes, custos, vida, dano |
| `62-game.js` | Ondas, dificuldade, fases da partida |
| `63-partida.js` | Abertura, início, fim, recorde e aviso ao portal |
| `64-ranking.js` | Ranking do desafio do dia |
| `70-pixelfont.js` | Letras (com acentos) e ícones |
| `66-controle.js` | Controle nas telas de início, pausa e resultado |
| `72-ui.js` | Painéis, menus, toque, teclado e controle. Pausa se o controle em uso some (nas corridas, `jogos/controle-caiu.ts`) |
| `80-audio.js` | Sons sintetizados |
| `90-main.js` | Câmera, laço principal e ajuste de qualidade |

## Como o Poeira é montado

`ferramentas/construir-poeira.mjs` monta `jogos/poeira/` (TypeScript e three.js do npm) com o Vite, em `public/jogar/poeira/`, fora do Git. Com `--dev`, sai em `jogos/poeira/teste/`, com os atalhos `__poeira` usados nos testes.

| Arquivo em `jogos/poeira/src/` | Cuida de |
| --- | --- |
| `nucleo/` | Vem do Fuji Drift (MIT): física a 120 passos por segundo, traçado, suspensão, câmbio, pontuação, piloto simulado e som do motor |
| `mundo.ts`, `formas.ts` | Terreno, estrada, pontes, árvores, casas e céu, gerados em código |
| `carro.ts`, `efeitos.ts` | Carro sem marca, caramelo de copiloto, poeira e marcas no chão |
| `comandos.ts`, `ajuda.ts` | Teclado, toque e controle; ajuda que freia antes da curva e não deixa rodar |
| `jogo.ts` | Largada, volta, resultado, pausa, câmera e ajuste de qualidade |
| `som.ts`, `tempo.ts` | Som e tempo de jogo do dia |

- Do original só vieram as partes de `nucleo/`. O cenário completo está no Cerejeira Drift.
- A partida é uma volta de 3,56 km. Os pontos valem o recorde (`poeira.recorde`); quem encerra antes mantém os pontos feitos.
- `#direto=1` pula a abertura. `#meta=N` mostra os pontos a passar; é brincadeira entre amigos e não vale para ranking.
- No toque, o carro acelera sozinho. A qualidade cai aos poucos se a tela passar de 24 ms por quadro: sombras, depois resolução, depois distância das árvores.
- As fotos do portal saem de `ferramentas/fotos-poeira.mjs`.

## Como o Cerejeira Drift é montado

É o Fuji Drift (MIT, commit `aca04c3`) com telas novas. `ferramentas/construir-cerejeira.mjs` monta `jogos/cerejeira/` em `public/jogar/cerejeira/`, fora do Git. Com `--dev`, sai em `jogos/cerejeira/teste/`, com os atalhos `__cerejeira`.

| Arquivo em `jogos/cerejeira/` | Cuida de |
| --- | --- |
| `src/inicio.ts` | Aviso no celular, mapa, download da pista e erros |
| `src/jogo.ts` | Corrida, pausa, resultado, câmera e ajuste de resolução |
| `src/controle.ts`, `src/telas.ts`, `src/tempo.ts` | Controle nas telas, peças comuns e tempo de jogo do dia |
| `src/` (o resto) | Mundo, física e efeitos do original |
| `assets/` | Modelos e texturas do original, comprimidos de 161 para 73 MB |

- **Saíram do original:** emblemas, placa e nomes de marca do carro, ranking automático, cookie, link externo, reprises e pontos de vista.
- O formato do carro ainda lembra um modelo real.
- São cerca de 90 MB na primeira visita. O navegador guarda em `jogarena-cerejeira-v1` e apaga sozinho o que ficou velho.
- Modelos e texturas passam por endereços `blob:`, liberados em `public/_headers` só para `/jogar/cerejeira/`.
- `#direto=1` pula o mapa, `#meta=N` mostra os pontos a passar e o recorde fica em `cerejeira.recorde`.
- **Testes:** a corrida em 3D só roda em computador com placa de vídeo. No GitHub, o teste confere o aviso, o mapa, os arquivos e a ausência de marcas. Rode `npm run testar` no computador antes de publicar mudança no Cerejeira Drift.
- As fotos do portal saem de `ferramentas/fotos-cerejeira.mjs`.

## Resumo e tutorial

Os textos dos três jogos ficam em `jogos/tutoriais.json`. A página de cada jogo (`site/src/Tutorial.tsx`), o Poeira e o Cerejeira Drift (`jogos/tutorial.ts`) e o Brasa (`67-tutorial.js`, preenchido na montagem) leem o mesmo arquivo. No jogo, abre sozinho só na primeira partida (`<jogo>.tutorial` no aparelho) e depois pelo botão "Como jogar", no início e na pausa.

## Desafios do dia e cartas

As regras ficam em `jogos/album.ts`, usado pelo site, pelo Poeira, pelo Cerejeira Drift e pelo Brasa (a montagem tira os tipos e põe o código em `61-album.js`).

- **Desafio:** cada jogo tem uma meta por dia. No Brasa, o mapa é o do dia (`#semente=`). Nas corridas, a largada muda entre sete pontos da mesma pista (`#dia=`). Link de outro dia abre a mesma largada, mas não vale carta.
- **Cartas:** vencer um desafio dá o bicho do dia. São oito, sempre na mesma ordem, e a página diz quando cada um volta. As conquistas dão as outras 14.
- **Sem pressão:** nada é sorteado, vendido ou perdido por faltar, e não há aviso cobrando a volta. Mantenha assim: menores jogam, e o ECA Digital proíbe caixa de recompensa e trata de uso compulsivo.
- **Onde fica:** só no aparelho, em `jogarena.album`, `<jogo>.desafio`, `jogarena.favoritos` e `jogarena.ultimo`. Quem entende de programação consegue mudar as próprias cartas; elas não valem nada fora dali.
- **Mudar o conjunto:** não troque um `id` existente, porque ele está guardado nos aparelhos. O desenho de um bicho fica em `public/img/cartas/<id>.svg`.

## Portal

React com TypeScript em `site/`, montado pelo Vite. `ferramentas/construir-site.mjs` gera cada página já em HTML dentro de `public/` (bom para o Google e para abrir rápido) e o React assume no navegador.

| Arquivo em `site/src/` | Cuida de |
| --- | --- |
| `jogos.ts` | Cadastro dos jogos. Jogo novo entra aqui e vira um quadradinho |
| `paginas.ts` | Lista de páginas, títulos e endereços; o `sitemap.xml` sai daqui |
| `paginas/` | O conteúdo de cada página |
| `Moldura.tsx`, `site.css` | Topo, rodapé e estilo |
| `tema.ts` e `public/tema.js` | Tema claro e escuro. O segundo roda antes de a página aparecer, para não piscar |
| `desafio.ts`, `terras.ts` | Desafio do dia e o que fica guardado no aparelho |
| `cliente.tsx`, `gerar.tsx` | Entrada no navegador e geração do HTML |

- O HTML gerado e `public/assets/` ficam fora do Git: a Cloudflare monta tudo a cada envio.
- Sem `404.html`, a Cloudflare Pages responde a qualquer endereço errado com a página inicial.
- `public/_headers` define segurança (CSP) e cache; o servidor local aplica a parte de segurança. Serviço externo novo (fonte, métrica, script) precisa ser liberado ali. Ao trocar uma imagem de `/img/`, mude o nome dela.
- `X-Frame-Options: SAMEORIGIN` deixa só o próprio site abrir o jogo em `iframe`.
- Preços, comandos e nomes em `paginas/Brasa.tsx` são copiados do jogo. Se mudarem lá, mude aqui.
- O jogo continua em JavaScript puro, separado do portal.

## Partida

- `G.demo` é verdadeiro na abertura e depois da derrota: o comandante automático joga ao fundo. Em partida de verdade ele não age.
- A pontuação é a onda alcançada, `waveNumber()`.
- Fases: `rise` (mapa sobe) → `play` → `clear` (chefe vencido, a cada 5 ondas) ou `defeat` → `crumble` (mapa cai).
- O recorde fica em `localStorage`, na chave `brasa.recorde`.

## Semente

`#semente=N` no endereço fixa a terra, o mapa e o sorteio dos monstros de cada onda. É a base do desafio do dia e do convite.

- **Desafio do dia:** a semente é o número de dias desde 1970, no horário de Brasília. A conta existe em `site/src/desafio.ts` e em `63-partida.js`; mude nos dois. O melhor resultado do dia fica em `brasa.desafio`, como `semente:onda`, e é salvo no começo de cada onda.
- **Convite:** `#semente=N&meta=M` abre o mesmo mapa e mostra a onda a passar. O texto da mensagem existe em `site/src/desafio.ts` e em `63-partida.js`; mude nos dois. Qualquer pessoa pode mudar `meta` no endereço; é brincadeira entre amigos e não vale para ranking.

- **Começo direto:** `direto=1` pula a abertura. Os links do portal usam; o convite do WhatsApp não, porque a abertura mostra a onda a passar.

Duas ressalvas:

- A quantidade de monstros também depende de como a pessoa joga (`G.press`), então as ondas são parecidas, não idênticas.
- Efeitos e combate usam outro sorteio (`rnd`), que varia entre aparelhos. Refazer a partida no servidor a partir da semente ainda não é possível.

## Aviso ao portal

Quando o jogo roda dentro de um `iframe` da mesma origem, envia por `postMessage`:

```js
{ origem: 'jogarena', jogo: 'brasa', tipo: 'inicio', semente }
{ origem: 'jogarena', jogo: 'brasa', tipo: 'fim', onda, abates, semente, segundos, recorde }
```

Hoje a página inicial leva direto a `/jogar/brasa/`, sem `iframe`, então nada recebe esses avisos. O ranking não depende deles: o jogo fala com o servidor por conta própria.

`segundos` é tempo de relógio, com pausas incluídas, e o jogador pode acelerar até 3x. O servidor deve medir o próprio tempo e considerar a aceleração ao julgar se a pontuação é possível.

## Ranking

Pronto e desligado até o banco ser criado. Regras, tabelas e como ligar estão em `ranking.md`. No jogo, a conversa com o servidor fica em `64-ranking.js`.

## Verificado e pendente

- Verificado: partida completa simulada em 1280x720 e 390x844; site no ar a 80 quadros por segundo em um PC com Radeon RX 6600.
- Pendente: celular de verdade, aparelhos simples, Safari no iPhone e controle físico.
