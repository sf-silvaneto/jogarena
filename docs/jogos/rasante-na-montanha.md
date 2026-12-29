# Rasante na Montanha

## Em resumo

| | |
| --- | --- |
| O que é | Um voo com traje de asas, em que passar perto do chão vale mais |
| Categoria | Aventura |
| Onde funciona | Computador. Celular e controle estão "em teste" |
| Pontuação | 0,25 por metro abaixo de 8 metros e 0,5 abaixo de 4, 60 por aro, 80 por giro e até 500 por não encostar. O servidor aceita até 7.000 |
| Peso | 0,5 MB |
| Endereço | `/jogar/rasante-na-montanha/` e página em `/jogos/rasante-na-montanha/` |
| Tarefa | #195 |
| Situação | No ar desde 2026-12-27. Falta testar em iPhone, Android simples e controle de verdade (#7) |

## Origem e licença

- **Original:** [Lowtrace](https://github.com/ammosu/lowtrace), de ammosu, commit `f980850`
- **Licença:** MIT, conferida no repositório em 2026-12-27. Vai junto o three.js (MIT).
- **Imagens, sons e mapa:** tudo é gerado em código, e a montanha é inventada. Não há dado de fora para creditar.
- **Avisos:** em `public/licencas.txt`.
- **Caminho escolhido:** adaptar, mantendo a montanha e a física.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT; não há imagem nem som em arquivo | Aviso publicado |
| Conteúdo | Bater no chão acaba o voo | Voltar ao ar |
| Pontos | Proximidade do chão e pouso | Metros rentes, aros, giros e voo limpo |
| Percurso | Uma montanha com caminhos fixos | Três caminhos, cinco céus e aros do dia |
| Comandos | Muitos para o celular | Um manche e um botão |
| Dados | Não envia nada nem usa endereço de fora | Manter |

## O que mudou

**Saiu**

- A queda, as telas, os textos e o nome do original

**Entrou**

- **Aros:** quarenta por voo, perto do chão, para mostrar por onde ir. Até a #203 eram pipas.
- **Ajuda leve:** o voo é guiado por quem joga; a ajuda só puxa de leve para o caminho e protege perto do chão.
- **"Arraste para voar":** aparece se ninguém mexer nos primeiros segundos, com o texto certo para toque, teclado e controle.
- **Volta ao ar:** quem encosta perde 100 do bônus de 500 e segue voando.
- **Giro:** um botão, com espera curta entre um e outro.
- **Três caminhos:** Encosta Branca, Vale do Riacho e Passo das Agulhas. Na partida livre, a pessoa escolhe.
- **Desafio do dia:** caminho, céu e aros iguais para todos.
- **Painel:** diz se o voo está alto, rasante ou rente, com a altura e a velocidade.
- **Fim:** o paraquedas abre no vale. O voo para em 4 minutos, se a pessoa não chegar antes.
- **Opções:** desligar a música e a câmera que balança, e inverter subir e descer.
- Controle, ranking, oito conquistas com peças de avatar, tutorial, pausa, volume e limite diário

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-27, com a liberação do dono para os jogos recomendados. Duas buscas rápidas não acharam outro jogo com esse nome; falta conferir no INPI.
- **Visual:** a montanha e a roupa são as do original. Os aros e as telas são nossos.

## Fases

- [x] 0. Escolha: o terceiro recomendado entre os 12 do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [x] 7. Publicação: no ar

## Medições

Valor do meio de 24 partidas simuladas por tipo de jogador:

| Quem joga | Pontos |
| --- | --- |
| Não mexe em nada | 1.061 |
| Começando | 2.906 |
| Comum | 3.378 |
| Bom | 3.713 |
| Ótimo | 4.308 |

As metas do dia (2.800 a 3.400) saíram daí. São estimativas: ainda não houve gente jogando. Na memória, o jogo usa uns 50 MB no computador e não cresce ao trocar de caminho. Ele leva de 7 a 9 segundos para abrir, porque a montanha é montada na hora.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7). É um dos jogos mais pesados para a placa de vídeo, e a montanha é montada na hora de abrir
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI
- Comparar em fotos com o original

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 5,2 s | 183 | 9 de 31, 0,2 s parado |
| Celular | 3,0 s | 199 | 9 de 31, 0,1 s parado |
| Celular simples | 11,2 s | 80 | 9 de 31, 0,0 s parado |

No computador, fica entre 4,8 e 5,2 s: no limite do alvo.

## Como funciona por dentro

Em `jogos/rasante-na-montanha/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, avisos, desafio, ranking e tempo |
| `partida.ts` | As regras: caminhos, aros, giros, pontos e fim. Roda sem tela |
| `cena.js` | A imagem: montanha, luz, câmera e os quatro níveis de qualidade |
| `comandos.ts` | Toque, teclado e controle |
| `mundo/` | Montanha, roupa, física e som, vindos do Lowtrace |

- **Desafio:** `planoDoDia`, em `partida.ts`, escolhe o caminho, o céu e os aros. Mudar isso, os pontos ou a física muda o desafio de quem já jogou hoje: faça de um dia para o outro.
- **Imagens:** `npm run construir:teste` e depois `fotos-rasante-na-montanha.mjs`, `artes.mjs`, `trailers.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-rasante-na-montanha.mjs`; com números no fim, roda só essas provas. Na versão de teste, `__jogo.robo(segundos)` voa sozinho.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #281 | Abre mais rápido, sem mudar o jogo: de 6,7 para 3,9 segundos no computador, com os programas de imagem preparados de uma vez |
| 2026-12-28 | #276 | three.js 0.188: a luz dos flocos e folhas no ar e das plantas ganhou uma cópia que funciona no vértice (`luz-no-vertice.js`) |
| 2026-12-27 | #228 | Imagem mais nítida no celular (775x1677 em tela de 390x844) e bordas suaves; a nitidez cai, volta e fica lembrada pelo aparelho |
| 2026-12-27 | #203 | Ajuda de direção mais fraca, aviso "Arraste para voar", aros no lugar das pipas e metas refeitas |
| 2026-12-27 | #195 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
| 2026-12-27 | #238 | Oito conquistas com cenas do jogo e só uma de pontos; a lendária dá o personagem: planadora |
| 2026-12-29 | #310 | Giro pronto! e botão Giro aceso no fim dos 8 s; o aro pego encostando no chão conta 60 e não desconta o voo limpo; faixas, embalo e chegada explicados na página |
