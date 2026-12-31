# Contexto atual da Jogarena

Resumo para começar rápido, para pessoas e para IAs. O porquê de cada escolha está em `decisoes.md`; os detalhes de código, em `tecnica.md` e na ficha de cada jogo, em `jogos/`. O andamento está em `progresso.md`. Atualize ao mudar jogo, recurso, serviço ou pasta.

Última atualização: 2026-12-26

## O que é

Portal de jogos grátis de navegador, em português, sem cadastro, anúncio ou compra. O diferencial é **competir com amigos**: desafio do dia, ranking e convite pelo WhatsApp. O público é qualquer pessoa, o que inclui crianças. Responde pelo site uma pessoa física, sem receita.

No ar em https://jogarena.pages.dev.

## Jogos

| Jogo | O que é | Onde funciona | Código |
| --- | --- | --- | --- |
| Defenda o Fogo | Defesa de torre | Celular, computador, controle | JavaScript, `jogos/defenda-o-fogo/` |
| Drift na Serra | Derrapagem na serra | Celular, computador, controle | TypeScript, `jogos/drift-na-serra/` |
| Drift no Lago | Derrapagem com cenário realista, cerca de 60 MB | Computador, controle | TypeScript, `jogos/drift-no-lago/` |
| Resgate no Temporal | Resgate no mar, menos de 1 MB | Celular, computador, controle | TypeScript, `jogos/resgate-no-temporal/` |
| Desenhe e Corra | Corrida na pista que a pessoa desenha, menos de 1 MB | Celular, computador, controle, em teste | TypeScript, `jogos/desenhe-e-corra/` |
| Samurai Saltador | Pulos de bambu em bambu, menos de 1 MB | Celular, computador, controle, em teste | TypeScript, `jogos/samurai-saltador/` |
| Voo na Costa | Voo por dentro de aros, 11 MB | Celular, computador, controle, em teste | TypeScript e JavaScript, `jogos/voo-na-costa/` |
| Axolote na Tinta | Corrida sem fim por mundos de tinta, 0,5 MB | Celular, computador, controle, em teste | TypeScript e JavaScript, `jogos/axolote-na-tinta/` |
| Bike na Ladeira | Descida de bicicleta por ruas de Valparaíso, 0,9 MB | Celular, computador, controle, em teste | TypeScript e JavaScript, `jogos/bike-na-ladeira/` |
| Rasante na Montanha | Voo com traje de asas, rente à montanha, 0,5 MB | Celular, computador, controle, em teste | TypeScript e JavaScript, `jogos/rasante-na-montanha/` |
| Manobras na Neve | Descida de snowboard com saltos e balões, 0,5 MB | Celular, computador, controle, em teste | TypeScript e JavaScript, `jogos/manobras-na-neve/` |
| Kart dos Bichos | Corrida de kart com bichos e objetos, 0,4 MB | Celular, computador, controle, em teste | TypeScript e JavaScript, `jogos/kart-dos-bichos/` |
| Rali na Chuva | Rali visto de dentro do carro, com copiloto, 0,3 MB | Celular, computador, controle, em teste | TypeScript e JavaScript, `jogos/rali-na-chuva/` |
| Robôs no Subsolo | Tiro visto de cima, em nove andares, cerca de 20 MB | Celular, computador, controle, em teste | TypeScript, `jogos/robos-no-subsolo/` |
| Do Lago ao Farol | Corrida contra cinco rivais em uma estrada de 24 km, cerca de 40 MB | Celular, computador, controle, em teste | TypeScript e JavaScript, `jogos/do-lago-ao-farol/` |
| Saltos no Cânion | Descida de bicicleta em primeira pessoa, com saltos e manobras, menos de 1 MB | Celular, computador, controle, em teste | TypeScript e JavaScript, `jogos/saltos-no-canion/` |
| Duelo de Dragões | Combate no ar contra cinco dragões do computador, em volta de um castelo, 14 MB | Celular, computador, controle, em teste | TypeScript e JavaScript, `jogos/duelo-de-dragoes/` |
| Vida na Ilha | Uma ilha para pescar, colecionar e decorar, com uma gincana de 3 minutos, 0,3 MB | Celular, computador, controle, em teste | TypeScript e JavaScript em 2D, `jogos/vida-na-ilha/` |
| Pesca em Alto-Mar | Pescaria em uma ilha tropical, com barco, loja e uma pescaria de 4 minutos, cerca de 16 MB | Computador, controle, em teste | TypeScript e JavaScript com WebGPU, `jogos/pesca-em-alto-mar/` |
| Moto a Mil | Corrida de moto em uma ilha de 60 km, com doze trechos e três rivais, 24 MB | Celular, computador, controle, em teste | TypeScript e JavaScript, `jogos/moto-a-mil/` |
| Monstro Guloso | Monstrinho cor-de-rosa que come a cidade em 45 segundos, 0,4 MB | Celular, computador, controle, em teste | TypeScript e JavaScript, `jogos/monstro-guloso/` |
| Sinuca do Caramelo | Sinuca de bola 8 contra o computador ou um amigo ao lado, 0,15 MB | Celular, computador, controle, em teste | TypeScript e JavaScript em 2D, `jogos/sinuca-do-caramelo/` |
| Basquete no Terraço | Arremessos de basquete em um minuto, 0,2 MB | Celular, computador, controle, em teste | TypeScript e JavaScript com WebGL próprio, `jogos/basquete-no-terraco/` |
| Golfe das Capivaras | Três buracos de golfe em sete paisagens, até 1,5 MB por partida | Celular, computador, controle, em teste | TypeScript e JavaScript com three.js, `jogos/golfe-das-capivaras/` |
| Trinca do Totó | Três peças iguais em linha com um labrador preto, em 1.036 fases ou em uma partida de 20 jogadas, 0,3 MB | Celular, computador, controle, em teste | TypeScript e WebGL em 2D, `jogos/trinca-do-toto/` |
| Pula-Pula nas Nuvens | Corrida de obstáculos com monstrinhos em plataformas nas nuvens, três pistas, 0,1 MB | Celular, computador, controle, em teste | TypeScript com WebGL próprio, `jogos/pula-pula-nas-nuvens/` |
| Skate no Expediente | Skate em um banheiro, uma mesa e uma cozinha gigantes, 9 MB | Celular, computador, controle, em teste | TypeScript e JavaScript com three.js, `jogos/skate-no-expediente/` |
| Pedra no Rio | Pedras quicando na água ao pôr do sol | Celular, computador, controle, em teste | TypeScript e JavaScript em 2D, `jogos/pedra-no-rio/` |
| Pingue-Pongue Relâmpago | Tênis de mesa em 3D contra o computador | Celular, computador, controle, em teste | TypeScript e JavaScript com three.js, `jogos/pingue-pongue-relampago/` |
| Sapo Estagiário | Escalada em que um sapo usa só a língua | Celular, computador, controle, em teste | TypeScript e JavaScript com three.js, `jogos/sapo-estagiario/` |
| Cata-Certo | Separar o lixo reciclável que chega pela esteira | Celular, computador, controle, em teste | TypeScript e JavaScript com three.js, `jogos/cata-certo/` |
| Xadrez de Caderno | Resolver problemas de xadrez contra o relógio, ou jogar xadrez e xadrez chinês | Celular, computador, controle, em teste | TypeScript com three.js, `jogos/xadrez-de-caderno/` |
| Rei Cansado | Obrigar o adversário a dar o mate em você | Celular, computador, controle, em teste | TypeScript com three.js, `jogos/rei-cansado/` |

