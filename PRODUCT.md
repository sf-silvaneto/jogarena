# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Todos os públicos, no Brasil. O dono do projeto não definiu uma faixa principal, então nenhuma tela deve supor idade, experiência com jogos ou um aparelho específico.

- **Situação:** a pessoa abre um link no navegador do celular ou do computador e quer jogar logo, sem cadastro nem instalação.
- **Tarefa:** começar uma partida com um toque, ver até onde chega e desafiar alguém a passar.
- **Menores de idade vão jogar.** Isso vale para qualquer decisão de texto, dados e recursos sociais.

## Product Purpose

Portal de jogos grátis de navegador, em português. A primeira versão existe para descobrir se as pessoas voltam, antes de investir nos jogos mais caros de fazer. A ambição é ter vários jogos e ser um site completo.

## Positioning

Competir com amigos, em português: todo mundo joga o mesmo mapa no desafio do dia, e o convite pelo WhatsApp leva o amigo ao mesmo mapa, com a onda que ele precisa passar.

O ranking completa essa proposta, mas ainda não existe. Não o anuncie como pronto.

## Operating Context

- A pessoa pode chegar pela página inicial ou por um convite do WhatsApp, que abre direto no jogo.
- O desafio do dia muda à meia-noite de Brasília e pode ser tentado quantas vezes a pessoa quiser.
- Recorde, desafio do dia e tema ficam guardados só no aparelho.
- Site no ar: https://jogarena.pages.dev. Enviar para `main` publica na hora.

## Capabilities and Constraints

**Existe hoje**

- Um jogo pronto: Brasa, defesa de torre em 3D, com toque, teclado, mouse e controle. No controle, ainda é preciso clicar em Jogar para começar, por isso o site não anuncia controle. A pontuação é a onda alcançada.
- Página inicial, página do Brasa, Sobre e página de erro.
- Desafio do dia, convite pelo WhatsApp e modo claro e escuro.

**Limites**

- Tudo cabe no plano gratuito da Cloudflare.
- Sem chat, caixa de recompensa, prêmio em dinheiro, compras ou anúncios nesta fase, e com o mínimo de dados pessoais.
- Jogo, código ou arte de terceiros só entra com licença conferida e aviso em `public/licencas.txt`.
- Cada jogo tem o próprio visual; o tema claro ou escuro vale só no portal.

**Termos:** figurinha (cada jogo), álbum (a lista de jogos), Em breve (jogo que ainda não existe), desafio do dia, onda (etapa da partida no Brasa).

**Em aberto**

- Faixa de público prioritária.
- Nome Jogarena: falta conferir a marca no INPI, o domínio jogarena.com.br e o @ nas redes.
- Meta de sucesso: há só uma sugestão no escopo, de 100 jogadores na primeira semana e 20 voltando em outro dia.
- Mascote e logo: existem, mas não foram confirmados como definitivos.
- Ranking, apelido e servidor: planejados, sem data.
- Avaliação do ECA Digital e revisão jurídica da privacidade, antes de abrir o ranking.

## Brand Commitments

**Aprovado, não mudar sem perguntar**

- Nome: Jogarena.
- Ideia do álbum de figurinhas: cada jogo é uma figurinha, e os que virão são espaços vazios. Sem pacote surpresa, sorteio ou raridade.
- Jeito de falar: como amigo, direto, sem gíria forçada, urgência falsa ou culpa por não voltar. Privacidade e regras são sempre sérias e claras.

O mascote caramelo e o logo atuais podem ser revistos. O visual de hoje está descrito em `docs/marca.md`.

## Evidence on Hand

- Imagens do próprio Brasa em `public/img/`: capas e as cinco terras.
- Créditos e licenças em `public/licencas.txt`.
- **Não existem:** depoimentos, número de jogadores, notas, prêmios ou imprensa. Não invente.
- **Ainda não testado:** celular de verdade, Safari e controle físico. Não prometa compatibilidade além do que foi conferido.

## Product Principles

1. **Jogar vem primeiro.** Nada fica entre a pessoa e a partida.
2. **Toda partida pode virar um desafio.** Competir com alguém conhecido é o motivo para voltar.
3. **Serve para qualquer pessoa.** Se exige explicação, experiência ou aparelho bom, precisa ser simplificado.
4. **Seguro para menores por padrão.** O recurso que exige expor alguém não entra.
5. **Só prometer o que existe.** O que falta aparece como "Em breve".

## Accessibility & Inclusion

- Celular primeiro: conferir em 390x844, com alvos de toque de 44 px ou mais.
- Funcionar em aparelhos simples, por teclado e com leitor de tela.
- Contraste conferido nos dois temas pelo teste do site.
