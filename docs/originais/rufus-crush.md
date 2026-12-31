# Rufus Crush

- **Original:** [bhoult/phone-games](https://github.com/bhoult/phone-games), pasta `rufus-crush`, de Brandon Hoult (o texto do original diz que foi escrito com o Claude), licença MIT
- **Nosso jogo:** [Trinca do Totó](../jogos/trinca-do-toto.md)
- **Partimos de:** `ccd18d8` (última mudança na pasta)
- **Última versão conferida:** `ccd18d8`, em 2026-12-30

## O que o dono mudou depois

Nada até a última conferência.

## Perdemos qualidade?

**Pouco.** O original é escrito em Rust e vira um arquivo WebAssembly. O nosso é o mesmo jogo passado para TypeScript.

| Parte | Resultado |
| --- | --- |
| Regras, peças especiais e medidor | As mesmas |
| As 1.036 fases e as três dificuldades | As mesmas |
| Desenhos, cenários e efeitos | Os mesmos |
| Sons e músicas | Sintetizados pelas mesmas contas |
| Cachorro e nomes | Mudaram o nome do cachorro e das jogadas especiais |
| História | O álbum com a história do cachorro de verdade ficou de fora |

## O que mudamos

- Os nomes: Trinca do Totó, Totó, Disparada, Latidão e Totó Dourado
- Entrou a partida rápida, com 20 jogadas, para o desafio do dia e o ranking
- O caminho das fases fica guardado na conta de quem entra
- Teclado, controle e o arraste feito um instante antes de o tabuleiro parar

## Antes de trazer uma versão nova

As fases saem de `node ferramentas/fases-do-toto.mjs`, com a fonte da versão anotada acima. Fase nova ou regra nova muda o caminho de quem já joga: analise antes.
