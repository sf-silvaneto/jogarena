# Jogarena

Site de jogos grátis de navegador, em português, para o público brasileiro. No ar em https://jogarena.pages.dev, com quatro jogos: **Defenda o Fogo**, defesa de torre em 3D (JavaScript com three.js em `jogos/defenda-o-fogo/`), **Drift na Serra**, corrida de derrapagem (TypeScript com three.js em `jogos/drift-na-serra/`), **Drift no Lago**, o Fuji Drift original adaptado, só para computador (TypeScript com three.js em `jogos/drift-no-lago/`), e **Resgate no Temporal**, resgate no mar (TypeScript com three.js em `jogos/resgate-no-temporal/`). O portal é React com TypeScript em `site/`.

## Antes de começar

Comece por `docs/contexto.md`, o resumo do projeto. O índice de tudo é `docs/README.md`. Depois, conforme a tarefa:

1. `docs/progresso.md`: onde o projeto está e o que cada entrega trouxe. `docs/etapas.md`: o plano e o que falta.
2. `docs/jogos/<id>.md`: a ficha de cada jogo, com origem, mudanças, pendências e código. `docs/tecnica.md`: o portal e as peças comuns.
3. `docs/escopo.md`: o que entra e o que não entra em cada etapa.
4. `docs/marca.md`: identidade, cores, mascote e voz. Leia antes de mexer em tela ou texto.
5. `docs/decisoes.md`: o que foi decidido e por quê. `docs/novo-jogo.md`: as oito fases de um jogo, do bruto ao ar; siga na ordem e não pule a pergunta do fim de cada uma. `docs/padrao-dos-jogos.md`: como cada tela, comando, som e conquista deve ser, e onde cadastrar o jogo; leia antes de criar um jogo ou mexer em tela comum.
6. `docs/analise-2026-12-24.md`: decisões do Silvestre sobre vários jogos e compatibilidade (celular, computador e controle, com selos e filtros), análise do escopo e teste dos candidatos Blue Velocity e Fuji Drift. Sugestões ali não são decisões aprovadas.
7. `docs/analise-site-2026-12-24.md`: análise somente leitura do site no ar em janela retrato, com erros confirmados, problemas prováveis, melhorias sugeridas e ordem recomendada. Sugestões ali não são decisões aprovadas; janela larga, paisagem e controle real ainda precisam de teste.

`docs/analise-de-mercado.md` traz concorrentes, licenças de outros jogos e regras no Brasil. Leia só quando o assunto for esse.

## Comandos

- `npm run construir`: monta a versão publicada.
- `npm run testar`: monta tudo, confere os tipos e as páginas e joga uma partida inteira em tamanho de computador e de celular. Precisa do Chrome e, uma vez, de `npm install`.
- `npm run abrir`: servidor local, com endereço para testar no celular.

## Regras

- **Enviar para `main` publica o site na hora.** Rode `npm run testar` antes. Toda mudança vai em uma branch, que ganha um endereço de prévia, e entra na `main` por PR.
- Versionamento em `docs/fluxo-git.md`: tarefa numerada no GitHub, branch `área/número-assunto`, commit com `(#número)` e PR com `Closes #número`.
- Portal: edite `site/src/`; as páginas em `public/` são geradas e ficam fora do Git. Nome, cor, textos e metas de cada jogo ficam só em `jogos/cadastro.ts`; as telas comuns, em `ferramentas/telas.mjs`.
- Drift na Serra: edite `jogos/drift-na-serra/src/`; `public/jogar/drift-na-serra/` é gerado e fica fora do Git. Tudo gerado em código e leve: modelos e imagens do Fuji Drift original só entram em Drift no Lago.
- Drift no Lago: edite `jogos/drift-no-lago/src/`; `public/jogar/drift-no-lago/` é gerado e fica fora do Git. Nenhuma marca de carro em modelo, imagem, texto ou nome de arquivo; o teste confere. Arquivo novo em `jogos/drift-no-lago/assets/` precisa ser comprimido e ter menos de 25 MiB.
- Resgate no Temporal: edite `jogos/resgate-no-temporal/src/`; `public/jogar/resgate-no-temporal/` é gerado e fica fora do Git. Não traga de volta as quatro imagens do original.
- Defenda o Fogo: edite `jogos/defenda-o-fogo/src/`. Nunca edite `public/jogar/defenda-o-fogo/index.html`, que é gerado; depois de construir, inclua esse arquivo no commit.
- Os arquivos de `jogos/defenda-o-fogo/src/` dividem um só escopo, unidos em ordem alfabética, sem import/export.
- Celular primeiro: teste em 390x844, alvos de toque com 44 px ou mais, e cuide do desempenho em aparelhos simples.
- Português do Brasil em textos, commits e documentação. Letra nova na tela do jogo precisa existir em `70-pixelfont.js`.
- Atalhos que mudam a partida só existem com `DEV`. Não os libere na versão publicada.
- Tudo precisa caber no plano gratuito da Cloudflare. Pergunte antes de adotar algo pago.
- Jogo, código ou arte de terceiros só entra com licença conferida e aviso em `public/licencas.txt`. O aviso do Cinderwatch e o do three.js não podem sair.
- Os jogos de surfe e ladeira usados como referência não têm licença: só a ideia pode ser aproveitada.
- Sem chat, sem caixa de recompensa, sem prêmio em dinheiro e com o mínimo de dados pessoais, porque menores de idade vão jogar.
- Nunca versione senhas ou tokens.
- Ao concluir uma tarefa, atualize `docs/progresso.md` e `docs/etapas.md`; se mexeu em um jogo, a ficha em `docs/jogos/`; se mudou recurso ou serviço, também `docs/contexto.md`; se houve uma escolha, registre em `docs/decisoes.md`.
