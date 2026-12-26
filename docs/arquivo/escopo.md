# Escopo da Jogarena

> **Plano original, de 24/12/2026, guardado como história.** O que vale hoje está em [contexto.md](../contexto.md), e o que falta, em [etapas.md](../etapas.md).

24 de dez. de 2026 · @Silva Neto

A primeira versão é um portal em português com um jogo completo, apelido, ranking e desafio do dia. Ela serve para descobrir se as pessoas voltam, antes de investir nos jogos mais caros de fazer.

Os dois jogos de referência, o surfe ([Déferlante](https://claude.ai/artifact/CYuBuz93wGWtVSjJyJ2Qj1)) e a descida de ladeira ([Low Sun](https://claude.ai/artifact/Ad1AgixsAzWAp4y6p6zkCA)), entram depois como jogos originais do site.

## Primeira versão

**Entra**

- Página inicial, página do jogo, ranking e página de créditos e privacidade.
- Um jogo adaptado do Cinderwatch, com nome próprio e em português.
- Apelido sem cadastro, guardado no aparelho.
- Ranking de hoje, da semana e de todos os tempos.
- Desafio do dia, com o mesmo mapa para todos.
- Botão para desafiar um amigo no WhatsApp.
- Funcionamento em celular e computador.

**Não entra**

- Login, perfil com nível e medalhas.
- Partida com várias pessoas ao mesmo tempo.
- Chat, anúncios, pagamentos e prêmio em dinheiro.
- Área para outras pessoas enviarem jogos.

## Jogos, na ordem de entrada

| Ordem | Jogo | De onde parte | O que será feito | Pontuação |
| --- | --- | --- | --- | --- |
| 1 | Defesa de torre | [Cinderwatch](https://github.com/kevintngo/cinderwatch), licença MIT | Tradução, nome próprio, ligação com o ranking e desafio do dia | Onda alcançada |
| 2 | Barco na tempestade | [Storm Passage](https://github.com/heldeneye/storm-passage), licença MIT | Criar o objetivo: entregar carga entre boias antes do tempo acabar | Entregas e tempo restante |
| 3 | Surfe (original) | Mar, espuma, céu e som do Storm Passage | Criar a onda que quebra, o surfista e as manobras, em praias brasileiras | Manobras em 2 minutos |
| 4 | Ladeira (original) | Do zero, com Three.js | Criar pista, skate, derrapagem e adversário, em uma serra brasileira | Tempo de descida |

Para o surfe e a ladeira, só a ideia vem das referências. Código, nome, textos, mapas e arte precisam ser novos, porque nenhuma das duas páginas mostra licença de uso.

**O surfe e a ladeira são os mais caros.** O autor do Low Sun [relata cerca de 15 horas e 845 milhões de tokens](https://x.com/brandongalang/status/2135105706399613052). Na mesma conversa, um brasileiro conta que gastou pelo menos 6 horas e 14% do limite semanal do plano Pro em um jogo de surfe, e que não ficou muito bom. Por isso eles vêm depois do portal funcionando.

### O que precisa mudar no Cinderwatch

- **Ele joga sozinho.** Um comandante automático defende a torre até o jogador assumir. Só vale para o ranking a partida comandada pela pessoa do começo ao fim.
- **A fonte não tem acentos.** As letras são desenhadas ponto a ponto, então ã, ç, é e as demais precisam ser criadas.
- **Dá para trapacear pelo link.** O endereço aceita começar em ondas avançadas ou acelerar o tempo. Isso precisa ser desligado na versão publicada.
- **A melhor onda fica só no aparelho.** O jogo precisa avisar o portal quando a partida termina.
- **O mapa pode ser fixado por um número.** Isso já existe e será usado no desafio do dia.

## Telas

| Tela | O que tem | Pronta quando |
| --- | --- | --- |
| Início | Jogo em destaque, desafio do dia, primeiros colocados de hoje | A pessoa começa a jogar com um toque, sem preencher nada |
| Página do jogo | Jogo em tela cheia, comandos, ranking do jogo | Abre em celular Android simples e no computador |
| Fim de partida | Pontuação, posição, jogar de novo, desafiar no WhatsApp | O link enviado abre no mesmo mapa e mostra a pontuação a bater |
| Apelido | Pedido só quando a pessoa vai entrar no ranking | Nome ofensivo é recusado e apelido repetido recebe aviso |
| Ranking | Hoje, semana e geral, com a posição da pessoa em destaque | A pontuação aparece segundos depois da partida |
| Créditos e privacidade | Autores originais, licenças, dados guardados e contato | O texto da licença MIT de cada jogo está publicado |

## Regras do ranking

1. Conta a melhor partida de cada jogador em cada período. Empate fica com quem chegou primeiro.
2. O dia vira à meia-noite de Brasília, e a semana começa na segunda-feira.
3. O desafio do dia usa um mapa sorteado pela data. A pessoa pode tentar quantas vezes quiser.
4. O ranking geral entre jogos começa quando houver dois jogos. O 1º lugar de cada jogo vale 100 pontos, o 2º vale 90, até o 10º, que vale 10.

**Contra trapaça na primeira versão:**

- O servidor registra a hora em que a partida começa e confere se a duração combina com a onda alcançada.
- Cada partida só pode enviar uma pontuação.
- Há limite de envios por aparelho e por conexão.
- Pontuação suspeita fica escondida até ser revisada.

Isso barra a trapaça simples, não a de quem entende de programação. Se houver disputa séria, o próximo passo é gravar os comandos e refazer a partida, como o [RallyBench](https://github.com/matthewthedude/rallybench) já faz.

## Tecnologia

`Jogo` avisa início e fim → `Portal` (telas, apelido, WhatsApp) → `Servidor` (confere a partida, monta o ranking) → `Banco` (jogadores, partidas).

O jogo só fala com o portal, e só o servidor grava pontos.

Jogo · Pasta própria · Avisa início e fim\
Portal · Telas e apelido · Botão do WhatsApp\
Servidor · Confere a partida · Monta o ranking\
Banco de dados · Jogadores · Partidas

Todo jogo novo usa o mesmo aviso de início e fim. Assim, adicionar um jogo não exige mexer no ranking.

- **Portal:** Astro com TypeScript. Gera páginas leves, que o Google consegue ler.
- **Servidor e banco:** Cloudflare Pages, com funções e banco D1. Começa no plano gratuito.
- **Jogos:** Three.js, como já vêm. O Cinderwatch é montado por um script em Python.
- **Código:** um repositório privado no GitHub, com publicação automática a cada alteração aprovada.

```
portal-jogos/
  src/pages/            telas do portal
  src/jogos.json        lista de jogos: nome, texto, imagem, controles
  functions/api/        servidor: partida, pontuação e ranking
  banco/schema.sql      tabelas
  jogos/defesa/         código alterado do Cinderwatch
  public/play/defesa/   jogo pronto para publicar
  LICENCAS.md           autores e licenças originais
```

| Tabela | Guarda |
| --- | --- |
| `jogadores` | Código aleatório, apelido, data de criação |
| `partidas` | Jogador, jogo, tipo (livre ou desafio), mapa, início, fim, pontos, situação (válida, suspeita, removida) |

Não são guardados nome real, e-mail, telefone nem idade nesta versão.

## Etapas

### Etapa 1: jogo em português rodando

- [ ] Criar o repositório e a estrutura de pastas
- [ ] Trazer o Cinderwatch com a licença original
- [ ] Desenhar as letras com acento
- [ ] Traduzir menus, avisos, torres e monstros
- [ ] Trocar nome e tela de abertura
- [ ] Desligar os atalhos de trapaça do endereço
- [ ] Testar em um celular real

**Termina quando** uma partida inteira roda no celular, em português, sem texto cortado.

### Etapa 2: portal e ranking

- [ ] Criar as telas de início, jogo, ranking e créditos
- [ ] Criar o banco e o servidor
- [ ] Ligar o aviso de início e fim da partida
- [ ] Pedir o apelido e filtrar nomes ofensivos
- [ ] Aplicar as regras contra trapaça

**Termina quando** duas pessoas, em aparelhos diferentes, aparecem no mesmo ranking.

### Etapa 3: motivo para voltar e lançamento

- [ ] Criar o desafio do dia
- [ ] Criar o link de desafio pelo WhatsApp
- [ ] Medir visitas, partidas e quem voltou, sem identificar a pessoa
- [ ] Registrar o domínio e publicar
- [ ] Gravar o primeiro vídeo curto de divulgação

**Termina quando** o site está no ar e o desafio muda sozinho à meia-noite.

### Etapa 4: segundo jogo

- [ ] Criar o objetivo do barco: carga, boias, tempo e danos
- [ ] Traduzir, renomear e ligar ao ranking
- [ ] Abrir o ranking geral entre jogos

### Etapa 5: jogos originais

- [ ] Fazer um protótipo do surfe: uma praia, uma onda e três manobras
- [ ] Só continuar se o protótipo for divertido sem capricho visual
- [ ] Completar o surfe com praias, manobras e desafio do dia
- [ ] Repetir o processo com a ladeira

## Riscos

| Risco | Como reduzir |
| --- | --- |
| Jogo travar em celular simples | Testar em aparelho real já na etapa 1, com opção de gráfico mais leve |
| Ninguém voltar depois da primeira visita | Medir o retorno na etapa 3 antes de gastar com o surfe |
| Autor original reclamar | Publicar a licença, dar crédito visível e trocar nome e identidade |
| Menores de idade no site | Sem chat, sem caixa de recompensa e com o mínimo de dados, seguindo o [ECA Digital](https://agenciagov.ebc.com.br/noticias/202608/eca-digital-conheca-as-regras-de-protecao-de-criancas-e-adolescentes-no-ambiente-online) |

## Decisões em aberto

1. **Nome do site.** Jogarena, com o endereço jogarena.com.br, ainda a registrar. Falta conferir a marca no INPI e o @ nas redes. Por enquanto, no ar em https://jogarena.pages.dev.
2. **Ordem dos jogos.** A proposta começa pela defesa de torre. Começar pelo surfe é possível, mas atrasa o lançamento.
3. **Meta para continuar.** Sugestão para a primeira semana: 100 jogadores diferentes, com 20 voltando em outro dia.
4. **Celular de teste.** Qual aparelho será a referência de celular simples.
