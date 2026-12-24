# Como adicionar um jogo

Siga na ordem. O Poeira é o melhor exemplo para copiar.

## 1. Antes do código

- [ ] **Licença:** se algo vem de fora, confira a licença do código, das imagens, dos sons e das letras. Sem licença, só a ideia pode ser aproveitada.
- [ ] **Marcas:** sem logotipo, nome ou produto de outra empresa.
- [ ] **Nome:** busque se já existe outro jogo com ele. Trocar depois de publicar quebra links e apaga recordes.
- [ ] **Conteúdo:** sem chat, compra, sorteio de prêmio ou aposta. Pense na classificação indicativa desde já.
- [ ] **Peso e aparelho:** celular primeiro. Se não der, decida e registre em `decisoes.md`.
- [ ] **Tarefa e branch**, conforme `fluxo-git.md`.

## 2. O jogo, em `jogos/<id>/`

O `<id>` é curto, sem acento, e aparece no endereço para sempre.

- [ ] `index.html`, `src/` e `tsconfig.json`
- [ ] Começa direto com `#direto=1`, sem outro botão "Jogar"
- [ ] Toque (se for para celular), teclado e controle, inclusive nos menus
- [ ] Pausa ao trocar de aba, com caminho de volta para a Jogarena
- [ ] Tutorial: textos em `jogos/tutoriais.json` e tela de `jogos/tutorial.ts`
- [ ] Limite de tempo do dia: copie `jogos/poeira/src/tempo.ts`
- [ ] Recorde em `<id>.recorde`
- [ ] Ao começar a partida: `contarJogada('<id>')` e `comecou('<id>')`
- [ ] Ao terminar: `registrar(...)` e a frase de carta nova
- [ ] Mensagem clara quando o navegador não consegue abrir o jogo

## 3. Montagem e servidor

- [ ] `ferramentas/construir-<id>.mjs`, chamado em `construir` e `construir:teste` no `package.json`
- [ ] Pastas geradas no `.gitignore`
- [ ] `JOGOS` em `servidor/jogadas.ts`
- [ ] Regra própria em `public/_headers`, só se precisar de algo além do padrão
- [ ] Nenhum arquivo com 25 MiB ou mais, que é o limite da Cloudflare

## 4. O portal

- [ ] `site/src/jogos.ts`: cadastro, categoria e onde funciona. O que ninguém testou de verdade fica "em teste"
- [ ] `site/src/paginas/<Nome>.tsx` e `site/src/paginas.ts`
- [ ] Rodapé, em `site/src/Moldura.tsx`
- [ ] Desafio do dia: meta e conquistas em `jogos/album.ts` e a linha em `site/src/DesafioDoDia.tsx`
- [ ] Imagens em `public/img/`: figurinha 1000x750, capa 1600x900, capa de celular e capa do link 1200x630
- [ ] Aviso de licença em `public/licencas.txt` e crédito em Sobre
- [ ] Privacidade, se o jogo guardar algo novo

## 5. Testes

- [ ] `ferramentas/testar-<id>.mjs`, incluído em `testar.mjs`, com partida até o fim no computador e no celular
- [ ] O jogo em `testar-tutorial.mjs`
- [ ] Contagens de `testar-site.mjs`
- [ ] `npm run testar` passando e a prévia conferida
- [ ] `testes-em-aparelhos.md` em aparelhos de verdade

## 6. Publicação

- [ ] Pedido de classificação indicativa
- [ ] `contexto.md`, `tecnica.md`, `etapas.md` e `decisoes.md` atualizados
- [ ] Merge do PR, que publica na hora, e uma partida no site no ar
