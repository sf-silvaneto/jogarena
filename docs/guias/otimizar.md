# Otimizar e melhorar sem pesar

Todo jogo passa por aqui na fase 3 de [novo-jogo.md](novo-jogo.md), antes de entrar no site, e de novo quando ficar pesado. O jogo tem de continuar igual: mesma imagem, mesmas regras, mesma sensação. Se um ganho custa qualidade, não entra sem o dono aprovar.

## Medir

```
node ferramentas/montar/construir-<id>.mjs --dev
npm run medir <id>
npm run medir <id> -- --anotar
```

A primeira medida mostra na tela; com `--anotar`, os números vão para "Desempenho medido", na ficha do jogo, e para [desempenho.md](../desempenho.md), que mostra todos os jogos lado a lado. Leva menos de um minuto. Feche o que estiver pesado no computador: com ele ocupado, a medida não vale.

| Caso | Abre em até | Quadros por segundo |
| --- | --- | --- |
| Computador | 5 s | 55 |
| Celular | 5 s | 55 |
| Celular simples (processador 4 vezes mais lento) | 15 s | 30 |

Em todos, até 10 **programas sem preparo**, ou até 250 ms de tela parada por causa deles. Programa de imagem é a receita que a placa de vídeo segue para pintar cada material. Quando o jogo pede um e já quer usar, a tela para até a placa terminar.

A medida é feita no computador, com a placa de vídeo dele. Ela serve para comparar antes e depois, e não substitui um [celular de verdade](testes-em-aparelhos.md).

`npm run novo-jogo falta <id>` lembra quem ainda não mediu, e `npm run testar` não passa com um jogo pronto sem medida na ficha. Fora do alvo não reprova: pede o motivo escrito na ficha.

## O que fazer, nesta ordem

Faça uma coisa por vez e meça depois de cada uma. O que não deu ganho sai.

1. **Preparar os programas de uma vez.** No fim de `comecar()`, em jogo com three.js, use `adiantar`, de `jogos/comum/adiantar.ts`:

   ```ts
   avancar(1 / 60); await adiantar(cena.renderer, desenhar); desenhar();
   ```

   `desenhar` não pode andar a partida: ela é chamada duas vezes. Foi o maior ganho com o menor trabalho.
2. **Aproveitar a espera dos arquivos.** Programa demorado, como o de nuvens, é pedido logo que der, enquanto modelos e texturas ainda baixam. O pedido adiantado tem de ser idêntico ao do jogo (mesmas luzes, neblina e texturas), ou a placa faz tudo de novo. Exemplo: `adiantarNuvens`, em Duelo de Dragões.
3. **Texturas feitas em código ficam prontas na carga**, e não no primeiro quadro em que aparecem.
4. **Não repetir conta.** Peça igual é feita uma vez e reaproveitada; conta pesada de terreno vai para um worker. Exemplos em `jogos/moto-a-mil/src/`.
5. **Soltar a memória** da cópia que já foi para a placa, se ninguém mais a lê. Importa no celular, que fecha a página quando ela passa do limite.
6. **Partida lenta:** veja se pesa o processador ou a placa. Quadro que não melhora com a imagem menor é processador: menos objetos separados, menos conta por quadro. Quadro que melhora é placa: veja [nitidez-no-celular.md](nitidez-no-celular.md).

## Conferir que nada mudou

- [ ] Fotos do mesmo momento, antes e depois, lado a lado: iguais, fora o que se mexe sozinho, como chuva e folhas
- [ ] O teste do jogo passa no computador e no celular
- [ ] As medidas novas estão na ficha, e o antes e depois no histórico dela

## Melhorar sem pesar

Depois de otimizar, use parte da folga para deixar o jogo mais bonito e gostoso de jogar. Todo jogo novo passa por aqui, e a resposta de cada linha vai para "Melhorias sem peso", na ficha: o teste cobra.

| Melhoria | O que procurar | Exemplo pronto |
| --- | --- | --- |
| Imagem | Sombra, luz e cor melhores; formas redondas onde se vê a quina; tudo feito em código | Drift na Serra e Monstro Guloso (#288); bambu do Samurai Saltador (#294) |
| Comandos | Botão apertado um instante antes da hora ainda vale; direção que responde logo | Monstro Guloso (#288) |
| Resposta | Vibração (`jogos/comum/vibrar.ts`), som e movimento em cada acerto, batida e chegada | Voo na Costa e Axolote na Tinta (#294) |
| Fluidez | Câmera e movimento sem tranco; o efeito sai sozinho em aparelho que não aguenta | Drift na Serra (#288) |

A melhoria só entra se:

- [ ] o download cresce no máximo alguns KB, sem arquivo novo de imagem, som ou modelo
- [ ] `npm run medir <id>` mostra a mesma abertura e os quadros continuam acima do alvo, com folga
- [ ] regras, pontuação e jeito de jogar continuam iguais; em jogo adaptado, a cara do original também

Jogo já fora do alvo só recebe o que não custa nada por quadro, como vibração e resposta do botão.

## O que já rendeu

Segundos até dar para jogar, no computador, em 2026-12-29 (#281). Foram medidos antes desta ferramenta, com outro roteiro: compare uma coluna com a outra, e não com as fichas.

| Jogo | Antes | Depois | O que foi feito |
| --- | --- | --- | --- |
| Duelo de Dragões | 12 | 9,4 | 1, 2 e 3 |
| Rasante na Montanha | 6,7 | 3,9 | 1 |
| Saltos no Cânion | 4,2 | 3,8 | 1 |
| Manobras na Neve | 3,6 | 2,7 | 1 |
| Rali na Chuva | 3,2 | 2,9 | 1 |
| Kart dos Bichos | 2,7 | 2,3 | 1 |
| Samurai Saltador | 1,9 | 1,6 | 1 |
| Moto a Mil, com processador 4 vezes mais lento | 34,1 | 26,4 | 4 e 5 |
| Pesca em Alto-Mar (#290) | 18,3 | 11,7 | 2: a lista dos programas fica gravada e é pedida logo no começo |
| Drift no Lago (#291) | 10,6 | 9,5 | A pista é montada durante o download, e cada parte pronta já pede os programas dela |
| Moto a Mil (#291) | 16,1 | 13,1 | 1, no asfalto sem rivais e na bolha do rival |
| Moto a Mil, celular simples (#291) | 27,7 | 20,7 | Os mesmos, e de 11 para 18 quadros por segundo: árvores e sombras das motos em um desenho só, e reflexos que se revezam |

Não rendeu: adiantar também a junção final das nuvens do Duelo; dividir o terreno da Pesca entre vários núcleos (0,6 s em 12, e muito código a mais).
