# Drift no Lago

## Em resumo

| | |
| --- | --- |
| O que é | Uma volta de carro entre o lago e a mata, com visual de foto |
| Categoria | Corrida |
| Onde funciona | Computador e controle. No celular, mostra um aviso e leva a Drift na Serra |
| Pontuação | Pontos de derrapagem em uma volta |
| Endereço | `/jogar/drift-no-lago/` |
| Tarefa | #17 |
| Situação | No ar, na fase 6 |

## Origem e licença

- **Original:** [Fuji Drift](https://github.com/diffusionstudio/fuji-drift), da Diffusion Studio, commit `aca04c3`
- **Licença:** MIT. O aviso está em `public/licencas.txt` e não pode sair. O three.js também é MIT.
- **Caminho escolhido:** manter o original e limitar o aparelho. O dono quis o visual dele, que não cabe em celular.

## Análise do jogo bruto

| Olhei | O que encontrei | O que foi feito |
| --- | --- | --- |
| Licença | MIT no código e nas imagens | Aviso publicado |
| Marcas | Carro da Nissan, com logotipo, placa e nome | Tirados; o formato ainda lembra o modelo |
| Conteúdo | Corrida sem trânsito nem pessoas | Mantido |
| Dados | Ranking automático e cookie | Tirados |
| Peso | Cerca de 170 MB | Imagens comprimidas: cerca de 60 MB na primeira visita |
| Aparelhos | Só computador | Mantido, com aviso no celular |
| Pontuação | Pontos por derrapagem, em volta fechada | Mantida, com medalhas |
| Código | TypeScript organizado | Telas novas; mundo e física do original |

## O que mudou

**Saiu**
- Emblemas, placa, nomes de marca, ranking, cookie, link externo, voltas de pilotos automáticos e pontos de vista

**Entrou**
- Nome próprio, porque "Fuji" confundiria com o original: foi Cerejeira Drift até 2026-12-25
- Telas em português, pausa, medalhas, recorde e convite pelo WhatsApp
- Desafio do dia, cartas, tutorial e limite de tempo

## Cara da Jogarena

Em parte. O nome, os textos e as telas são nossos; o cenário e o carro são os do original, por escolha do dono.

## Fases

- [x] 0. Escolha
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [ ] 4. Cara da Jogarena: em parte, por escolha do dono
- [x] 5. Portal
- [ ] 6. Testes: faltam outros computadores
- [x] 7. Publicação e depois: no ar

## Pendências

- Testar em computador sem placa de vídeo dedicada (#7)
- Decidir se muda lanternas, aerofólio e cor, para o carro se afastar do modelo real
- Saber se as metas do desafio (4 a 6 mil pontos) estão fáceis ou difíceis

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 9,8 s | 173 | 25 de 205, 0,7 s parado |

Fora do alvo no computador: é o jogo com mais programas e modelos. A medida é com os arquivos já no computador. Na primeira visita o ganho é maior, porque a pista é montada durante o download, e não depois dele.

## Como funciona por dentro

É o Fuji Drift (MIT, commit `aca04c3`) com telas novas. `ferramentas/montar/construir-drift-no-lago.mjs` monta `jogos/drift-no-lago/` em `public/jogar/drift-no-lago/`, fora do Git. Com `--dev`, sai em `jogos/drift-no-lago/teste/`, com os atalhos `__lago`.

| Arquivo em `jogos/drift-no-lago/` | Cuida de |
| --- | --- |
| `src/inicio.ts` | Aviso no celular, mapa, download da pista e erros |
| `src/jogo.ts` | Corrida, pausa, resultado, câmera e ajuste de resolução |
| `src/replay.ts` | Grava a volta em comandos, refaz a física para mostrar qualquer instante, e a câmera da pista |
| `src/world.ts` | Monta a pista em partes. Cada parte pronta já pede os programas de imagem dela, e o carro, os barcos e as texturas chegam ao mesmo tempo |
| `src/imagens.worker.ts` | Abre as texturas do chão fora da página, para não travar a montagem |
| `src/controle.ts`, `src/telas.ts` | Controle nas telas e peças usadas por mais de um arquivo do jogo |
| `src/` (o resto) | Mundo, física e efeitos do original |
| `assets/` | Modelos e texturas do original. O cenário está em AVIF, refeito das originais por `ferramentas/imagens/comprimir-imagens-drift-no-lago.py`, e os modelos vão ao ar em gzip |

- **Saíram do original:** emblemas, placa e nomes de marca do carro, ranking automático, cookie, link externo, voltas de pilotos automáticos e pontos de vista.
- O formato do carro ainda lembra um modelo real.
- São cerca de 60 MB na primeira visita. O navegador guarda em `jogarena-lago-v1` e apaga sozinho o que ficou velho.
- Modelos e texturas passam por endereços `blob:`, liberados em `public/_headers` só para `/jogar/drift-no-lago/`.
- `#direto=1` pula o mapa, `#meta=N` mostra os pontos a passar e o recorde fica em `drift-no-lago.recorde`.
- **Testes:** a corrida em 3D só roda em computador com placa de vídeo. No GitHub, o teste confere o aviso, o mapa, os arquivos e a ausência de marcas. Rode `npm run testar` no computador antes de publicar mudança em Drift no Lago.
- As fotos do portal saem de `ferramentas/imagens/fotos-drift-no-lago.mjs`.
- Medalhas: bronze com 4 mil pontos, prata com 10 mil e ouro com 18 mil.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #291 | A pista é montada enquanto o resto baixa, e a barra soma as duas coisas. Imagem idêntica |
| 2026-12-26 | #156 | Aviso antes de baixar sem placa de vídeo, Cancelar e o peso na tela de carga, menos movimento pelo site. Pasta e endereço com o nome atual |
| 2026-12-26 | #156 | Aviso em desafio de outro dia, regras da volta e computadores que podem não abrir na página |
| 2026-12-26 | #134 | Primeira visita baixa cerca de 60 MB, e não 90 |
| 2026-12-24 | #29 | Pausa quando o controle desconecta |
| 2026-12-24 | #21 | Desafio do dia, com sete largadas, e cartas |
| 2026-12-24 | #17 | Entrada no site, com resumo e tutorial |
| 2026-12-24 | #51 | A pista só baixa ao tocar em Jogar; recomeçar ou sair guarda os pontos; aviso quando o jogo não baixa |
| 2026-12-25 | #53 | Avisa a 5 minutos e a 1 minuto do limite do dia; o som desligado vale para todos os jogos |
| 2026-12-25 | #59 | Erro no meio da volta ou placa de vídeo que para guarda os pontos e mostra o que fazer |
| 2026-12-25 | #61 | Porcentagem da volta, aviso 1 minuto antes do tempo máximo e quanto falta para a próxima medalha |
| 2026-12-25 | #67 | Tutorial explica quando a sequência acaba e que curva repetida não pontua |
| 2026-12-25 | #69 | Volume na abertura e na pausa, tecla M e botão do desafio na página |
| 2026-12-25 | #71 | Convite do desafio de hoje diz também a meta que dá a carta |
| 2026-12-25 | #79 | Ranking do desafio do dia, na tela de resultado |
| 2026-12-25 | #85 | Botão para chamar amigos no WhatsApp depois de entrar no ranking |
| 2026-12-25 | #93 | Tutorial curto na primeira partida, com a meta e uma saída que funciona |
| 2026-12-25 | #97 | Menu de pausa igual ao dos outros, que abre até durante a carga; botão de pausa na tela; setinha do mouse escondida na corrida |
| 2026-12-25 | #98 | Correção de tela preta trazida do original ([lado a lado](../originais/fuji-drift.md)) |
| 2026-12-25 | #101 | Replay da própria volta depois do resultado, com câmera atrás, em volta e da pista |
| 2026-12-26 | #123 | Menu de pausa redesenhado ao lado da corrida, com os pontos, a meta e volume de 0 a 100% |
| 2026-12-26 | #125 | Abertura, tutoriais e resultado no mesmo desenho do menu de pausa |
| 2026-12-28 | #276 | three.js 0.188: cores do chão e das plantas e pintura do carro ajustadas para a imagem continuar igual |
| 2026-12-26 | #142 | Sete conquistas com níveis: volta completa, x3 e volta sem bater passam a contar |
| 2026-12-27 | #238 | Oito conquistas com cenas do jogo e só uma de pontos; a lendária dá o personagem: carro do lago |
