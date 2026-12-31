# Jogarena

Site de jogos grátis de navegador, em português, para o público brasileiro. No ar em https://jogarena.pages.dev, com vinte e cinco jogos: **Defenda o Fogo**, defesa de torre em 3D (JavaScript com three.js em `jogos/defenda-o-fogo/`), **Drift na Serra**, corrida de derrapagem (TypeScript com three.js em `jogos/drift-na-serra/`), **Drift no Lago**, o Fuji Drift original adaptado, só para computador (TypeScript com three.js em `jogos/drift-no-lago/`), **Resgate no Temporal**, resgate no mar (TypeScript com three.js em `jogos/resgate-no-temporal/`), **Desenhe e Corra**, corrida na pista que a pessoa desenha (TypeScript com three.js em `jogos/desenhe-e-corra/`), **Samurai Saltador**, pulos de bambu em bambu (TypeScript com three.js em `jogos/samurai-saltador/`), **Voo na Costa**, voo por dentro de aros (TypeScript e JavaScript com three.js em `jogos/voo-na-costa/`), **Axolote na Tinta**, corrida sem fim por mundos de tinta (TypeScript e JavaScript com three.js em `jogos/axolote-na-tinta/`), **Bike na Ladeira**, descida de bicicleta (TypeScript e JavaScript com three.js em `jogos/bike-na-ladeira/`), **Rasante na Montanha**, voo rente ao chão (TypeScript e JavaScript com three.js em `jogos/rasante-na-montanha/`), **Manobras na Neve**, descida de snowboard (TypeScript e JavaScript com three.js em `jogos/manobras-na-neve/`), **Kart dos Bichos**, corrida de kart com objetos (TypeScript e JavaScript com three.js em `jogos/kart-dos-bichos/`), **Rali na Chuva**, rali visto de dentro do carro (TypeScript e JavaScript com three.js em `jogos/rali-na-chuva/`), **Robôs no Subsolo**, ação e tiro visto de cima (TypeScript com three.js em `jogos/robos-no-subsolo/`), **Do Lago ao Farol**, corrida na estrada da serra (TypeScript e JavaScript com three.js em `jogos/do-lago-ao-farol/`), **Saltos no Cânion**, descida de bicicleta com manobras (TypeScript e JavaScript com three.js em `jogos/saltos-no-canion/`), **Duelo de Dragões**, combate no ar entre dragões (TypeScript e JavaScript com three.js em `jogos/duelo-de-dragoes/`), **Vida na Ilha**, vida em uma ilha com pesca e coleção (TypeScript e JavaScript em 2D, sem three.js, em `jogos/vida-na-ilha/`), **Pesca em Alto-Mar**, pescaria em uma ilha tropical, só para computador (TypeScript e JavaScript com WebGPU, sem three.js, em `jogos/pesca-em-alto-mar/`), **Moto a Mil**, corrida de moto vista do capacete (TypeScript e JavaScript com three.js em `jogos/moto-a-mil/`), **Monstro Guloso**, um monstro que come a cidade em 45 segundos (TypeScript e JavaScript com three.js em `jogos/monstro-guloso/`), **Sinuca do Caramelo**, sinuca de bola 8 contra o computador ou um amigo (TypeScript e JavaScript em 2D, sem three.js, em `jogos/sinuca-do-caramelo/`), **Basquete no Terraço**, arremessos de basquete em um minuto (TypeScript e JavaScript com WebGL, sem three.js, em `jogos/basquete-no-terraco/`), **Golfe das Capivaras**, três buracos de golfe por partida (TypeScript e JavaScript com three.js em `jogos/golfe-das-capivaras/`), e **Trinca do Totó**, três peças iguais em linha com um labrador preto (TypeScript e WebGL em 2D, sem three.js, em `jogos/trinca-do-toto/`). O portal é React com TypeScript em `site/`.

## Antes de começar

Comece por `docs/contexto.md`, o resumo do projeto. O índice de tudo é `docs/README.md`. Depois, conforme a tarefa:

