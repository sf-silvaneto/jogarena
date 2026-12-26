# Do jogo bruto à Jogarena

O caminho de todo jogo, em oito fases. Aqui está **a ordem**; como cada tela, botão, som e conquista deve ficar, e onde cadastrar o jogo, está em [padrao-dos-jogos.md](padrao-dos-jogos.md).

Cada fase termina com uma pergunta: **só passe adiante se a resposta for sim.** Parar cedo é barato; descobrir o problema com o jogo pronto é caro.

| Fase | O que acontece | Sai daqui com |
| --- | --- | --- |
| 0. Escolha | Por que este jogo | Tarefa no GitHub e ficha aberta |
| 1. Análise do bruto | Olhar sem mexer | Decisão: adaptar, aproveitar partes, usar só a ideia ou recusar |
| 2. Base rodando | O original dentro do projeto, sem o que não pode | Uma partida inteira no servidor local |
| 3. Melhorias | Jogar bem em cada aparelho | Jogo bom de jogar, em português |
| 4. Cara da Jogarena | Parecer nosso | Lista da fase 4 completa |
| 5. Portal | Página, desafio, cartas e contagem | Jogo na prévia, com tudo ligado |
| 6. Testes | Máquina e gente | Testes passando e aparelhos conferidos |
| 7. Publicação e depois | Ir ao ar e acompanhar | Partida jogada no site no ar |

**Anote tudo na ficha do jogo**, em `docs/jogos/<id>.md`, copiada de [jogos/_modelo.md](../jogos/_modelo.md). Ela nasce na fase 0 e acompanha o jogo para sempre. Para comparar com o que já foi feito, veja [Defenda o Fogo](../jogos/defenda-o-fogo.md), [Drift na Serra](../jogos/drift-na-serra.md), [Drift no Lago](../jogos/drift-no-lago.md) e [Resgate no Temporal](../jogos/resgate-no-temporal.md).

O tamanho de cada mudança e o número da tarefa seguem [fluxo-git.md](fluxo-git.md). Um jogo pode ocupar mais de um PR; o quadradinho só aparece no site quando a fase 5 termina.

## Fase 0: escolha

- [ ] Tarefa aberta com o modelo "Jogo novo"
- [ ] Ficha criada a partir do modelo
- [ ] O que ele acrescenta: outra categoria, outro público ou outro jeito de competir
- [ ] Dá para explicar em uma frase, sem termo de quem já joga
- [ ] Tem uma pontuação que um amigo entenda e queira passar

**Passa se:** ele dá motivo para desafiar alguém e não repete um jogo que já temos.

## Fase 1: análise do jogo bruto

Baixe **fora do projeto** e jogue antes de ler o código. Não altere nada ainda.

| Olhe | Pergunta | Se a resposta for ruim |
| --- | --- | --- |
| Licença | Código, imagens, sons, letras e modelos podem ser usados e modificados? | Sem licença, só a ideia pode ser aproveitada |
| Marcas | Aparece logotipo, produto, personagem ou nome de alguém? | Tire ou refaça. Formato conhecido também conta: registre o risco |
| Conteúdo | Tem violência forte, aposta, sorteio pago, chat ou compra? | Tire. Se for a base do jogo, recuse |
| Dados | Envia algo para fora? Usa cookie, conta ou ranking próprio? | Tire |
| Peso | Quanto baixa na primeira visita e quanta memória usa? | Comprima, refaça em código ou deixe só para computador |
| Aparelhos | Funciona no toque, no teclado e no controle? | Estime o que falta na fase 3 |
| Pontuação | A partida tem fim? Em quanto tempo? Dá para comparar? | Crie um fim e uma pontuação |
| Código | Está organizado? Dá para testar sem ser à mão? | Pense em aproveitar só partes |

Escolha um caminho e registre em [decisoes.md](../decisoes.md):

| Caminho | Quando | Exemplo |
| --- | --- | --- |
| Adaptar inteiro | Licença livre e peso aceitável | Defenda o Fogo, vindo do Cinderwatch, e Resgate no Temporal, do Storm Passage |
| Aproveitar partes | O miolo é bom, mas o resto pesa ou tem marca | Drift na Serra, com a direção do Fuji Drift |
| Manter o original e limitar o aparelho | O visual é o motivo de existir | Drift no Lago, só para computador |
| Usar só a ideia | Não há licença | Surfe e ladeira, ainda por fazer |
| Recusar | Conteúdo ou licença impedem | |

