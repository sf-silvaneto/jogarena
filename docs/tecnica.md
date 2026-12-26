# Detalhes técnicos

O que é comum ao site e aos jogos. O código de cada jogo está na ficha dele: [Brasa](jogos/brasa.md), [Poeira](jogos/poeira.md), [Cerejeira Drift](jogos/cerejeira.md) e [Mar Bravo](jogos/mar-bravo.md).

## Peças comuns dos jogos

| Arquivo em `jogos/` | Cuida de | Quem usa |
| --- | --- | --- |
| `tutoriais.json`, `tutorial.ts` | Resumo, passos e comandos | Os jogos e o site |
| `album.ts` | Desafio do dia, cartas e conquistas | Os jogos e o site |
| `progresso.ts` | Juntar progressos e o código para outro aparelho | O site e o servidor |
| `aviso-de-tempo.ts` | Mostrar que o limite do dia está perto | Poeira, Cerejeira Drift e Mar Bravo |
| `som-geral.ts` | Volume, som desligado e tecla M, iguais em todos | Poeira, Cerejeira Drift e Mar Bravo |
| `volta.ts` | Medalhas, porcentagem da volta e aviso do tempo máximo | Poeira e Cerejeira Drift |
| `erro-no-meio.ts` | Guardar o resultado e avisar quando o jogo quebra no meio | Os quatro; o Brasa recebe pela montagem |
| `contar.ts` | Avisar o servidor que uma partida começou | Poeira, Cerejeira Drift e Mar Bravo |
| `ranking.ts`, `ranking.css` | Entrar no ranking e chamar amigos, na tela de resultado | Poeira, Cerejeira Drift e Mar Bravo |
| `avatar.ts` | Peças do avatar e o que libera cada uma | O site e o servidor |
| `menu-de-pausa.ts` | Setas no menu de pausa, "Encerrar mesmo?" e setinha do mouse escondida na partida | Poeira, Cerejeira Drift e Mar Bravo; o Brasa faz o mesmo menu no código dele |
| `normal-plana.ts` | Correção de tela preta em objetos de faces retas, trazida do Fuji Drift | Poeira e Cerejeira Drift |
| `controle-caiu.ts` | Pausar quando o controle em uso some | Poeira, Cerejeira Drift e Mar Bravo |
| `../ferramentas/aviso-de-carga.mjs` | Avisar quando o programa do jogo não baixa. Entra na página na montagem; o jogo marca `data-abriu` ao começar a rodar | Poeira, Cerejeira Drift e Mar Bravo |

O Brasa não usa módulos: recebe os textos e as regras na montagem e tem a própria versão do resto. Mudou uma peça? Veja o comentário no começo do arquivo, que diz onde está a cópia.

## Resumo e tutorial

Os textos dos quatro jogos ficam em `jogos/tutoriais.json`. A página de cada jogo (`site/src/Tutorial.tsx`), o Poeira, o Cerejeira Drift e o Mar Bravo (`jogos/tutorial.ts`) e o Brasa (`67-tutorial.js`, preenchido na montagem) leem o mesmo arquivo. No jogo, abre sozinho só na primeira partida (`<jogo>.tutorial` no aparelho), em versão curta: a meta (`metaDaPartida`, em `album.ts`), a frase `primeira`, os comandos listados em `essenciais` e a saída para o site. O texto completo abre pelo botão "Como jogar", no início e na pausa.

## Desafios do dia e cartas

As regras ficam em `jogos/album.ts`, usado pelo site, pelo servidor e pelos quatro jogos (no Brasa, a montagem tira os tipos e põe o código em `61-album.js`).