Até 2026-12-25 os quatro primeiros se chamavam Brasa, Poeira, Cerejeira Drift e Mar Bravo. Hoje só o nome atual vale, em tudo; os endereços antigos levam aos novos.

O dono já jogou Defenda o Fogo, Drift no Lago e Resgate no Temporal com controle de verdade; em Drift na Serra, o controle só foi testado imitado. Defenda o Fogo e Resgate no Temporal funcionaram no celular dele. iPhone ainda não foi testado.

## Recursos do site

| Recurso | Situação | Onde está |
| --- | --- | --- |
| Desafio do dia, cartas e conquistas | No ar | `jogos/comum/album.ts`, `/cartas/` |
| Na página inicial, "Jogar" abre o desafio de hoje; depois de vencer, "Jogar de novo". "Jogar sem desafio" abre a partida livre | No ar | `site/src/hoje.ts`, `public/tema.js` |
| Jogar de novo o último jogo e favoritos | No ar | `site/src/Album.tsx` |
| Busca e filtros na lista de jogos: novos, favoritos, fáceis, rápidos, categoria e leves | No ar | `site/src/Album.tsx`, `site/src/jogos.ts` |
| Tempo de jogo e limite por dia | No ar | `/tempo/` |
| Tutorial em cada jogo | No ar | `jogos/tutoriais.json` |
| Mais jogados | Conta desde 2026-12-25; a lista fica escondida até haver 10 jogos prontos | `servidor/jogadas.ts` |
| Painel do dono: manutenção, jogos no ar, denúncias, apelidos e presentes | Pronto; abre depois de criar `DONO_EMAIL` na Cloudflare ([painel.md](sistema/painel.md)) | `servidor/painel.ts`, `site/src/PainelDoDono.tsx`, `public/estado.js` |
| Ranking do desafio, um por jogo e o geral | No ar desde 2026-12-25; revisão jurídica recomendada | `servidor/ranking.ts`, `jogos/comum/ranking.ts` |
| Progresso em outro aparelho, por código, e avatar | No ar | `/progresso/` |
| Login com Google | No ar, opcional | `servidor/conta.ts` |
| Até quatro perfis no mesmo navegador, escondidos para quem joga sozinho | No ar | `site/src/Perfis.tsx`, `site/src/outros-perfis.ts` |
| Menos movimento e começar sem som, para todos os jogos | No ar | `site/src/Conforto.tsx`, `jogos/comum/conforto.ts` |
| Termos de uso e privacidade | No ar | `/termos/`, `/privacidade/` |