**Mostre a diferença ao dono antes de refazer o visual.** Em Drift na Serra isso não foi feito, e o cenário original acabou virando outro jogo.

**Passa se:** a licença está confirmada por escrito, o caminho foi escolhido e o dono concordou.

## Fase 2: base rodando

- [ ] Nome conferido: nenhum outro jogo com ele, curto, em português e dizendo o que se faz
- [ ] `<id>` escolhido, curto e sem acento. É para sempre: trocar quebra os convites enviados e apaga recordes
- [ ] `jogos/<id>/` com `index.html`, `src/` e `tsconfig.json`, em TypeScript, a partir de `jogos/resgate-no-temporal/`
- [ ] `ferramentas/montar/construir-<id>.mjs`, chamado em `construir` e `construir:teste` no `package.json`
- [ ] Pastas geradas no `.gitignore`
- [ ] Aviso de licença em `public/licencas.txt` e no começo do `index.html`
- [ ] Versão exata do original (commit) anotada na ficha e em `docs/originais/`, com uma linha em `originais.json` ([como fazer](../originais/README.md))
- [ ] Marcas, cookies, envios, links externos e atalhos de trapaça removidos
- [ ] Nenhum arquivo com 25 MiB ou mais, que é o limite da Cloudflare

**Passa se:** uma partida inteira roda com `npm run abrir`, e nada sai para outro site.

## Fase 3: melhorias

**Jogar**
- [ ] Entende-se o que fazer nos primeiros 30 segundos
- [ ] Partida curta, com começo, fim e pontuação
- [ ] Perder dá vontade de tentar de novo, e o motivo fica claro
- [ ] Encerrar por vontade própria pergunta antes e não aparece como derrota

**Aparelhos**
- [ ] Celular primeiro: 390x844 em pé e 844x390 deitado, sem nada importante cortado
- [ ] Alvos de toque com 44 px ou mais, longe das bordas
- [ ] Teclado e controle completos, inclusive nos menus
- [ ] Pausa ao trocar de aba e quando o controle em uso desconecta (`jogos/comum/controle-caiu.ts`)

**Desempenho**
- [ ] Tela de carregamento com a arte do jogo, até ele aparecer
- [ ] A qualidade cai sozinha em aparelho fraco
- [ ] Mensagem clara quando o navegador não consegue abrir

**Texto**
- [ ] Tudo em português do Brasil, com acentos

**Passa se:** você jogaria mais uma sem ninguém pedir, no celular e no computador.

## Fase 4: cara da Jogarena

Cada jogo tem o próprio visual, mas quem joga precisa sentir que está no mesmo lugar. O detalhe de cada tela está em [padrao-dos-jogos.md](padrao-dos-jogos.md); cores, letra e voz, em [marca.md](marca.md).

- [ ] Nome curto, que combine com os outros
- [ ] Fala como amigo: direto, sem gíria forçada, sem pressão e sem culpa por parar
- [ ] Algo de próprio: cenário, humor ou personagem que não seja o do original
- [ ] Tela de início, pausa e resultado com os mesmos botões dos outros: Jogar, Continuar, Como jogar, Desafiar no WhatsApp e Voltar à Jogarena
- [ ] Menu de pausa igual ao dos outros (`jogos/comum/menu-de-pausa.ts`): Esc abre e fecha, na ordem Continuar, Recomeçar, Encerrar, Como jogar, Sair para a Jogarena e opções, conferido por `ferramentas/testar/menu-de-pausa.mjs`
- [ ] Abertura, tutorial, pausa e resultado montados por `ferramentas/montar/telas.mjs`, com o desenho de `jogos/comum/telas.css`: o jogo só escolhe a cor, os textos e as opções
- [ ] Setinha do mouse escondida na partida, se o jogo não usa o mouse
- [ ] Resumo e tutorial em `jogos/tutoriais.json`, que abre sozinho só na primeira vez, em versão curta (`primeira` e `essenciais`), e a meta do dia à vista durante a partida
- [ ] Ranking do jogo na página dele (`RankingDoJogo`) e na tela de resultado (`ranking.md`)
- [ ] Limite de tempo do dia respeitado (importe `jogos/comum/tempo.ts`)
- [ ] Sem sorteio, raridade, contagem para apressar ou prêmio que se perde
- [ ] Figurinha e capas mostram o jogo de verdade, com uma cena de ação

