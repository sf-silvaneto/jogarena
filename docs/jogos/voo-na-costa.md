# Voo na Costa

## Em resumo

| | |
| --- | --- |
| O que é | Um avião passa por dentro de aros, sobre mar, serra e praia |
| Categoria | Aventura |
| Onde funciona | Computador. Celular e controle estão "em teste" |
| Pontuação | Por etapa de 12 aros: 100 por aro, mais 50 no centro e até 1.000 pela rapidez. O máximo é 2.800 |
| Peso | 11 MB na primeira vez, com um avião. Cada um dos outros baixa de 0,4 a 0,8 MB quando é escolhido |
| Endereço | `/jogar/voo-na-costa/` e página em `/jogos/voo-na-costa/` |
| Tarefa | #189 |
| Situação | No ar. Falta testar em iPhone, Android simples e controle de verdade (#7) |
| Comandos novos | #306: setas curvas no celular, para girar o avião devagar |

## Origem e licença

- **Original:** [Flyby · Solara Coast](https://github.com/RafalOfficial/Flyby-Game), de RafalOfficial, commit `882af48`
- **Licença:** MIT, conferida no repositório em 2026-12-26, com os modelos e as imagens. Vai junto o three.js (MIT). Os avisos estão em `public/licencas.txt`.
- **Caminho escolhido:** adaptar, mantendo o voo e o visual.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT para código, aviões e cenário | Aviso publicado |
| Conteúdo | O avião se despedaça e um replay mostra a queda. Não há armas | Voltar inteiro ao último aro |
| Duração | 60 aros, de 6 a 12 minutos | 12 aros por dia; o resto na partida livre |
| Dados | Não envia nada nem usa endereço de fora | Manter |
| Peso | 13 MB, com os cinco aviões | Baixar cada avião só quando for escolhido |

## O que mudou

**Saiu**

- Destruição, replay, cabine, menus e textos do original

**Entrou**

- **Trecho do dia:** 12 aros, com lugar, avião e céu iguais para todos. O jato fica fora do desafio.
- **Pontos:** por aro, por passar no centro e por rapidez. A rapidez só conta para os aros acertados.
- **Aro perdido não trava:** o próximo já acende.
- **Seta:** aponta o próximo aro quando ele sai da tela.
- **Partida livre:** 60 aros em cinco etapas, com escolha do avião. Vale a melhor etapa, e o céu muda a cada voo.
- **Opções:** câmera que inclina, câmera mais longe e subir e descer trocados
- Desafio do dia, ranking, oito conquistas com peças de avatar, tutorial, pausa, volume e limite diário

## Cara da Jogarena

- **Nome:** escolhido pelo dono em 2026-12-26. Uma busca simples não achou outro jogo com ele; falta conferir no INPI.
- **Visual:** o cenário e os aviões são os do original. As telas são as nossas.

## Fases

- [x] 0. Escolha: o terceiro da pesquisa do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [ ] 7. Publicação e depois

## Medições

Partidas simuladas nos 49 trechos, com pontos do meio de cada grupo:

| Quem joga | Pontos |
| --- | --- |
| Começando | 1.440 a 1.620, conforme o avião; 1.090 no jato |
| Com prática | 2.200 |
| Muito bom | 2.700 |

O piloto automático completa os 49 trechos sem bater nem perder aro, com prédios, pontes e árvores. As metas do dia (1.600 a 2.000) saíram daí. São estimativas: ainda não houve gente jogando.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7). É o jogo de celular mais pesado do site
- Ajustar metas depois que mais gente jogar
- Conferir o nome no INPI
- Comparar em fotos com o original

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 2,4 s | 159 | 28 de 53, 0,8 s parado |
| Celular | 1,1 s | 186 | 28 de 53, 0,1 s parado |
| Celular simples | 4,4 s | 81 | 28 de 53, 0,1 s parado |

Abre dentro do alvo. No computador, ainda há programas usados sem preparo logo no começo. Segue na fila de otimização de [otimizar.md](../guias/otimizar.md).

## Como funciona por dentro

Em `jogos/voo-na-costa/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, desafio, ranking, tempo e escolha do avião |
| `partida.ts` | As regras: aros, pontos, etapas e o plano do dia. Roda sem tela |
| `comandos.ts` | Toque, teclado e controle |
| `som.js` | Som gerado em código |
| `motor/` | Voo, aros, relevo e batidas, vindos do Flyby |
| `visual/` | Cenário, aviões, céu, água e câmera, vindos do Flyby |

- **Nitidez:** `visual/fidelity.js` tira detalhe em aparelho lento e devolve quando sobra folga.
- **Arquivos:** os de `assets/` já estão comprimidos, porque a Cloudflare não comprime `.bin`. Os aviões saem de `ferramentas/imagens/avioes.mjs`.
- **Desafio:** mudar `planoDoDia`, os pontos ou a física muda o desafio de quem já jogou hoje: faça de um dia para o outro.
- **Imagens:** `npm run construir:teste` e depois `fotos-voo-na-costa.mjs`, `artes.mjs` e `trailers.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-voo-na-costa.mjs`; com números no fim, roda só essas provas. Na versão de teste, `__jogo.robo(segundos)` voa sozinho e `__jogo.ir(n)` começa em um aro.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #294 | A vibração passa a valer também no controle e ganha chave na pausa |
| 2026-12-26 | #189 | Fases 0 a 5 e testes automáticos: o jogo completo |
| 2026-12-27 | #238 | Oito conquistas com cenas do jogo e só uma de pontos; a lendária dá o personagem: aviadora |
