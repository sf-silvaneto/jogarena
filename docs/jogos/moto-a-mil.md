# Moto a Mil

## Em resumo

| | |
| --- | --- |
| O que é | Uma corrida de moto vista do capacete, contra três rivais, nas estradas de uma ilha |
| Categoria | Corrida |
| Onde funciona | Celular, computador e controle, "em teste" |
| Pontuação | Até 8.000: 2.000 pelo caminho, 1.000 por rival que ficou atrás, 2.000 pelo ritmo e 1.000 por não cair. Um trecho leva de um minuto e meio a três minutos |
| Peso | 24 MB. O celular baixa menos |
| Endereço | `/jogar/moto-a-mil/` e página em `/jogos/moto-a-mil/` |
| Tarefa | #260 |
| Situação | No ar desde 2026-12-28. Falta testar em celular de verdade (#7) |

## Origem e licença

- **Original:** [Blind Crest](https://github.com/zavrenn/blind-crest), de zavrenn, commit `f53b465`
- **Licença:** MIT, conferida no repositório em 2026-12-28. O mapa é do OpenStreetMap (ODbL), o relevo é do Copernicus, e as imagens são do Poly Haven (CC0).
- **Avisos:** em `public/licencas.txt` e na página do jogo. O crédito do mapa não pode sair.
- **Caminho escolhido:** adaptar inteiro, mantendo a estrada, a física e a vista do capacete.

## Análise do jogo bruto

- **O que era bom:** a sensação de velocidade, a moto que deita na curva e 60 km de estrada com vilas, bosque e serra.
- **O que atrapalhava:** a primeira queda acabava a corrida, estava em inglês e usava o nome de uma prova que existe.
- **Peso:** baixava 65 MB.
- **Aparelhos:** já tinha toque e controle.

## O que mudou

**Saiu**

- Os nomes da prova, dos lugares e dos patrocínios
- O fim da corrida na primeira queda

**Entrou**

- **Doze trechos e a volta inteira**, com nomes em português
- **Três forças de rivais:** calmos, firmes e velozes, que são os do original
- **Volta à pista** depois da queda, um pouco antes da curva
- **Avisos de curva e de freada**, que podem ser desligados na pausa
- **Versão leve no celular**, com imagens e sombras menores e menos estrada montada de uma vez, e nitidez que se ajusta ao aparelho
- Desafio do dia, ranking, oito conquistas com peças de avatar, missões, tutorial, volume e limite diário

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-28, com a liberação do dono para os jogos da lista. Falta conferir no INPI.
- **O que tem de nosso:** as placas da ilha em português, com nomes inventados.
- **Personagem do perfil:** o Guará Motoqueiro.

## Fases

- [x] 0. Escolha: o número 100 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; falta celular de verdade
- [x] 7. Publicação: no ar

## Medições

- **Primeira abertura:** cerca de 20 segundos no computador de teste. Quase tudo é o navegador preparando a imagem.
- **Cada quadro:** 11 ms no computador de teste.
- **Memória no celular, medida no computador com tela de celular, durante a corrida:** a página caiu de 1.033 para cerca de 655 MB, e a placa de vídeo, de 2.942 para cerca de 1.020 MB. Bike na Ladeira, medido igual, usa 538 e 962 MB.
- **Dificuldade, com o piloto automático:** quem dirige bem faz de 7.600 a 8.000; quem está começando, de 3.950 a 5.200; quem só acelera, de 2.000 a 2.700.

## Pendências

- Testar em celular de verdade: tempo da primeira carga, fluidez e aquecimento (#7). O dono confirmou em 28/12/2026 que a página não fecha mais
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI
- Na partida livre, a volta inteira leva uns 17 minutos e não tem ponto para salvar

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 16,1 s | 56 | 31 de 110, 3,2 s parado |
| Celular | 7,9 s | 75 | 29 de 108, 0,3 s parado |
| Celular simples | 27,7 s | 11 | 29 de 108, 0,3 s parado |

Fora do alvo nos três casos: o peso está no processador, que monta a estrada e os pilotos. No celular simples, os quadros são o maior problema. Segue na fila de otimização de [otimizar.md](../guias/otimizar.md).

## Como funciona por dentro

Em `jogos/moto-a-mil/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, escolha do trecho e dos rivais, desafio, ranking e tempo |
| `partida.ts` | Trechos, pontos, queda, volta à pista e o plano de cada dia |
| `comandos.ts` | Teclado, toque e controle |
| `painel.ts` | Posição, tempo, curva que vem, mapa e velocidade |
| `jogo.css` | As telas e o painel |
| `estrada/` | O jogo do original: estrada, relevo, vilas, motos, física, rivais, imagem e sons |

- **Memória no celular:** `peso`, em `estrada/arquivos.js`, liga a versão leve. `soltar` e `soltarImagem`, em `estrada/geometry.js`, tiram da memória o que já está na placa. Use só no que ninguém lê depois.
- **Segurança:** `public/_headers` libera WebAssembly só para este jogo, usado para simplificar as peças das motos. Onde o navegador recusa, o jogo abre com as peças inteiras.
- **Fotos:** `npm run construir:teste` e depois `fotos-moto-a-mil.mjs`, `artes.mjs`, `trailers.mjs`, `cenas-conquistas.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`. Precisa de placa de vídeo.
- **Teste:** `ferramentas/testar/testar-moto-a-mil.mjs`; com números no fim, roda só essas provas. Sem placa de vídeo, ele usa `#sem-cena`, que anda sem desenhar e não existe na versão publicada.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #281 | Abre mais rápido, sem mudar o jogo: em celular simples simulado, de 34 para 26 segundos. Peças iguais são feitas uma vez só, e o relevo é calculado à parte |
| 2026-12-28 | #279 | Bem mais nítido no celular: até 1 milhão de pontos na tela, bordas suaves e texturas maiores no que passa perto |
| 2026-12-28 | #270 | Bem menos memória no celular, onde a página fechava sozinha |
| 2026-12-28 | #260 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
