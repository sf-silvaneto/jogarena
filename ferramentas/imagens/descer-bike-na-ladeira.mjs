// Leva o Bike na Ladeira ate a cena da foto: usado pelas fotos, pelas artes e pelo trailer.
/** Poe a bicicleta no metro `s` do trecho `n` (ver TRECHOS, em src/partida.ts). Deixa so o cenario na tela. */
export async function descer(p, base, { n = 0, luz = 'day', semente = 5, s = 0 } = {}) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
  await p.addStyleTag({ content: '#hud,#tela,#toque,#recado,#aviso-tempo,#tutorial,#pausar,#carga{visibility:hidden!important}' });
  await p.evaluate(a => __jogo.ir(...a), [n, luz, semente, s]);
}
