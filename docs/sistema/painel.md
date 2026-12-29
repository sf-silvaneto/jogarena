# Painel do dono

Página para cuidar do site sem mexer no código: <https://jogarena.pages.dev/painel/>. Só abre para a conta Google do dono. Depois de entrar uma vez pelo Google, aparece o botão **Painel** no alto de todas as páginas, só nesse aparelho; em outro aparelho, é entrar de novo pelo Google. Os buscadores não guardam a página, e quem protege é o servidor, não o endereço escondido.

## Ligar (uma vez, na Cloudflare)

1. Em **Workers & Pages > jogarena > Settings > Variables and Secrets**, em **Production**, crie `DONO_EMAIL` com o e-mail da conta Google do dono. O e-mail não vai para o código, que é público.
2. Em **Deployments**, use "Retry deployment": variável nova só vale na publicação seguinte.
3. Abra `/painel/` e entre com o Google. Faça isso também no celular ou em cada aparelho de onde quiser usar o botão do topo.

O endereço de volta do Google é o mesmo do login comum, então não há nada a mudar no Google. Se o aplicativo estiver em **Testing**, o e-mail precisa estar na lista de teste. O painel também precisa do `BANCO` e do login ligados ([conta.md](conta.md)). Para fechá-lo, remova `DONO_EMAIL`; trocar o e-mail derruba quem estava dentro.

## O que dá para fazer

| Aba | O que faz |
| --- | --- |
O menu tem três grupos: **Números** (Resumo, Visitas, Jogos, Erros), **Pessoas** (Denúncias, Ranking, Apelidos, Presentes) e **Site** (Ajustes, Agenda, Histórico, Planilhas). A parte aberta fica no endereço (`/painel/#visitas`), e recarregar ou voltar leva à mesma.

| Aba | O que faz |
| --- | --- |
| Resumo | O que pede atenção hoje, visitas e jogos de hoje e o que está na agenda |
| Visitas | Visitas, pessoas, páginas e partidas por hora, dia, semana, mês ou desde o começo, com o período anterior para comparar, as 24 horas do dia, de onde vieram, aparelho e páginas mais abertas |
| Jogos | Liga e desliga cada jogo. Saem junto a página, a carta, as conquistas e o ranking dele. Partidas começadas, quantas vão até o fim, tempo médio e desafios vencidos |
| Erros | O que quebrou nos últimos 30 dias, sem dizer de quem: página, o que houve, sistema e navegador, e o nome do erro |
| Denúncias | Apelido, motivo e quantas vezes. Dá para arquivar, trocar o nome por um sorteado ou tirar do ranking |
| Ranking | Resultados que o servidor achou estranhos: aceitar ou tirar |
| Apelidos | Procura uma pessoa, mostra os resultados dela, troca o nome, esconde, mostra ou apaga. Palavras e apelidos barrados, e quem já está no ranking com uma delas |
| Presentes | Dá uma carta, com recado, a todos ou a uma pessoa, agora ou com data. Mostra quem já recebeu e quantos aparelhos |
| Ajustes | Manutenção, com um texto, aviso no alto das páginas, jogo em destaque, e desligar só o ranking ou só a entrada com Google. "Ver tudo aberto neste aparelho" deixa o dono olhar por dentro com o site fechado |
| Agenda | Muda o site sozinho na hora marcada, em até um ano, com começo e fim: aviso, manutenção, jogo no ar ou fora, destaque |
| Histórico | O que foi feito nos últimos 90 dias e os acessos ao painel, com **Desfazer**. Uma volta só acontece se aquilo não mudou de novo depois |
| Planilhas | Visitas, páginas, jogos, ranking e erros em CSV, até 15 mil linhas cada, sem fórmula ao abrir no Excel |

O que muda chega a todos em até dois minutos: o servidor guarda a resposta por 30 segundos, e o navegador, por um minuto.

## Como funciona

