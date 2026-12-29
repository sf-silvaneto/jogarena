# Pesca em Alto-Mar

## Em resumo

| | |
| --- | --- |
| O que é | Uma pescaria em uma ilha tropical: a pessoa lança a linha, fisga na hora certa e cansa o peixe sem arrebentar |
| Categoria | Aventura |
| Onde funciona | Computador e controle, "em teste". No celular, só o aviso |
| Pontuação | Só na pescaria rápida, que dura 4 minutos. Peixe maior e mais raro vale mais. Espécie nova dá mais 15, e peixe grande, mais 25. Um peixe por dia vale o dobro |
| Peso | Baixa cerca de 16 MB para abrir e até 20 MB no total |
| Endereço | `/jogar/pesca-em-alto-mar/` e página em `/jogos/pesca-em-alto-mar/` |
| Tarefa | #256 |
| Situação | No ar desde 2026-12-28. Falta testar em computador simples e com controle de verdade (#7) |
| Comandos novos | #306: F, H, T e G olham em volta sem o mouse |

## Origem e licença

- **Original:** [Tidewater](https://github.com/dgreenheck/tidewater), de DRG Software Solutions, commit `4811ba4`
- **Licença:** MIT, conferida no repositório em 2026-12-28. Os sons e os objetos são de domínio público (CC0). Os dois vendedores são do Microsoft Rocketbox, também MIT.
- **Avisos:** em `public/licencas.txt`.
- **Caminho escolhido:** adaptar inteiro, mantendo o mar, a ilha e o jeito de pescar.

## Análise do jogo bruto

- **O que era bom:** o mar mais bonito do site, com 18 espécies, barco, recife, dia e noite, e baleia.
- **O que atrapalhava:** não tinha fim nem pontos, estava em inglês, e a noite era escura demais.
- **Peso:** passava de 32 MB. Os arquivos agora vão comprimidos.
- **Aparelhos:** pede WebGPU e placa de vídeo, e não tinha comandos de toque.

## O que mudou

**Saiu**

- O guia, os textos e as placas em inglês

**Entrou**

- **Pescaria rápida de 4 minutos:** o mesmo lugar, a mesma hora, o mesmo mar e o mesmo equipamento para todos
- **Vida de pescador:** a do original, com venda, loja, barco e caderno de espécies, salva no aparelho
- **Controle**, além de mouse e teclado
- **Noite mais clara**, para dar para ver o píer e a linha
- **Conserto no barco:** ele afundava ao mudar de lugar
- Ranking, oito conquistas com peças de avatar, missões, tutorial, volume, pausa e limite diário

## Cara da Jogarena

- **Nome:** escolhido em 2026-12-28, com a liberação do dono para os jogos da lista. Falta conferir no INPI.
- **O que tem de nosso:** a bandeira do Brasil no barco e as placas das bancas em português.
- **Personagem do perfil:** o Polvo Pescador.
- **O que foge do padrão:** não abre no celular, e a vida de pescador não mostra pontos nem recorde, porque não tem fim.

## Fases

- [x] 0. Escolha: o número 29 da lista do dono
- [x] 1. Análise do bruto
- [x] 2. Base rodando
- [x] 3. Melhorias
- [x] 4. Cara da Jogarena
- [x] 5. Portal
- [ ] 6. Testes: prontos os automáticos; faltam computador simples e controle de verdade
- [x] 7. Publicação: no ar

## Medições

- **Primeira abertura:** 12 a 13 segundos no computador de teste (eram 18 a 20 até 2026-12-29), quase tudo o navegador preparando a imagem.
- **Pontos:** em 48 pescarias, um robô fez de 388 a 865. As metas do dia ficaram entre 260 e 380 pontos, e a terceira estrela, em 620. São estimativas: ainda não houve gente jogando.

## Pendências

- Testar em computador com placa de vídeo simples e com controle de verdade (#7)
- Ajustar as metas depois que mais gente jogar
- Conferir o nome no INPI
- O barco, o dinheiro e o caderno ficam no aparelho; para levar a outro, há um arquivo em Meu progresso

## Desempenho medido

| Medido em 2026-12-29 | Abre em | Quadros por segundo | Programas sem preparo |
| --- | --- | --- | --- |
| Computador | 11,8 s | 140 | 0 de 0, 0,0 s parado |

Fora do alvo: sozinha, a placa leva mais de 6 s para preparar os 192 programas desta imagem, e a ilha é calculada ao mesmo tempo. Baixar mais que isso pede mudar a imagem. O jogo usa WebGPU, e a ferramenta não conta os programas dele.

## Como funciona por dentro

Em `jogos/pesca-em-alto-mar/src/`:

| Arquivo | Cuida de |
| --- | --- |
| `jogo.ts` | Fases, telas, os dois modos, desafio, ranking e tempo |
| `partida.ts` | Pontos da pescaria rápida, os quatro lugares do dia e o equipamento igual para todos |
| `comandos.ts` | Controle |
| `robo.ts` e `semcena.ts` | O pescador automático e o jogo sem imagem, para os testes; não entram na versão publicada |
| `jogo.css` | As telas e o painel |
| `mar/` | O jogo do original: mar, céu, ilha, barco, peixes, sons e a briga com o peixe |

- **Programas da placa de vídeo:** `assets/programas.json` é a lista deles, e `mar/engine/gpu/Programas.js` pede todos logo que a placa abre. Quando mudar um texto WGSL, rode `node ferramentas/programas-da-pesca.mjs`: o teste avisa se a lista ficou velha. Lista velha não muda a imagem, só atrasa a abertura.
- **Montagem:** `ferramentas/montar/construir-pesca-em-alto-mar.mjs` comprime os arquivos grandes.
- **Fotos:** `npm run construir:teste` e depois `fotos-pesca-em-alto-mar.mjs`, `artes.mjs`, `trailers.mjs`, `cenas-conquistas.mjs` e `miniaturas.mjs`, em `ferramentas/imagens/`. Precisa de placa de vídeo.
- **Teste:** `ferramentas/testar/testar-pesca-em-alto-mar.mjs`; com números no fim, roda só essas provas. No GitHub, sem placa de vídeo, a prova da imagem de verdade é pulada.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-29 | #290 | Abre em 12 s em vez de 18: os programas da placa de vídeo são pedidos logo no começo, com a imagem idêntica |
| 2026-12-28 | #256 | Fases 0 a 5, testes automáticos e publicação: o jogo completo |
| 2026-12-29 | #310 | Página, tutorial e dúvidas dizem o que cada erro na fisgada faz (o equipamento nunca se perde) e os sinais além da cor. A página ganhou os pontos das 18 espécies, conferidos pelo teste |
| 2026-12-29 | #312 | A vida de pescador vai para outro aparelho em um arquivo, baixado em Meu progresso |
