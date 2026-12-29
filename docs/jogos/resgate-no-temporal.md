# Resgate no Temporal

## Em resumo

| | |
| --- | --- |
| O que é | Resgate pescadores em um temporal e leve todos ao farol, em 2 minutos e meio |
| Categoria | Aventura |
| Onde funciona | Celular, computador e controle |
| Pontuação | Pescadores entregues no farol |
| Endereço | `/jogar/resgate-no-temporal/` e página em `/jogos/resgate-no-temporal/` |
| Tarefa | #35, #37 e #41 |
| Situação | No ar, na fase 6 |

## Origem e licença

- **Original:** [Storm Passage](https://github.com/heldeneye/storm-passage), de Heldeneye, commit `d19e7d5`
- **Licença:** MIT, conferida no repositório em 2026-12-24. O three.js, que vai junto, também é MIT.
- **Imagens:** as quatro do original (espuma, respingo, metal e céu) ficaram de fora, porque o autor não diz de onde vieram. As nossas são desenhadas em código (`texturas.ts`).
- **Atenção:** o site do autor é mais novo que o repositório, com anúncios e medição de visitas. Só o que está no repositório tem a licença confirmada.
- **Caminho escolhido:** adaptar inteiro e criar as regras do jogo. O mar, o barco e o som já vinham prontos e eram o que havia de mais difícil.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT; origem das quatro imagens não informada | Publicar o aviso e refazer as imagens |
| Marcas | Nenhuma encontrada | Trocar o nome |
| Conteúdo | Sem violência, compra ou conversa. Tem relâmpagos, mar escuro e uma onda de mais de 100 m | Relâmpago fraco por padrão, por causa de quem tem epilepsia fotossensível; opção de menos balanço |
| Dados | O código do repositório não envia nada; guarda uma preferência no aparelho | Manter assim |
| Peso | 1,8 MB em imagens, mais o código. O site do autor, em outra versão, baixou cerca de 3,4 MB | Cabe no celular; dá para reduzir |
| Aparelhos | Teclado, mouse e toque. Não tem controle | Criar o controle; simplificar o toque |
| Desempenho | No computador do dono, com placa dedicada, sobra. Em tamanho de celular, com o processador quatro vezes mais lento, manteve 60 quadros | A placa de vídeo do celular não foi medida: é o maior risco |
| Qualidade | Escolhe a resolução uma vez e não ajusta depois | Baixar sozinho em aparelho fraco |
| Pontuação | Não há objetivo, fim nem pontos | Criar tudo |
| Código | TypeScript organizado, com física separada do desenho e 20 testes | Aproveitar os testes; a mesma semente dá o mesmo mar, o que serve ao desafio do dia |

## O que mudou

**Saiu**

- Onda de mais de 100 m, baleia, águas-vivas e ruínas
- As quatro imagens do original: agora a placa de vídeo desenha as nossas ao abrir, sem baixar nada
- Navegação automática, câmera livre, joystick, textos em inglês e encontros raros

**Entrou**

- **Partida de resgate:** quatro botes no mar, quatro lugares no barco e um farol. Cada pessoa além da primeira na mesma viagem dá 4 segundos, até 30 por partida.
- **Ninguém se fere:** quem espera demais é buscado por outro barco e só não conta. Bater nas pedras só freia.
- **Placas** que apontam os três botes mais próximos e o farol, mesmo fora da tela
- **Toque:** o barco anda sozinho; a pessoa vira e freia. Teclado e controle também funcionam.
- **Conforto:** um clarão lento e fraco por relâmpago, que dá para desligar, e a opção "Mar mais calmo". As duas começam no modo tranquilo em quem pede menos movimento no aparelho.
- **Qualidade automática:** em aparelho lento, a imagem perde pontos, as ondas miúdas são calculadas em menos quadros e a chuva some. Se o limite é o processador, o jogo poupa as contas primeiro e a nitidez não cai de 50%. Ela volta aos poucos quando sobra folga (`jogos/comum/nitidez.ts`)
- Pausa, tutorial, recorde, limite diário e convite pelo WhatsApp

### Por que resgate

As opções eram resgate ou entrega de carga. O dono escolheu resgate: entende-se na hora e dá vontade de contar para alguém.

## Cara da Jogarena

- **Nome:** Resgate no Temporal, escolhido pelo dono em 2026-12-25 para dizer a missão. Até então era Mar Bravo. Uma busca simples não achou jogo com ele; falta conferir no INPI.
- **Barco:** azul, vermelho e amarelo, com o vira-lata caramelo na popa, onde a câmera alcança, e não na proa
- **Lugar:** farol listrado de vermelho e branco, com uma vila de pescadores em volta: casinhas coloridas sobre estacas, coqueiros, cais e barcos ancorados. No horizonte, morros de mata com luzes e um de pedra lisa. É um litoral inventado, sem copiar um lugar real.

## Fases

- [x] 0. Escolha: abre uma categoria nova e tem um visual que chama atenção
- [x] 1. Análise do bruto: resgate, com o nome Resgate no Temporal, que depois mudou
- [x] 2. Base rodando
- [x] 3. Melhorias: rodou liso no celular do dono
- [x] 4. Cara da Jogarena: nome, barco, caramelo, vila e litoral
- [x] 5. Portal: página, desafio do dia, cartas e contagem
- [ ] 6. Testes: prontos os automáticos, o celular e o controle do dono; faltam iPhone e Android simples
- [x] 7. Publicação e depois: no ar

## Medições

No Chrome do computador do dono, em 2026-12-24, com o processador freado de propósito. A placa de vídeo continua sendo a do computador, então isto não substitui um celular de verdade.

| Situação | Tempo por quadro |
| --- | --- |
| Computador | 4 a 8 ms |
| Tamanho de celular, processador 4 vezes mais lento | 21 ms |
| Tamanho de celular, processador 8 vezes mais lento | 46 ms |

O litoral (#49) somou cerca de 0,2 ms por quadro no tamanho de celular com o processador 4 vezes mais lento.

Em 2026-12-26 (#119), a conta das ondas e do rastro ficou mais leve, com o mesmo resultado. No mesmo computador, em tamanho de celular com o processador 6 vezes mais lento:

| | Antes | Depois |
| --- | --- | --- |
| Quadros por segundo | 29 | 35 a 39 |
| Trabalho do processador por quadro | 23 ms | 19 ms |
| Nitidez em que o jogo parou | 27% | 50% |
| Conta das ondas sozinha, sem frear | 2,3 ms | 1,4 ms |

O barco para a 45 m do farol e a 440 m, antes dos morros. Os botes aparecem até 350 m.

## Pendências

- Testar em um Android simples e em um iPhone. Se ficar lento, simplificar o mar (#7)
- Ajustar duração, distância dos botes e velocidade depois que mais gente jogar
- Conferir o nome no INPI
- Ajustar as metas do dia (5 a 8 pescadores) e das cartas (5, 10 e 16), que são estimativas. O piloto automático faz de 13 a 17

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 2,5 s | 183 | 18 de 18, 1,5 s parado |
| Celular | 0,5 s | 240 | 17 de 17, 0,0 s parado |
| Celular simples | 1,7 s | 59 | 18 de 18, 0,1 s parado |

Abre dentro do alvo. No computador, ainda há programas usados sem preparo logo no começo. Segue na fila de otimização de [otimizar.md](../guias/otimizar.md).

## Como funciona por dentro

Em `jogos/resgate-no-temporal/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Partida, telas, câmera, placas e qualidade |
| `resgate.ts` | As regras, sem desenho; a mesma semente dá os mesmos botes |
| `comandos.ts` | Toque, teclado e controle |
| `mundo.ts` | Farol, botes, pescadores, caramelo e luzes |
| `litoral.ts` | Vila, coqueiros, cais, barcos ancorados e morros, tudo gerado em código |
| `texturas.ts` | As quatro imagens, desenhadas ao abrir |
| `nucleo/` | O que veio do Storm Passage: mar, física do barco, chuva, respingos, som e efeitos |

As ondas são calculadas no processador e usadas tanto pelo barco quanto pelo desenho. O tempo de jogo do dia vem de `jogos/comum/tempo.ts`.

Para refazer as fotos do portal: `npm run construir:teste && node ferramentas/imagens/fotos-resgate-no-temporal.mjs`.

O teste é `ferramentas/testar/testar-resgate-no-temporal.mjs`. Na versão de teste, `__mar.robo(segundos)` joga sozinho.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-24 | #35 | Fases 0 e 1: escolha e análise |
| 2026-12-24 | #37 | Primeira versão jogável, na prévia |
| 2026-12-24 | #41 | Página inicial, página do jogo e contagem de partidas |
| 2026-12-24 | #44 | Recado comprido não passa mais por cima do placar com o celular pequeno deitado |
| 2026-12-24 | #47 | Desafio do dia, com os mesmos botes para todos, e três cartas |
| 2026-12-24 | #49 | Litoral brasileiro: vila de pescadores, barcos ancorados e morros no horizonte |
| 2026-12-24 | #51 | Recomeçar ou sair guarda os pescadores entregues; tempo do dia certo em aparelho lento; aviso quando o jogo não baixa |
| 2026-12-25 | #53 | Avisa a 5 minutos e a 1 minuto do limite do dia; o som desligado vale para todos os jogos |
| 2026-12-25 | #55 | Usa metade dos quadros na abertura e no resultado |
| 2026-12-25 | #59 | Avisa quando outro barco busca o bote para onde a pessoa ia; erro no meio guarda os pescadores e mostra o que fazer |
| 2026-12-25 | #65 | Rodou liso no celular do dono (modelo não informado): sai do "em teste" |
| 2026-12-25 | #67 | Girar o celular no meio do resgate pausa |
| 2026-12-25 | #69 | Volume na abertura e na pausa, tecla M; com controle no celular, o barco não anda sozinho; botão do desafio na página |
| 2026-12-25 | #71 | Convite do desafio de hoje diz também a meta que dá a carta |
| 2026-12-25 | #73 | Funcionou no controle do dono: sai do "em teste" |
| 2026-12-25 | #79 | Ranking do desafio do dia, na tela de resultado |
| 2026-12-25 | #85 | Botão para chamar amigos no WhatsApp depois de entrar no ranking |
| 2026-12-25 | #93 | Tutorial curto na primeira partida, com a meta e uma saída que funciona |
| 2026-12-25 | #97 | Menu de pausa igual ao dos outros, com Encerrar sempre à mão; setinha do mouse escondida no resgate |
| 2026-12-25 | #115 | Metal do barco e espuma redesenhados em código: vidros claros, pintura limpa e espuma sem cara de teia. Abre cerca de 0,1 s mais devagar na primeira vez, no computador do dono |
| 2026-12-26 | #117 | Céu redesenhado em código, com nuvens e raios de luz. Na primeira vez, abre cerca de 0,2 s mais devagar no computador do dono |
| 2026-12-26 | #119 | Conta das ondas e do rastro mais leve, com a mesma imagem; em aparelho lento, a nitidez cai menos e volta quando sobra folga |
| 2026-12-26 | #123 | Menu de pausa redesenhado ao lado do mar, com os pescadores, a meta e volume de 0 a 100% |
| 2026-12-26 | #125 | Abertura, tutoriais e resultado no mesmo desenho do menu de pausa |
| 2026-12-26 | #142 | Sete conquistas com níveis: barco cheio e entrega nos últimos 10 segundos passam a contar |
| 2026-12-26 | #156 | Encerrar antes do fim tem mensagem própria, direção e distância do bote mais perto ditas a leitores de tela, menos movimento pelo site. Pasta e endereço com o nome atual |
| 2026-12-26 | #156 | Aviso em desafio de outro dia e regras do resgate na página, com o 193 para o mar de verdade |
| 2026-12-27 | #230 | Imagem mais nítida no celular (775x1677 em tela de 390x844); o começo da partida não conta, e a nitidez fica lembrada pelo aparelho |
| 2026-12-27 | #238 | Oito conquistas com cenas do jogo e só uma de pontos; a lendária dá o personagem: pescador |
| 2026-12-29 | #310 | A placa urgente ganha a palavra Corre! (e Cheio! no farol), além da borda branca; tutoriais e dúvidas explicam |
