# Documentação da Jogarena

Cada assunto mora em um lugar só; os outros documentos apontam para ele. Abriu pela primeira vez? Leia [contexto.md](contexto.md), depois [progresso.md](progresso.md) e [etapas.md](etapas.md).

## Hoje

O que vale agora. Fica nesta pasta.

| Documento | Responde | Atualize quando |
| --- | --- | --- |
| [contexto.md](contexto.md) | O que é o projeto e onde fica cada coisa? | Mudar jogo, recurso, serviço ou pasta |
| [progresso.md](progresso.md) | Em que pé estamos e o que cada entrega trouxe? | Terminar qualquer tarefa |
| [etapas.md](etapas.md) | O que falta e o que já foi feito? | Concluir ou planejar um item |
| [decisoes.md](decisoes.md) | Por que algo é como é? | Houver uma escolha entre caminhos |

## Jogos

| Documento | Responde | Atualize quando |
| --- | --- | --- |
| [jogos/](jogos/README.md) | O que é cada jogo, de onde veio e o que falta nele? Quais são os próximos candidatos? | Mudar qualquer coisa em um jogo |
| [desempenho.md](desempenho.md) | Em quantos segundos cada jogo abre, quantos quadros faz e quanto baixa? | Nunca à mão: sai de `npm run medir <id> -- --anotar` |
| [originais/](originais/README.md) | O dono do original mudou algo? Perdemos qualidade? | Um original mudar, ou entrar jogo que parte de outro |

## Identidade visual

| Documento | Para | Atualize quando |
| --- | --- | --- |
| [marca/](marca/README.md) | Pegar o logo, o ícone e o mascote prontos, e escrever e desenhar com a cara da Jogarena | Mudar a identidade |

## Guias: como fazer

| Documento | Para | Atualize quando |
| --- | --- | --- |
| [novo-jogo.md](guias/novo-jogo.md) | Colocar um jogo no site, em oito fases | Aprendermos algo que valha para o próximo |
| [padrao-dos-jogos.md](guias/padrao-dos-jogos.md) | Saber como cada tela, som e conquista deve ser, e onde cadastrar o jogo | Mudar uma tela comum ou um lugar de cadastro |
| [nitidez-no-celular.md](guias/nitidez-no-celular.md) | Medir e melhorar a imagem e os quadros no celular | Medir um jogo ou mudar a regra de nitidez |
| [otimizar.md](guias/otimizar.md) | Medir a abertura e os quadros, e deixar um jogo mais leve sem mudar nada nele | Descobrir algo que rendeu ou não rendeu |
| [testes-em-aparelhos.md](guias/testes-em-aparelhos.md) | Testar em celular, computador e controle | Testar em um aparelho ou criar um recurso |
| [fluxo-git.md](guias/fluxo-git.md) | Abrir tarefa, branch, commit e PR | Mudar o processo |
| [publicar.md](guias/publicar.md) | Pôr no ar ou voltar uma versão | Mudar a hospedagem |

## Sistema: como funciona por dentro

| Documento | Explica | Atualize quando |
| --- | --- | --- |
| [tecnica.md](sistema/tecnica.md) | Portal, tutorial, cartas e as peças comuns dos jogos | Mudar uma peça usada por mais de um jogo |
| [ranking.md](sistema/ranking.md) | Servidor, banco, regras do ranking e como conferir pontuações | Mudar o servidor |
| [painel.md](sistema/painel.md) | Painel do dono: manutenção, jogos no ar, denúncias, apelidos e presentes | Ligar o painel ou mudar o que ele faz |
| [conta.md](sistema/conta.md) | Progresso, código e login com Google | Mudar o que é guardado ou o login |

## Arquivo: história

Retratos de um dia. **Não atualize nem use como regra:** o que vale está nos documentos acima.

| Documento | O que é |
| --- | --- |
| [escopo.md](arquivo/escopo.md) | O plano original |
| [analise-de-mercado.md](arquivo/analise-de-mercado.md) | Concorrentes, licenças de outros jogos e regras no Brasil |
| [analise-2026-12-24.md](arquivo/analise-2026-12-24.md) | Decisões do dono sobre jogos e aparelhos, e teste do Blue Velocity e do Fuji Drift |
| [analise-site-2026-12-24.md](arquivo/analise-site-2026-12-24.md) | Erros e sugestões do site naquele dia |
| [Jogos-de-IA-para-a-Jogarena.docx](arquivo/Jogos-de-IA-para-a-Jogarena.docx) | Pesquisa de 56 jogos abertos que poderiam entrar no site |

Fora desta pasta: [README](../README.md), como rodar o projeto; [PRODUCT.md](../PRODUCT.md), resumo do produto para quem desenha telas; e [SECURITY.md](../SECURITY.md), como avisar uma falha.

## Regras

- **Documento faz parte da entrega.** O PR que muda o jogo muda também a ficha dele.
- **O repositório é público.** Nada de senha, dado pessoal ou falha de segurança ainda aberta.
- Data no formato `AAAA-MM-DD` e número da tarefa, como `(#32)`, para achar a conversa.
- `npm run testar` confere se todo jogo pronto tem ficha completa, se os links funcionam e se todo documento está neste índice.
