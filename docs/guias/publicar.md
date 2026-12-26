# Publicar

O site fica em https://jogarena.pages.dev, no plano gratuito da Cloudflare Pages.

Cada merge na branch `main` do GitHub publica o site sozinho. A Cloudflare roda `npm run construir` e coloca no ar a pasta `public/`.

O caminho até a `main`, com tarefa numerada, branch e PR, está em `fluxo-git.md`.

- Acompanhar ou voltar uma versão: painel da Cloudflare, em Workers & Pages, projeto `jogarena`, aba Deployments.
- Outras branches ganham um endereço de prévia próprio, sem mexer no site principal.
- A Cloudflare só tem acesso a este repositório. Para rever, no GitHub: Settings, Applications.
