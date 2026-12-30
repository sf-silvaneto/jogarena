// Leva a Sinuca do Caramelo ate a cena da foto: usado pelas fotos, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so a mesa na tela. */
export async function abrirMesa(p, base) {
  await p.goto(`${base}#manual&dia=1`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 60000 });
  await p.addStyleTag({ content: '#hud,#toque,#tela,#falas,#aviso-tempo{visibility:hidden!important}' }); await p.click('#jogar', { force: true }).catch(() => {}); await p.evaluate(() => { if (__jogo.estado().fase !== 'jogo') document.getElementById('jogar').click(); });
}
/**
 * Roda dentro da pagina. tacadas: quantas o piloto joga antes. sobram: deixa so estas bolas, nos lugares dados ([numero, x, y], em partes da mesa).
 * saida: bate a primeira tacada com esta forca. depois: segundos rolando. armar: puxa o taco com esta forca na tacada mais facil (ou para o rumo dado em `rumo`). lente: [zoom, bola ou ponto, px, py].
 */
export const cenaDaMesa = ({ tacadas = 0, sobram, armar, rumo, bater, depois = 0, lente }) => {
  const j = __jogo, anda = s => { for (let i = 0; i < s * 60; i++) j.avancar(1 / 60); }, m0 = j.mesa(), W = m0.w ?? 2540, H = m0.h ?? 1270; anda(.6);
  if (tacadas) j.robo(tacadas, 'shark', true); const m = j.mesa();
  if (sobram) { for (const b of m.balls) { const q = sobram.find(s => s[0] === b.n); b.on = !!q; if (q) { b.x = q[1] * W; b.y = q[2] * H; } } m.broken = true; m.inHand = null; m.groups = ['solids', 'stripes']; }
  anda(.6); const a = rumo ?? j.facil()?.a ?? 0;
  if (bater) { j.tacar(a, bater); anda(.12 + depois); } else if (armar) j.armar(a, armar);
  const onde = Array.isArray(lente[1]) ? [lente[1][0] * W, lente[1][1] * H] : lente[1]; j.foto(lente[0], onde, lente[2], lente[3]); j.foto(lente[0], onde, lente[2], lente[3]);
  const e = j.estado(); return `${e.fase}, tacadas ${e.tacadas}, rolando ${e.rolando}, mesa ${W}x${H}, ${m.balls.filter(b => b.on).length} bolas`;
};
