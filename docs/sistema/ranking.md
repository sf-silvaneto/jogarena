# Ranking do desafio do dia

**Situação:** no ar no site principal desde 2026-12-25. Na prévia, o banco está ligado, mas o ranking fica fechado; para ver a tela, use `npm run abrir`.

São duas chaves no painel da Cloudflare. Sem elas, o servidor responde "desligado", e o site e os jogos escondem tudo.

| Chave | Liga |
| --- | --- |
| `BANCO` (D1 database) | Mais jogados, que não guarda nada sobre quem joga |
| `BANCO` e a variável de texto `RANKING` com o valor `ligado` | Também o ranking do desafio do dia |

## Ligar (uma vez, no painel da Cloudflare)

1. Em **Storage & Databases > D1**, crie dois bancos: `jogarena` e `jogarena-previa`. Os dois cabem no plano gratuito. A região só pode ser escolhida ao criar; a página de privacidade não cita nenhuma.
2. Em **Workers & Pages > jogarena > Settings > Bindings**, adicione um **D1 database** com o nome de variável `BANCO`:
   - em **Production**, escolha `jogarena`;
   - em **Preview**, escolha `jogarena-previa`.
3. Para abrir o ranking do desafio, em **Settings > Variables and Secrets**, adicione a variável de texto `RANKING` com o valor `ligado`, em **Preview** ou em **Production**.
4. Publique de novo (aba **Deployments**, "Retry deployment"). As tabelas são criadas sozinhas no primeiro uso.

O ranking do desafio está aberto em **Production** desde 2026-12-25. Para fechar só o ranking, remova `RANKING`; para desligar tudo, remova `BANCO`. Depois, publique de novo.

## Como funciona

| Endereço | O que faz |
| --- | --- |
| `POST /api/partidas` | Marca o começo da partida do desafio de um jogo e oferece nomes |
| `POST /api/pontos` | Recebe o resultado de quem tocou em "Entrar no ranking" |
| `GET /api/ranking` | Uma lista, até 50 nomes. `?lista=` aceita `geral` ou o jogo; `?periodo=` aceita `hoje`, `semana`, `mes` e `tudo`; `&primeiros=` aceita 5 ou 10. Com o código do aparelho no cabeçalho `x-jogador`, traz também `eu`: o lugar de quem está fora dos primeiros e quanto falta para passar a pessoa da frente |
| `POST /api/jogadas` | Soma uma partida do jogo, sem dizer de quem |
| `GET /api/jogadas` | Mais jogados hoje, na semana, no mês, no ano e desde o começo |
| `POST /api/codigo` | Guarda uma cópia do progresso por 24 horas e devolve um código de 6 letras. Só precisa do `BANCO` |
| `POST /api/codigo/abrir` | Entrega a cópia a quem tem o código e a apaga: funciona uma vez só |
| `DELETE /api/jogador` | Apaga os pontos de quem tem o código do aparelho |

