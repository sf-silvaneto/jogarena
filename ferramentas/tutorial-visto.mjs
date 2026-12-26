/**
 * No GitHub, sem placa de video, o Chrome as vezes nao entrega a foto, sem nada errado na pagina.
 * Tenta de novo so nesse erro; qualquer outro, ou a terceira falha seguida, derruba o teste.
 */
export async function comNovaTentativa(tirar, esperar = 1000) {
  for (let vez = 1; ; vez++) {
    try { return await tirar(); }
    catch (e) {
      if (vez === 3 || !String(e.message).includes('Unable to capture screenshot')) throw e;
      console.log(`--  o Chrome nao entregou a foto; tentando de novo (${vez})`);
      await new Promise(ok => setTimeout(ok, esperar));
    }
  }
}

// Faz o navegador de teste se comportar como o de quem ja viu o tutorial. Para testar a primeira vez, abra o contexto com { primeiraVez: true }.
export function comTutorialVisto(nav) {
  const novo = nav.newContext.bind(nav);
  nav.newContext = async ({ primeiraVez, ...opcoes } = {}) => {
    const c = await novo(opcoes);
    if (!primeiraVez) await c.addInitScript(() => { try { for (const j of ['brasa', 'poeira', 'cerejeira', 'mar-bravo']) localStorage.setItem(j + '.tutorial', '1'); } catch { /* pagina em branco */ } });
    c.on('page', p => { const foto = p.screenshot.bind(p); p.screenshot = o => comNovaTentativa(() => foto(o)); });
    return c;
  };
  nav.newPage = async opcoes => (await nav.newContext(opcoes)).newPage();
  return nav;
}
