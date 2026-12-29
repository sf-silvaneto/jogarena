# Progresso e login com Google

Tudo fica na página [Meu progresso](https://jogarena.pages.dev/progresso/), o boneco no topo do site. Ninguém precisa de conta para jogar.

| Jeito | Precisa de quê | Situação |
| --- | --- | --- |
| Código de 6 letras | Banco: guarda uma cópia por 24 horas | No ar |
| Código comprido, dos antigos | Nada: o progresso vai dentro do próprio código | Ainda abre, mas não há botão para criar outro (#316) |
| Entrar com Google | Banco, chaves do Google e `CONTAS` com o valor `ligado` | No ar, opcional |
| Entrar com Apple | Programa de desenvolvedor da Apple, 99 dólares por ano | Não feito, por ser pago |

## Ligar o login com Google

Primeiro em **Preview**, depois em **Production**. É grátis. Variável nova só vale na publicação seguinte.

### 1. No Google

1. Abra <https://console.cloud.google.com/> e crie um projeto chamado `Jogarena`.
2. Em **Google Auth Platform**, preencha o nome do aplicativo (Jogarena), o e-mail de suporte e o de contato. Em **Audience**, escolha **External**.
3. Em **Clients**, crie um cliente do tipo **Web application**. Em **Authorized redirect URIs**, ponha os dois endereços, sem barra no fim:
   - `https://jogarena.pages.dev/api/conta/volta`
   - o da prévia em que for testar, como `https://funcionalidade-138-login.jogarena.pages.dev/api/conta/volta`
4. Guarde o **Client ID** e o **Client secret**. O segredo não pode ir para o GitHub nem para conversa nenhuma.
5. Em **Audience**, enquanto o aplicativo estiver em **Testing**, só entram os e-mails da lista de teste. Para abrir a todos, use **Publish app**. Não peça outras permissões além de `openid`; só a entrada do [painel do dono](painel.md) pede também o e-mail.

### 2. Na Cloudflare

Em **Workers & Pages > jogarena > Settings > Variables and Secrets**, em **Preview**:

| Nome | Tipo | Valor |
| --- | --- | --- |
| `GOOGLE_ID` | Texto | Client ID |
| `GOOGLE_SEGREDO` | **Secret** | Client secret |
| `CONTAS` | Texto | `ligado` |

O `BANCO` também precisa estar ligado ([ranking.md](ranking.md)). Depois, em **Deployments**, use "Retry deployment". Para fechar o login, remova `CONTAS`: quem já entrou ainda consegue sair e apagar a conta por `POST /api/conta/sair` e `DELETE /api/conta`.

## Como funciona

| Endereço | O que faz |
| --- | --- |
| `GET /api/conta/entrar` | Leva à tela do Google. Com `?emprestado=1`, a sessão será curta |
| `GET /api/conta/volta` | Confere a resposta do Google e abre a sessão |
| `GET /api/conta` | Diz se o login está aberto e se a pessoa entrou |
| `PUT /api/conta` | Recebe o progresso, junta com o guardado e devolve o resultado |
| `GET /api/conta/mundos` | Versões da ilha e da vida de pescador na conta. Com `?mundo=`, o que está guardado |
| `PUT /api/conta/mundos` | Guarda uma delas, se a conta ainda está na versão de que o aparelho partiu; senão, 409 |
| `POST /api/conta/sair` | Fecha a sessão daquele aparelho |
| `DELETE /api/conta` | Apaga a conta e todas as sessões |

- **Regras do progresso:** `jogos/comum/progresso.ts`, usado pelo site e pelo servidor. Juntar fica com o melhor recorde, soma as cartas e vale a lista de favoritos mexida por último. O teto do recorde de cada jogo vem de `jogos/cadastro.ts`.
- **Ilha e vida de pescador:** não se juntam. Só um lado mudou: vale ele. Os dois mudaram: Meu progresso pergunta. Com o jogo aberto em outra aba, o site não troca o salvo. Também vão no código de 6 letras, que é de um perfil só. Até 400 mil caracteres cada; `lerMundo` recusa moedas impossíveis e tira sinais de código.
- **Quando salva:** ao abrir qualquer página do site, ao voltar de um jogo e ao mudar um favorito. O jogo em si não salva na conta: quem fecha a aba no meio salva na próxima visita.
- **Dados:** só o número do Google, embaralhado, o progresso e o último dia de uso. A ilha leva os nomes que a pessoa escreveu nela. O Google não nos dá nome, e-mail ou foto. Sessão de 90 dias, ou de 4 horas em aparelho emprestado; conta parada por um ano é apagada.
- **Fora da conta:** o limite e o tempo de jogo, que são um combinado do aparelho, e o ranking.
- **Perfis:** quem joga sozinho não vê nada sobre eles; só a pergunta no fim de Meu progresso. Com a conta aberta, não dá para trocar de perfil, porque ela juntaria o progresso de duas pessoas.
- **Trapaça:** o progresso vem do aparelho, então dá para inventar um recorde. Ele só aparece para a própria pessoa. Vale o mesmo para as moedas da ilha e da pescaria, que não entram em ranking, carta nem gincana. Não use esses números em ranking.

## Testar

`npm run abrir` traz um Google de mentira, que entra sempre com a mesma pessoa. As regras ficam em `ferramentas/testar/testar-progresso.mjs`.
