# Publicar

O site fica em https://jogarena.pages.dev, no plano gratuito da Cloudflare Pages.

Cada envio para a branch `main` no GitHub publica o site sozinho. A Cloudflare roda `npm run construir` e coloca no ar a pasta `public/`.

```bash
git add -A
git commit -m "O que mudou"
git push
```

- Acompanhar ou voltar uma versão: painel da Cloudflare, em Workers & Pages, projeto `jogarena`, aba Deployments.
- Outras branches ganham um endereço de prévia próprio, sem mexer no site principal.
- A Cloudflare só tem acesso a este repositório. Para rever, no GitHub: Settings, Applications.
