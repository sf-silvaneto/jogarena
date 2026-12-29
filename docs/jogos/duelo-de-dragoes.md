# Duelo de Dragões

## Em resumo

| | |
| --- | --- |
| O que é | Um combate no ar: a pessoa monta em um dragão e luta contra cinco rivais do computador, em volta de um castelo gigante |
| Categoria | Aventura |
| Onde funciona | Celular, computador e controle, todos "em teste" |
| Pontuação | 1.000 por dragão derrubado, 500 por ajuda, bônus por primeiro da batalha, vingança e sequência, mais o dobro do dano causado. Uma batalha dura 3 minutos |
| Peso | 14 MB |
| Endereço | `/jogar/duelo-de-dragoes/` e página em `/jogos/duelo-de-dragoes/` |
| Tarefa | #252 |
| Situação | No ar desde 2026-12-27. Falta testar em iPhone, Android simples e controle de verdade (#7) |
| Comandos novos | #306: botão Olhar no celular; no controle, apertar o analógico direito |

## Origem e licença

- **Original:** [Dragon Aces](https://github.com/abouchedidxcode/public-dragon-aces), de abouchedidxcode, commit `84d834b`
- **Licença do código:** MIT, conferida no repositório em 2026-12-27.
- **Músicas:** de Matthew Pablo, na licença CC BY 3.0. O crédito é obrigatório e aparece na página do jogo.
- **Sons, texturas e céu:** em domínio público (CC0).
- **Avisos:** em `public/licencas.txt`.
- **Caminho escolhido:** adaptar, mantendo tiros, mortes, imagens e jogabilidade do original.

## Análise do jogo bruto

- **O que era bom:** imagem de jogo grande, dragões muito bonitos, rivais espertos e botões prontos para o celular.
- **O que atrapalhava:** a pausa não parava a batalha, a primeira abertura travava a página por 18 segundos e só dava para mirar com o mouse.
- **O que faltava:** português, desafio do dia e um motivo para voltar.

## O que mudou

**Saiu**

- As partidas online e o convite por código
- As telas e os textos em inglês

**Entrou**

- **Desafio do dia:** o dragão e os rivais são iguais para todos.
- **Batalha de 3 minutos,** contra todos ou em times de três.
- **Pausa de verdade:** a batalha inteira para.
- **Teclado sem mouse:** as setas miram, e J e K atiram.
- **Abertura mais leve:** a preparação da imagem acontece em paralelo, com a barra andando.
- **Celular em pé:** avisos e botões não ficam uns sobre os outros, nem em telas de 320 px.
- **Opções:** música, mira invertida e câmera que treme.
- Ranking, oito conquistas com peças de avatar, missões, tutorial, volume, nitidez que se ajusta e limite diário

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-27, com a liberação do dono para os jogos da lista. Falta conferir no INPI.
- **Dragões:** de Fogo, de Gelo, do Trovão e de Veneno. Os rivais têm nomes em português.

## Fases

- [x] 0. Escolha: o número 20 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam celular e controle de verdade
- [x] 7. Publicação: no ar

## Medições

Em 40 batalhas simuladas, só com os dragões do computador:

| Resultado | Pontos |
| --- | --- |
| Um quarto fica abaixo de | 2.700 |
| O do meio | 4.100 |
| Um quarto passa de | 5.700 |
| Os melhores, 1 em 20, passam de | 8.200 |
| Piloto automático dos testes, que quase não erra | 18.000 a 26.000 |

As metas do dia saíram daí: 2.000 a 3.500 pontos. São estimativas: ainda não houve gente jogando.

A primeira abertura leva de 10 a 12 segundos no computador do dono, porque a placa de vídeo prepara os desenhos. O navegador guarda isso, e as próximas são mais rápidas.

## Pendências

- Testar em iPhone, em Android simples e com controle de verdade (#7)
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 11,2 s | 137 | 12 de 69, 3,2 s parado |
| Celular | 9,8 s | 221 | 8 de 62, 2,1 s parado |
| Celular simples | 11,8 s | 34 | 7 de 61, 0,0 s parado |

Fora do alvo para abrir: as nuvens são um programa só, e a placa leva segundos para montá-lo. Ele já é pedido no começo da carga.

## Como funciona por dentro

Em `jogos/duelo-de-dragoes/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, escolhas, desafio, ranking e tempo |
| `partida.ts` | Pontos, desafio do dia e a sala da batalha, que roda no próprio aparelho |
| `comandos.ts` | Botões das telas; os do voo ficam em `batalha/client/js/input.js` |
| `piloto.ts` | O piloto automático dos testes, das fotos e do vídeo |
| `jogo.css` e `batalha.css` | As telas e o painel do voo |
| `batalha/` | O jogo do original: voo, tiros, rivais, castelo, imagem e som |

- **Fotos:** `npm run construir:teste` e depois `fotos-duelo-de-dragoes.mjs`, `artes.mjs`, `trailers.mjs`, `cenas-conquistas.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`.
- **Teste:** `ferramentas/testar/testar-duelo-de-dragoes.mjs`; com números no fim, roda só essas provas.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #281 | Abre mais rápido, sem mudar o jogo: de 12 para 9,4 segundos no computador. As nuvens e o chão ficam prontos durante a carga |
| 2026-12-27 | #257 | Os controles do celular só aparecem com a batalha aberta |
| 2026-12-27 | #252 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