**Passa se:** ao lado dos outros no álbum, ele parece da mesma coleção, e ninguém o confundiria com o original.

## Fase 5: portal

- [ ] Todo arquivo da tabela [Onde cadastrar](padrao-dos-jogos.md#onde-cadastrar) cita o jogo; o teste dos documentos lista o que faltou
- [ ] Começa direto com `#direto=1`, sem outro botão "Jogar"
- [ ] Recorde em `<id>.recorde`
- [ ] Ao começar: `contarJogada('<id>')` e `comecou('<id>')`. Ao terminar: `registrar(...)` e a frase de carta nova
- [ ] Resultado impossível em `suspeita`, em `servidor/ranking.ts`. A lista de jogos do servidor sai de `jogos/cadastro.ts`
- [ ] Resumo em `jogos/cadastro.ts`, usado no quadradinho e na página: duas frases, de 70 a 120 letras. A primeira diz o que se faz; a segunda, o que faz pontuar ou dá graça. Só sobre o jogo: aparelho e peso aparecem sozinhos, e na página inicial só quando fogem do comum
- [ ] `peso` em `jogos/cadastro.ts`: quantos MB baixa na primeira visita. Aparece só na página do jogo. O teste compara com os arquivos montados
- [ ] Cadastro em `jogos/cadastro.ts`: nome, cor, categoria, metas, textos e onde funciona. O que ninguém testou de verdade fica `em-teste`
- [ ] Página em `site/src/paginas/<Nome>.tsx`, incluída em `site/src/paginas.ts`. O rodapé não lista jogos
- [ ] `paraPais` em `jogos/cadastro.ts`: uma ou duas frases sobre o que aparece no jogo, para os pais decidirem
- [ ] Tela de carregamento: `carga.webp` e `carga-celular.webp` na pasta do jogo, e as dicas em `jogos/cadastro.ts`
- [ ] Desafio do dia: meta e conquistas em `jogos/comum/album.ts`, com os quatro níveis e o desenho de cada uma em `ferramentas/imagens/desenhar-conquistas.mjs`
- [ ] Uma peça de avatar nova por conquista, em `jogos/comum/avatar.ts` e `site/src/pecas.tsx`
- [ ] Convite em `site/src/hoje.ts` e, se a pontuação não for em pontos, a frase em `Palco.tsx`
- [ ] `teto` em `jogos/cadastro.ts`: o maior recorde que faz sentido, para o progresso ir a outros aparelhos
- [ ] Imagens em `public/img/`: figurinha 1000x750, capa 1600x900, capa de celular e capa do link 1200x630
- [ ] Crédito do original em `site/src/Creditos.tsx`, em uma linha, que aparece só na página do jogo. Privacidade, se guardar algo novo
- [ ] Regra em `public/_headers`, só se precisar de algo além do padrão

**Passa se:** na prévia, dá para chegar pela página inicial, jogar, ganhar a carta, desafiar um amigo e voltar.

## Fase 6: testes

- [ ] `ferramentas/testar/testar-<id>.mjs`, incluído em `partes.mjs` e na lista de `testar.mjs`, com partida até o fim no computador e no celular
- [ ] O jogo em `testar-tutorial.mjs` e nas contagens de `testar-site.mjs`
- [ ] `npm run testar` passando
- [ ] Prévia conferida no navegador, sem erros
- [ ] [Aparelhos de verdade](testes-em-aparelhos.md): Android simples, iPhone e controle
- [ ] Alguém que nunca viu o jogo jogou sem ajuda. Anote onde a pessoa travou

**Passa se:** os testes passam e nenhum problema grave ficou aberto. O que não foi testado fica escrito na ficha.

## Fase 7: publicação e depois

- [ ] Ficha completa e [painel dos jogos](../jogos/README.md) atualizado
- [ ] [contexto.md](../contexto.md), [progresso.md](../progresso.md) e [etapas.md](../etapas.md) atualizados
- [ ] Merge do PR, com o ok do dono: publica na hora
- [ ] Uma partida inteira no site no ar
- [ ] Depois de uma semana: a meta do desafio está fácil ou difícil? As pessoas voltam?
- [ ] O que aprendemos e vale para o próximo jogo entrou em [padrao-dos-jogos.md](padrao-dos-jogos.md), na parte "O que já deu errado"

**Pronto se:** está no ar, foi jogado lá e a ficha diz o que falta.
