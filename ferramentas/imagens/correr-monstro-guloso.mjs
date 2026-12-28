// Leva o Monstro Guloso ate a cena da foto: usado pelas fotos, pelas artes, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so o cenario na tela. */
export async function abrirMonstro(p, base) {
  await p.goto(`${base}#manual=1`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 120000 });
  await p.addStyleTag({ content: '#hud,#toque,#tela,#pausar,#carga,#tutorial,#recado,#seta,#marcador,#cabo{visibility:hidden!important}' });
}
/** Roda dentro da pagina: `menu` mostra a cena de abertura; senao joga `seg` segundos com o robo, na semente dada, e para. */
export const cenaDoMonstro = async ({ semente = 7, seg = 0, menu = false } = {}) => {
  const j = __jogo;
  if (!menu) { j.comecar(semente); j.robo(seg); }
  j.avancar(1 / 60); j.desenhar();
  const e = j.estado(); return `${menu ? 'menu' : e.fase} ${e.pontos} pts, tamanho ${e.nivel + 1}, comido ${e.mordidas}, boss ${e.boss}, fim ${e.fim}, em ${e.x.toFixed(1)} ${e.z.toFixed(1)}`;
};
