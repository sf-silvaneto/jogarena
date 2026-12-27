// Leva o Samurai Saltador ate a cena da foto: usado pelas fotos, pelas artes e pelo trailer.
/** Comeca no bambu `de` e joga sozinho ate `parar(estado, avisos)` dizer que e a hora. Fica com o quadro pronto. */
export async function pular(p, base, { dia = 1, de = 0, espera = 0, em = 'ar' }) {
  await p.goto(`${base}#manual&dia=${dia}`); await p.waitForFunction(() => window.__jogo, null, { timeout: 60000 }); await p.click('#jogar');
  await p.addStyleTag({ content: '#hud,#tela,#toque,#aviso-tempo{visibility:hidden!important}' });
  return p.evaluate(([de, espera, em]) => {
    const j = window.__jogo; j.ir(de); const andar = () => j.quadro(1 / 60); let n = 0; while (n++ < espera * 60) andar();
    for (n = 0; n < 1200; n++) { const lista = andar(), e = j.estado(); if (em === 'ar' ? e.situacao === 'air' && Math.abs(e.v.y) < 1.2 : lista.includes(em)) break; }
    if (em !== 'ar') for (let i = 0; i < 5; i++) andar(); return j.estado().pe;
  }, [de, espera, em]);
}
