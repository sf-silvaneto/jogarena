// Leva o Rasante na Montanha ate a cena da foto: usado pelas fotos, pelas artes e pelo trailer.
/** Poe o voo no metro `d` do caminho `n` (ver CAMINHOS e CEUS, em src/partida.ts). Deixa so o cenario na tela. */
export async function voar(p, base, { n = 1, ceu = 0, semente = 5, d = 0 } = {}) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
  await p.addStyleTag({ content: '#hud,#tela,#toque,#recado,#aviso-tempo,#tutorial,#pausar,#carga,#veu{visibility:hidden!important}' });
  await p.evaluate(a => __jogo.ir(...a), [n, ceu, semente, d]);
}
