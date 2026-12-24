# Ranking do desafio do dia

O código está pronto, mas o ranking só aparece quando o banco for ligado. Sem banco, o servidor responde "desligado", e o site e o jogo escondem tudo.

## Ligar (uma vez, no painel da Cloudflare)

1. Em **Storage & Databases > D1**, crie dois bancos: `jogarena` e `jogarena-previa`. Os dois cabem no plano gratuito. **Em "Data location", marque "Specify jurisdiction" e escolha European Union (`eu`) nos dois.** Isso não pode ser mudado depois, e a página de privacidade diz que o banco fica lá. Se já criou sem essa opção, apague o banco vazio e crie outro.
2. Em **Workers & Pages > jogarena > Settings > Bindings**, adicione um **D1 database** com o nome de variável `BANCO`:
   - em **Production**, escolha `jogarena`;
   - em **Preview**, escolha `jogarena-previa`.
3. Publique de novo (aba **Deployments**, "Retry deployment"). As tabelas são criadas sozinhas no primeiro uso.

Ligue primeiro só em **Preview**, teste, e deixe **Production** para depois da revisão jurídica. Para desligar, remova `BANCO` e publique de novo.

## Como funciona

| Endereço | O que faz |
| --- | --- |
| `POST /api/partidas` | Marca o começo da partida do desafio e oferece nomes |
| `POST /api/pontos` | Recebe a onda de quem tocou em "Entrar no ranking" |
| `GET /api/ranking` | Lista de hoje, até 50 nomes |
| `POST /api/jogadas` | Soma uma partida do jogo, sem dizer de quem |
| `GET /api/jogadas` | Mais jogados hoje, na semana, no mês, no ano e desde o começo |
| `DELETE /api/jogador` | Apaga os pontos de quem tem o código do aparelho |

- As regras ficam em `servidor/ranking.ts`, os nomes em `servidor/apelidos.ts` e as tabelas em `servidor/banco.ts`. `functions/api/` só liga os endereços.
- **Mais jogados:** as regras ficam em `servidor/jogadas.ts`. Cada jogo avisa ao começar a partida (`jogos/contar.ts` e `64-*.js` do Brasa), no máximo uma vez por minuto. Jogo novo entra em `JOGOS`; o teste cobra. Começou a contar quando o banco foi ligado.
- **Nomes:** são sorteados de uma lista fechada. O escopo previa apelido digitado com filtro; a lista evita ofensa, nome real e telefone, e dispensa moderar texto.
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

- [x] Nome completo de quem responde pelo site, em `RESPONSAVEL` (`site/src/paginas/Privacidade.tsx`)
- [ ] Os dois bancos criados com a localização União Europeia
- [ ] Pedido de classificação indicativa do Brasa no Ministério da Justiça (gratuito)
- [ ] Revisão de um advogado, recomendada, na página de privacidade e na avaliação do ECA Digital
- [ ] Teste em celular de verdade
- [ ] `endereco: '/ranking/'` em `site/src/paginas.ts`, para o Google encontrar a página
