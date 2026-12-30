# Padrão dos jogos

Como todo jogo da Jogarena precisa ser: telas, controles, som, conquistas, imagens e cadastro. Nasceu do que fizemos e consertamos nos quatro primeiros.

- **Este documento** diz *como* cada parte deve ficar e *onde* cadastrar.
- [novo-jogo.md](novo-jogo.md) diz *em que ordem* fazer, em oito fases.
- [tecnica.md](../sistema/tecnica.md) explica as peças comuns por dentro.

**Não copie outro jogo:** `npm run novo-jogo <id> "Nome"` já cria um com tudo daqui ligado ([o molde](novo-jogo.md#o-molde)). Para ver um jogo de verdade em 3D, olhe o [Resgate no Temporal](../jogos/resgate-no-temporal.md). Defenda o Fogo **não** serve de modelo: não usa módulos e repete no código dele o que os outros importam.

## O padrão em uma página

| Parte | Regra |
| --- | --- |
| Partida | Curta, com fim e uma pontuação que um amigo entenda |
| Aparelhos | Celular primeiro; teclado e controle em tudo, até nos menus |
| Telas | Carregamento, abertura, tutorial, pausa e resultado, com o desenho de `jogos/comum/telas.css` |
| Botão amarelo | Um só por tela: a ação principal |
| Meta do dia | À vista na abertura, no tutorial, na partida e na pausa |
| Esc | Abre e fecha a pausa, sempre com a mesma ordem de itens. Na abertura e no resultado, volta para a Jogarena |
| Som | De 0 a 100%, na abertura e na pausa, com o mesmo volume em todos os jogos. Começa em 50%. Jogo com música tem também a chave Música na pausa |
| Conquistas | 7 ou 8, nos quatro níveis, cada uma com desenho e peça de avatar |
| Nome | Em português, dizendo o que se faz, sem o nome do original |
| Página do jogo | "Regras" com o que acontece em cada caso (fim da partida, erro, bônus), em `ListaDeRegras`. Cada tecla dos comandos diz o que faz; os números saem do código. Em `site/src/duvidas.ts`, de 3 a 8 dúvidas rápidas: o que conta para a meta, o que acontece ao errar, o que é bom para começar |
| Crédito | Uma linha pequena no fim da página do jogo |
| Menores | Sem chat, sorteio, prêmio em dinheiro, compra ou pressão |

## 1. Partida

- Dura de 1 a 5 minutos e tem fim. Jogo sem fim precisa ganhar um relógio, uma volta ou uma derrota.
- A pontuação é um número inteiro e maior é melhor. Para tempo, em que menor é melhor, converta em pontos: recorde, ranking e metas só entendem "maior".
- A mesma semente dá a mesma partida. Use um sorteio com semente no que muda o resultado, nunca `Math.random()`: é isso que torna o desafio do dia igual para todos.
- A conta do jogo usa o tempo passado, e não o número de quadros. Uma tela de 120 Hz não pode render mais pontos que uma de 60.
- Encerrar por vontade própria guarda o resultado e não aparece como derrota.
- O resultado diz o motivo do fim e o que faltou.

## 2. Telas

O conteúdo delas fica em `ferramentas/montar/telas.mjs`, e o desenho, em `jogos/comum/telas.css`: uma mudança ali vale para todos os jogos. A página do jogo só tem as marcas `<!--ABERTURA-->`, `<!--PAUSA-->` e `<!--TUTORIAL-->`, mais `<!--FIM-->` se o resultado tiver tela própria, e a montagem usa `comTelas('<id>')`. No computador, o painel fica de um lado e o jogo aparece do outro; no celular em pé, ele sobe de baixo; deitado, vira duas colunas. A cor, os textos e as opções de cada jogo ficam em `jogos/cadastro.ts`; a marca `<!--CABECALHO-->` traz a cor, o título e os dados do link.

### Carregamento

- `carga.webp` e `carga-celular.webp` na pasta do jogo, com uma cena de verdade.
- Nome, cor e quatro dicas em `jogos/cadastro.ts`. As dicas repetem regras do tutorial, nunca prometem algo diferente.
- As marcas `<!--CABECALHO-->` e `<!--CARGA-->` no `index.html`, e a montagem com `comCabecalho('<id>')`, `comTelaDeCarga('<id>')` e `avisoDeCarga`.
- Placar, botões de toque e pausa só aparecem com a partida aberta, nunca por cima do carregamento. O teste do tutorial confere em todos os jogos.
- O jogo marca `data-abriu` no `<html>` ao começar a rodar. Sem isso, o aviso "Está demorando para abrir" aparece por cima.

### Abertura (`#tela`)

Título, uma frase, meta do dia ou recorde. Quem nunca jogou não vê "Recorde: 0". Botões, nesta ordem: **Jogar**, Desafiar no WhatsApp (só com resultado), Como jogar, Sair. O som pode ser mudado ali.

### Tutorial (`#tutorial`)

- Abre sozinho só na primeira vez, na versão curta: meta do dia, frase `primeira`, comandos de `essenciais` e a saída para o site.
- "Como jogar" abre a versão completa, com resumo, quatro passos e todos os comandos.
- Mostra os comandos do aparelho em uso: toque, teclado ou controle.
- Os textos ficam em `jogos/tutoriais.json`, que o jogo e a página dele leem.

### Partida (`#hud`)

- Placar, tempo ou progresso, e a meta do dia quando houver. Caixas em vidro escuro (`rgb(18 20 25 / .58)`), nunca brancas, e só o que se lê de relance.
- Botão de pausa com 44 px ou mais, longe das bordas e sem encostar no placar em 320 px.
- Setinha do mouse escondida (`esconderSeta`), menos em jogo que usa o mouse para escolher.
- Aviso importante em `role="status"`.

### Pausa (`#pausa`)

| Ordem | Item | `id` | Detalhe |
| --- | --- | --- | --- |
| 1 | Continuar | `continuar` | Amarelo, já escolhido ao abrir |
| 2 | Recomeçar | `recomecar` | |
| 3 | Encerrar | `encerrar` | Troca para "Encerrar mesmo?" e só encerra no segundo toque. A pergunta fica até a pessoa ir para outro item |
| 4 | Como jogar | `como-pausa` | Volta para a pausa ao fechar |
| 5 | Sair | `sair` | |
| 6 | Som de 0 a 100%, começando em 50% | `som`, `volume`, `volume-valor` | Barra e liga e desliga |
| 7 | Tela cheia | `tela-cheia` | Já vem pronta. Some onde o navegador não permite, como no iPhone. O F11 apertado no jogo liga a mesma tela cheia, e a chave desliga. No Chrome e no Edge, o Esc abre a pausa sem sair dela, e segurar o Esc sai; nos outros navegadores, o Esc sai dela e pausa a partida. Quem apertou o F11 antes de abrir o jogo vê a chave ligada e como sair: a página não consegue desligar essa |
| 8 | Música | `musica` | Só em jogo com música, e a primeira das opções. Cala só a música: os outros sons continuam. Guarda em `<id>.musica`, com `sim` ou `nao` |
| 9 | Opções do jogo | livre | Chaves de liga e desliga, como Relâmpagos |

- Abre com Esc, P, Start, botão na tela, troca de aba e controle que desconecta. Esc de novo fecha.
- Mostra a situação da partida e a meta (`mostrarEstado`, `linhaDaMeta`).
- No rodapé, em letra pequena, o que acontece com os pontos se a pessoa sair.
- Em janela baixa de computador (até 760 px), as opções vão para uma segunda coluna. Tudo cabe sem rolar em 1280x599.
- Setas, mouse e controle andam pelos itens (`setasNasTelas`).
- `conferirMenu` e `conferirVolume`, em `ferramentas/testar/menu-de-pausa.mjs`, testam tudo isso. Chame os dois no teste do jogo.

### Resultado (`#tela` ou `#fim`)

Pontos, comparação com a meta e o recorde, cartas ganhas e ranking de um lado; **Jogar de novo** (amarelo), Desafiar no WhatsApp e Sair do outro. O recorde tem linha própria (`recorde`): "Novo recorde!" ou "Seu recorde". O ranking só aparece no desafio de hoje. Cabe no computador sem rolar.

### Quando algo dá errado

| Situação | O que fazer | Peça |
| --- | --- | --- |
| O programa não baixou | "O jogo não abriu", com Tentar de novo | `avisoDeCarga` |
| Aparelho não consegue abrir o 3D | Mensagem clara e saída para o site | tela do jogo |
| O jogo quebrou no meio | Guardar o resultado e avisar | `protegerQuadro`, `pararComAviso` |
| A placa de vídeo caiu | O mesmo, no evento `webglcontextlost` | `pararComAviso('video')` |
| Tempo do dia acabou | Terminar com aviso, com direito a pedir mais uma vez | `jogos/comum/tempo.ts` |

## 3. Comandos

| | Regra |
| --- | --- |
| Toque | Alvos de 44 px ou mais; dois polegares, sem gesto escondido; nada debaixo da câmera ou da barra do celular (`env(safe-area-inset-*)`) |
| Tamanho e cor dos controles | Manche de 104 px (96 deitado) e botões de 76 px (72 deitado); fundo `#0d0a14` transparente, desenho branco, branco cheio ao apertar. Nenhuma cor viva em botão ou caixa de placar |
| Teclado | Setas **e** WASD; P ou Esc pausa; M liga e desliga o som |
| Controle | Analógico e botões na partida, setas e A nos menus, Start pausa |
| Mouse | Só entra na partida se o jogo precisa dele |

Solte todos os comandos ao pausar ou trocar de aba, para nada continuar apertado. O que dá para fazer em um aparelho dá para fazer nos outros: olhar para trás, voltar à pista, trocar a câmera e pausar têm botão no celular e no controle, e o tutorial lista cada um. Diga sempre qual analógico é, esquerdo ou direito. Os botões de toque ficam em `#toque`, que a chave "Botões trocados de lado" espelha para canhotos: confira a partida com ela ligada, em pé e deitado, e chame o botão pelo nome, e não pelo lado. Nos textos, todo botão de controle leva letra e símbolo: "A ou ✕", "RT ou R2"; com mais de um, "RT (R2) e LT (L2)". A vibração já vem no molde e usa `criarVibracao`, de `jogos/comum/vibrar.ts`, com a opção `vibracao` no cadastro: a chave da pausa só aparece onde algo vibra.

## 4. Som

- Use `ligarSom`, `comecaMudo`, `volumeGeral` e `passoNoVolume`, de `jogos/comum/som-geral.ts`. O volume vale para todos os jogos.
- O som só começa depois do primeiro toque, por regra dos navegadores, e para na pausa e ao trocar de aba.
- Nada pode depender só do som: todo aviso sonoro tem um aviso na tela.

## 5. Desafio do dia, conquistas e avatar

**Desafio**
- Um número só não basta. Cada dia traz **três estrelas**, em `PLANOS` (`jogos/comum/missoes.ts`):

| Estrela | O que é | Referência |
| --- | --- | --- |
| Primeira | A meta do dia, de `metas` no cadastro. Só ela dá a carta | Uma pessoa comum consegue na segunda ou terceira tentativa |
| Segunda | Um feito que muda a cada dia, em `doDia`: cinco ou mais, diferentes entre si | Pede jogar de outro jeito, e não só mais |
| Terceira | Uma marca difícil, em `craque`: pelo menos 15% acima da maior meta | Quem já joga bem |

- As estrelas somam em tentativas diferentes do mesmo dia. Elas não mudam o ranking.
- Quatro metas em `metas`, uma por dia, em rodízio. Comece no que uma pessoa comum faz na segunda ou terceira tentativa. O piloto automático do teste mostra o teto, não o normal.
- Vencer dá a carta do dia. Partida livre não dá carta do dia nem entra no ranking, e o botão diz qual das duas é: "Jogar o desafio" ou "Partida livre".

**Partida livre: missões**
- De 10 a 12 missões por jogo, em `missoes`, da mais fácil para a mais difícil. Três ficam abertas por vez; cumprir uma abre a próxima, que só conta na partida seguinte.
- A primeira sai em menos de um minuto, e a última é para poucos. Misture pontos, feitos e partida sem erro.
- Missão nova entra **no fim** da lista: a posição fica guardada no aparelho.
- Todo `mede` precisa sair da função `feitos` do jogo; `testar-album.mjs` cobra.
- O jogo avisa na hora em que a estrela ou a missão sai, e a lista aparece na abertura, na pausa e no resultado. `criarMissoes` faz as três telas sozinha.
- A escolha de caminho, veículo ou descida fica na partida livre.

**Antes de fechar os números**
- Simule partidas de quem não mexe em nada, de quem começa, da pessoa comum e de quem joga bem, e escreva a tabela na ficha do jogo.
- Quem não mexe em nada nunca pode vencer o desafio.
- O alvo precisa ser possível no celular, no teclado e no controle. Se um deles for muito pior, a ajuda ou o comando muda, e não a meta.

**Conquistas**, em `CONQUISTAS` (`jogos/comum/album.ts`)

São **oito por jogo**:

| Nível | Quantas | Referência |
| --- | --- | --- |
| Fácil | 2 | Sai no primeiro dia |
| Média | 2 | Alguns dias jogando |
| Difícil | 3 | Pede treino |
| Lendária | 1 | Poucos conseguem, mas alguém já chegou perto |

- **Feito do jogo, e não número:** só uma, a `<id>-ouro`, é de pontos. As outras pedem algo que só existe naquele jogo, como derrubar um chefe, cruzar a ponte de lado ou passar rente ao morro. Se o texto serviria para outro jogo, está fraco.
- O jogo conta o feito e passa a `registrar('<id>', valor, dia, { feito: n })`. O texto diz exatamente o que fazer e nunca muda de regra depois de publicado.
- **Imagem:** uma cena real do jogo no momento do feito, tirada por `ferramentas/imagens/cenas-conquistas.mjs`, em `public/img/conquistas/<id>.webp` (400x400). Nada de medalha genérica. Só as conquistas gerais são desenho, em `desenhar-conquistas.mjs`.
- **Prêmios:** formam um conjunto do jogo, em `jogos/comum/avatar.ts`: fundo, enfeite e moldura no mesmo tema, desenhados em `site/src/pecas.tsx`. A lendária dá também o **personagem** do jogo, em `PERSONAGENS`, desenhado em `ferramentas/imagens/desenhar-personagens.mjs`.
- Jogo que não abre no celular: a peça também sai vencendo desafios do dia (`ou`), para ninguém depender de computador.
- Antes de publicar, jogue ou simule até ganhar cada uma: feito que o jogo não conta não aparece em teste de texto.
- **Aposentar:** conquista que sai vai para `APOSENTADAS`, no mesmo arquivo. Quem já ganhou não perde a peça.
- Nunca troque um `id` publicado: ele está guardado nos aparelhos.

## 6. Ranking

- `criarRanking('<id>', elemento)` cuida do apelido, do envio e do convite. Chame `comecar(dia)` no começo e `oferecer(pontos)` no fim.
- Em `servidor/ranking.ts`, `suspeita` recebe um teto de pontos e de pontos por segundo com folga sobre o piloto automático. Sem isso, qualquer número passa.
- O apelido vai pelo filtro de `jogos/comum/apelidos.ts`, no aparelho e no servidor. Não crie outro campo de texto livre.

## 7. Endereço e dados guardados

| No endereço | Efeito |
| --- | --- |
| `#direto=1` | Começa sem passar pela abertura |
| `#dia=N` | Partida daquele dia. Só o dia de hoje vale carta |
| `#meta=N` | Marca do amigo que desafiou |

| No aparelho | Conteúdo |
| --- | --- |
| `<id>.recorde` | Melhor resultado |
| `<id>.desafio` | Resultado do dia |
| `<id>.estrelas` | Estrelas ganhas no dia |
| `<id>.missoes` | Missões cumpridas |
| `<id>.tutorial` | Tutorial já visto |

Leia e grave sempre com proteção (`ler` e `gravar`): em aba anônima, guardar pode falhar. Chave nova aparece em [contexto.md](../contexto.md) e, se disser algo sobre a pessoa, na Privacidade.

## 8. Textos

- **Nome:** duas ou três palavras que dizem o que se faz, como "Defenda o Fogo". Sem o nome do original e conferido em busca e no INPI.
- **`<id>`:** curto, sem acento e **definitivo**: é com ele que recordes, cartas e ranking ficam guardados. É também o nome da pasta, do endereço, das imagens e da ficha.
- **Resumo:** três frases, de 140 a 190 letras. Sem falar de aparelho ou peso. O teste confere.
  1. O que se faz, começando por um verbo. Precisa fazer sentido sozinha: no álbum do celular, no topo da página inicial e com o celular deitado, só ela aparece.
  2. O que há no caminho: lugar, perigo ou o que torna este jogo diferente dos outros.
  3. O que faz pontuar ou ir mais longe.
  - Exemplo: "Desça de bicicleta as ladeiras coloridas de Valparaíso. Passe por escadarias, vielas e telhados até a praça. Junte estrelas, acerte manobras nos saltos e freie antes das curvas."
  - Só entra o que existe no jogo. Evite "divertido", "incrível" e frase que serviria para qualquer jogo.
- **Cartão do álbum:** é montado sozinho por `site/src/Album.tsx`. Nome em branco, gênero em cor, resumo mais claro, recorde em destaque com troféu e botão de contorno, porque o amarelo é só da ação principal da tela. Ícones dos aparelhos sobre a foto, em todos os jogos. Fotos retas e botões na mesma linha em toda a fileira. O recorde usa sempre o mesmo quadro: `site/src/Recorde.tsx` no site e `#recorde` nas telas dos jogos. O botão amarelo joga; o resto do cartão abre a página do jogo.
- **Para os pais:** uma ou duas frases sobre o que aparece no jogo, inclusive o que pode preocupar.
- **Voz:** a de [identidade visual](../marca/README.md). Botão começa com verbo; erro diz o que fazer.
- Outros jogos e originais só são citados na página do próprio jogo.

## 9. Imagens

| Arquivo | Tamanho | Onde aparece |
| --- | --- | --- |
| `public/img/<id>-figurinha.webp` | 1000x750 | Miniaturas |
| `public/img/<id>-figurinha-480.webp` | 480x360 | As mesmas, na lista da página inicial. Sai de `node ferramentas/imagens/miniaturas.mjs <id>` |
| `public/img/<id>-trailer.mp4` | 640x360, 6 s, sem som | Miniatura da página inicial, e álbum, ao passar o mouse. Sai de `node ferramentas/imagens/trailers.mjs <id>` |
| `public/img/<id>-arte.webp` | 1600x900 | Página inicial e do jogo. O assunto fica à direita, porque o texto cobre a esquerda |
| `public/img/<id>-arte-grande.webp` | 2560x1440 | As mesmas, em tela grande ou muito nítida |
| `public/img/<id>-arte-celular.webp` | 1200x1200 | As mesmas, no celular, com o assunto no meio |
| `public/img/capa-<id>-link-3.jpg` | 1200x630 | Link no WhatsApp |
| Cenas da página, em `public/img/` | 960x640 | Fotos da página do jogo, que trocam pela miniatura |
| `public/img/<id>-arte-mini.webp` e `<cena>-mini.webp` | 320x213 | Fila do palco e miniaturas da página do jogo. Saem do mesmo `miniaturas.mjs`, depois das cenas prontas |
| `carga.webp`, `carga-celular.webp` | deitada e em pé | Carregamento |

- São cenas do jogo de verdade, tiradas por `ferramentas/imagens/fotos-<id>.mjs`, para refazer tudo quando o visual mudar.
- Toda imagem do portal passa por `acabar`, de `ferramentas/imagens/acabamento.mjs`: um shader leve de luz, cor e nitidez. Se passar do ponto em um jogo, ajuste os valores dele em `DE_CADA`. A foto precisa parecer com o jogo.
- Escolha o momento mais animado, com o personagem perto e visível, e nada importante embaixo do texto. A descrição da foto (`alt`) conta o que aparece nela.
- As artes grandes saem de `node ferramentas/imagens/artes.mjs <id>`; acrescente a cena do jogo novo lá.
- O texto da imagem de link vem de `ferramentas/imagens/capa-de-link.mjs`.
- Trocou uma foto `.webp` do portal já publicada? Mantenha o nome: a marca no fim do endereço (`?v=`) muda sozinha ao montar o site, e todos veem a nova na hora. No portal, use sempre `foto`, de `site/src/jogos.ts`, e nunca o endereço escrito à mão.
- Trocou a capa do link ou uma cena de conquista já publicada? **Mude o nome do arquivo**: elas não têm a marca, e o WhatsApp e o navegador guardam a antiga. No trailer, aumente `VERSAO` em `site/src/Trailer.tsx`.

## 10. Peso e desempenho

| Item | Alvo | Limite |
| --- | --- | --- |
| Primeira visita, jogo de celular | até 5 MB | 20 MB, com motivo na ficha |
| Primeira visita, só computador | até 60 MB | o que o dono aprovar |
| Um arquivo | | menos de 25 MiB, regra da Cloudflare |
| Abrir | até 5 s; 15 s no celular simples | sem limite, com motivo na ficha |
| Partida | 55 quadros por segundo; 30 no celular simples | |

Os alvos são nossa referência; os do celular simples ainda não foram medidos em um Android simples de verdade.

- **Todo jogo é medido** com `npm run medir <id> -- --anotar`, antes e depois de cada melhoria, e as medidas ficam na ficha: o teste cobra. O que fazer para melhorar está em [otimizar.md](otimizar.md).
- Jogo com three.js prepara os programas de imagem antes do primeiro quadro (`adiantar`, em `jogos/comum/adiantar.ts`).
- A imagem começa nítida, cai sozinha quando o jogo pesa, volta quando sobra folga e lembra o que o aparelho aguentou (`criarNitidez`, em `jogos/comum/nitidez.ts`). O molde já traz isso.
- A análise de imagem no celular, jogo por jogo, e o passo a passo estão em [nitidez-no-celular.md](nitidez-no-celular.md).
- Prefira cenário, textura e som gerados em código. Imagem pesada: AVIF ou WebP; modelo 3D: comprimido sem perda.
- Pare de desenhar na pausa e com a aba escondida.

## 11. Acessibilidade e segurança de quem joga

- Texto com contraste de 4,5 ou mais, sem depender só da cor para informar.
- Leia "menos movimento" com `menosMovimento()`, de `jogos/comum/conforto.ts`: vale a escolha do site e, sem ela, a do aparelho.
- Em `sentidos`, no cadastro, diga em uma frase o que o jogo tem de luz, movimento e som. Ela aparece junto do botão Jogar. Em `calmo`, diga o que “Menos movimento e luzes” muda de verdade; se não mudar nada, diga isso.
- O que só existe desenhado e muda a decisão da pessoa (vida, onda, direção) também é dito em um `role="status"` fora da tela, com pausa entre as frases. O Tab fica sempre com o navegador. Balanço forte e clarões têm chave na pausa; nada pisca mais de três vezes por segundo.
- Foco do teclado visível, e telas que funcionam com a letra do navegador em dobro.
- Nada sai para outro site: sem cookie, métrica, letra ou script de fora.

## 12. Licença e crédito

1. Licença do código, das imagens, dos sons, das letras e dos modelos conferida **no repositório do original**, com o commit anotado.
2. Aviso completo em `public/licencas.txt` e um comentário no começo do `index.html` apontando para ele. O site não tem link para esse arquivo.
3. Crédito em `site/src/Creditos.tsx`: uma linha pequena, como "Baseado em Cinderwatch, de kevintngo."
4. Original guardado em `docs/originais/`, com uma linha em `originais.json`. A rotina semanal avisa se o dono mudar algo, e **nada é aplicado sem conversar antes**.
5. Marca, logotipo ou personagem de terceiros sai, mesmo que a licença do código seja livre.

A MIT deixa mudar, renomear e ganhar dinheiro com o jogo. Só não deixa apagar o aviso do autor.

## Esqueleto do código

Ordem em que o jogo chama as peças comuns. O molde já vem com tudo isto ligado, em `src/jogo.ts`:

```ts
// ao abrir
const tutorial = criarTutorial('<id>', modo);
const ranking = criarRanking('<id>', elemento);
ligarSom(som); setasNasTelas(); const queda = vigiarQueda();
encerrarComCerteza(podeSemPerguntar, encerrar);
document.documentElement.dataset.abriu = '1';
if (HASH.has('direto') && !tempoAcabou()) jogar();

// ao começar cada partida
contarJogada('<id>'); comecou('<id>'); ranking.comecar(DIA); esconderSeta(true);

// a cada quadro, dentro de protegerQuadro(quadro, falhar)
contarTempo(segundos);

// ao terminar
const premio = registrar('<id>', valor, valeHoje ? DIA : null, { feito: n });
texto(fraseDoResultado('<id>', premio)); ranking.oferecer(valor); esconderSeta(false);
```

É um resumo. O código completo está em `ferramentas/molde/jogo/src/jogo.ts`.

## Onde cadastrar

`npm run testar` lê esta tabela e reclama do arquivo que não cita algum jogo pronto. Mudou o lugar de um cadastro? Mude aqui. Defenda o Fogo tem uma exceção, anotada no teste.

<!-- cadastro: ferramentas/testar/testar-docs.mjs lê as linhas até o fim da tabela -->

| Arquivo | O que pôr |
| --- | --- |
| `package.json` | Montagem em `construir` e `construir:teste` |
| `README.md` | O jogo na lista |
| `docs/jogos/README.md` | Linha no painel |
| `docs/contexto.md` | Linha do jogo e o que guarda |
| `ferramentas/montar/construir-<id>.mjs` | Montagem |
| `ferramentas/imagens/fotos-<id>.mjs` | Fotos do portal |
| `ferramentas/testar/testar-<id>.mjs` | Partida até o fim, no computador e no celular |
| `ferramentas/testar/partes.mjs` | O teste em uma das partes que o GitHub roda |
| `ferramentas/testar/testar-tutorial.mjs` | Conferência do tutorial |
| `ferramentas/testar/testar-album.mjs` | Regras do desafio e das conquistas |
| `jogos/comum/missoes.ts` | Estrelas do desafio e missões da partida livre, em `PLANOS` |
| `ferramentas/testar/testar-progresso.mjs` | Recorde indo a outro aparelho |
| `ferramentas/testar/testar-api.mjs` | Ranking e contagem no servidor |
| `ferramentas/testar/testar-site.mjs` | Página, aviso de licença e contagens |
| `jogos/cadastro.ts` | **Comece aqui.** Nome, cor, onde funciona, unidade, metas, teto do recorde, peso, dicas e todos os textos do site e das telas |
| `jogos/tutoriais.json` | Textos do tutorial |
| `jogos/comum/album.ts` | `CONQUISTAS`. As frases de meta e de convite saem do `verbo` e da `unidade` do cadastro |
| `site/src/Creditos.tsx` | Crédito, se vier de outro jogo |

Também precisam de atenção, mas o teste não cobra um por um:

- `site/src/paginas/<Nome>.tsx`: a página, que o molde deixa em `jogos/<id>/Pagina.tsx`, com uma linha em `site/src/paginas.ts` (sem ela, a montagem para)
- `servidor/ranking.ts`: o resultado impossível, em `suspeita`
- `jogos/comum/conforto.ts`: a opção da pausa que mexe com luz ou movimento, em `DOS_JOGOS`
- `jogos/comum/avatar.ts`, `site/src/pecas.tsx`, `ferramentas/imagens/cenas-conquistas.mjs` e `desenhar-personagens.mjs`: uma peça e uma cena por conquista, e o personagem da lendária (`testar-album.mjs` cobra)
- `public/licencas.txt` e `docs/originais/`
- `CLAUDE.md`: o jogo e a regra de onde editar

## O que já deu errado

| O que aconteceu | Como evitar |
| --- | --- |
| O visual do original foi trocado sem mostrar ao dono, e o jogo virou outro | Mostrar antes e depois, na prévia |
| Nome do original ficou em uma placa da pista e nas imagens de link | Procurar o nome antigo em textos, texturas e imagens |
| "Sair" aparecia atrás do tutorial, sem funcionar | Testar a saída em toda tela |
| O painel novo cobriu a estrada, e não dava mais para clicar nela | Testar o clique no cenário depois de mexer em telas |
| O placar encostou no botão de pausa em celular estreito | Conferir em 320 px sempre que mudar letra ou nome |
| No iPhone, "Encerrar mesmo?" repetia a pergunta para sempre | Não usar a perda de foco como sinal de desistência: tocar em um botão já tira o foco dele |
| A meta do dia sumia quando a partida começava | Meta também no placar e na pausa |
| "Jogar" abria partida que não valia carta, sem avisar | Botão que diz qual partida é |
| Tela preta em objetos de faces retas | `jogos/comum/normal-plana.ts`, em jogo com three.js |
| Celular fraco baixava a nitidez e ela nunca voltava | `criarSubida` |
| Enfeite do avatar fora do lugar em alguns bichos | Posição por bicho em `CORPOS`, conferida em todos |
| Logo depois de publicar, um jogo não achou um arquivo | Pode ser a troca de versão: recarregar e repetir a conferência antes de culpar o código |
| O teste passou no computador e falhou no GitHub, que é mais lento | Esperar pelo que aparece na tela, e não por um tempo curto e fixo |
| O teste achou dois elementos com o mesmo texto | Procurar pelo `id` ou pelo texto exato |

## Sugestões

**Nada daqui foi aprovado.** São ideias para o próximo jogo custar menos, na ordem em que eu faria.

| # | Ideia | O que resolve | Tamanho |
| --- | --- | --- | --- |
| 5 | Testar só o jogo alterado em cada PR, e todos na `main` | O teste cresce a cada jogo | Médio, com uns 8 jogos |
| 6 | Esperas maiores nos testes do GitHub (as fotos já foram resolvidas na #144) | Falhas sem defeito atrasam a publicação | Pequeno |
| 7 | Painel do dono com média, metade e melhor resultado por jogo, sem dado pessoal | Metas e conquistas lendárias ainda são estimativa | Médio |
| 8 | Rodada com cinco pessoas que nunca viram o jogo, antes de publicar | Mostra o que nenhum teste vê | Pequeno |
| 9 | Página inicial para muitos jogos: por categoria, novidade e "continue jogando" | O palco mostra um jogo por vez | Médio, perto de 10 jogos |
| 10 | Selo "Novo" por duas semanas, sem contagem | Quem volta não percebe jogo novo | Pequeno |
