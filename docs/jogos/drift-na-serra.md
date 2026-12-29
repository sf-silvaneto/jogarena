# Drift na Serra

## Em resumo

| | |
| --- | --- |
| O que é | Uma volta de carro na serra, em estrada de terra: quanto mais derrapa, mais pontos |
| Categoria | Corrida |
| Onde funciona | Celular, computador e controle |
| Pontuação | Pontos de derrapagem em uma volta de 2 a 3 minutos |
| Endereço | `/jogar/drift-na-serra/` |
| Tarefa | #15 |
| Situação | No ar, na fase 6 |
| Comandos novos | #306: botão de voltar para a pista no celular |

## Origem e licença

- **Original:** [Fuji Drift](https://github.com/diffusionstudio/fuji-drift), da Diffusion Studio, commit `aca04c3`
- **Licença:** MIT. O aviso está em `public/licencas.txt` e não pode sair. O three.js também é MIT.
- **Caminho escolhido:** aproveitar partes. A direção, a pista, a pontuação e o som do motor são ótimos; o resto era pesado demais para celular e tinha marca.

## Análise do jogo bruto

| Olhei | O que encontrei | O que foi feito |
| --- | --- | --- |
| Licença | MIT no código e nas imagens | Aviso publicado |
| Marcas | Carro da Nissan, com logotipo | Carro próprio, sem marca |
| Conteúdo | Corrida sem trânsito nem pessoas | Mantido |
| Dados | Ranking automático e cookie | Tirados |
| Peso | Cerca de 170 MB e até 1,1 GB de memória | Cenário refeito em código: menos de 1 MB |
| Aparelhos | O original avisa que não funciona em celular | Toque criado, com o carro acelerando sozinho |
| Pontuação | Pontos por derrapagem, em volta fechada | Mantida, com medalhas |
| Código | TypeScript, com a física separada do desenho | Só a parte da física veio |

## O que mudou

**Saiu**
- Cenário, carro, telas, ranking e cookie do original

**Entrou**
- Serra de terra vermelha, ipês, araucárias e vila com igreja
- Ajuda na direção, que pode ser desligada
- Botões de celular, medalhas, recorde e convite pelo WhatsApp
- Desafio do dia com sete largadas, cartas, tutorial e limite de tempo

## Cara da Jogarena

Foi o primeiro com cenário todo nosso: cenário brasileiro, nome que diz o jogo e o lugar (até 2026-12-25 era Drift na Serra) e o vira-lata caramelo de copiloto na janela.

## Fases

- [x] 0. Escolha
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: falta celular de verdade
- [x] 7. Publicação e depois: no ar

## Pendências

- Testar em Android e iPhone de verdade, e confirmar o controle: o dono testou nos outros três jogos, não neste (#7)
- Saber se as metas do desafio (4,5 a 7 mil pontos) estão fáceis ou difíceis

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 1,2 s | 240 | 3 de 21, 0,0 s parado |
| Celular | 0,5 s | 231 | 3 de 21, 0,0 s parado |
| Celular simples | 1,9 s | 154 | 3 de 21, 0,0 s parado |

Dentro do alvo. A sombra no celular e os efeitos do #288 usaram parte da folga: antes eram 227 quadros no celular simples.

## Como funciona por dentro

`ferramentas/montar/construir-drift-na-serra.mjs` monta `jogos/drift-na-serra/` (TypeScript e three.js do npm) com o Vite, em `public/jogar/drift-na-serra/`, fora do Git. Com `--dev`, sai em `jogos/drift-na-serra/teste/`, com os atalhos `__serra` usados nos testes.

| Arquivo em `jogos/drift-na-serra/src/` | Cuida de |
| --- | --- |
| `nucleo/` | Vem do Fuji Drift (MIT): física a 120 passos por segundo, traçado, suspensão, câmbio, pontuação, piloto simulado e som do motor |
| `mundo.ts`, `formas.ts` | Terreno, estrada, pontes, árvores, casas e céu, gerados em código |
| `carro.ts`, `efeitos.ts` | Carro sem marca, caramelo de copiloto, poeira e marcas no chão |
| `comandos.ts`, `ajuda.ts` | Teclado, toque e controle; ajuda que freia antes da curva e não deixa rodar |
| `jogo.ts` | Largada, volta, resultado, pausa, câmera e ajuste de qualidade |
| `som.ts` | Som |

- Do original só vieram as partes de `nucleo/`. O cenário completo está em Drift no Lago.
- A partida é uma volta de 3,56 km. Os pontos valem o recorde (`drift-na-serra.recorde`); quem encerra antes mantém os pontos feitos.
- `#direto=1` pula a abertura. `#meta=N` mostra os pontos a passar; é brincadeira entre amigos; o ranking só vale no desafio do dia.
- No toque, o carro acelera sozinho. A qualidade cai aos poucos se a tela passar de 24 ms por quadro: sombras, depois resolução, depois distância das árvores. A resolução volta aos poucos quando o jogo anda liso (`jogos/comum/nitidez.ts`).
- As fotos do portal saem de `ferramentas/imagens/fotos-drift-na-serra.mjs`.
- Medalhas: bronze com 4 mil pontos, prata com 10 mil e ouro com 18 mil.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #288 | Mais bonito e com mais resposta, só com código: sombra no celular, faixa do asfalto firme, volume nas árvores e casas, vento no capim, poeira visível, fogo no nitro, clarão no freio, riscos de velocidade e vibração. O nitro apertado até 0,3 s antes de recarregar não se perde |
| 2026-12-27 | #232 | O morro passava até 20 cm acima da estrada perto do metro 1.170; agora o terreno desce onde encosta na pista, e um teste confere a volta inteira |
| 2026-12-27 | #230 | Imagem mais nítida no celular (775x1677 em tela de 390x844), com bordas suaves; a nitidez fica lembrada pelo aparelho |
| 2026-12-27 | #220 | A camada larga do terreno cobria a estrada em uma das sete largadas. O relógio só corre depois que a pessoa acelera |
| 2026-12-26 | #156 | Aviso de movimento antes de jogar e menos movimento pelo site. Pasta e endereço com o nome atual |
| 2026-12-26 | #156 | Quem fica parado na largada vê como acelerar, aviso em desafio de outro dia e regras da volta na página |
| 2026-12-24 | #29 | Pausa quando o controle desconecta |
| 2026-12-24 | #27 | Aviso de carregamento e topo da página no celular |
| 2026-12-24 | #21 | Desafio do dia, com sete largadas, e cartas |
| 2026-12-24 | #17 | Resumo e tutorial |
| 2026-12-24 | #15 | Entrada no site |
| 2026-12-24 | #51 | Recomeçar ou sair guarda os pontos; tempo do dia certo em aparelho lento; aviso quando o jogo não baixa |
| 2026-12-25 | #53 | Avisa a 5 minutos e a 1 minuto do limite do dia; o som desligado vale para todos os jogos |
| 2026-12-25 | #55 | Não desenha na pausa e usa metade dos quadros na abertura e no resultado |
| 2026-12-25 | #59 | Erro no meio da volta ou placa de vídeo que para guarda os pontos e mostra o que fazer |
| 2026-12-25 | #61 | Porcentagem da volta, aviso 1 minuto antes do tempo máximo e quanto falta para a próxima medalha |
| 2026-12-25 | #67 | Girar o celular pausa; botões de virar não encostam nos pedais em tela estreita; tutorial explica a sequência e a curva repetida |
| 2026-12-25 | #69 | Volume na abertura e na pausa, tecla M; com controle no celular, o carro não acelera sozinho; botão do desafio na página |
| 2026-12-25 | #71 | Convite do desafio de hoje diz também a meta que dá a carta |
| 2026-12-25 | #79 | Ranking do desafio do dia, na tela de resultado |
| 2026-12-25 | #85 | Botão para chamar amigos no WhatsApp depois de entrar no ranking |
| 2026-12-25 | #93 | Tutorial curto na primeira partida, com a meta e uma saída que funciona |
| 2026-12-25 | #97 | Menu de pausa igual ao dos outros, com Encerrar sempre à mão; setinha do mouse escondida na corrida |
| 2026-12-25 | #98 | Correção de tela preta trazida do original ([lado a lado](../originais/fuji-drift.md)) |
| 2026-12-26 | #119 | A nitidez volta a subir também em tela de 60 Hz |
| 2026-12-26 | #123 | Menu de pausa redesenhado ao lado da corrida, com os pontos, a meta e volume de 0 a 100% |
| 2026-12-26 | #125 | Abertura, tutoriais e resultado no mesmo desenho do menu de pausa |
| 2026-12-26 | #142 | Sete conquistas com níveis: volta completa, x3 e metros derrapando passam a contar |
| 2026-12-27 | #238 | Oito conquistas com cenas do jogo e só uma de pontos; a lendária dá o personagem: Piloto da Serra |
