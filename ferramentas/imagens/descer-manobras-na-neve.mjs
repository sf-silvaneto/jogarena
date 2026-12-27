// Leva o Manobras na Neve ate a cena da foto: usado pelas fotos, pelas artes e pelo trailer.
/** Poe a descida `n` no metro `d` (ver DESCIDAS e TEMPOS, em src/partida.ts). Com `ar`, segue saltando e girando ate ficar esses segundos no ar. Deixa so o cenario na tela. */
export async function descer(p, base, { n = 0, tempo = 0, semente = 5, d = 0, ar = 0 } = {}) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
  await p.addStyleTag({ content: '#hud,#tela,#toque,#recado,#aviso-tempo,#tutorial,#pausar,#carga,#veu{visibility:hidden!important}' });
  await p.evaluate(([n, tempo, semente, d, ar]) => {
    __jogo.ir(n, tempo, semente, d); const q = __jogo.partida();
    for (let i = 0; ar && i < 3000 && !q.acabou && !(q.noAr && q.s.airTime >= ar); i++) q.passo(1 / 60, { lado: 0, frente: 0, botao: q.noAr ? q.s.airTime > .2 : q.segundos % .7 < .45 });
  }, [n, tempo, semente, d, ar]);
}
