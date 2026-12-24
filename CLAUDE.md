# Jogarena

Site de jogos grátis de navegador, em português, para o público brasileiro. No ar em https://jogarena.pages.dev, com três jogos: **Brasa**, defesa de torre em 3D (JavaScript com three.js em `jogos/brasa/`), **Poeira**, corrida de derrapagem (TypeScript com three.js em `jogos/poeira/`), e **Cerejeira Drift**, o Fuji Drift original adaptado, só para computador (TypeScript com three.js em `jogos/cerejeira/`). O portal é React com TypeScript em `site/`.

## Antes de começar

Comece por `docs/contexto.md`, o resumo do projeto. Depois, conforme a tarefa:

1. `docs/etapas.md`: o que está feito e o próximo passo.
2. `docs/tecnica.md`: como o jogo funciona, semente, aviso ao portal e limitações.
3. `docs/escopo.md`: o que entra e o que não entra em cada etapa.
4. `docs/marca.md`: identidade, cores, mascote e voz. Leia antes de mexer em tela ou texto.
5. `docs/decisoes.md`: o que foi decidido e por quê. `docs/novo-jogo.md`: passo a passo para adicionar um jogo.

`docs/analise-de-mercado.md` traz concorrentes, licenças de outros jogos e regras no Brasil. Leia só quando o assunto for esse.

## Comandos

- `npm run construir`: monta a versão publicada.
- `npm run testar`: monta tudo, confere os tipos e as páginas e joga uma partida inteira em tamanho de computador e de celular. Precisa do Chrome e, uma vez, de `npm install`.
- `npm run abrir`: servidor local, com endereço para testar no celular.

## Regras

- **Enviar para `main` publica o site na hora.** Rode `npm run testar` antes. Toda mudança vai em uma branch, que ganha um endereço de prévia, e entra na `main` por PR.
- Versionamento em `docs/fluxo-git.md`: tarefa numerada no GitHub, branch `área/número-assunto`, commit com `(#número)` e PR com `Closes #número`.
- Portal: edite `site/src/`; as páginas em `public/` são geradas e ficam fora do Git. Jogo novo entra em `site/src/jogos.ts`.
- Poeira: edite `jogos/poeira/src/`; `public/jogar/poeira/` é gerado e fica fora do Git. Tudo gerado em código e leve: modelos e imagens do Fuji Drift original só entram no Cerejeira Drift.
- Cerejeira Drift: edite `jogos/cerejeira/src/`; `public/jogar/cerejeira/` é gerado e fica fora do Git. Nenhuma marca de carro em modelo, imagem, texto ou nome de arquivo; o teste confere. Arquivo novo em `jogos/cerejeira/assets/` precisa ser comprimido e ter menos de 25 MiB.
- Brasa: edite `jogos/brasa/src/`. Nunca edite `public/jogar/brasa/index.html`, que é gerado; depois de construir, inclua esse arquivo no commit.
- Os arquivos de `jogos/brasa/src/` dividem um só escopo, unidos em ordem alfabética, sem import/export.
- Celular primeiro: teste em 390x844, alvos de toque com 44 px ou mais, e cuide do desempenho em aparelhos simples.
- Português do Brasil em textos, commits e documentação. Letra nova na tela do jogo precisa existir em `70-pixelfont.js`.
- Atalhos que mudam a partida só existem com `DEV`. Não os libere na versão publicada.
- Tudo precisa caber no plano gratuito da Cloudflare. Pergunte antes de adotar algo pago.
- Jogo, código ou arte de terceiros só entra com licença conferida e aviso em `public/licencas.txt`. O aviso do Cinderwatch e o do three.js não podem sair.
- Os jogos de surfe e ladeira usados como referência não têm licença: só a ideia pode ser aproveitada.
- Sem chat, sem caixa de recompensa, sem prêmio em dinheiro e com o mínimo de dados pessoais, porque menores de idade vão jogar.
- Nunca versione senhas ou tokens.
- Ao concluir uma tarefa, atualize `docs/etapas.md`; se mudou recurso ou serviço, também `docs/contexto.md`; se houve uma escolha, registre em `docs/decisoes.md`.