- **Desafio:** cada jogo tem uma meta por dia. No Brasa, o mapa é o do dia (`#semente=`). Nas corridas, a largada muda entre sete pontos da mesma pista (`#dia=`). No Mar Bravo, os botes nascem nos mesmos lugares (`#dia=`). Link de outro dia abre o mesmo desafio, mas não vale carta.
- **Álbum do mês:** são 31 bichos, um para cada dia do mês (`cartaDoDia`). A primeira vitória do dia dá o bicho do dia; cada outra, em outro jogo, recupera o último que ficou para trás (`proximaCarta`). Quatro desafios por dia fecham o mês em oito dias.
- **Brilho:** o bicho ganho em 2 meses vira prata, em 3 ouro e em 6 lendária. Os meses ficam em `meses`, com um bit por bicho.
- **Conquistas e avatar:** cada conquista libera uma peça (`jogos/avatar.ts`), e cada bicho ganho pode virar o avatar. Conquista nova precisa liberar algo; o teste cobra. O desenho das peças fica em `site/src/Avatar.tsx`, com o lugar da cabeça e dos olhos de cada bicho em `CABECAS`.
- **Sem pressão:** nada é sorteado, vendido ou perdido por faltar, e não há aviso cobrando a volta. Mantenha assim: menores jogam, e o ECA Digital proíbe caixa de recompensa e trata de uso compulsivo.
- **Onde fica:** só no aparelho, em `jogarena.album`, `<jogo>.desafio`, `jogarena.favoritos` e `jogarena.ultimo`. Quem entende de programação consegue mudar as próprias cartas; elas não valem nada fora dali.
- **Mudar o conjunto:** não troque um `id` existente, porque ele está guardado nos aparelhos. O desenho de um bicho fica em `public/img/cartas/<id>.svg`.

## Código do progresso

`servidor/codigos.ts` guarda a cópia por 24 horas; as letras que se confundem (0, O, 1, I, 5, S) ficam de fora. Cada conexão abre até 60 códigos por hora, para ninguém ficar chutando. O texto comprido de `paraCodigo` continua valendo como reserva que não vence e nos links antigos.

## Portal

React com TypeScript em `site/`, montado pelo Vite. `ferramentas/construir-site.mjs` gera cada página já em HTML dentro de `public/` (bom para o Google e para abrir rápido) e o React assume no navegador.

| Arquivo em `site/src/` | Cuida de |
| --- | --- |
| `jogos.ts` | Cadastro dos jogos. Jogo novo entra aqui e vira um quadradinho |
| `paginas.ts` | Lista de páginas, títulos e endereços; o `sitemap.xml` sai daqui |
| `paginas/` | O conteúdo de cada página |
| `Moldura.tsx`, `site.css` | Topo, rodapé e estilo |
| `public/aviso.js` | Faixa com "Tentar de novo" quando o programa ou o estilo do site não chega. `cliente.tsx` avisa que abriu |
| `tema.ts` e `public/tema.js` | Tema claro e escuro. O segundo roda antes de a página aparecer, para não piscar |
| `desafio.ts`, `terras.ts` | Desafio do dia e o que fica guardado no aparelho |
| `cliente.tsx`, `gerar.tsx` | Entrada no navegador e geração do HTML |

- O HTML gerado e `public/assets/` ficam fora do Git: a Cloudflare monta tudo a cada envio.
- Sem `404.html`, a Cloudflare Pages responde a qualquer endereço errado com a página inicial.
- `public/_headers` define segurança (CSP) e cache; o servidor local aplica a parte de segurança. Serviço externo novo (fonte, métrica, script) precisa ser liberado ali. Ao trocar uma imagem de `/img/`, mude o nome dela.
- `X-Frame-Options: SAMEORIGIN` deixa só o próprio site abrir o jogo em `iframe`.
- Preços, comandos e nomes em `paginas/Brasa.tsx` são copiados do jogo. Se mudarem lá, mude aqui.
- Os jogos são páginas separadas do portal. O Brasa é em JavaScript puro; os outros, em TypeScript.

## Ranking

No ar. Regras, tabelas e como ligar estão em `ranking.md`. A conversa com o servidor fica em `jogos/ranking.ts` e, no Brasa, em `64-ranking.js`.
