# Monstro Guloso

## Em resumo

| | |
| --- | --- |
| O que é | Um monstro cor-de-rosa que come uma cidade à beira-mar em 45 segundos, cresce e caça um hambúrguer gigante que foge |
| Categoria | Aventura |
| Onde funciona | Celular, computador e controle, "em teste" |
| Pontuação | Até 8.000. Cada mordida vale de 1, nos lanches, a 12, nas torres, multiplicado até 5 vezes pela sequência. Pegar o hambúrguer vale 200, mais 10 por segundo que sobrou. A partida dura 45 segundos, e o relógio só começa no primeiro passo |
| Peso | Cerca de 0,4 MB. Tudo é gerado em código |
| Endereço | `/jogar/monstro-guloso/` e página em `/jogos/monstro-guloso/` |
| Tarefa | #264 |
| Situação | No ar desde 2026-12-28. Falta testar em celular de verdade (#7) |
| Comandos novos | #306: o direcional do controle também anda |

## Origem e licença

- **Original:** [Eat Everything](https://github.com/AnasLakhani/eat-everything), de Anas Lakhani, commit `bb09886`
- **Licença:** MIT, conferida no repositório em 2026-12-28. O three.js também é MIT e já estava nos avisos.
- **Avisos:** em `public/licencas.txt`, no comentário do HTML e na página do jogo.
- **Caminho escolhido:** adaptar a cidade dos lanches e o primeiro herói, mantendo o mapa, o monstro, os modelos, a física, a música e os sons.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT, Copyright (c) 2026 Anas Lakhani | Manter o aviso e o crédito |
| Marcas | Nenhuma marca no jogo; há uma loja de aplicativo e a medição de uso | Tirar as duas |
| Conteúdo | Um monstro de desenho engole comida, carros, lojas e torres, sem sangue nem gente | Manter como é |
| Dados | Perfil de XP, classificações e anúncios da loja | Tirar; no lugar entram recorde local, desafio do dia e ranking do site |
| Peso | O original baixa cerca de 1 MB de código | Igual, sem nada de imagem |
| Aparelhos | Mouse e teclado, e toque que leva o monstro até o ponto | Manter, e somar arrastar, botão de impulso e controle |
| Pontuação | XP por mordida, com sequência até 5 vezes, e bônus ao pegar o hambúrguer | É a nossa pontuação |
| Código | Módulos JavaScript com three.js 0.187.0; a simulação não depende do desenho | Copiar sem as partes de aplicativo, jurídico e anúncios |

## O que mudou

**Saiu**

- A loja de aplicativo, os anúncios e a medição de uso
- As outras três cidades, os outros heróis, os desafios, o perfil de XP e as classificações
- O inglês das telas e das placas

**Entrou**

- **Uma partida de 45 segundos**, com relógio que só começa no primeiro passo e fim de 4 segundos depois de pegar o hambúrguer
- **Placas das lojas em português:** LANCHES, ROSQUINHAS, PIZZAS, BATATAS e REFRI
- **Comandos numa forma só:** WASD ou setas e espaço no teclado, tocar e arrastar e o botão do raio no celular, analógico e A no controle
- **HUD** com pontos, tempo, barra de tamanho, o que vem depois, sequência, recado, seta e marcador até o hambúrguer
- **Música do menu** com liga-desliga na pausa
- Desafio do dia, ranking, oito conquistas com peças de avatar, missões, tutorial, volume e limite diário

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-28, com a liberação do dono para os jogos da lista. Falta conferir no INPI.
- **O que tem de nosso:** as placas em português, o botão do raio e as telas no padrão do site.
- **Personagem do perfil:** o Monstro Rosa, prêmio de pegar o hambúrguer.
- **Fora do padrão:** a resolução que se ajusta sozinha é a do original, e não a nitidez comum; o mundo tem muitos objetos, e o original já mede o tempo de quadro para baixar a resolução e subir de novo.

## Fases

- [x] 0. Escolha: o número 75 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; falta celular de verdade
- [x] 7. Publicação: no ar

## Medições

- **Primeira abertura:** cerca de 1,3 segundo no computador de teste.
- **Tudo em código:** o pacote de teste fica em menos de 1 MB, sem imagem para baixar.
- **Dificuldade, com o piloto automático no navegador:** de 3.400 a 4.300 pontos em 70 dias seguidos, e sempre pega o hambúrguer. Em 400 dias simulados, quem joga com reação mais lenta faz de 250 a 5.000.

## Pendências

- Testar em celular de verdade: tempo da primeira carga, fluidez e aquecimento (#7)
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 1,5 s | 240 | 8 de 21, 0,1 s parado |
| Celular | 0,7 s | 240 | 8 de 21, 0,0 s parado |
| Celular simples | 2,1 s | 139 | 8 de 21, 0,0 s parado |

Dentro do alvo. A sombra no celular e os efeitos do #288 usaram parte da folga: antes eram 195 quadros no celular simples.

## Como funciona por dentro

Em `jogos/monstro-guloso/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, desafio, ranking, tempo, piloto do teste e o fim depois do hambúrguer |
| `comandos.ts` | Teclado, toque e arrasto no chão, botão do impulso e controle |
| `jogo.css` | O HUD e os botões da partida |
| `ilha/` | O jogo do original: cidade, monstro, modelos, física, imagem, música e sons |

- **Opções do endereço:** `#direto=1` começa a partida, `#dia=NNNNN` abre o desafio de um dia, `#meta=NNNN` abre um convite. Com `DEV`, os testes ainda usam `#manual=1`, `#sem-cena=1` e `#meta`.
- **Chaves no aparelho:** `monstro-guloso.recorde`, `monstro-guloso.musica`, `monstro-guloso.desafio` e `monstro-guloso.tutorial`, além das chaves comuns de volume, álbum, limite e tempo.
- **Fotos:** `npm run construir:teste` e depois `fotos-monstro-guloso.mjs`, `artes.mjs`, `trailers.mjs`, `cenas-conquistas.mjs`, `desenhar-personagens.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`. Precisa de placa de vídeo.
- **Teste:** `ferramentas/testar/testar-monstro-guloso.mjs`; com números no fim, roda só essas provas. Sem placa de vídeo, ele usa `#sem-cena`, que anda sem desenhar e não existe na versão publicada.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-30 | #341 | Fundo do palco, do carregamento e das telas em azul-escuro, no lugar do azul-claro: o texto branco tinha contraste de 2,2 para 1 e passou de 9 para 1 |
| 2026-12-29 | #288 | Mais bonito e com mais resposta, só com código: imagem mais nítida, bordas lisas e sombra no celular, migalhas da cor do que é comido, poeira no impulso, festa ao crescer, espuma na praia e vibração. O impulso apertado até 0,25 s antes de voltar não se perde. A nitidez fica lembrada no aparelho |
| 2026-12-28 | #264 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
