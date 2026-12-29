# Painel do dono

Página para cuidar do site sem mexer no código: <https://jogarena.pages.dev/painel/>. Só abre para uma conta Google. Nenhuma página do site leva a ela, e os buscadores não a guardam; quem protege é o servidor, não o endereço escondido.

## Ligar (uma vez, na Cloudflare)

1. Em **Workers & Pages > jogarena > Settings > Variables and Secrets**, em **Production**, crie `DONO_EMAIL` com o e-mail da conta Google do dono. O e-mail não vai para o código, que é público.
2. Em **Deployments**, use "Retry deployment": variável nova só vale na publicação seguinte.
3. Abra `/painel/` e entre com o Google.

O endereço de volta do Google é o mesmo do login comum, então não há nada a mudar no Google. Se o aplicativo estiver em **Testing**, o e-mail precisa estar na lista de teste. O painel também precisa do `BANCO` e do login ligados ([conta.md](conta.md)). Para fechá-lo, remova `DONO_EMAIL`; trocar o e-mail derruba quem estava dentro.

## O que dá para fazer

| Aba | O que faz |
| --- | --- |
| Denúncias | Apelido, motivo e quantas vezes. Dá para arquivar, trocar o nome por um sorteado ou tirar do ranking |
| Site | Manutenção, com um texto, e o aviso no alto das páginas. "Ver tudo aberto neste aparelho" deixa o dono olhar por dentro com o site fechado |
| Jogos | Liga e desliga cada jogo. Saem junto a página, a carta, as conquistas e o ranking dele |
| Ranking | Resultados que o servidor achou estranhos: aceitar ou tirar |
| Apelidos | Procura uma pessoa, mostra os resultados dela, troca o nome, esconde, mostra ou apaga |
| Presentes | Dá uma carta, com recado, a todos ou a uma pessoa do ranking. Vale por 30 dias |
| Números | Pessoas no ranking, contas e partidas por jogo |

O que muda chega a todos em até dois minutos: o servidor guarda a resposta por 30 segundos, e o navegador, por um minuto.

## Como funciona

| Endereço | O que faz |
| --- | --- |
| `GET /api/site` | Jogos fora do ar, manutenção, aviso e a hora do último presente. Toda página pergunta |
| `GET /api/presentes?desde=` | Presentes de todos e, com o código do aparelho em `x-jogador`, os da pessoa |
| `POST /api/denuncias` | Denúncia do ranking: apelido e um motivo da lista |
| `GET /api/painel/entrar` | Leva ao Google e pede também o e-mail |
| `GET /api/painel`, `POST /api/painel` | O painel inteiro, e cada ação. Tudo confere de novo quem é |
| `GET /api/painel/pessoas` | Busca por apelido (`?busca=`) ou resultados de uma pessoa (`?quem=`) |

- **Quem entra:** o e-mail confirmado pelo Google precisa ser igual a `DONO_EMAIL`. Ele só é comparado, nunca guardado. A entrada vale 12 horas em um cookie `SameSite=Strict`, separado do login de quem joga.
- **Onde fica:** `servidor/painel.ts` (ações), `servidor/site.ts` (o que as páginas perguntam), `servidor/ajustes.ts` (o que está guardado), `site/src/PainelDoDono.tsx` (a tela, que só baixa depois de entrar).
- **Fechar jogo ou site:** quem fecha é `public/estado.js`, no navegador, em todas as páginas e jogos; o servidor recusa partida nova no ranking. Quem está no meio de uma partida termina. Um navegador alterado ainda abre o arquivo do jogo, porque os arquivos são públicos: isto é organização, não segredo. Se o servidor falhar, o site fica aberto.
- **Páginas que nunca fecham:** painel, contato, denúncias, privacidade e termos.
- **Tela nova que lista jogos** usa `useProntos()`, e conquistas, `useConquistas()` (`site/src/ajustes.ts`), nunca a lista direta: senão o jogo desligado continua aparecendo.
- **Trocar o nome:** o antigo entra em `barrados` e não volta, nem com outra grafia. A pessoa escolhe outro no próximo envio.
- **Plano gratuito:** cada página aberta faz um pedido a mais ao servidor, no máximo um por minuto por aparelho.

## Testar

`npm run abrir` traz um Google de mentira que entra como dono. As regras e as telas ficam em `ferramentas/testar/testar-painel.mjs`.
