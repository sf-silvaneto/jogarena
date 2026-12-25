# Ranking do desafio do dia

São duas chaves no painel da Cloudflare. Sem elas, o servidor responde "desligado", e o site e os jogos escondem tudo.

| Chave | Liga |
| --- | --- |
| `BANCO` (D1 database) | Mais jogados, que não guarda nada sobre quem joga |
| `BANCO` e a variável de texto `RANKING` com o valor `ligado` | Também o ranking do desafio do dia |

## Ligar (uma vez, no painel da Cloudflare)

1. Em **Storage & Databases > D1**, crie dois bancos: `jogarena` e `jogarena-previa`. Os dois cabem no plano gratuito. **Em "Data location", marque "Specify jurisdiction" e escolha European Union (`eu`) nos dois.** Isso não pode ser mudado depois, e a página de privacidade diz que o banco fica lá. Se já criou sem essa opção, apague o banco vazio e crie outro.
2. Em **Workers & Pages > jogarena > Settings > Bindings**, adicione um **D1 database** com o nome de variável `BANCO`:
   - em **Production**, escolha `jogarena`;
   - em **Preview**, escolha `jogarena-previa`.
3. Para abrir o ranking do desafio, em **Settings > Variables and Secrets**, adicione a variável de texto `RANKING` com o valor `ligado`, em **Preview** ou em **Production**.
4. Publique de novo (aba **Deployments**, "Retry deployment"). As tabelas são criadas sozinhas no primeiro uso.

O Mais jogados pode ir para **Production** assim que o banco `jogarena` estiver na União Europeia. O ranking do desafio está aberto em **Production** desde 2026-12-25. Para fechar só o ranking, remova `RANKING`; para desligar tudo, remova `BANCO`. Depois, publique de novo.

## Como funciona

| Endereço | O que faz |
| --- | --- |
| `POST /api/partidas` | Marca o começo da partida do desafio e oferece nomes |
| `POST /api/pontos` | Recebe a onda de quem tocou em "Entrar no ranking" |
| `GET /api/ranking` | Lista de hoje, até 50 nomes |
| `POST /api/jogadas` | Soma uma partida do jogo, sem dizer de quem |
| `GET /api/jogadas` | Mais jogados hoje, na semana, no mês, no ano e desde o começo |
| `POST /api/codigo` | Guarda uma cópia do progresso por 24 horas e devolve um código de 6 letras. Só precisa do `BANCO` |
| `POST /api/codigo/abrir` | Entrega a cópia a quem tem o código |
| `DELETE /api/jogador` | Apaga os pontos de quem tem o código do aparelho |

- As regras ficam em `servidor/ranking.ts`, os nomes em `servidor/apelidos.ts` e as tabelas em `servidor/banco.ts`. `functions/api/` só liga os endereços.
- **Mais jogados:** as regras ficam em `servidor/jogadas.ts`. Cada jogo avisa ao começar a partida (`jogos/contar.ts` e `64-*.js` do Brasa), no máximo uma vez por minuto. Jogo novo entra em `JOGOS`; o teste cobra. Começou a contar quando o banco foi ligado.
- **Nomes:** já vem um apelido sugerido, e a pessoa pode escrever outro, de 3 a 20 letras. `conferirNome` recusa ofensa, telefone, ano e nome que finge ser do site. Nenhum filtro pega tudo: o que passar sai por denúncia, com o comando `removida` abaixo. Palavra nova entra nas listas de `apelidos.ts`.
- **Avatar:** vai junto com a pontuação, fica na tabela `aparencias` e some com ela. O servidor só aceita peças que existem em `jogos/avatar.ts`; ele não confere se a pessoa as ganhou, porque é só enfeite.
- **Limite por conexão:** até 100 pessoas novas por dia, com folga para uma escola. Quem já entrou continua melhorando a marca. Em IPv6, vale a casa inteira (/64).
- **Trapaça:** cada partida vale uma vez, e a duração é medida no servidor. Onda alcançada mais rápido do que seria possível, ou acima de 60, fica como `suspeita` e não aparece. Isso barra a trapaça simples, não a de quem entende de programação.
- **Dados:** pontos saem depois de 7 dias; partidas, depois de 2 dias; a contagem por conexão, no dia seguinte. A limpeza roda na primeira partida do desafio de cada dia, então atrasa se ninguém jogar.

## Conferir pontuações e denúncias

No painel, abra o banco e use a aba **Console**. O número do dia é a semente do desafio, que aparece no endereço do jogo.

```sql
-- pontuações escondidas
SELECT dia, apelido, onda, segundos FROM pontos WHERE situacao = 'suspeita';
-- aceitar
UPDATE pontos SET situacao = 'valida' WHERE dia = 20811 AND apelido = 'Tatu Veloz 42';
-- retirar (a mesma pessoa não volta no mesmo dia)
UPDATE pontos SET situacao = 'removida' WHERE dia = 20811 AND apelido = 'Tatu Veloz 42';
```

## Testar

`npm run abrir` já traz um ranking de mentira, que some ao fechar. `npm run testar:api` confere só o servidor.

## Antes de abrir para o público

- [x] Nome completo de quem responde pelo site, em `site/src/responsavel.ts`, e os termos de uso em `/termos/`
- [ ] Os dois bancos criados com a localização União Europeia
- [ ] Revisão de um advogado, recomendada, na página de privacidade e na avaliação do ECA Digital
- [ ] Teste em celular de verdade
- [x] `endereco: '/ranking/'` em `site/src/paginas.ts`, para o Google encontrar a página
