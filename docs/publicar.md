# Publicar na Cloudflare (grátis)

1. Crie a conta em https://dash.cloudflare.com/sign-up. Não precisa de domínio nem cartão.
2. No terminal, dentro da pasta do projeto, rode uma vez `npx wrangler@4 login` e autorize no navegador.
3. Rode `npx wrangler@4 pages project create jogarena --production-branch main` para reservar o nome.
4. Rode `npm run publicar`.

O site fica em `https://jogarena.pages.dev`, se o nome ainda estiver livre. Das próximas vezes, basta o passo 4.
