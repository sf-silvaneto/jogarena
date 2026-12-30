// Leva o Basquete no Terraco ate a cena da foto: usado pelas fotos, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so a quadra na tela. */
export async function abrirQuadra(p, base) {
  await p.goto(`${base}#manual&dia=1`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 60000 });
  await p.addStyleTag({ content: '#hud,#tela,#tracos,#aviso-tempo{visibility:hidden!important}' }); await p.evaluate(() => { document.getElementById('jogar').click(); });
}
/**
 * Roda dentro da pagina. olho e alvo: de onde se ve e para onde, em metros, com a cesta em (0, 3.05, 0). bola: onde ela esta; sem isso, fica fora da foto.
 * giro: quanto a bola girou. puxa: a rede esticada, de 0 a 1, e balanco: para o lado.
 */
export const cenaDaQuadra = ({ olho, alvo, bola = [0, -9, 0], giro = .6, puxa = 0, balanco = 0 }) => { __jogo.posar({ olho, alvo, bola, giro, puxa, balanco }); const e = __jogo.estado(); return `${e.fase}, bola em ${bola}`; };
