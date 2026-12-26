# Análise do site da Jogarena — 24/12/2026

> Guardado como história: boa parte já foi corrigida.

Site analisado: https://jogarena.pages.dev/

## Escopo e limites

Teste somente leitura, sem login, sem enviar dados e sem alterar o site. A janela disponível era retrato (540×1170). Foram testados: página inicial, filtros Celular e Controle, tema claro/escuro, páginas Como jogar do Defenda o Fogo e do Drift na Serra, tutorial e início do Defenda o Fogo, ondas 1–2, pausa, zoom, encerramento, tela final, desafio do dia, tela inicial do Drift na Serra, bloqueio do Drift no Lago em tela estreita, Sobre, Privacidade, Ranking, Licenças e 404.

Não foram testados: janela larga de computador, paisagem, controle/gamepad real, teclado dentro da partida, vitória/fim natural do Defenda o Fogo, compra/evolução de torre, corrida completa no Drift na Serra/Drift no Lago, envio de apelido ao ranking, compartilhamento externo, console do navegador e metadados sociais além do título da aba.

## Estado encontrado

O site já tem 3 jogos — Defenda o Fogo, Drift na Serra e Drift no Lago — catálogo com filtros por plataforma, selos de compatibilidade, desafio do dia, Sobre/contato/denúncias, Privacidade, Licenças, 404 própria e página de Ranking ainda fechada.

A proposta está clara: jogos grátis direto no navegador, sem baixar, sem cadastro e sem anúncios. Os textos em português estão bem escritos e a privacidade é especialmente cuidadosa para menores.

## Erros confirmados

### Alta

1. **Topo vazio nas páginas dos jogos.** Em `/jogos/defenda-o-fogo/` e `/jogos/drift-na-serra/`, em retrato, cerca de metade da primeira tela é fundo escuro vazio antes do nome do jogo. Parece página quebrada e empurra “Jogar agora” para baixo.
2. **Defenda o Fogo em retrato começa cortado e pequeno.** O mapa ocupa só a faixa central, com áreas vazias acima/abaixo, bases pequenas e fogueira cortada na direita. Só depois de reduzir o zoom o mapa inteiro coube. No desafio do dia, o mapa de neve estava escuro e difícil de ler.

### Média

3. **“Encerrar partida” vira derrota e recorde.** Pausa → Encerrar mostrou “O fogo apagou”, “Novo recorde!” e compartilhamento no WhatsApp, sem confirmação. Sair voluntariamente deveria ter texto neutro, confirmação contra toque acidental e recorde só quando fizer sentido.
4. **Tema claro não vale nas páginas dos jogos.** Sobre, Privacidade e Ranking abriram claros; Como jogar do Defenda o Fogo/Drift na Serra abriram escuros.
5. **Carregamento sem indicador.** Ao abrir o desafio pelo Ranking, a tela ficou preta sem texto ou spinner antes do jogo. Em conexão lenta, parece travamento.

### Baixa

6. **Ranking escondido e fechado.** `/ranking/` diz que ainda não abriu, mas não foi visto link na navegação principal nem na inicial. A Privacidade já descreve apelido/ranking em detalhe, o que pode confundir.
7. **Licenças em `.txt` cortam à direita no celular** e não têm título de aba. Os créditos existem, mas a leitura é ruim para responsáveis.
8. **Não há Termos nem busca.** `/termos/` cai na 404. Busca ainda não é urgente com 3 jogos; termos, classificação indicativa e regras de apelido/ranking fazem falta.
9. **Filtro esconde as outras compatibilidades.** Filtrando “Celular”, o Defenda o Fogo mostra só “Celular” e some “Computador · Controle”. O filtro funciona, mas o selo deveria continuar completo, destacando o critério filtrado.

## Problemas prováveis, ainda não confirmados

- Foco de teclado no menu do Defenda o Fogo pode não ter contorno claro em todos os botões.
- Texto extraído traz “70de ouro”, “90de ouro”, sugerindo falta de espaço para leitores de tela.
- Bloqueio do Drift no Lago pode depender só da largura e bloquear janela estreita de computador ou tablet em paisagem indevidamente.
- Controles do Drift na Serra listam ações sem dizer claramente tecla/botão de cada uma na tela inicial em retrato.
- Tutorial do Defenda o Fogo em retrato só ensina toque e não destaca pausa, velocidade, zoom e objetivo; falta confirmar instruções em computador/controle.
- Contraste de textos secundários e do mapa de neve pode ficar abaixo do ideal para crianças e baixa visão; não foi medido numericamente.

## Melhorias sugeridas

- Corrigir o topo das páginas de jogo e deixar “Jogar agora” visível sem rolar, com arte, selos e “sem baixar/sem cadastro” junto ao botão.
- Nos cartões, mostrar tempo médio de partida, dificuldade/idade sugerida, desempenho no celular e última atualização.
- No desafio do dia, mostrar data, jogo, objetivo, se já foi jogado hoje neste aparelho e contagem para o próximo.
- Retenção sem dados pessoais: recorde local por jogo, continuar de onde parou, conquistas locais e convite para voltar amanhã.
- Preferir copiar link/texto e imagem de resultado dentro do site; se mantiver WhatsApp, avisar que sai da Jogarena e revisar idade mínima.
- Criar página única de Ajuda com controles por plataforma, “o jogo não carregou”, som, tela cheia e contato.
- Manter a privacidade clara e reforçar classificação indicativa, regras de apelido, moderação/filtro e canal para responsáveis antes de abrir o ranking.
- Confirmar descrição e imagem de compartilhamento por jogo.

## Celular, computador e controle

- **Celular/toque:** mapa do Defenda o Fogo inteiro por padrão em retrato ou sugestão visual de paisagem sem bloquear; alvos de toque de pelo menos 44–48 px; botões maiores e afastados das bordas; HUD maior; reduzir movimento e aumentar contraste como opções.
- **Computador/teclado-mouse:** foco visível, atalhos documentados, clique preciso nas bases, tela cheia opcional, layout largo sem faixas vazias e nenhum bloqueio indevido por janela estreita.
- **Controle/gamepad:** mostrar “controle conectado”, mapa de botões por jogo, navegação completa de menus/pausa/fim sem mouse/toque e realce visível da base selecionada. Isso ainda precisa de teste com controle real.

## Ordem recomendada

1. Corrigir topo vazio das páginas de jogo e botão visível.
2. Ajustar Defenda o Fogo em retrato: mapa inteiro, alvos maiores e mapa de neve mais claro.
3. Adicionar tela de carregamento com nome do jogo e dica; dar arte/fundo ao menu do Defenda o Fogo.
4. Corrigir encerramento voluntário, confirmação, recorde e compartilhamento externo.
5. Uniformizar tema claro e manter selos completos durante filtros.
6. Instruções por plataforma e espaçamento para leitores de tela.
7. Licenças em HTML legível, Termos/regras e classificação indicativa.
8. Antes de abrir ranking: regras de apelido, moderação, denúncia e texto para responsáveis testados; busca quando o catálogo crescer.
