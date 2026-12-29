# Desenhe e Corra

## Em resumo

| | |
| --- | --- |
| O que é | Desenhe uma pista no papel e corra nela contra sete rivais |
| Categoria | Corrida |
| Onde funciona | Celular, computador e controle. Celular e controle estão "em teste" |
| Pontuação | 1.000 por rival que chega atrás, mais até 3.000 pela melhor volta. Máximo de 10.000. Uma corrida leva de 1 minuto e meio a 2 e meio |
| Endereço | `/jogar/desenhe-e-corra/` e página em `/jogos/desenhe-e-corra/` |
| Tarefa | #181 |
| Situação | No ar. Falta testar em iPhone, Android simples e controle de verdade (#7) |

## Origem e licença

- **Original:** [Paper Prix](https://github.com/harshpreet931/paper-prix), de Harshpreet Singh, commit `5c20155`
- **Licença:** MIT, conferida no repositório em 2026-12-26. Vão junto three.js (MIT), postprocessing (Zlib), n8ao (domínio público, CC0) e a letra Sofia Sans Extra Condensed (OFL). Os avisos estão em `public/licencas.txt`.
- **Imagens e sons:** não há arquivos. Carros, cenário, papel e som são gerados em código.
- **Caminho escolhido:** adaptar inteiro. O que torna o jogo especial, virar o desenho em pista, é também o mais difícil de fazer.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT no código e OFL nas letras. O autor pede nome e logo próprios | Nome novo e aviso publicado |
| Marcas | Nenhuma marca de verdade: carros e placas são inventados | Trocar as placas por nomes brasileiros inventados |
| Conteúdo | Corrida sem violência, compra ou conversa | Avisar de velocidade e som |
| Dados | Não envia nada; guarda o desenho e preferências no aparelho | Manter, com chaves nossas |
| Peso | 0,9 MB comprimido, contando as 366 pistas do dia | Cabe no celular |
| Aparelhos | Toque, teclado e controle | Manter |
| Pontuação | Posição e tempo, que não se comparam entre pistas | Criar pontos |
| Código | TypeScript organizado, com a física separada do desenho | Rodar a física sem tela nos testes |

## O que mudou

**Saiu**

- Menu, pausa, resultado, links e textos em inglês do original
- A punição por queimar a largada no ritmo Calmo

**Entrou**

- **Pista do dia:** 366 pistas prontas, uma por dia, iguais para todos: duas voltas, sete rivais, ritmo Calmo. `ferramentas/pistas-do-dia.mjs` sorteia cada uma e corre nela antes de aceitar.
- **Pontos:** posição na chegada e ritmo da melhor volta, medido contra um tempo de referência calculado para cada pista. Volta em que o carro sai da pista vale metade no ritmo.
- **Convite com o desenho:** na partida livre, o link leva a pista e os ajustes, e o amigo corre no mesmo traço.
- **Direção para quem começa:** no ritmo Calmo, o carro freia mais cedo nas curvas e ajuda um pouco a virar. Dá para desligar nos ajustes da folha.
- Desafio do dia, ranking, oito conquistas com peças de avatar, tutorial, pausa, volume e limite diário

## Cara da Jogarena

- **Nome:** escolhido pelo dono em 2026-12-26. Uma busca simples não achou outro jogo com ele; falta conferir no INPI.
- **Pista:** nomes brasileiros, como Circuito do Ipê e Estrada do Sabiá, placas de marcas de papelaria inventadas e "Jogarena" na asa dos carros
- **Foge do padrão:** a tela de desenhar tem visual de papel, e não o dos menus, porque é parte do jogo.

## Fases

- [x] 0. Escolha: o primeiro da pesquisa do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [ ] 7. Publicação e depois

## Medições

Corridas simuladas sem tela, em pistas do dia, com uma "pessoa" que vê a curva e aperta as teclas com atraso. Pontos de quem ficou no meio de cada grupo:

| Demora para reagir | Pontos |
| --- | --- |
| 0,45 s | 672 |
| 0,33 s | 1.159 |
| 0,25 s | 6.246 |
| 0,18 s | 8.269 |
| 0,10 s | 9.700 |

As metas do dia (3.000 a 5.000) saíram daí. São estimativas: ainda não houve gente jogando.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7). É o jogo mais pesado para a placa de vídeo entre os que abrem no celular
- Ajustar metas e a ajuda de direção depois que mais gente jogar
- Conferir o nome no INPI
- Comparar em fotos com o original

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 0,6 s | 238 | 0 de 0, 0,0 s parado |
| Celular | 0,3 s | 240 | 0 de 1, 0,0 s parado |
| Celular simples | 0,9 s | 239 | 0 de 1, 0,0 s parado |

## Como funciona por dentro

Em `jogos/desenhe-e-corra/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, desafio, ranking, tempo e convite |
| `pontos.ts` | A pontuação e a volta de referência |
| `pistas.json` | As 366 pistas do dia. Gerado: `node ferramentas/pistas-do-dia.mjs`, cerca de 100 segundos |
| `sem-tela.ts` | A corrida sem desenho, para sortear pistas e testar |
| `comandos.ts` | Toque e controle nas telas |
| `motor/` | O que veio do Paper Prix: folha, pista, física, rivais, cenário, câmera, som e placar |

A pista do dia é `pistas.json[dia % 366]`. Mudar a lista ou a física muda o desafio de quem já jogou hoje: faça de um dia para o outro. Para as fotos: `npm run construir:teste` e depois `fotos-desenhe-e-corra.mjs`, `artes.mjs` e `trailers.mjs`, em `ferramentas/imagens/`.

O teste é `ferramentas/testar/testar-desenhe-e-corra.mjs`; com números no fim, roda só essas provas. Na versão de teste, `__jogo.robo(segundos)` corre sozinho e `__jogo.foto(...)` muda a câmera.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #286 | A tecla H avisa quando muda o placar. Escondido, ele volta na visita seguinte: a escolha ficava guardada, e quem apertava sem querer ficava sem placar |
| 2026-12-29 | #282 | O volume vale durante a corrida: o som de cada quadro recolocava o volume cheio |
| 2026-12-27 | #232 | Placar novo: vidro escuro no lugar do papel branco, só posição, volta, vizinhos, tempo, pontos, meta e velocidade; mapa sem quadro. Saíram pedais, setores e última volta |
| 2026-12-27 | #230 | Imagem mais nítida no celular (até 780x1688 em tela de 390x844); a nitidez também volta a subir em tela de 60 Hz |
| 2026-12-27 | #222 | O programa que desenha a torcida (`motor/world/people.ts`) chama `body()` em um lugar só: a página parava por até 7 segundos antes da corrida, e agora leva menos de 1. O desenho é o mesmo |
| 2026-12-26 | #181 | Fases 0 a 5 e testes automáticos: o jogo completo. O dono liberou para o site principal |
| 2026-12-27 | #238 | Oito conquistas com cenas do jogo e só uma de pontos; a lendária dá o personagem: lápis corredor |
