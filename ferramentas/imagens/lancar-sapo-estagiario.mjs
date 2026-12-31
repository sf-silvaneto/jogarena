// Leva Sapo Estagiário ate um momento do jogo, para as fotos, as cartas e o trailer. A pagina ja precisa estar aberta em um jogo de teste.

/** Abre o jogo na partida. */
export async function abrirSapo(p, base) {
  await p.goto(base + '#manual&dia=1'); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 180000 });
  await p.locator('#jogar').click({ timeout: 60000 }); await p.locator('#tt-ok').click({ timeout: 800 }).catch(() => {});
}

/** altura: de onde o sapo cai ate parar numa saliencia. lado: para onde ele se estica (-1 esquerda, 1 direita). lingua: segundos pendurado (0 = parado na pedra). Roda dentro da pagina. */
export function cenaDoSapo({ altura = .8, x = -1.2, lingua = 0, lado = 1, topo = false }) {
  const j = __jogo, e = j.escalada, anda = seg => { for (let i = 0; i < seg * 30; i++) j.avancar(1 / 30); };
  if (j.estado().fase !== 'jogo' || e.topo) document.getElementById('jogar').click(); // no topo, a partida esta acabando
  e.soltar(); j.ir(x, altura); anda(topo ? 2.2 : 5);
  if (lingua) {
    // A primeira direcao, de cima para o lado, em que a lingua acha pedra.
    for (const a of [80, 65, 50, 35, 95, 110, 20, 125, 140]) {
      const r = a * Math.PI / 180; e.cur.x = e.p.x + Math.cos(r) * 3.6 * lado; e.cur.y = e.p.y + Math.sin(r) * 3.6;
      if (e.mira(false).pedra && e.mira(false).d > 1.4) break;
    }
    e.apertar(); anda(.2); e.cur.y += .6; e.cur.x -= .8 * lado; anda(lingua);
  }
  j.desenhar();
  for (const el of document.querySelectorAll('#hud,#aviso-tempo,#fala')) el.style.visibility = 'hidden';
}