1. `docs/progresso.md`: onde o projeto está e o que cada entrega trouxe. `docs/etapas.md`: o que falta e o que já foi feito.
2. `docs/jogos/<id>.md`: a ficha de cada jogo, com origem, mudanças, pendências e código. `docs/sistema/`: portal, peças comuns, servidor e login.
3. `docs/marca/README.md`: identidade, cores, mascote e voz. Leia antes de mexer em tela ou texto.
4. `docs/guias/novo-jogo.md`: as oito fases de um jogo, do bruto ao ar; siga na ordem e não pule a pergunta do fim de cada uma. `docs/guias/padrao-dos-jogos.md`: como cada tela, comando, som e conquista deve ser, e onde cadastrar o jogo; leia antes de criar um jogo ou mexer em tela comum.
5. `docs/decisoes.md`: o que foi decidido e por quê.

`docs/arquivo/` é história: plano original, análises de 24/12/2026 e pesquisa de mercado. Leia só quando o assunto for esse; sugestões ali não são decisões aprovadas.

## Onde fica cada coisa

- `jogos/<id>/`: um jogo. `jogos/comum/`: o que mais de um jogo usa. `jogos/cadastro.ts` e `jogos/tutoriais.json`: nome, cor, metas e textos.
- `site/src/`: o portal. `servidor/`: as regras; `functions/api/` só liga os endereços.
- `ferramentas/montar/`, `testar/` e `imagens/`: scripts. `ferramentas/molde/`: o modelo dos jogos novos; peça comum nova entra lá também. Arquivo novo entra na pasta do assunto, e nunca solto na raiz do projeto.

## Comandos

- `npm run construir`: monta a versão publicada.
- `npm run testar`: monta tudo, confere os tipos e as páginas e joga uma partida inteira em tamanho de computador e de celular. Precisa do Chrome e, uma vez, de `npm install`.
- `npm run novo-jogo <id> "Nome"`: cria um jogo no padrão, em construção (`jogos/<id>/rascunho.ts`). `npm run novo-jogo falta <id>` diz o que falta para ele entrar no site. Não comece copiando outro jogo.
- `npm run medir <id>`: mede abertura e quadros; com `-- --anotar`, escreve na ficha e em `docs/desempenho.md`, que é gerado: não edite à mão. Todo jogo novo é medido, otimizado e melhorado sem pesar antes de entrar, por `docs/guias/otimizar.md`.
- `npm run abrir`: servidor local, com endereço para testar no celular.

## Regras

