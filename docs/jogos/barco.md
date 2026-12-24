# Barco na tempestade

Nome provisório. O arquivo muda de nome quando o `<id>` for escolhido, na fase 2.

## Em resumo

| | |
| --- | --- |
| O que é | Pilote um barco pequeno no meio de uma tempestade |
| Categoria | A criar: Aventura |
| Onde funciona | A meta é celular, computador e controle |
| Pontuação | A criar: o original não tem |
| Endereço | Ainda não existe |
| Tarefa | #35 |
| Situação | Fase 1: análise feita, esperando a escolha do dono |

## Origem e licença

- **Original:** [Storm Passage](https://github.com/heldeneye/storm-passage), de Heldeneye, commit `d19e7d5`
- **Licença:** MIT, conferida no repositório em 2026-12-24. O three.js, que vai junto, também é MIT.
- **Imagens:** são quatro (espuma, respingo, metal e céu). A licença cobre o repositório inteiro, mas o autor não diz de onde elas vieram. Por segurança, refaça as quatro ou pergunte a ele antes de publicar.
- **Atenção:** o site do autor é mais novo que o repositório, com anúncios e medição de visitas. Só o que está no repositório tem a licença confirmada.
- **Caminho sugerido:** adaptar inteiro e criar as regras do jogo. O mar, o barco e o som estão prontos e são o que há de mais difícil.

## Análise do jogo bruto

| Olhei | O que encontrei | O que fazer |
| --- | --- | --- |
| Licença | MIT; origem das quatro imagens não informada | Publicar o aviso e refazer as imagens |
| Marcas | Nenhuma encontrada | Trocar o nome |
| Conteúdo | Sem violência, compra ou conversa. Tem relâmpagos, mar escuro e uma onda de mais de 100 m | Relâmpago fraco por padrão, por causa de quem tem epilepsia fotossensível; opção de menos balanço |
| Dados | O código do repositório não envia nada; guarda uma preferência no aparelho | Manter assim |
| Peso | 1,8 MB em imagens, mais o código. O site do autor, em outra versão, baixou cerca de 3,4 MB | Cabe no celular; dá para reduzir |
| Aparelhos | Teclado, mouse e toque. Não tem controle | Criar o controle; simplificar o toque |
| Desempenho | No computador do dono, com placa dedicada, sobra. Em tamanho de celular, com o processador quatro vezes mais lento, manteve 60 quadros | A placa de vídeo do celular não foi medida: é o maior risco |
| Qualidade | Escolhe a resolução uma vez e não ajusta depois | Baixar sozinho em aparelho fraco |
| Pontuação | Não há objetivo, fim nem pontos | Criar tudo |
| Código | TypeScript organizado, com física separada do desenho e 20 testes | Aproveitar os testes; a mesma semente dá o mesmo mar, o que serve ao desafio do dia |

## O que mudou

Nada ainda. O original foi analisado fora do projeto.

**Saiu**

**Entrou**

### Proposta de partida

Duas ideias para dar um motivo ao passeio. A partida dura de 2 a 3 minutos nas duas.

| | Resgate | Entrega |
| --- | --- | --- |
| O que se faz | Achar pescadores pelo sinalizador e levar ao farol | Levar carga de uma boia a outra |
| Tensão | O tempo de cada um está acabando; levar mais gente de uma vez vale mais | O tempo total está acabando; onda forte derruba carga |
| Pontuação | "Resgatei 7 pescadores" | "Fiz 5 entregas" |
| A favor | Entende-se na hora e dá vontade de contar | É a ideia do plano original |

**Sugestão: resgate.** Ninguém se fere: quem não é achado a tempo é buscado por outro barco e só não conta ponto.

## Cara da Jogarena

- **Nome sugerido:** Mar Bravo. É curto, brasileiro e diz o que é. Uma busca simples não achou jogo com ele; falta conferir no INPI.
- **Barco:** traineira de pesca colorida, com nome pintado e o vira-lata caramelo na proa.
- **Lugar:** farol e ilhas do litoral brasileiro no horizonte.

## Fases

- [x] 0. Escolha: abre uma categoria nova e tem um visual que chama atenção
- [ ] 1. Análise do bruto: feita; falta o dono escolher o caminho
- [ ] 2. Base rodando
- [ ] 3. Melhorias
- [ ] 4. Cara da Jogarena
- [ ] 5. Portal
- [ ] 6. Testes
- [ ] 7. Publicação e depois

## Pendências

- Escolher entre resgate e entrega, e o nome
- Medir em um Android simples **antes** da fase 3. Se ficar lento, reduzir o mar ou limitar o aparelho
- Refazer as quatro imagens ou confirmar a origem com o autor
- Classificação indicativa, antes de publicar

## Como funciona por dentro

No original, em `src/`:

| Pasta | Cuida de |
| --- | --- |
| `ocean/` | Ondas, espuma, esteira e a onda gigante |
| `simulation/` | Barco, câmera, comandos e encontros raros |
| `boat/` | Desenho do barco, gerado em código |
| `atmosphere/` | Céu, chuva, respingos, relâmpagos e som, todo sintetizado |
| `depth/` | Baleia, águas-vivas e ruínas no fundo |
| `render/` | Luz e efeitos de tela |

As ondas são calculadas no processador e usadas tanto pelo barco quanto pelo desenho.

## Histórico

| Data | Tarefa | Mudança |
| --- | --- | --- |
| 2026-12-24 | #35 | Fases 0 e 1: escolha e análise |
