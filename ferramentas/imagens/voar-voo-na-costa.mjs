// Leva o Voo na Costa ate a cena da foto: usado pelas fotos, pelas artes e pelo trailer.
/** Comeca no aro `de` e voa sozinho por `seg` segundos. Deixa so o cenario na tela. */
export async function voar(p, base, { de = 0, seg = 9, ceu = 'clear', aviao = 'kestrel' } = {}) {
  await p.addInitScript(a => { localStorage.setItem('voo-na-costa.aviao', a); }, aviao);
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo, null, { timeout: 90000 }); await p.click('#jogar');
  await p.addStyleTag({ content: '#hud,#tela,#toque,#aviso-tempo,#tutorial{visibility:hidden!important}' });
  await p.evaluate(([de, seg, ceu]) => { __jogo.ir(de, ceu); for (let i = 0; i < seg * 60; i++) __jogo.quadro(1 / 60); }, [de, seg, ceu]);
}