- **Enviar para `main` publica o site na hora.** Rode `npm run testar` antes. Toda mudança vai em uma branch, que ganha um endereço de prévia, e entra na `main` por PR.
- Versionamento em `docs/guias/fluxo-git.md`: tarefa numerada no GitHub, branch `área/número-assunto`, commit com `(#número)` e PR com `Closes #número`.
- Portal: edite `site/src/`; as páginas em `public/` são geradas e ficam fora do Git. Nome, cor, textos e metas de cada jogo ficam só em `jogos/cadastro.ts`; as telas comuns, em `ferramentas/montar/telas.mjs`.
- Drift na Serra: edite `jogos/drift-na-serra/src/`; `public/jogar/drift-na-serra/` é gerado e fica fora do Git. Tudo gerado em código e leve: modelos e imagens do Fuji Drift original só entram em Drift no Lago.
- Drift no Lago: edite `jogos/drift-no-lago/src/`; `public/jogar/drift-no-lago/` é gerado e fica fora do Git. Nenhuma marca de carro em modelo, imagem, texto ou nome de arquivo; o teste confere. Arquivo novo em `jogos/drift-no-lago/assets/` precisa ser comprimido e ter menos de 25 MiB.
- Resgate no Temporal: edite `jogos/resgate-no-temporal/src/`; `public/jogar/resgate-no-temporal/` é gerado e fica fora do Git. Não traga de volta as quatro imagens do original.
- Desenhe e Corra: edite `jogos/desenhe-e-corra/src/`; `public/jogar/desenhe-e-corra/` é gerado e fica fora do Git. `pistas.json` sai de `ferramentas/pistas-do-dia.mjs`: não edite à mão.
- Samurai Saltador: edite `jogos/samurai-saltador/src/`; `public/jogar/samurai-saltador/` é gerado e fica fora do Git. `caminhos.json` sai de `ferramentas/caminhos-do-dia.mjs`: não edite à mão.
- Voo na Costa: edite `jogos/voo-na-costa/src/`; `public/jogar/voo-na-costa/` é gerado e fica fora do Git. Os arquivos de `assets/` já estão comprimidos; os aviões saem de `ferramentas/imagens/avioes.mjs`. Não traga de volta a destruição do avião nem o replay da queda.
- Axolote na Tinta: edite `jogos/axolote-na-tinta/src/`; `public/jogar/axolote-na-tinta/` é gerado e fica fora do Git. `percursos.json` sai de `ferramentas/percursos-do-dia.mjs`: não edite à mão. Uma batida encerra a partida: foi escolha do dono.
- Bike na Ladeira: edite `jogos/bike-na-ladeira/src/`; `public/jogar/bike-na-ladeira/` é gerado e fica fora do Git. O mapa em `src/mundo/data/` é do OpenStreetMap, na licença ODbL: o crédito na página do jogo e em `public/licencas.txt` não pode sair.
- Rasante na Montanha: edite `jogos/rasante-na-montanha/src/`; `public/jogar/rasante-na-montanha/` é gerado e fica fora do Git. Encostar no chão devolve a pessoa ao ar: não traga de volta a queda do original.
- Manobras na Neve: edite `jogos/manobras-na-neve/src/`; `public/jogar/manobras-na-neve/` é gerado e fica fora do Git. Quem cai volta de pé: não traga de volta o fim de partida por queda.
- Kart dos Bichos: edite `jogos/kart-dos-bichos/src/`; `public/jogar/kart-dos-bichos/` é gerado e fica fora do Git. Não traga de volta os personagens nem os objetos do original, que lembravam jogos de outra marca. O que decide a corrida usa `pista/acaso.js`, nunca `Math.random`.
- Rali na Chuva: edite `jogos/rali-na-chuva/src/`; `public/jogar/rali-na-chuva/` é gerado e fica fora do Git. A ajuda nas curvas só freia e puxa um pouco: o carro não pode fazer a curva sozinho.
- Robôs no Subsolo: edite `jogos/robos-no-subsolo/src/`; `public/jogar/robos-no-subsolo/` é gerado e fica fora do Git. Os tiros, os robôs e as imagens do original ficam como são: foi escolha do dono.
- Do Lago ao Farol: edite `jogos/do-lago-ao-farol/src/`; `public/jogar/do-lago-ao-farol/` é gerado e fica fora do Git. Os modelos de `assets/` já estão comprimidos em um formato próprio, lido por `src/estrada/asset.js`.
- Saltos no Cânion: edite `jogos/saltos-no-canion/src/`; `public/jogar/saltos-no-canion/` é gerado e fica fora do Git. A trilha de cada dia (`DO_DIA`, em `partida.ts`) segue a ordem das metas em `jogos/cadastro.ts`: mudou uma, mude a outra.
- Duelo de Dragões: edite `jogos/duelo-de-dragoes/src/`; `public/jogar/duelo-de-dragoes/` é gerado e fica fora do Git. As músicas são de Matthew Pablo, na licença CC BY 3.0: o crédito na página do jogo e em `public/licencas.txt` não pode sair. Não traga de volta a parte online.
- Vida na Ilha: edite `jogos/vida-na-ilha/src/`; `public/jogar/vida-na-ilha/` é gerado e fica fora do Git. A ordem de `TEMAS`, em `partida.ts`, segue a das metas em `jogos/cadastro.ts`: mudou uma, mude a outra. Não traga de volta as máquinas de aposta do original.
- Pesca em Alto-Mar: edite `jogos/pesca-em-alto-mar/src/`; `public/jogar/pesca-em-alto-mar/` é gerado e fica fora do Git. A ordem de `ROTEIROS`, em `partida.ts`, segue a das metas em `jogos/cadastro.ts`: mudou uma, mude a outra. O jogo só abre em navegador com WebGPU; os testes sem placa de vídeo usam `src/semcena.ts`, que não entra na versão publicada.
- Moto a Mil: edite `jogos/moto-a-mil/src/`; `public/jogar/moto-a-mil/` é gerado e fica fora do Git. O traçado, as casas e a vegetação são do OpenStreetMap, na licença ODbL, e o relevo é do Copernicus: os créditos na página do jogo e em `public/licencas.txt` não podem sair. Não traga de volta os nomes de lugares, a prova e as marcas do original.
- Monstro Guloso: edite `jogos/monstro-guloso/src/`; `public/jogar/monstro-guloso/` é gerado e fica fora do Git. É baseado em Eat Everything, de Anas Lakhani (MIT): o crédito na página do jogo e em `public/licencas.txt` não pode sair.
- Sinuca do Caramelo: edite `jogos/sinuca-do-caramelo/src/`; `public/jogar/sinuca-do-caramelo/` é gerado e fica fora do Git. É baseado em 8-Ball Pool, de Tobias Müller (MIT): o crédito na página do jogo e em `public/licencas.txt` não pode sair. A conta de `src/mesa/nucleo.js` decide a mesa do dia: mudá-la muda a partida de todos.
- Basquete no Terraço: edite `jogos/basquete-no-terraco/src/`; `public/jogar/basquete-no-terraco/` é gerado e fica fora do Git. É baseado em Sunset Hoops, de Tobias Müller (MIT): o crédito na página do jogo e em `public/licencas.txt` não pode sair. A conta de `src/quadra/regras.js` decide os arremessos do dia: mudá-la muda a partida de todos.
- Golfe das Capivaras: edite `jogos/golfe-das-capivaras/src/`; `public/jogar/golfe-das-capivaras/` é gerado e fica fora do Git. É baseado em Fairway Golf Simulator, de Dustin Oberloh (MIT): o crédito na página do jogo e em `public/licencas.txt` não pode sair. Os arquivos de `assets/` e `src/campos.json` saem de `ferramentas/campos-de-golfe.mjs`: não edite à mão. Mudar um campo ou a física de `src/bola/` muda a partida de todos.
- Trinca do Totó: edite `jogos/trinca-do-toto/src/`; `public/jogar/trinca-do-toto/` é gerado e fica fora do Git. É baseado em Rufus Crush, de Brandon Hoult (MIT): o crédito na página do jogo e em `public/licencas.txt` não pode sair. `src/regras/fases.txt` sai de `ferramentas/fases-do-toto.mjs`: não edite à mão. Mudar as regras de `src/regras/` ou a ordem das fases muda o tabuleiro do dia de todos e o caminho de quem já joga.
- Defenda o Fogo: edite `jogos/defenda-o-fogo/src/`. Nunca edite `public/jogar/defenda-o-fogo/index.html`, que é gerado; depois de construir, inclua esse arquivo no commit.
- Os arquivos de `jogos/defenda-o-fogo/src/` dividem um só escopo, unidos em ordem alfabética, sem import/export.
- Celular primeiro: teste em 390x844, alvos de toque com 44 px ou mais, e cuide do desempenho em aparelhos simples.
- Português do Brasil em textos, commits e documentação.
- Atalhos que mudam a partida só existem com `DEV`. Não os libere na versão publicada.
- Tudo precisa caber no plano gratuito da Cloudflare. Pergunte antes de adotar algo pago.
- Jogo, código ou arte de terceiros só entra com licença conferida e aviso em `public/licencas.txt`. O aviso do Cinderwatch e o do three.js não podem sair.
- Os jogos de surfe e ladeira usados como referência não têm licença: só a ideia pode ser aproveitada.
- Sem chat, sem caixa de recompensa, sem prêmio em dinheiro e com o mínimo de dados pessoais, porque menores de idade vão jogar.
- Tela do portal que lista jogos ou conquistas usa `useProntos()` e `useConquistas()` (`site/src/ajustes.ts`), para respeitar o que o dono desligou no painel (`docs/sistema/painel.md`).
- Nunca versione senhas ou tokens. O e-mail do dono também fica só na Cloudflare (`DONO_EMAIL`).
- Ao concluir uma tarefa, atualize `docs/progresso.md` e `docs/etapas.md`; se mexeu em um jogo, a ficha em `docs/jogos/`; se mudou recurso ou serviço, também `docs/contexto.md`; se houve uma escolha, registre em `docs/decisoes.md`.
