# Jogarena

Jogos de navegador em português, com ranking e desafio do dia. São quatro: **Defenda o Fogo**, uma defesa de torre, **Drift na Serra**, uma corrida de derrapagem na terra, **Drift no Lago**, outra corrida, só para computador, e **Resgate no Temporal**, um resgate no mar.

**No ar:** https://jogarena.pages.dev

Enviar para a branch `main` publica o site sozinho. Veja `docs/publicar.md`.

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 22.18 ou mais novo. 

```bash
npm ci
npm run abrir
```

O terminal mostra um endereço para o computador e outro para testar no celular, no mesmo Wi-Fi.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run abrir` | Monta o jogo e abre o servidor de teste |
| `npm run construir` | Monta o portal e o jogo em `public/` |
| `npm run testar` | Joga uma partida inteira sozinho, em tamanho de computador e de celular, e confere as páginas do site |
| `npm run testar:site` | Confere só as páginas: links, largura, tamanho dos botões e página de erro |
| `npm run construir:teste` | Monta os jogos com atalhos de teste (`jogos/defenda-o-fogo/dev.html` e a pasta `teste/` dos outros três) |

## Pastas

| Pasta | Conteúdo |
| --- | --- |
| `site/` | Portal em React e TypeScript |
| `public/` | O site como vai ao ar |
| `jogos/defenda-o-fogo/src/` | Código do jogo Defenda o Fogo |
| `jogos/drift-na-serra/src/` | Código do jogo Drift na Serra |
| `jogos/drift-no-lago/` | Código, modelos e texturas do jogo Drift no Lago |
| `jogos/resgate-no-temporal/` | Código do jogo Resgate no Temporal |
| `servidor/`, `functions/` | Servidor do ranking, dos mais jogados e do progresso, na Cloudflare |
| `ferramentas/` | Scripts de montagem e servidor de teste |
| `docs/` | Documentação |

Não edite `public/jogar/defenda-o-fogo/index.html` à mão: ele é gerado a partir de `jogos/defenda-o-fogo/src/`.

## Documentação

O índice completo está em [docs/README.md](docs/README.md).

| Documento | Para quê |
| --- | --- |
| [Contexto](docs/contexto.md) | Entender o projeto em poucos minutos |
| [Progresso](docs/progresso.md) | Onde estamos e o que cada entrega trouxe |
| [Jogos](docs/jogos/README.md) | A ficha de cada jogo |
| [Etapas](docs/etapas.md) e [escopo](docs/escopo.md) | O que está feito, o que falta e o que não entra |
| [Decisões](docs/decisoes.md) | O que foi decidido e por quê |
| [Técnica](docs/tecnica.md), [ranking](docs/ranking.md) e [login](docs/conta.md) | Como os jogos, o portal e o servidor funcionam |
| [Marca](docs/marca.md) | Cores, mascote e modo de falar |
| [Novo jogo](docs/novo-jogo.md) | As oito fases de um jogo, do bruto ao ar |
| [Fluxo no Git](docs/fluxo-git.md) e [publicar](docs/publicar.md) | Tarefas, branches, PRs e publicação |
| [Testes em aparelhos](docs/testes-em-aparelhos.md) | O que conferir em celular, computador e controle |
| [Análise de mercado](docs/analise-de-mercado.md) | Concorrentes, licenças e regras no Brasil |
| [Segurança](SECURITY.md) | Como avisar uma falha |

## Licença

© 2026 [Silva Neto](https://github.com/sf-silvaneto). Todos os direitos reservados: o repositório é público só para consulta. Veja [LICENSE](LICENSE).

As partes de outros autores continuam com a licença original. Defenda o Fogo é uma versão modificada de [Cinderwatch](https://github.com/kevintngo/cinderwatch), de kevintngo. Resgate no Temporal é uma versão modificada do [Storm Passage](https://github.com/heldeneye/storm-passage), de Heldeneye. Drift no Lago é uma versão modificada do [Fuji Drift](https://github.com/diffusionstudio/fuji-drift), da Diffusion Studio, e Drift na Serra usa partes dele. Os três originais estão sob licença MIT. Os avisos ficam em `public/licencas.txt` e precisam continuar publicados junto com os jogos.
