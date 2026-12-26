# Documentação da Jogarena

Comece por aqui. Cada assunto mora em um lugar só; os outros documentos apontam para ele.

## Por onde começar

| Quero | Leia |
| --- | --- |
| Entender o projeto em poucos minutos | [contexto.md](contexto.md) |
| Saber em que pé estamos e o que já foi feito | [progresso.md](progresso.md) |
| Ver o plano e o que falta | [etapas.md](etapas.md) |
| Colocar um jogo novo no site | [novo-jogo.md](novo-jogo.md) |
| Saber como toda tela, som e conquista deve ser, e onde cadastrar o jogo | [padrao-dos-jogos.md](padrao-dos-jogos.md) |
| Saber tudo sobre um jogo que já existe | [jogos/](jogos/README.md) |
| Entender por que algo é como é | [decisoes.md](decisoes.md) |

## Todos os documentos

| Documento | Conteúdo | Atualize quando |
| --- | --- | --- |
| [contexto.md](contexto.md) | Resumo atual: jogos, recursos, peças e dados guardados | Mudar jogo, recurso, serviço ou pasta |
| [progresso.md](progresso.md) | Onde estamos e o que cada entrega trouxe | Terminar qualquer tarefa |
| [etapas.md](etapas.md) | Plano em etapas, com o que está feito e o que falta | Concluir ou planejar um item |
| [decisoes.md](decisoes.md) | O que foi decidido e por quê | Houver uma escolha entre caminhos |
| [escopo.md](escopo.md) | Plano original e o que não entra | Só se o rumo do projeto mudar |
| [novo-jogo.md](novo-jogo.md) | As oito fases de um jogo, do bruto ao ar | Aprendermos algo que valha para o próximo |
| [padrao-dos-jogos.md](padrao-dos-jogos.md) | O padrão de telas, comandos, som, conquistas, imagens e peso; a tabela de cadastro, o que já deu errado e sugestões | Mudar uma tela comum ou um lugar de cadastro |
| [jogos/](jogos/README.md) | Uma ficha por jogo: origem, mudanças, fases e código | Mudar qualquer coisa em um jogo |
| [originais/](originais/README.md) | Cada jogo ao lado do original: o que o dono mudou e se perdemos qualidade | Um original mudar, ou entrar jogo que parte de outro |
| [tecnica.md](tecnica.md) | O que é comum: portal, tutorial, cartas, montagem | Mudar uma peça usada por mais de um jogo |
| [ranking.md](ranking.md) | Servidor, banco e regras do ranking | Mudar o servidor |
| [conta.md](conta.md) | Progresso, código e login com Google, e como ligar | Mudar o que é guardado ou o login |
| [marca.md](marca.md) | Cores, letra, mascote e modo de falar | Mudar a identidade |
| [fluxo-git.md](fluxo-git.md) | Tarefa, branch, commit, PR e versões | Mudar o processo |
| [publicar.md](publicar.md) | Como o site vai ao ar | Mudar a hospedagem |
| [testes-em-aparelhos.md](testes-em-aparelhos.md) | O que conferir em celular, computador e controle | Testar em um aparelho ou criar um recurso |
| [analise-2026-12-24.md](analise-2026-12-24.md) | Decisões do dono sobre jogos e aparelhos, e teste do Blue Velocity e do Fuji Drift. Retrato daquele dia | Não atualizar |
| [analise-site-2026-12-24.md](analise-site-2026-12-24.md) | Erros e sugestões do site em 24/12. Retrato daquele dia; boa parte já foi corrigida | Não atualizar |
| [Jogos-de-IA-para-a-Jogarena.docx](Jogos-de-IA-para-a-Jogarena.docx) | Jogos abertos feitos com IA que poderiam entrar no site | Pesquisar jogos novos |
| [PRODUCT.md](../PRODUCT.md) | Resumo do produto usado pela skill de design: público, proposta, limites e o que já existe | Mudar o rumo do produto |
| [analise-de-mercado.md](analise-de-mercado.md) | Concorrentes, licenças e regras no Brasil | Pesquisar algo novo |

## Regras

- **Documento faz parte da entrega.** O PR que muda o jogo muda também a ficha dele.
- **O repositório é público.** Nada de senha, dado pessoal ou falha de segurança ainda aberta.
- Data no formato `AAAA-MM-DD` e número da tarefa, como `(#32)`, para achar a conversa.
- `npm run testar` confere se todo jogo pronto tem ficha completa e se os links daqui funcionam.
