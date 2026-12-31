# Jogarena

Jogos de navegador em português, com ranking e desafio do dia. São trinta e três: **Defenda o Fogo**, uma defesa de torre, **Drift na Serra**, uma corrida de derrapagem na terra, **Drift no Lago**, outra corrida, só para computador, **Resgate no Temporal**, um resgate no mar, **Desenhe e Corra**, uma corrida na pista que a pessoa desenha, **Samurai Saltador**, pulos de bambu em bambu, **Voo na Costa**, um voo por dentro de aros, **Axolote na Tinta**, uma corrida sem fim por mundos de tinta, **Bike na Ladeira**, uma descida de bicicleta, **Rasante na Montanha**, um voo rente ao chão, **Manobras na Neve**, uma descida de snowboard, **Kart dos Bichos**, uma corrida de kart com objetos, **Rali na Chuva**, um rali visto de dentro do carro, **Robôs no Subsolo**, um jogo de tiro visto de cima, **Do Lago ao Farol**, uma corrida na estrada da serra, **Saltos no Cânion**, uma descida de bicicleta com manobras, **Duelo de Dragões**, um combate no ar, **Vida na Ilha**, uma ilha para cuidar, **Pesca em Alto-Mar**, uma pescaria só para computador, **Moto a Mil**, uma corrida de moto vista do capacete, **Monstro Guloso**, um monstro que come a cidade em 45 segundos, **Sinuca do Caramelo**, uma sinuca de bola 8, **Basquete no Terraço**, arremessos de basquete em um minuto, **Golfe das Capivaras**, três buracos de golfe por partida, **Trinca do Totó**, três peças iguais em linha com um labrador preto, **Pula-Pula nas Nuvens**, uma corrida de obstáculos com monstrinhos, **Skate no Expediente**, skate em cômodos gigantes, **Pedra no Rio**, atirar pedras para quicar na água, **Pingue-Pongue Relâmpago**, tênis de mesa em 3D, **Sapo Estagiário**, escalada em que o sapo só usa a língua, **Cata-Certo**, separação de lixo reciclável em uma esteira, **Xadrez de Caderno**, xadrez e xadrez chinês com problemas contra o relógio, e **Rei Cansado**, o xadrez em que vence quem levar o mate.

**No ar:** https://jogarena.pages.dev

Enviar para a branch `main` publica o site sozinho. Veja [publicar.md](docs/guias/publicar.md).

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
| `npm run abrir` | Monta tudo e abre o servidor de teste |
| `npm run construir` | Monta o portal e os jogos em `public/` |
| `npm run testar` | Joga uma partida inteira sozinho, em tamanho de computador e de celular, e confere as páginas do site |
| `npm run testar:site` | Confere só as páginas: links, largura, tamanho dos botões e página de erro |
| `npm run testar:api` | Confere só o servidor |
| `npm run novo-jogo <id> "Nome"` | Começa um jogo no padrão, com um exemplo que já roda ([passo a passo](docs/guias/novo-jogo.md)) |
| `npm run originais` | Vê se os donos dos jogos originais mudaram algo |
| `npm run construir:teste` | Monta os jogos com atalhos de teste (`jogos/defenda-o-fogo/dev.html` e a pasta `teste/` dos outros) |

## Pastas

| Pasta | Conteúdo |
| --- | --- |
| `jogos/` | Uma pasta por jogo: `defenda-o-fogo`, `drift-na-serra`, `drift-no-lago`, `resgate-no-temporal`, `desenhe-e-corra`, `samurai-saltador`, `voo-na-costa`, `axolote-na-tinta`, `bike-na-ladeira`, `rasante-na-montanha`, `manobras-na-neve`, `kart-dos-bichos`, `rali-na-chuva`, `robos-no-subsolo`, `do-lago-ao-farol`, `saltos-no-canion`, `duelo-de-dragoes`, `vida-na-ilha`, `pesca-em-alto-mar`, `moto-a-mil`, `monstro-guloso`, `sinuca-do-caramelo`, `basquete-no-terraco`, `golfe-das-capivaras`, `trinca-do-toto`, `pula-pula-nas-nuvens`, `skate-no-expediente`, `pedra-no-rio`, `pingue-pongue-relampago`, `sapo-estagiario`, `cata-certo`, `xadrez-de-caderno` e `rei-cansado` |
| `jogos/comum/` | O que os jogos dividem: cartas, ranking, som, pausa, tutorial e tempo |
| `site/` | Portal em React e TypeScript |
| `servidor/`, `functions/` | Servidor do ranking, dos mais jogados e do progresso, na Cloudflare |
| `public/` | O site como vai ao ar |
| `ferramentas/` | Servidor local e, em `montar/`, `testar/` e `imagens/`, os scripts de cada assunto |
| `docs/` | Documentação |

Nome, cor, metas e textos de cada jogo ficam em `jogos/cadastro.ts`.

Não edite `public/jogar/defenda-o-fogo/index.html` à mão: ele é gerado a partir de `jogos/defenda-o-fogo/src/`.

## Documentação

Comece por [docs/contexto.md](docs/contexto.md), que explica o projeto em poucos minutos. O índice completo está em [docs/README.md](docs/README.md). Para avisar uma falha de segurança, veja [SECURITY.md](SECURITY.md).

## Licença

© 2026 [Silva Neto](https://github.com/sf-silvaneto). Todos os direitos reservados: o repositório é público só para consulta. Veja [LICENSE](LICENSE).

As partes de outros autores continuam com a licença original. Defenda o Fogo é uma versão modificada de [Cinderwatch](https://github.com/kevintngo/cinderwatch), de kevintngo. Resgate no Temporal é uma versão modificada do [Storm Passage](https://github.com/heldeneye/storm-passage), de Heldeneye. Drift no Lago é uma versão modificada do [Fuji Drift](https://github.com/diffusionstudio/fuji-drift), da Diffusion Studio, e Drift na Serra usa partes dele. Os três originais estão sob licença MIT. Os avisos ficam em `public/licencas.txt` e precisam continuar publicados junto com os jogos.
