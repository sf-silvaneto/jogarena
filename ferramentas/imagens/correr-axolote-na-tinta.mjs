// Leva o Axolote na Tinta ate a cena da foto: usado pelas fotos, pelas artes e pelo trailer.
/** Comeca no metro `de` da pista e corre sozinho por `seg` segundos. Deixa so o cenario na tela. */
export async function correr(p, base, { de = 0, seg = 6, semente = 7 } = {}) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo, null, { timeout: 90000 }); await p.click('#jogar');
  await p.addStyleTag({ content: '#hud,#tela,#toque,#recado,#aviso-tempo,#tutorial,#pausar{visibility:hidden!important}' });
  await p.evaluate(([s, de, seg]) => { __jogo.ir(s, de, seg); for (let i = 0; i < 12; i++) __jogo.quadro(1 / 60); }, [semente, de, seg]);
}