## Onde fica cada coisa

| Pasta | O que tem |
| --- | --- |
| `jogos/<jogo>/` | Um jogo: código em `src/`, imagens e página |
| `jogos/cadastro.ts`, `jogos/tutoriais.json` | Nome, cor, metas e todos os textos dos jogos |
| `jogos/comum/` | O que mais de um jogo usa: cartas, ranking, som, pausa, tutorial e tempo |
| `site/src/` | O portal; cada página em `paginas/` |
| `servidor/` e `functions/api/` | As regras do servidor e os endereços que as chamam |
| `public/` | O que vai ao ar. Imagens e textos fixos ficam no Git; as páginas são geradas |
| `ferramentas/montar/` | Transforma o código no site |
| `ferramentas/testar/` | Testes automáticos |
| `ferramentas/imagens/` | Refaz fotos, ícones, cartas e imagens de link |
| `ferramentas/molde/` | O modelo que `npm run novo-jogo` usa para começar um jogo |
| `ferramentas/` | Servidor local, criação de jogo novo, conferência dos originais e do fluxo no Git |
| `docs/` | Esta documentação |

## Como as peças se ligam

```
site/ (React)  ──monta──►  public/  ──Cloudflare Pages──►  site no ar
jogos/*        ──monta──►  public/jogar/*
servidor/      ◄──usa──    functions/api/  ──►  banco D1
```

- As páginas saem prontas em HTML e o React assume no navegador.
- Cada jogo é uma página própria. Jogo e portal conversam pelo que fica guardado no aparelho.
- O servidor só conta partidas, guarda o ranking e, para quem entrar com Google ou criar um código curto, o progresso ([conta.md](sistema/conta.md)). Sem ele, tudo o mais funciona.
- Tudo cabe no plano gratuito da Cloudflare.

