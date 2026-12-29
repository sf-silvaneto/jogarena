# Vida na Ilha

## Em resumo

| | |
| --- | --- |
| O que é | Uma ilha para cuidar: a pessoa pesca, caça insetos, planta, decora a casa e faz amizade com os vizinhos |
| Categoria | Aventura |
| Onde funciona | Celular, computador e controle, todos "em teste" |
| Pontuação | Só na gincana, que dura 3 minutos. Peixe vale de 60 a 100, inseto de 20 a 50, fóssil 30, concha 10 e fruta 5. Espécie nova dá mais 15, e tamanho gigante, mais 25 |
| Peso | 0,3 MB |
| Endereço | `/jogar/vida-na-ilha/` e página em `/jogos/vida-na-ilha/` |
| Tarefa | #254 |
| Situação | No ar desde 2026-12-27. Falta testar em iPhone, Android simples e controle de verdade (#7) |

## Origem e licença

- **Original:** [Puddlewick Isle](https://github.com/qamotech/pi), de qamotech (Nathan Clark), commit `6dcde87`
- **Licença:** MIT, conferida no repositório em 2026-12-27. Desenhos, músicas e sons são feitos em código, pelo mesmo autor.
- **Avisos:** em `public/licencas.txt`.
- **Caminho escolhido:** adaptar inteiro, mantendo a ilha, os vizinhos e a rotina do original.

## Análise do jogo bruto

- **O que era bom:** muito conteúdo em um arquivo leve, com 47 peixes, 42 insetos, 22 fósseis, estações, festas e passeios.
- **O que atrapalhava:** não tinha fim nem pontos, e estava todo em inglês.
- **Conteúdo:** havia um fliperama com máquinas de aposta, que saiu.
- **Marcas:** o autor diz que é uma homenagem a jogos de vida em ilha, sem ligação com a Nintendo. Nomes, personagens e desenhos são próprios. Os vizinhos ganharam nomes em português.

## O que mudou

**Saiu**

- O fliperama e as máquinas de aposta
- As telas e os textos em inglês

**Entrou**

- **Gincana de 3 minutos:** a mesma ilha para todos. Em três de cada quatro dias, uma coisa vale o dobro.
- **A ilha da pessoa:** continua como no original e fica guardada no aparelho, com uma cópia de segurança.
- **Tudo em português:** conversas, cartas, menus, festas e o guia.
- **Celular em pé:** painel, avisos e botões não ficam uns sobre os outros, nem em telas de 320 px.
- **Conserto na loja:** dois móveis apareciam sem preço e estragavam as moedas de quem comprasse.
- **Opção:** desligar a música na pausa; o mar, a chuva e os efeitos continuam.
- Ranking, oito conquistas com peças de avatar, missões, tutorial, volume, pausa, nitidez que se ajusta e limite diário

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-27, com a liberação do dono para os jogos da lista. Falta conferir no INPI.
- **Personagem do perfil:** o Capitão Gaivota, dono do barco do píer.
- **O que foge do padrão:** a ilha da pessoa não mostra pontos nem recorde, porque não tem fim.

## Fases

- [x] 0. Escolha: o número 21 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [x] 7. Publicação: no ar

## Medições

Um robô jogou a gincana de 12 dias, de três jeitos:

| Quem joga | Pontos |
| --- | --- |
| Iniciante | 550 a 1.390 |
| Mediano | 505 a 1.870 |
| Bom | 880 a 1.975 |

As metas do dia saíram daí: 400 a 700 pontos, e 1.200 para a terceira estrela. São estimativas: ainda não houve gente jogando.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7)
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 0,7 s | 240 | 0 de 0, 0,0 s parado |
| Celular | 0,4 s | 240 | 0 de 0, 0,0 s parado |
| Celular simples | 1,4 s | 139 | 0 de 0, 0,0 s parado |

## Como funciona por dentro

Em `jogos/vida-na-ilha/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, os dois modos, desafio, ranking e tempo |
| `partida.ts` | Pontos da gincana, o que vale o dobro e a data de cada dia |
| `comandos.ts` | Teclado, toque e controle |
| `robo.ts` | O jogador automático dos testes e do vídeo; não entra na versão publicada |
| `jogo.css` | As telas e o painel |
| `ilha/ilha.js` e `ilha/ilha.css` | O jogo do original: a ilha, os vizinhos, os menus, os desenhos e o som |

- **Fotos:** `npm run construir:teste` e depois `fotos-vida-na-ilha.mjs`, `artes.mjs`, `trailers.mjs`, `cenas-conquistas.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-vida-na-ilha.mjs`; com números no fim, roda só essas provas.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-27 | #254 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
| 2026-12-29 | #312 | A ilha vai para outro aparelho em um arquivo, baixado em Meu progresso, e a página diz como ganhar moedas e os preços |
