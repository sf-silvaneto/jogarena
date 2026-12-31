# Trinca do Totó

## Em resumo

| | |
| --- | --- |
| O que é | Juntar três peças iguais para ajudar o Totó, um labrador preto, no dia dele |
| Categoria | Estratégia |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | Partida rápida: 20 jogadas, mais 1.000 por cumprir a tarefa. As fases valem de uma a três patinhas e não entram no ranking. Teto de 60.000 |
| Peso | Cerca de 0,3 MB |
| Endereço | `/jogar/trinca-do-toto/` e página em `/jogos/trinca-do-toto/` |
| Tarefa | #357 |
| Situação | No ar desde 2026-12-30. Falta testar em celular de verdade (#7) |

## Origem e licença

- **Original:** Rufus Crush, de Brandon Hoult: `bhoult/phone-games`, pasta `rufus-crush`, commit `ccd18d8`
- **Licença:** MIT, conferida em 30/12/2026 no `LICENSE` do repositório. Desenhos e sons são do próprio original, feitos em código. A letra é a Lilita One, de Juan Montoreano, na OFL 1.1
- **Caminho escolhido:** adaptar inteiro, passando do Rust para TypeScript. Assim o jogo usa as peças comuns do site

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT | Aviso em `public/licencas.txt` e crédito na página |
| Marcas | O nome lembra o de um jogo conhecido de outra empresa | Nome próprio, sem "Crush" |
| Conteúdo | Cachorro, bichos e objetos de casa. Um álbum conta a história do cachorro de verdade | Manter tudo; o álbum sai, porque é a vida de uma pessoa de fora |
| Dados | Só guarda o progresso no aparelho | Guardar pelas peças da Jogarena |
| Peso | Rust compilado para um arquivo WebAssembly | Passar para TypeScript |
| Aparelhos | Toque e mouse, só em pé | Deitado, teclado e controle |
| Pontuação | Fases com patinhas, sem partida curta para comparar | Criar a partida rápida |
| Código | Regras separadas da tela | Passar uma a uma |

## O que mudou

**Saiu**

- O nome e o do cachorro, e os nomes em inglês das jogadas especiais
- O álbum com a história do cachorro de verdade

**Entrou**

- **Partida rápida** de 20 jogadas, com um tabuleiro igual para todos no desafio do dia
- **Deitado:** o tabuleiro fica de um lado e o Totó do outro
- **Teclado e controle**, com um cursor que anda pelas peças
- **Arraste adiantado:** quem arrasta um instante antes de o tabuleiro parar tem a jogada feita quando ele para
- Ranking, oito conquistas com peças de avatar, missões, tutorial, volume, música à parte e limite diário
- O caminho das fases acompanha a conta de quem entra

As regras, as 1.036 fases, as três dificuldades, os desenhos, os cenários, os efeitos e os sons são os do original.

## Cara da Jogarena

- **Nome:** escolhido por nós em 2026-12-30: Trinca do Totó. As jogadas especiais são a Disparada, o Latidão e o Totó Dourado. Falta o dono confirmar e conferir no INPI.
- **O que tem de nosso:** nomes, textos em português e as telas no padrão do site.
- **Personagem do perfil:** o Totó, prêmio de quem troca dois Totós Dourados um pelo outro.
- **Fora do padrão:** a setinha do mouse fica à vista, porque é com ela que se arrasta.

## Fases

- [x] 0. Escolha: o número 40 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; falta celular de verdade
- [x] 7. Publicação: no ar

## Dificuldade

Pontos da partida rápida em 600 partidas simuladas por linha, mediana.

| Jeito de jogar | Pontos |
| --- | --- |
| Escolhe sempre a melhor jogada e usa a disparada | 12.540 |
| Joga com alguma atenção | 10.025 |
| Sem usar a disparada | 3.590 a 7.805 |

A maior pontuação vista foi de cerca de 30.700. As seis primeiras fases o robô sempre vence. As jogadas são simuladas, e não medidas em pessoas.

## Pendências

- Testar em celular de verdade: o arraste, o atraso do som e a leitura das peças pequenas (#7)
- Ajustar as metas e a dificuldade das fases depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

`npm run medir trinca-do-toto -- --anotar` preenche a tabela. Fora do alvo de [otimizar.md](../guias/otimizar.md)? Diga aqui por quê.

| Medido em 2026-12-30 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 1,0 s | 240 | 0 de 0, 0,0 s parado |
| Celular | 0,3 s | 240 | 0 de 0, 0,0 s parado |
| Celular simples | 0,5 s | 240 | 0 de 0, 0,0 s parado |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | Já vem do original: cenários, brilho, partículas e o Totó que pisca e reage. Os desenhos são feitos em vetor e pintados na nitidez do aparelho |
| Comandos | Botão apertado um instante antes vale | O arraste feito até 0,45 s antes de o tabuleiro parar é guardado e vale |
| Resposta | Vibração, som e movimento em cada acerto e batida | Cada trinca tem som que sobe na cadeia, estouro de partículas e pontos na tela; o celular vibra. Os sons são preparados aos poucos, para o primeiro não travar |
| Fluidez | Câmera e movimento sem tranco | O tabuleiro é pintado em um lote só na placa de vídeo, e a queda das peças usa passo fixo |

## Como funciona por dentro

Em `jogos/trinca-do-toto/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `regras/tabuleiro.ts` | As trincas, as peças especiais, a queda, a lama, os ossos, as caixas e o medidor |
| `regras/fases.ts` e `fases.txt` | As 1.036 fases. O texto sai de `ferramentas/fases-do-toto.mjs`: não edite à mão |
| `regras/do-dia.ts` | De quais fases saem os tabuleiros do desafio do dia |
| `regras/acaso.ts` e `robo.ts` | O sorteio por semente e o robô dos testes |
| `partida.ts` | As jogadas, a tarefa, as patinhas e o olhar pidão |
| `cena/` | O desenho em WebGL, os efeitos, o Totó e os cenários |
| `arte/` | Os desenhos em SVG |
| `comandos.ts` | Dedo, mouse, teclado e controle |
| `fases-feitas.ts` | O mapa das fases |
| `jogo.ts` | Telas, recados, placar, desafio, ranking e tempo |
| `som.ts` e `sintese.ts` | Os sons e a música, feitos em código |

- **Opções do endereço:** `#direto=1` começa a partida, `#dia=NNNNN` abre o desafio de um dia, `#meta=NNNN` abre um convite e `&fase=N`, a fase do convite. Nos testes, `#manual` para o relógio.
- **Chaves no aparelho:** `trinca-do-toto.fases` (um algarismo por fase, de 1 a 3), `.recorde`, `.modo`, `.nivel`, `.musica`, `.nitidez`, além das comuns.
- **Fotos:** `construir-trinca-do-toto.mjs --dev` e depois `fotos-trinca-do-toto.mjs`, `trailers.mjs`, `cenas-conquistas.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-trinca-do-toto.mjs`.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-30 | #357 | Jogo criado e no ar |
