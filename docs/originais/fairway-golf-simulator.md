# Fairway Golf Simulator

- **Original:** [doberloh/fairway-golf-simulator](https://github.com/doberloh/fairway-golf-simulator), versão 0.9.30, de Dustin Oberloh, licença MIT
- **Nosso jogo:** [Golfe das Capivaras](../jogos/golfe-das-capivaras.md)
- **Partimos de:** `a9dfafb`
- **Última versão conferida:** `a9dfafb`, em 2026-12-30

## O que o dono mudou depois

Nada até a última conferência.

## Perdemos qualidade?

**Sim, de propósito.** O original é um simulador completo para computador forte. O nosso é uma partida de poucos minutos que abre no celular.

| Parte | Resultado |
| --- | --- |
| Voo, quique e rolagem da bola | Os mesmos |
| Campos | Gerados pelo original e gravados: quatro buracos curtos por paisagem, em sete das paisagens dele |
| Cores, luz, céu e nuvens | A mesma paleta e o mesmo jeito de pintar |
| Árvores e plantas | Os mesmos modelos, com cerca de um terço dos triângulos de perto; ao longe, figuras planas |
| Sombras | Uma vez por buraco, e não a cada quadro |
| Água | Mais simples, sem espelhar as árvores |
| Tacada | Três toques em uma barra, no lugar do gesto e do lançador de bola |

## O que tiramos de propósito

- O nome, os torneios, o jogo online, a loja de campos, o editor e a ligação com lançadores de bola de outras marcas
- Os jogadores na tela, as casas em volta do campo e as estações do ano

## Para regravar os campos

`node ferramentas/campos-de-golfe.mjs <pasta do original>`, com a fonte da versão anotada acima. Uma versão nova pode mudar os campos: meça a dificuldade de novo antes de trocar.
