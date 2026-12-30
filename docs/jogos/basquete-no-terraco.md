# Basquete no Terraço

## Em resumo

| | |
| --- | --- |
| O que é | Arremessos de basquete, no alto de um prédio, em um minuto |
| Categoria | Esporte |
| Onde funciona | Celular, computador e controle, em teste |
| Pontuação | Cesta no aro vale 2, limpa vale 3 e de tabela vale 4. Mais 1 da terceira seguida em diante e mais 1 nos últimos 20 segundos. Teto de 140 |
| Peso | Cerca de 0,2 MB |
| Endereço | `/jogar/basquete-no-terraco/` e página em `/jogos/basquete-no-terraco/` |
| Tarefa | #351 |
| Situação | No ar desde 2026-12-30. Falta testar em celular de verdade (#7) |

## Origem e licença

- **Original:** Sunset Hoops, da coleção GPTGames, de Tobias Müller: `TobiasMue91/tobiasmue91.github.io`, arquivo `games/sunset_hoops.html`, commit `71c004d`
- **Licença:** MIT, conferida em 30/12/2026 no `LICENSE.txt` do repositório. Os seis sons são gravações do Freesound, todas em CC0, conferidas na página de cada autor: 450725 (kyles), 60013 (qubodup), 406490 (Anthousai), 324247 (PerMagnusLindborg), 716930 (vhschool2019) e 319785 (zmobie)
- **Caminho escolhido:** adaptar inteiro. É bonito, leve e já funciona no toque

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT, e sons em CC0 | Aviso em `public/licencas.txt` e crédito na página |
| Marcas | Nenhuma: sem time, liga nem logotipo | Nome próprio, em português |
| Conteúdo | Só a quadra e a bola | Nada |
| Dados | Só guarda no aparelho; links para o site do autor | Tirar os links; guardar pelas peças da Jogarena |
| Peso | 117 KB em um arquivo, com os sons dentro | Separar os sons, que baixam depois da abertura |
| Aparelhos | Mouse e toque, em pé e deitado. Sem teclado nem controle | Fazer os dois |
| Pontuação | Já tem: um minuto, com pontos por cesta | Manter |
| Código | Regras separadas da tela, com passo fixo | Aproveitar como estão, em `src/quadra/` |

## O que mudou

**Saiu**

- O nome, os links e as três estrelas do original, que viraram conquistas

**Entrou**

- **Teclado e controle:** segurar e soltar para pular, ou setas e analógico para puxar o elástico
- **Recados** em português: que cesta foi, quanto valeu e para onde foi o erro
- **Câmera parada**, para quem prefere menos movimento
- **Caixas-d'água azuis** nos prédios do fundo
- Desafio do dia, ranking, oito conquistas com peças de avatar, missões, tutorial, volume e limite diário

Física, lugares, vento, pontos, desenho e sons são os do original.

## Cara da Jogarena

- **Nome:** escolhido por nós em 2026-12-30. Falta o dono confirmar e conferir no INPI.
- **O que tem de nosso:** nome, textos, caixas-d'água e as telas no padrão do site.
- **Personagem do perfil:** a Caixa-d'Água, prêmio de quem acerta 9 seguidas.
- **Fora do padrão:** a setinha do mouse fica à vista, porque é com ela que se arremessa.

## Fases

- [x] 0. Escolha: o número 182 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; falta celular de verdade
- [x] 7. Publicação: no ar

## Dificuldade

Pontos em 200 partidas simuladas por linha, na metade delas e nas 10% melhores. A mão firme erra pouco; a de quem começa erra bastante.

| Jeito | Quem começa | Mão média | Mão firme | Sem errar, só limpa |
| --- | --- | --- | --- | --- |
| Deslizar | 8 e 15 | 12 e 20 | 32 e 45 | 93 |
| Estilingue | 7 e 14 | 14 e 21 | 32 e 45 | 89 |
| Pulo | 26 e 36 | 37 e 47 | 59 e 71 | 84 |

O tamanho do erro é uma estimativa nossa, e não medida em pessoas. Cabem de 15 a 25 arremessos em um minuto.

## Pendências

- Testar em celular de verdade: a força do gesto de deslizar e o atraso do som (#7)
- Ver no ranking se o Pulo ganha sempre. Se ganhar, repensar os pontos
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

`npm run medir basquete-no-terraco -- --anotar` preenche a tabela. Fora do alvo de [otimizar.md](../guias/otimizar.md)? Diga aqui por quê.

| Medido em 2026-12-30 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 0,7 s | 240 | 0 de 0, 0,0 s parado |
| Celular | 0,3 s | 240 | 0 de 0, 0,0 s parado |
| Celular simples | 0,6 s | 240 | 0 de 0, 0,0 s parado |

## Melhorias sem peso

O que cada linha pede está em [Melhorar sem pesar](../guias/otimizar.md#melhorar-sem-pesar). Escreva o que foi feito ou por que não cabe; vazia, o teste não passa.

| Melhoria | Exemplos | Feito, ou por que não |
| --- | --- | --- |
| Imagem | Sombra, luz, formas redondas, brilho | Já vem do original: céu, sombra da bola e couro feitos na placa de vídeo. A nitidez chega a 2,5 pontos no celular |
| Comandos | Botão apertado um instante antes vale | Quem pega a bola enquanto ela ainda volta já começa o arremesso quando ela chega, no dedo, no mouse, no teclado e no controle |
| Resposta | Vibração, som e movimento em cada acerto e batida | A rede estica, o som sai do lado e na força de cada batida, e o celular vibra no arremesso, no aro, na cesta e na buzina |
| Fluidez | Câmera e movimento sem tranco | A câmera do original já é macia. Com a bola parada na mão, nada é pintado de novo |

## Como funciona por dentro

Em `jogos/basquete-no-terraco/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `quadra/regras.js` | A física, os lugares, o vento e os pontos do original. A mesma semente dá os mesmos arremessos: não mude a conta |
| `quadra/cena.js` | O desenho, em WebGL próprio |
| `partida.ts` | O minuto, a vez de cada arremesso, os pontos e os feitos |
| `mao.ts` | Os três jeitos de arremessar e os traços por cima da quadra |
| `camera.ts` | De onde se vê, a cada instante |
| `comandos.ts` | Mouse, dedo, teclado e controle |
| `jogo.ts` | Telas, recados, placar, desafio, ranking e tempo |
| `som.ts` | Os seis sons gravados, de `assets/`, e a buzina |

- **Opções do endereço:** `#direto=1` começa a partida, `#dia=NNNNN` abre o desafio de um dia, `#meta=NNNN` abre um convite. Nos testes, `#manual` para o relógio.
- **Chaves no aparelho:** `basquete-no-terraco.recorde`, `.estilo`, `.camera`, `.nitidez`, `.missoes`, `.desafio` e `.tutorial`, além das comuns.
- **Fotos:** `construir-basquete-no-terraco.mjs --dev` e depois `fotos-basquete-no-terraco.mjs`, `trailers.mjs`, `cenas-conquistas.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-basquete-no-terraco.mjs`.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-30 | #351 | Jogo criado e no ar |