## O que fica guardado no aparelho

`<jogo>` é o id em `jogos/cadastro.ts`, igual ao da pasta e do endereço, como `defenda-o-fogo`.

Estas chaves são de quem está jogando. Os outros perfis do navegador esperam inteiros em `jogarena.perfis`, e trocar de perfil só troca o que está nas chaves (`site/src/outros-perfis.ts`). Senha do responsável, tema, conta e esperas são do aparelho e não trocam.

| Chave | Conteúdo |
| --- | --- |
| `<jogo>.estrelas`, `<jogo>.missoes` | Estrelas do desafio de hoje e missões cumpridas na partida livre. Não vão para a conta |
| `<jogo>.recorde`, `<jogo>.desafio`, `<jogo>.tutorial` | Melhor resultado, resultado do dia, tutorial já visto |
| `jogarena.album`, `jogarena.favoritos`, `jogarena.ultimo` | Cartas, favoritos, último jogo |
| `jogarena.tempo`, `jogarena.limite` | Tempo jogado hoje e limite |
| `jogarena.canhoto` | Botões de toque trocados de lado |
| `jogarena.mudo`, `jogarena.volume`, `jogarena.tema` | Som desligado, volume (número de 5 a 100) e tema, para todos os jogos |
| `jogarena.calmo` | Menos movimento e luzes, para todos os jogos |
| `defenda-o-fogo.vibra`, `defenda-o-fogo.claroes` | Vibração desligada e clarões suaves em Defenda o Fogo |
| `drift-na-serra.ajuda`, `resgate-no-temporal.raios`, `resgate-no-temporal.suave` | Opções de cada jogo |
| `desenhe-e-corra.folha`, `.virou`, `.comando` | Última pista desenhada e ajustes da corrida, se já inverteu o sentido, último tipo de comando |
| `desenhe-e-corra.imagem`, `.rodando`, `.leve` | Qualidade de imagem e câmera; se a última corrida travou o aparelho, para abrir mais leve por 14 dias |
| `samurai-saltador.balanco` | Câmera que balança, ligada ou não |
| `voo-na-costa.balanco`, `.longe`, `.inverter`, `.aviao` | Câmera que inclina, câmera longe, subir e descer trocados e o avião escolhido |
| `axolote-na-tinta.balanco` | Câmera que balança |
| `bike-na-ladeira.balanco` | Câmera que balança |
| `bike-na-ladeira.ladeira` | A ladeira escolhida na partida livre |
| `rasante-na-montanha.balanco` | Câmera que balança |
| `rasante-na-montanha.inverter` | Trocar subir e descer |
| `rasante-na-montanha.caminho` | O caminho escolhido na partida livre |
| `manobras-na-neve.balanco` | Câmera que balança |
| `manobras-na-neve.descida` | A descida escolhida na partida livre |
| `kart-dos-bichos.balanco` | Balanço da câmera |
| `kart-dos-bichos.bicho`, `.percurso` | O bicho e o percurso escolhidos na partida livre |
| `rali-na-chuva.balanco`, `.ajuda`, `.voz` | Balanço da câmera, ajuda nas curvas e voz do copiloto |
| `rali-na-chuva.lugar`, `.camera` | O lugar escolhido na partida livre e a câmera |
| `robos-no-subsolo.mira`, `.tremor` | Ajuda na mira e tremor da câmera |
| `do-lago-ao-farol.percurso`, `.carro`, `.clima`, `.camera`, `.musica`, `.manual`, `.fortes`, `.balanco` | Últimas escolhas e opções da pausa |
| `saltos-no-canion.trilha`, `.roupa`, `.camera`, `.musica`, `.guia`, `.setas`, `.balanco` | Últimas escolhas e opções da pausa |
| `duelo-de-dragoes.dragao`, `.modo`, `.musica`, `.inverte`, `.balanco` | Últimas escolhas e opções da pausa |
| `vida-na-ilha.ilha`, `.ilha.bak`, `.modo` | A ilha da pessoa, uma cópia de segurança e o último modo escolhido |
| `pesca-em-alto-mar.*` | Moedas, equipamento, peixes, caderno e o último modo escolhido |
| `moto-a-mil.*` | Último trecho e rivais, opções da pausa e se o aparelho abre com imagens menores |
| `monstro-guloso.*` | Recorde, música do menu, desafio do dia e o tutorial visto |
| `sinuca-do-caramelo.*` | Recorde, último adversário, guia de mira, cor do pano, nitidez, missões, desafio do dia e o tutorial visto |
| `basquete-no-terraco.*` | Recorde, jeito de arremessar, câmera, nitidez, missões, desafio do dia e o tutorial visto |
| `golfe-das-capivaras.*` | Recorde, passeio pelo buraco, nitidez, missões, desafio do dia e o tutorial visto |
| `trinca-do-toto.*` | Patinhas das fases (também vão para a conta de quem entra), recorde, modo, dificuldade, música, nitidez, missões, desafio do dia e o tutorial visto |
| `pula-pula-nas-nuvens.*` | Recorde, pista, monstrinho, música, nitidez, missões, desafio do dia e o tutorial visto |
| `skate-no-expediente.*` | Recorde, cômodo, agenda na tela, nitidez, missões, desafio do dia e o tutorial visto |
| `pedra-no-rio.*` | Recorde, melhor arremesso (libera pedras), pedra escolhida, nitidez, missões, desafio do dia e o tutorial visto |
| `pingue-pongue-relampago.*` | Recorde, maior rali, adversário, velocidade, modo, câmera, nitidez, missões, desafio do dia e o tutorial visto |
| `sapo-estagiario.*` | Recorde, maior altura, modo, nitidez, missões, desafio do dia e o tutorial visto |
| `cata-certo.*` | Recorde, turnos abertos, álbum de achados, missões, desafio do dia e o tutorial visto |
| `xadrez-de-caderno.*` | Recorde, modo e adversário escolhidos, missões, desafio do dia e o tutorial visto |
| `rei-cansado.*` | Recorde, modo e adversário escolhidos, missões, desafio do dia e o tutorial visto |
| `jogarena.avatar`, `jogarena.avatar-em`, `jogarena.nome` | Avatar montado, quando mudou e o apelido escolhido |
| `jogarena.jogador`, `jogarena.apelido` | Só de quem entrou no ranking |
| `jogarena.site`, `jogarena.presentes`, `jogarena.passe` | Jogos fora do ar, manutenção, aviso e destaque; o último presente visto; e, só no aparelho do dono, ver tudo aberto ([painel.md](sistema/painel.md)) |
| `jogarena.visita` | O dia da última visita, para contar aparelhos diferentes no dia. Só um número |
| `jogarena.painel` | O painel mostrou que esta conta é a do dono: aparece o botão Painel no topo |
| `jogarena.avatar-pronto` | O desenho do avatar, para aparecer antes de o programa do site chegar |
| `jogarena.controle` (só na aba aberta) | O modelo do controle em uso, para as dicas já virem na próxima página |
| `jogarena.perfis` | Os outros perfis deste navegador, até três |
| `jogarena.senha` | A senha do responsável, embaralhada (SHA-256 com sal), e os erros seguidos |

Mudar o nome ou o formato de uma chave apaga o que a pessoa já tem. Chave nova também entra na página de privacidade. Se for do aparelho, e não da pessoa, entra também em `DO_APARELHO`, em `site/src/outros-perfis.ts`.

## O que falta

A lista está em `etapas.md` e nas tarefas do GitHub. O mais importante: gente jogando, teste em mais aparelhos de verdade (#7) e revisão jurídica (#6).
