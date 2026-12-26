# Site de jogos de navegador: análise e plano

> Pesquisa de 24/12/2026, guardada como história.

24 de dez. de 2026 · @Silva Neto

Dá para começar com cinco jogos prontos, bonitos e com licença que permite copiar, alterar e lucrar. O diferencial do site deve ser a competição em português, porque os jogos em si qualquer pessoa pode copiar.

## O que está acontecendo

A onda é real, e o público chega por vídeo curto no Twitter. Três exemplos de dezembro:

- [Too Close](https://x.com/Pixel369/status/2135591660533002438), corrida atrás de tornado com amigos: 802 mil visualizações em pouco mais de um dia.
- [−34°](https://x.com/hakimieiqbal/status/2135346256788525173), só dirigir na neve ouvindo música: 80 mil partidas em 24 horas, segundo quem divulgou (a conta também promove uma ferramenta de IA).
- [Tenochtitlan de águia](https://x.com/eminimnim/status/2132952592451829777), voo sobre a cidade asteca: 4 mil curtidas, com código aberto.

**O Freudix é o modelo mais próximo da sua ideia.** O [site](https://freudix.games/) tem 8 jogos próprios, ranking por jogo e geral, ranking da semana, apelido sem cadastro e partidas com amigos por link.

Ele também mostra a parte difícil. No dia 24/12, às 13h34, havia 3 pessoas jogando e pouco mais de 300 apelidos no ranking. Jogo bonito não traz público sozinho; divulgação precisa entrar no plano desde o começo.

**Há espaço em português.** Uma busca no Twitter por posts em português sobre jogos de navegador feitos com IA, com mais de 100 curtidas desde novembro, não trouxe nenhum. A concorrência geral existe: o [Poki](https://poki.com/br) já funciona em português e [declara mais de 100 milhões de jogadores por mês](https://poki.com/blog/state-of-web-gaming-report-2026) no mundo.

**Dois números do Brasil mudam o projeto**, ambos da [Pesquisa Game Brasil 2026](https://tecnoblog.net/noticias/jogador-brasileiro-esta-mais-atento-ao-uso-da-ia-em-games-mostra-pesquisa/):

- 44,1% preferem jogar no celular, contra 21,1% no PC. Muitos jogos que viralizam só rodam em computador.
- 40,9% poderiam deixar de comprar um jogo feito com IA. Vale vender o site como “jogos grátis no navegador”, e não como “jogos de IA”.

## Os cinco jogos para começar

Quatro dos cinco têm controle de toque para celular. Todos têm código sob licença MIT, que permite copiar, alterar e ganhar dinheiro, desde que o aviso de licença do autor continue junto.

| Jogo | O que é | Celular | O que mudar no seu site | Cuidado |
| --- | --- | --- | --- | --- |
| [Cinderwatch](https://github.com/kevintngo/cinderwatch) ([jogar](https://kevintngo.github.io/cinderwatch/)) | Defesa de torre em 3D, 5 cenários, chefes | Sim | Ranking por onda e desafio diário com o mesmo mapa para todos | Nenhum relevante: tudo é gerado em código, em um arquivo de 1,1 MB |
| [Storm Passage](https://github.com/heldeneye/storm-passage) ([jogar](https://stormpassage.xyz/)) | Barco em mar de tempestade, visual excelente | Sim | Falta objetivo: criar entregas, tempo e combustível | Quase só cenário hoje; precisa virar jogo |
| [Swingverse](https://github.com/earthtojake/swingverse) ([jogar](https://swingverse.app/)) | Balançar por corda entre prédios, com corrida contra o relógio | Sim | Já tem ranking e criador de percursos; traduzir e criar cidade brasileira | Retirar a marca e os personagens da Jelly Games e trocar a rádio americana |
| [Kinema](https://github.com/2600th/Kinema) ([jogar](https://kinema-play.vercel.app/)) | Plataforma 3D com editor de fases | Sim | Base para os seus jogos originais | Bom motor, mas pouco conteúdo pronto |
| [RallyBench](https://github.com/matthewthedude/rallybench) ([jogar](https://rallybenchbymatthewabides.xyz/)) | Rali na chuva com gráfico de console | Não, só PC | Ranking mundial e corrida a dois já prontos | Modelos e texturas exigem crédito ao autor (CC BY 4.0); 216 MB de arquivos |

Comece pelo **Cinderwatch**: é o mais leve, roda em celular e já guarda a melhor onda do jogador, que vira pontuação de ranking. Ele também aceita um número fixo que repete o mesmo mapa, a base do desafio do dia.

Os cinco códigos foram baixados e as licenças lidas em 24/12/2026. No PC, Cinderwatch e Storm Passage abriram e rodaram, o Kinema chegou ao menu, e Swingverse e RallyBench foram vistos só até a tela de carregamento. Nenhum foi testado em celular real nesta análise, e o autor do Cinderwatch diz que só testou o toque em emulador.

## Segunda leva

Estes também têm código aberto, mas dão mais trabalho ou limitam o público.

| Jogo | O que é | Licença do código | Por que depois |
| --- | --- | --- | --- |
| [Instar](https://github.com/SamG-Coder/instar) | Estratégia com insetos, 2 a 8 jogadores | MIT | Exige navegador com WebGPU e baixa até 60 MB; feito em Rust |
| [CDMX Eagle](https://github.com/nim442/cdmx-eagle) | Voo de águia sobre a cidade asteca | MIT, com créditos de terceiros | Pede Chrome recente no computador |
| [Miplands](https://github.com/reczkok/miplands) | Mundo de blocos com água realista | MIT | O próprio autor chama de demonstração técnica |
| [Neon Zenith](https://github.com/billpwchan/neon-zenith) | Voo por cidade cyberpunk | MIT | Carrega 120 MB; os modelos exigem crédito e alguns imitam carros de marcas reais |
| [Claude of Tanks](https://github.com/Kevin-Liu-01/Claude-of-Tanks) | Batalha de tanques, 16 modos | MIT | Repositório de 11 GB e muito parecido com World of Tanks |

Para criar jogos próprios, a coleção [threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) (MIT) ensina o Claude Code a montar jogos 3D para navegador.

## O que não copiar

Repositório público não é o mesmo que uso livre. Sem licença escrita, os direitos continuam com o autor, e a saída é pedir autorização ou apenas colocar um link.

- **[Petit Goal](https://x.com/ln_dev7/status/2135061736981971417)** (futebol de rua 3x3): o código está no GitHub, mas a licença proíbe publicar em outro site, mesmo com crédito.
- **[Low Sun](https://claude.ai/artifact/Ad1AgixsAzWAp4y6p6zkCA) e [Déferlante](https://claude.ai/artifact/CYuBuz93wGWtVSjJyJ2Qj1)**, os dois exemplos de referência: nenhuma licença nem repositório aparece nas páginas. Valem como inspiração, assim como os outros jogos do Freudix.
- **[Too Close](https://github.com/spawnite/arcade)**: o código do jogo é livre, mas o motor é da Spawnite, e uma cópia pública só pode sair pela plataforma dela. Dá para aproveitar trechos, como o tornado.
- **[Starglade](https://github.com/kevintngo/starglade-astra), [Archmage](https://github.com/RezAIT00/Archmage), [Breakwater](https://github.com/RezAIT00/breakwater) e [GLIM](https://github.com/RezAIT00/glim)**: o GitHub não mostrava licença em 24/12/2026.

Ideia e gênero são livres. Um jogo de surfe próprio, com código, nome e arte seus, não precisa de autorização de ninguém.

Antes de publicar qualquer jogo, confira três coisas: o arquivo de licença, os créditos de modelos e sons, e se há marca de terceiros no visual.

## Competição e progresso

É aqui que o site deixa de ser uma vitrine de jogos dos outros. Em ordem de prioridade:

1. **Desafio do dia.** O mesmo mapa para todo mundo, com ranking que zera à meia-noite. Dá motivo para voltar amanhã.
2. **Ranking por jogo e geral.** O primeiro lugar de cada jogo soma pontos no geral, então vale a pena experimentar todos.
3. **Desafiar um amigo no WhatsApp.** A pessoa termina, toca em um botão e envia: “Cheguei na onda 18, duvido você passar”. Cada partida vira divulgação.
4. **Nível, medalhas e sequência de dias** no perfil, valendo para todos os jogos.
5. **Ranking por estado e cidade.** Rivalidade local que não apareceu no ranking do Freudix.

O jogador começa sem cadastro, só com apelido. O login entra depois, para quem quiser guardar o progresso em outro aparelho.

**Trapaça aparece cedo em qualquer ranking.** No início, basta limitar envios e recusar pontuações impossíveis. O RallyBench grava os comandos do jogador e refaz a corrida para achar tempos falsos, e esse código também pode ser aproveitado.

## Regras no Brasil

Um site de jogos grátis será acessado por menores de idade, então o [ECA Digital](https://agenciagov.ebc.com.br/noticias/202608/eca-digital-conheca-as-regras-de-protecao-de-criancas-e-adolescentes-no-ambiente-online), em vigor desde março de 2026, deve orientar o projeto. A multa pode chegar a R$ 10 por usuário cadastrado.

- **Caixas de recompensa pagas:** não usar.
- **Chat:** lançar sem. Conversa entre jogadores exige moderação e controle dos responsáveis.
- **Anúncios:** não direcionar por perfil a crianças e adolescentes. Usar anúncio ligado ao conteúdo da página.
- **Dados:** pedir só o apelido no começo e filtrar nomes ofensivos.

**Prêmio em dinheiro fica para depois.** Concursos promocionais com prêmio [dependem de autorização do Ministério da Fazenda](https://www.gov.br/pt-br/servicos/obter-autorizacao-para-atividades-de-distribuicao-gratuita-de-premios-a-titulo-de-propaganda-ou-de-captacao-de-poupanca-popular), que só atende empresas. Há [advogados que defendem](https://www.migalhas.com.br/depeso/291839/esports--a-equivocada-submissao-dos-torneios-a-caixa) que torneio de habilidade não entra nessa regra, mas o ponto é discutido. Medalhas e destaque no site evitam o problema.

Este resumo não substitui um advogado, principalmente antes de cobrar, anunciar ou premiar.

## Como montar

Dá para lançar a primeira versão em hospedagem gratuita. O plano grátis do [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits) aceita 20 mil arquivos por site e até 25 MB por arquivo, e nenhum arquivo dos cinco jogos que vai para o site passa disso.

1. **Portal com um jogo.** Página inicial, página do Cinderwatch em português, apelido e ranking.
2. **Desafio do dia e botão de WhatsApp.** São os dois recursos que trazem gente de volta e gente nova.
3. **Storm Passage com objetivo.** Primeiro jogo realmente modificado, com nome e regras próprias.
4. **Swingverse e RallyBench traduzidos.** O RallyBench entra com aviso de que é só para PC.
5. **Perfil com nível e medalhas,** quando houver pelo menos três jogos com ranking.
6. **Primeiro jogo original,** feito sobre o Kinema, com tema brasileiro.

Cada jogo fica em sua própria pasta e envia a pontuação ao portal por um mesmo código curto. Assim, um jogo com defeito não derruba o site, e adicionar outro fica simples.

**Divulgação:** um vídeo de 15 a 30 segundos por jogo, no TikTok, Reels e Twitter, mostrando a cena mais bonita e o desafio do dia.

**Dinheiro:** anúncios só depois de haver público recorrente. Os jogos originais também podem ser publicados no Poki e no CrazyGames, que dividem a receita de anúncios.

## Decisões em aberto

- Nome e domínio do site.
- Público principal: celular, como sugerem os dados, ou PC.
- Seguir só com jogos hospedados no site, ou também indicar jogos de fora com link.
