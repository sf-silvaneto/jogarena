// Faz o navegador de teste se comportar como o de quem ja viu o tutorial. Para testar a primeira vez, abra o contexto com { primeiraVez: true }.
export function comTutorialVisto(nav) {
  const novo = nav.newContext.bind(nav);
  nav.newContext = async ({ primeiraVez, ...opcoes } = {}) => {
    const c = await novo(opcoes);
    if (!primeiraVez) await c.addInitScript(() => { try { for (const j of ['brasa', 'poeira', 'cerejeira', 'mar-bravo']) localStorage.setItem(j + '.tutorial', '1'); } catch { /* pagina em branco */ } });
    return c;
  };
  nav.newPage = async opcoes => (await nav.newContext(opcoes)).newPage();
  return nav;
}
