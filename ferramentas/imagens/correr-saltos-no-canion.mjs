// Leva o Saltos no Canion ate a cena da foto: usado pelas fotos, pelas artes, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so o cenario na tela. */
export async function abrirCanion(p, base) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
  await p.addStyleTag({ content: '#hud,#tela,#pausar,#carga,#tutorial{visibility:hidden!important}' });
}
/** Roda dentro da pagina: desce `de` segundos com o piloto, espera acontecer `quando` e filma. foto: a camera de fora ({ cam, close, hero, director }) ou nada, para a de quem joga. */
export const cenaDoCanion = async ([{ trilha = 0, roupa = 0, manobra = 5, de = 10, quando = 'ja', mais = 0, h = 1.2 }, foto]) => {
  const j = __jogo; j.ir({ trilha, roupa, manobra, treino: 0 }, de, h); const q = j.partida();
  const ok = { ja: () => true, voo: () => q.b.airTime > .75, alto: () => q.b.airTime > 1.05, manobra: () => !!q.b.trick && q.b.airTime > .5, mortal: () => Math.abs(q.b.flip) > 2 && Math.abs(q.b.flip) < 4.4, pouso: () => q.b.grounded && q.descida.card.landings.at(-1)?.time > q.b.time - .2, chegou: () => q.acabou }[quando];
  let n = 0; for (; n < 90 * 60 && !q.acabou && !ok(); n++) j.quadro(1 / 60);
  const achou = ok(); for (let i = 0; i < mais; i++) j.quadro(1 / 60);
  // desvio: quanto da largura a cena anda para a direita, para o texto da pagina nao cobrir o ciclista
  if (foto?.desvio) { const c = document.getElementById('cena'), w = c.width, h = c.height, cam = j.palco.camera; cam.clearViewOffset = () => {}; cam.setViewOffset(w, h, -w * foto.desvio, 0, w, h); }
  j.foto(foto ?? null); return `${quando} ${achou}, s ${q.b.s.toFixed(0)}, ${(q.b.speed * 3.6).toFixed(0)} km/h, ${q.b.trick || 'sem manobra'}, ar ${q.b.airTime.toFixed(2)}`;
};
