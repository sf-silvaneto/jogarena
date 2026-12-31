# Pula-Pula nas Nuvens

## Em resumo

| | |
| --- | --- |
| O que é | Corrida de obstáculos com monstrinhos, em plataformas no meio das nuvens |
| Categoria | Corrida |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | Caminho até 1.000, mais 30 por segundo que sobrou e 150 por rival atrás. Uma corrida leva de 30 a 90 segundos. Teto de 4.000 |
| Peso | Cerca de 0,1 MB |
| Endereço | `/jogar/pula-pula-nas-nuvens/` e página em `/jogos/pula-pula-nas-nuvens/` |
| Tarefa | #359 |
| Situação | No ar desde 2026-12-31. Falta testar em celular de verdade (#7) |

## Origem e licença

- **Original:** Bounce Buds, de stekhub: `stekhub/webrtc-games`, arquivo `wobble-rush/index-astra-6.3.html`, commit `8ba16c9`
- **Licença:** MIT, conferida em 31/12/2026 no `LICENSE` do repositório. Desenhos, sons e música são feitos em código
- **Caminho escolhido:** adaptar inteiro. É bonito, leve e já tem toque e controle

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT | Aviso em `public/licencas.txt` e crédito na página |
| Marcas | Nenhuma | Nome próprio, em português |
| Conteúdo | Monstrinhos e obstáculos, sem violência | Manter |
| Dados | Nome digitado, guardado no aparelho; no online, enviado aos outros | Tirar o nome e o online |
| Peso | 39 KB em um arquivo, sem imagens | Separar em módulos |
| Aparelhos | Teclado, toque e controle, em pé e deitado | Manter |
| Pontuação | Só o tempo e o lugar na chegada | Criar os pontos |
| Código | Compacto, com passo fixo e sem sorteio na corrida | Passar para TypeScript sem mudar as contas |

## O que mudou

**Saiu**

- O modo online, o campo do nome e a escolha do tempo e do número de rivais

**Entrou**

- **Pontos**, para o ranking e o desafio do dia
- **Pista do dia**, com os obstáculos em um compasso próprio
- Ranking, oito conquistas com peças de avatar, missões, tutorial, volume, música à parte e limite diário

A física, as pistas, os rivais, os monstrinhos, o desenho e a música são os do original.

## Cara da Jogarena

- **Nome:** escolhido por nós em 2026-12-31: Pula-Pula nas Nuvens. Os monstrinhos são Jujuba, Pudim, Amora, Paçoca, Anil e Quindim; as pistas, Passarela de Sorvete, Rebuliço da Manga e Vielas de Neon. Falta o dono confirmar e conferir no INPI.
- **Personagem do perfil:** a Jujuba, prêmio de quem faz 3.200 pontos.
- **Fora do padrão:** nada.

## Fases

- [x] 0. Escolha: o número 88 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; falta celular de verdade
- [x] 7. Publicação: no ar

## Dificuldade

O piloto dos testes, que anda pelo meio e pula na beirada, chega em cerca de 40 segundos na primeira pista e faz de 2.400 a 3.300 pontos. Na terceira pista ele nem sempre chega. Medido no computador, e não em pessoas.

## Pendências

- Testar em celular de verdade: andar e pular ao mesmo tempo (#7)
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

`npm run medir pula-pula-nas-nuvens -- --anotar` preenche a tabela. Fora do alvo de [otimizar.md](../guias/otimizar.md)? Diga aqui por quê.

| Medido em 2026-12-31 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 0,6 s | 240 | 1 de 1, 0,0 s parado |
| Celular | 0,3 s | 240 | 1 de 1, 0,0 s parado |
| Celular simples | 0,4 s | 227 | 1 de 1, 0,0 s parado |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | Já vem do original: formas redondas, contorno de luz, brilho, sombra no chão e névoa. A nitidez se ajusta ao aparelho |
| Comandos | Botão apertado um instante antes vale | Já vem do original: o pulo apertado pouco antes de pousar vale, e também logo depois da beirada |
| Resposta | Vibração, som e movimento em cada acerto e batida | Som em cada pulo, pouso, batida e bandeira, poeira no pouso, pirueta e vibração no celular |
| Fluidez | Câmera e movimento sem tranco | A câmera do original acompanha macia, e a corrida anda em passos iguais |

## Como funciona por dentro

Em `jogos/pula-pula-nas-nuvens/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `regras/pistas.ts` | As três pistas e o que se mexe nelas |
| `partida.ts` | A corrida: física, rivais, bandeiras, chegada e pontos |
| `cena/gl.ts` | O desenhista em WebGL 2 |
| `cena/vista.ts` | O céu, a pista, os monstrinhos, a abertura e a câmera |
| `comandos.ts` | Teclado, toque e controle |
| `jogo.ts` | Telas, recados, placar, desafio, ranking e tempo |
| `som.ts` | Os sons e a música, feitos em código |

- **Opções do endereço:** `#direto=1` começa a corrida, `#dia=NNNNN` abre o desafio de um dia, `#meta=NNNN` abre um convite e `&pista=N`, a pista do convite. Nos testes, `#manual` para o relógio.
- **Chaves no aparelho:** `pula-pula-nas-nuvens.recorde`, `.pista`, `.bicho`, `.musica`, `.nitidez`, além das comuns.
- **Fotos:** `construir-pula-pula-nas-nuvens.mjs --dev` e depois `fotos-pula-pula-nas-nuvens.mjs`, `trailers.mjs`, `cenas-conquistas.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-pula-pula-nas-nuvens.mjs`.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-31 | #359 | Jogo criado e no ar |