| Endereço | O que faz |
| --- | --- |
| `GET /api/site` | Jogos fora do ar, manutenção, aviso, destaque e a hora do último presente. Toda página pergunta, no máximo uma vez por minuto. A agenda nunca sai daqui; quem a aplica é o servidor na leitura |
| `POST /api/visitas` | Uma página aberta: página, origem (em categorias) e se é a primeira do dia naquele aparelho. Ignora navegador automático, o painel e o aparelho do dono |
| `POST /api/erros` | Um erro do site ou de um jogo: página, tipo da lista e o nome do erro com o lugar no código |
| `GET /api/painel/numeros?periodo=` | Visitas e jogos do período, com o anterior e a comparação |
| `GET /api/painel/planilha?qual=` | A planilha CSV |
| `GET /api/painel/nomes` | Palavras e apelidos barrados, e quem está no ranking com eles |
| `POST /api/painel/abrir` | Troca a conta do dono, já conectada, por uma entrada no painel |
| `GET /api/presentes?desde=` | Presentes de todos e, com o código do aparelho em `x-jogador`, os da pessoa |
| `POST /api/denuncias` | Denúncia do ranking: apelido e um motivo da lista |
| `GET /api/painel/entrar` | Leva ao Google e pede também o e-mail |
| `GET /api/painel`, `POST /api/painel` | O painel inteiro, e cada ação. Tudo confere de novo quem é |
| `GET /api/painel/pessoas` | Busca por apelido (`?busca=`) ou resultados de uma pessoa (`?quem=`) |

- **Quem entra:** o e-mail confirmado pelo Google precisa ser igual a `DONO_EMAIL`. Ele só é comparado, nunca guardado. A entrada vale 12 horas em um cookie `SameSite=Strict`, separado do login de quem joga.
- **Botão no topo:** ao entrar pelo Google, o aparelho ganha uma marca que vale 90 dias e o mesmo aparelho passa a abrir o painel em um toque pela conta do dono já conectada no site. Sem essa marca (outro aparelho, outro navegador) e em sessão de aparelho emprestado, a conta comum não abre o painel. Sair do painel apaga a marca deste aparelho.
- **Onde fica:** `servidor/painel.ts` (ações), `servidor/site.ts` (o que as páginas perguntam), `servidor/ajustes.ts` (o que está guardado), `servidor/contagem.ts` (visitas e erros), `servidor/numeros.ts` (os números e as planilhas), `site/src/painel/` (a tela, que só baixa depois de entrar).
- **Fechar jogo ou site:** quem fecha é `public/estado.js`, no navegador, em todas as páginas e jogos; o servidor recusa partida nova no ranking. Quem está no meio de uma partida termina. Um navegador alterado ainda abre o arquivo do jogo, porque os arquivos são públicos: isto é organização, não segredo. Se o servidor falhar, o site fica aberto.
- **Páginas que nunca fecham:** painel, contato, denúncias, privacidade e termos.
- **Tela nova que lista jogos** usa `useProntos()`, e conquistas, `useConquistas()` (`site/src/ajustes.ts`), nunca a lista direta: senão o jogo desligado continua aparecendo.
- **Trocar o nome:** o antigo entra em `barrados` e não volta, nem com outra grafia. A pessoa escolhe outro no próximo envio.
- **Plano gratuito:** cada página aberta faz um pedido a mais ao servidor, no máximo um por minuto por aparelho. A contagem toda para ao chegar a 40 mil das 100 mil gravações diárias (`TETO_DE_GRAVACOES`), contando linhas gravadas e não páginas, e o painel avisa até as 21h; o dia do banco vira nessa hora, e não à meia-noite de Brasília. Sem cookies de medição e sem dizer quem visitou: só somas em `contagens`, por hora ou por dia.
- **Agenda sem relógio:** não há tarefa agendada. `naHora()` aplica na leitura o que venceu, e o que venceu sai da agenda na próxima mudança feita pelo dono.
- **Mudança ao mesmo tempo:** ajustes gravam só se ninguém mudou no meio (`mudarSite`), e desfazer checa se o valor ainda é o que a ação deixou.

## Testar

`npm run abrir` traz um Google de mentira que entra como dono. As regras e as telas ficam em `ferramentas/testar/testar-painel.mjs`.
