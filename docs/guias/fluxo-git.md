# Fluxo no Git e no GitHub

Adaptado do Prontuhub. **Uma tarefa = um número = uma branch = um PR.** O número com jogo da velha (`#12`) liga tudo no GitHub: clicar nele abre a tarefa com a branch, os commits e o merge.

## De onde vem o número

Toda mudança começa por uma tarefa (issue). O GitHub dá o número, e tarefas e PRs dividem a mesma contagem.

| Onde | Como fica |
| --- | --- |
| Tarefa | `#12 Medir visitas e partidas` |
| Branch | `funcionalidade/12-medir-visitas` |
| Commit | `Conta partidas por dia (#12)` |
| PR | `Closes #12` na descrição: a tarefa fecha sozinha no merge |
| Merge | `Merge pull request #15 from .../funcionalidade/12-medir-visitas` |

Use `Refs #12` no lugar de `Closes #12` quando o PR só faz parte da tarefa. O GitHub só entende essas palavras em inglês.

## Nome da branch

`<área>/<número>-<assunto-curto>`, sem acento e com hífens.

| Área | Quando usar |
| --- | --- |
| `funcionalidade/` | coisa nova para quem joga |
| `correcao/` | defeito |
| `limpeza/` | remover ou reorganizar sem mudar o que o site faz |
| `dependencias/` | atualizar pacotes à mão |
| `docs/` | só documentação |
| `processo/` | GitHub, testes e ferramentas |

## Mensagem do commit

- Em português, no presente, dizendo o que muda: `Mostra o recorde na página inicial`.
- Primeira linha com até 72 caracteres, sem contar o número. O motivo, se precisar, vai no corpo.
- Um assunto por commit. Não misture mudança de regra do jogo com reorganização de código.
- O número entra sozinho, tirado do nome da branch. Commit sem número é recusado.

## Passo a passo

```bash
gh issue create                                  # 1. cria a tarefa e mostra o número
git switch main && git pull
git switch -c funcionalidade/12-medir-visitas    # 2. branch com o número
git add caminho/do/arquivo                       # 3. passos pequenos, um commit para cada
git commit -m "Conta partidas por dia"
npm run testar                                   # 4. antes de enviar
git push -u origin HEAD
gh pr create                                     # 5. preencha o modelo, com Closes #12
gh pr checks --watch                             # 6. espere ficar verde
gh pr merge --merge --delete-branch              # 7. publica o site
```

**O merge na `main` publica o site na hora.** Antes dele, confira a prévia que a Cloudflare cria para a branch. Se um teste falhar, corrija na mesma branch.

## O que é conferido sozinho

| Onde | O que confere |
| --- | --- |
| No computador, ao commitar | número da tarefa e tamanho da mensagem (`.githooks/commit-msg`) |
| No PR, `fluxo` | nome da branch e tarefa citada na descrição |
| No PR, `testes` | junta as partes escolhidas de `ferramentas/testar/partes.mjs`, que rodam ao mesmo tempo: tipos, servidor, partidas, páginas e se o jogo gerado está atualizado |
| Na `main` | só a base, se o PR já testou o mesmo conteúdo |
| Toda segunda-feira | todas as partes, mesmo sem mudança. Dá para pedir à mão em Actions, Testes, Run workflow |

O GitHub roda só o que a mudança alcança:

| Mudou | Roda |
| --- | --- |
| Documentos ou imagens de divulgação | A base: tipos, servidor, cartas, documentos, regras e o molde |
| Um jogo | A base, os testes e o tutorial desse jogo e o site |
| `testar.mjs`, que roda as partes | A base |
| Entrada de um jogo novo | A base, os testes e o tutorial dele, o site e o Defenda o Fogo, que guarda uma cópia da lista de jogos |
| Site ou servidor | A base e o site |
| O que todos os jogos usam (`jogos/comum/`, cadastro, telas, pacotes), sem ser a entrada de um jogo novo, ou um arquivo que nenhuma regra conhece | Tudo |

Cada jogo é uma parte só, com todas as provas dele juntas. Um jogo muito pesado, que passe de uns 12 minutos no GitHub sem placa de vídeo, vira duas partes (ex.: `'moto-a-mil 0,1,7'` e `'moto-a-mil 2,4,5,6,8+'`); cada parte tem até 25 minutos no GitHub.

As regras ficam em `partesDe`, em `partes.mjs`. Na dúvida, roda tudo. O teste `fluxo` confere que nenhuma prova fica de fora e que nenhum jogo usa código de outro. A lista de tipos e a de jogos para rodar tudo saem de `IDS`, em `jogos/cadastro.ts`: jogo novo no cadastro já entra sozinho.

`jogos/comum/missoes.ts` só acrescenta a missão do jogo novo: mexe nele junto com a entrada de um jogo, que a escolha fica a dos jogos novos.

`npm install` liga a conferência do commit. As branches antigas, sem número, não precisam ser renomeadas. Os PRs do Dependabot, que atualizam pacotes, não precisam de tarefa.

## Versões

`MAIOR.MENOR.CORREÇÃO`, em `package.json`:

- **CORREÇÃO:** só defeitos.
- **MENOR:** jogo ou recurso novo.
- **MAIOR:** a partir da 1.0.0, mudança que quebra algo, como apagar recordes.

A troca vai em um PR próprio (`npm version --no-git-tag-version <número>`). Depois do merge: `gh release create v<número> --target main --generate-notes`.

## O que nunca vai para o Git

Senhas, tokens, `.env`, cópias do banco e dados de jogadores. O repositório é público: não descreva em tarefas ou PRs uma falha de segurança ainda aberta.
