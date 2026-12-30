# Detalhes técnicos

O que é comum ao site e aos jogos. Como um jogo novo deve usar cada peça está em [padrao-dos-jogos.md](../guias/padrao-dos-jogos.md). O código de cada jogo está na ficha dele: [Defenda o Fogo](../jogos/defenda-o-fogo.md), [Drift na Serra](../jogos/drift-na-serra.md), [Drift no Lago](../jogos/drift-no-lago.md) e [Resgate no Temporal](../jogos/resgate-no-temporal.md).

## Peças comuns dos jogos

As que todo jogo novo preenche, `cadastro.ts` e `tutoriais.json`, ficam em `jogos/`; as outras, em `jogos/comum/`.

| Arquivo | Cuida de | Quem usa |
| --- | --- | --- |
| `cadastro.ts` | Nome, cor, textos, metas e peso de cada jogo. É o único lugar para mudar qualquer um deles | O site, os jogos, o servidor, a montagem e os testes |
| `ferramentas/montar/cabecalho.mjs` | Título, descrição, imagem do link e cor da página de cada jogo, tirados de `cadastro.ts` | Todos |
| `ferramentas/montar/telas.mjs` | O que aparece na abertura, no tutorial, no menu do Esc e no resultado. Entra na página na montagem, no lugar das marcas `<!--ABERTURA-->`, `<!--PAUSA-->`, `<!--FIM-->` e `<!--TUTORIAL-->` | Todos |
| `tutoriais.json`, `tutorial.ts` | Resumo, passos e comandos | Todos e o site; Defenda o Fogo recebe pela montagem |
| `album.ts` | Desafio do dia, cartas e conquistas | Os jogos e o site |
| `progresso.ts` | Juntar progressos e o código para outro aparelho | O site e o servidor |
| `aviso-de-tempo.ts` | Mostrar que o limite do dia está perto | Todos, menos Defenda o Fogo |
| `som-geral.ts` | Volume de 0 a 100%, som desligado e tecla M, iguais em todos | Todos |
| `volta.ts` | Medalhas, porcentagem da volta e aviso do tempo máximo | Drift na Serra e Drift no Lago |
| `erro-no-meio.ts` | Guardar o resultado e avisar quando o jogo quebra no meio | Todos; Defenda o Fogo recebe pela montagem |
| `tempo.ts` | Tempo jogado no dia e limite | Todos; Defenda o Fogo tem a cópia dele em `65-tempo.js` |
| `contar.ts` | Avisar o servidor que uma partida começou | Todos, menos Defenda o Fogo |
| `ranking.ts`, `ranking.css` | Entrar no ranking e chamar amigos, na tela de resultado | Todos, menos Defenda o Fogo |
| `avatar.ts` | Peças do avatar e o que libera cada uma | O site e o servidor |
| `menu-de-pausa.ts` | Setas e mouse escolhendo itens em todas as telas, "Encerrar mesmo?" e setinha do mouse escondida na partida | Todos; Defenda o Fogo recebe pela montagem e usa só as setas e o mouse |
| `telas.css` | O desenho das telas: abertura, tutorial, pausa e resultado, no computador e no celular. O fundo escuro e transparente é o mesmo em todos | Todos; em Defenda o Fogo entra na montagem |
| `normal-plana.ts` | Correção de tela preta em objetos de faces retas, trazida do Fuji Drift | Drift na Serra e Drift no Lago |
| `nitidez.ts` | Quando devolver a nitidez tirada para o jogo andar liso | Drift na Serra e Resgate no Temporal; Defenda o Fogo faz algo parecido no código dele |
| `controle-caiu.ts` | Pausar quando o controle em uso some | Todos, menos Defenda o Fogo |
| `ferramentas/montar/aviso-de-carga.mjs` | Avisar quando o programa do jogo não baixa. Entra na página na montagem; o jogo marca `data-abriu` ao começar a rodar | Todos, menos Defenda o Fogo |

Defenda o Fogo não usa módulos: recebe os textos e as regras na montagem e tem a própria versão do resto. Mudou uma peça? Veja o comentário no começo do arquivo, que diz onde está a cópia.

## Resumo e tutorial

Os textos dos jogos ficam em `jogos/tutoriais.json`. A página de cada jogo (`site/src/Tutorial.tsx`), e os jogos (`jogos/comum/tutorial.ts`) leem o mesmo arquivo. No jogo, abre sozinho só na primeira partida (`<jogo>.tutorial` no aparelho), em versão curta: a meta (`metaDaPartida`, em `album.ts`), a frase `primeira`, os comandos listados em `essenciais` e a saída para o site. O texto completo abre pelo botão "Como jogar", no início e na pausa.

## Desafios do dia e cartas

