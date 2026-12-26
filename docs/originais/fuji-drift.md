# Fuji Drift

- **Original:** [diffusionstudio/fuji-drift](https://github.com/diffusionstudio/fuji-drift), da Diffusion Studio, licença MIT
- **Nossos jogos:** [Cerejeira Drift](../jogos/cerejeira.md), que mantém o visual, e [Poeira](../jogos/poeira.md), que usa só a pista e a física
- **Partimos de:** `aca04c3`, de 2026-12-23
- **Última versão conferida:** `1423094`, em 2026-12-25

## O que o dono mudou depois

| Mudança | Serve para nós? | Situação |
| --- | --- | --- |
| `0a45f48`: evita que a tela fique preta quando uma pedra ou outro objeto de faces retas gera uma conta impossível | Sim, nos dois jogos | Trazida em `jogos/normal-plana.ts` (#98) |
| `ae3f32d`: empate no ranking conta uma vez só | Não, o nosso ranking é outro | Dispensada |

## Perdemos qualidade no Cerejeira Drift?

**Na tela, não.** Comparado em 2026-12-25:

| Parte | Resultado |
| --- | --- |
| Mundo, física, direção, luz e resolução | Código igual ao do original |
| Cenário, barcos, montanhas e piloto em 3D | Arquivos do mesmo tamanho |
| Carro | O mesmo, sem emblemas, placa e nomes de marca |
| Imagens | Mesmas medidas em pixels nas amostras, com mais compressão: de 183 para 90 MB |
| Relevo do asfalto, da terra e do concreto | Foi o que mais perdeu na compressão, medido no arquivo; na tela não aparece |

Como foi visto: a mesma corrida, em cinco pontos da pista e em 1920x1080, com as nossas imagens e com as originais. A diferença ficou pouco acima da que o vento nas plantas já causa entre duas capturas nossas, e lado a lado não se nota. Falta olhar em tela 4K, onde a compressão poderia aparecer.

## O que tiramos de propósito

- Ranking automático, cookie e link externo
- Marca do carro
- Voltas de pilotos automáticos e pontos de vista

O replay do original mostra só os pilotos automáticos. O nosso mostra a volta de quem jogou (#101).