- As regras ficam em `servidor/ranking.ts`, os nomes em `jogos/comum/apelidos.ts` e as tabelas em `servidor/banco.ts`. `functions/api/` só liga os endereços.
- **Um ranking por jogo e o geral:** cada jogo guarda o melhor resultado do dia de cada pessoa (tabela `resultados`). No geral, bater a meta do dia vale 100 pontos e o dobro dela vale 200, o máximo por jogo (`valorNoGeral`). O nome e o avatar ficam em `perfis`, valem para todos os jogos e são de uma pessoa só.
- **Onde aparece:** a geral, na página inicial, depois do álbum, e em `/ranking/`, com link no topo, no rodapé e no desafio do dia. Na inicial, dia vazio mostra a semana; sem ninguém na semana, ou se o servidor falhar, fica um aviso com link; a de cada jogo, só na página dele (`/jogos/<id>/#ranking`).
- **Períodos:** hoje, semana (começa na segunda), mês e desde o começo. Nos jogos vale o melhor do período; no geral, a soma dos dias. As listas prontas ficam em `recordes`, para a página ler só os primeiros e caber no plano gratuito.
- **Só no desafio do dia:** `criarRanking` esconde o convite do WhatsApp nas outras partidas; Defenda o Fogo faz o mesmo em `63-partida.js`. O aviso embaixo do botão é a classe `cuidado`.
- **Chamar amigos:** depois de entrar, `conviteDoRanking` (`jogos/comum/album.ts`) monta a mensagem com o lugar e o mesmo desafio, sem o apelido. Quando a pontuação fica para conferir, o botão não aparece.
- **Lista vazia:** convida a ser a primeira pessoa (`Convite`). Na página do jogo, o botão abre o desafio dele; no geral, leva à escolha do jogo.
- **Tamanho:** o site mostra dez em toda lista, inclusive em "Mais jogados".
- **Sua posição:** quem está no ranking e fora dos dez vê a própria linha embaixo da lista (`minhaLinha`). O código vai no cabeçalho, nunca no endereço, para não ficar em histórico. No empate, fica na frente quem chegou primeiro, então falta sempre um a mais.
- **Nos jogos:** `jogos/comum/ranking.ts` e `ranking.css` fazem a tela de todos, menos a de Defenda o Fogo; Defenda o Fogo usa `64-ranking.js`. Jogo novo entra em `jogos/cadastro.ts` e, se a pontuação não for de corrida, em `suspeita`.
- **Tabelas antigas:** `partidas`, `pontos` e `aparencias` eram do ranking só de Defenda o Fogo. O que houver nelas passa sozinho para as novas; podem sair do código em 2027.
- **Mais jogados:** as regras ficam em `servidor/jogadas.ts`. Cada jogo avisa ao começar a partida (`jogos/comum/contar.ts` e `64-*.js` de Defenda o Fogo), no máximo uma vez por minuto. Uma conexão soma até 60 partidas por dia em cada jogo; as outras não entram na conta. Os jogos vêm de `jogos/cadastro.ts`. Começou a contar quando o banco foi ligado.
- **Nomes:** já vem um apelido sugerido, e a pessoa pode escrever outro, de 3 a 20 letras. `conferirNome` recusa ofensa, inclusive disfarçada com número, letra repetida ou espaço, telefone, ano, contato, rede social, escola, nome completo e nome que finge ser do site. O perfil usa a mesma regra antes de salvar, e o servidor confere de novo. Nenhum filtro pega tudo: o que passar sai por denúncia, no [painel](painel.md). Palavra nova entra nas listas de `apelidos.ts`.
- **Avatar:** vai junto com a pontuação, fica na tabela `perfis` e some com ela. O servidor só aceita peças que existem em `jogos/comum/avatar.ts`; ele não confere se a pessoa as ganhou, porque é só enfeite.
- **Troca de nome:** até 5 por dia para cada pessoa. Passou disso, o envio é recusado com um aviso, e a pessoa envia de novo com o nome que já está na lista.
- **Limite por conexão:** até 40 pessoas novas por dia, o tamanho de uma turma. Quem já entrou continua melhorando a marca. Até 15 pessoas por dia entram direto com resultado alto (uma vez e meia a meta); as outras ficam como `suspeita`, à espera de conferência. Em IPv6, vale a casa inteira (/64).
- **Trapaça:** cada partida vale uma vez, e a duração é medida no servidor. Resultado rápido ou alto demais para ser possível (`suspeita`) fica como `suspeita` e não aparece. Isso barra a trapaça simples, não a de quem entende de programação.
- **Dados:** nome, avatar e pontos saem depois de um ano sem enviar, ou na hora pelo botão da página (quem entrou até 2026-12-25 e não voltar sai em 7 dias, como foi prometido); partidas, depois de 2 dias; a contagem por conexão, no dia seguinte. A limpeza roda na primeira partida do desafio de cada dia, então atrasa se ninguém jogar.

- **Denúncias:** o botão "Denunciar um apelido", embaixo da lista, manda só o apelido e um motivo de três. Não guardamos quem denunciou. Cada conexão conta uma vez por dia para o mesmo apelido e motivo, e faz até 20 por dia.

## Conferir pontuações e denúncias

Use o [painel do dono](painel.md). Se ele estiver fechado, dá para fazer pelo banco: na Cloudflare, abra o banco e use a aba **Console**. O número do dia é a semente do desafio, que aparece no endereço do jogo.

```sql
-- pontuações escondidas
SELECT dia, jogo, apelido, pontos, segundos FROM resultados JOIN perfis USING (jogador) WHERE situacao = 'suspeita';
-- aceitar (entra nas listas na próxima visita à página)
UPDATE resultados SET situacao = 'aceita' WHERE dia = 20811 AND jogo = 'defenda-o-fogo' AND jogador = (SELECT jogador FROM perfis WHERE apelido = 'Tatu Veloz 42');
-- retirar a pessoa de todas as listas (não volta nem trocando de nome; para desfazer, use 0)
UPDATE perfis SET removida = 1 WHERE apelido = 'Tatu Veloz 42';
```

## Testar

`npm run abrir` já traz um ranking de mentira, que some ao fechar. `npm run testar:api` confere só o servidor.

## Conferências para o público

- [x] Nome completo de quem responde pelo site, em `site/src/responsavel.ts`, e os termos de uso em `/termos/`
- [ ] Revisão de um advogado, recomendada, nos termos, na página de privacidade e na avaliação do ECA Digital (#6)
- [ ] Entrar no ranking em um celular de verdade (#7)
- [x] `endereco: '/ranking/'` em `site/src/paginas.ts`, para o Google encontrar a página