As regras ficam em `jogos/comum/album.ts`, usado pelo site, pelo servidor e pelos jogos (em Defenda o Fogo, a montagem tira os tipos e põe o código em `61-album.js`).

- **Desafio:** cada jogo tem uma meta por dia. Em Defenda o Fogo, o mapa é o do dia (`#semente=`). Nas corridas, a largada muda entre sete pontos da mesma pista (`#dia=`). Em Desenhe e Corra, a pista inteira muda. Em Samurai Saltador, muda o caminho de bambus. Em Voo na Costa, mudam o trecho, o avião e o céu. Em Axolote na Tinta, mudam os obstáculos e o mundo em que a corrida começa. Em Bike na Ladeira, mudam a ladeira, a luz e as estrelas. Em Rasante na Montanha, mudam o caminho, o céu e os aros. Em Manobras na Neve, mudam a descida, o tempo e os balões. Em Kart dos Bichos, mudam o percurso, o bicho, a hora e os rivais. Em Rali na Chuva, mudam o lugar e a estrada inteira. Em Robôs no Subsolo, mudam os nove andares e os implantes. Em Do Lago ao Farol, mudam o trecho, o carro e o clima. Em Saltos no Cânion, mudam a trilha, a roupa e a manobra da vez. Em Duelo de Dragões, mudam o dragão, o lugar de cada um e os rivais. Em Vida na Ilha, mudam a ilha, a hora, a estação e o que vale o dobro. Em Pesca em Alto-Mar, mudam o lugar, a hora, o mar e o peixe que vale o dobro. Em Moto a Mil, mudam o trecho e a força dos rivais. Em Monstro Guloso, muda a semente da cidade. Em Resgate no Temporal, os botes nascem nos mesmos lugares (`#dia=`). Link de outro dia abre o mesmo desafio, mas não vale carta.
- **Álbum do mês:** são 31 bichos, um para cada dia do mês (`cartaDoDia`). A primeira vitória do dia dá o bicho do dia; a segunda, em outro jogo, recupera o último que ficou para trás (`proximaCarta`), e as outras não dão bicho. Com dois desafios por dia, 16 dias fecham o mês. O bicho ainda não ganho é surpresa: no álbum, na página inicial e na chamada do desafio só aparecem a carta virada (`.carta-virada`), o número do dia e "Bicho surpresa"; nome e desenho só depois de ganhar (decisão #310).
- **Brilho:** o bicho ganho em 2 meses vira prata, em 3 ouro e em 6 lendária. Os meses ficam em `meses`, com um bit por bicho.
- **Conquistas e avatar:** a tabela `CONQUISTAS`, em `jogos/comum/album.ts`, diz nível, valor e o que medir: a marca da partida, um feito que o jogo passa a `registrar` ou uma conta do álbum. A imagem das conquistas de jogo é uma cena real, tirada por `ferramentas/imagens/cenas-conquistas.mjs`; a das gerais é desenho, de `desenhar-conquistas.mjs`. As duas ficam em `public/img/conquistas/`. A lendária de cada jogo dá um personagem (`PERSONAGENS`, em `avatar.ts`); o teste cobra desenho e os quatro níveis em cada jogo. Cada uma libera exatamente uma peça (`jogos/comum/avatar.ts`), e cada bicho ganho pode virar o avatar.
- **Desenho do avatar:** as peças ficam em `site/src/pecas.tsx`. `CORPOS` diz, para cada bicho, onde estão a cabeça e os olhos no desenho dele; enfeite novo é desenhado uma vez e encaixa em todos. Bicho novo precisa de uma linha ali. O contorno branco vem da classe `.contorno`.
- **Esperas:** `site/src/espera.ts` segura toques repetidos no aparelho (salvar e sortear apelido, sortear avatar, criar código). O limite que vale contra abuso é o do servidor, em `LIMITES`, em `servidor/ranking.ts`. Os Termos citam os números.
- **Sem pressão:** nada é sorteado, vendido ou perdido por faltar, e não há aviso cobrando a volta. Mantenha assim: menores jogam, e o ECA Digital proíbe caixa de recompensa e trata de uso compulsivo.
- **Onde fica:** só no aparelho, em `jogarena.album`, `<jogo>.desafio`, `jogarena.favoritos` e `jogarena.ultimo`. Quem entende de programação consegue mudar as próprias cartas; elas não valem nada fora dali.
- **Mudar o conjunto:** não troque um `id` existente, porque ele está guardado nos aparelhos. O desenho de um bicho fica em `public/img/cartas/<id>.svg`.

## Código do progresso

`servidor/codigos.ts` guarda a cópia por 24 horas e a apaga quando alguém a abre; as letras que se confundem (0, O, 1, I, 5, S) ficam de fora. Cada conexão abre até 60 códigos por hora, para ninguém ficar chutando. O texto comprido de `paraCodigo` não tem mais botão, mas continua abrindo para quem guardou um.

## Portal

React com TypeScript em `site/`, montado pelo Vite. `ferramentas/montar/construir-site.mjs` gera cada página já em HTML dentro de `public/` (bom para o Google e para abrir rápido) e o React assume no navegador.

| Arquivo em `site/src/` | Cuida de |
| --- | --- |
| `jogos.ts` | A lista do portal, tirada de `jogos/cadastro.ts`, e os jogos que ainda virão |
| `paginas.ts` | Lista de páginas, títulos e endereços; o `sitemap.xml` sai daqui |
| `paginas/` | O conteúdo de cada página |
| `Moldura.tsx`, `site.css` | Topo, rodapé, alto das páginas de dentro e estilo |
| `leitura-do-controle.ts`, `Controle.tsx`, `EsperaControle.tsx` | O site pelo controle: ler e andar, o que aparece na tela e a espera por um controle, que só então baixa o resto. O botão principal de jogar leva `data-jogar`. Teste: `testar-controle.mjs` |
| `MeuAvatar.tsx` | O avatar de quem está usando, que `public/tema.js` desenha antes de a página aparecer. Para o avatar dos outros, `Avatar.tsx` |
| `Regras.tsx` | Desenho comum de Sobre, Contato, Denúncias, Termos e Privacidade |
| `Palco.tsx` | O jogo em tela cheia da página inicial e a fila de miniaturas que o troca |
| `Abas.tsx` | As partes da página do jogo em abas; o endereço (`#comandos`, `#ranking`) abre a certa |
| `Fotos.tsx` | A foto grande da página do jogo e as miniaturas que a trocam |
| `Selos.tsx` | Aparelhos, nível, duração e tamanho de cada jogo |
| `Filtros.tsx` | Grupo de botões em que um fica escolhido: períodos, categorias, conquistas e partes do avatar |
| `arrastar.ts` | Arrastar para passar os jogos: a arte grande passa de jogo com o dedo ou o mouse, e a fila de miniaturas corre com o mouse |
| `Chamada.tsx` | `MolduraDoJogo`: os avisos, o alto e o fim da página de cada jogo, com o desafio em destaque, e o que oferecer no celular quando o jogo só abre no computador |
| `DesafioDoDia.tsx` | A carta de hoje (virada até a primeira vitória do dia) e o fim da página |
| `Logo.tsx` | O logo desenhado |
| `Perfis.tsx`, `outros-perfis.ts` | Mais de uma pessoa no mesmo navegador |
| `duvidas.ts` | As dúvidas rápidas da página de cada jogo |
| `Mundos.tsx`, `mundos-na-conta.ts` | A ilha e a vida de pescador: a escolha entre duas e a sincronia com a conta; a leitura fica em `jogos/comum/mundos.ts` |
| `Espaco.tsx` | Quanto os jogos guardam no aparelho, com o botão de liberar |
| `Senha.tsx` | A senha do responsável, que protege o limite e os perfis |
| `conta.ts`, `Conforto.tsx`, `EditorAvatar.tsx` | Partes de Meu progresso: login, menos movimento e som, avatar e apelido |
| `public/aviso.js` | Faixa com "Tentar de novo" quando o programa ou o estilo do site não chega. `cliente.tsx` avisa que abriu |
| `tema.ts` e `public/tema.js` | Tema escuro, até a pessoa escolher o claro. O segundo roda antes de a página aparecer, para não piscar |
| `desafio.ts`, `terras.ts` | Desafio do dia e o que fica guardado no aparelho |
| `cliente.tsx`, `gerar.tsx` | Entrada no navegador e geração do HTML. O segundo também escreve os dados que o Google lê (schema.org), tirados de `jogos.ts`: só o que a página mostra, sem nota nem número de jogadores |

- O HTML gerado e `public/assets/` ficam fora do Git: a Cloudflare monta tudo a cada envio.
- Sem `404.html`, a Cloudflare Pages responde a qualquer endereço errado com a página inicial.
- `public/_headers` define segurança (CSP) e cache; o servidor local aplica a parte de segurança. Serviço externo novo (fonte, métrica, script) precisa ser liberado ali. Ao trocar uma imagem de `/img/`, mude o nome dela.
- `X-Frame-Options: SAMEORIGIN` deixa só o próprio site abrir o jogo em `iframe`.
- Preços, comandos e nomes em `paginas/DefendaOFogo.tsx` são copiados do jogo. Se mudarem lá, mude aqui.
- Os jogos são páginas separadas do portal. Defenda o Fogo é em JavaScript puro; os outros, em TypeScript.

## Ranking

No ar. Regras, tabelas e como ligar estão em `ranking.md`. A conversa com o servidor fica em `jogos/comum/ranking.ts` e, em Defenda o Fogo, em `64-ranking.js`.
