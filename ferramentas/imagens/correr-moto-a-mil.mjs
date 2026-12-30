// Leva o Moto a Mil ate a cena da foto: usado pelas fotos, pelas artes, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so o cenario na tela. */
export async function abrirMoto(p, base) {
  await p.goto(`${base}#manual=1`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 120000 });
  await p.addStyleTag({ content: '#hud,#tela,#pausar,#carga,#tutorial{visibility:hidden!important}' });
}
/** Roda dentro da pagina: corre `de` segundos com o piloto, espera acontecer `quando` e filma da moto. volta: na largada, os segundos do passeio da camera em volta das motos. olho: a camera de fora, com a moto andando (ver aim, em src/estrada/render.js). */
export const cenaDaMoto = async ({ percurso = 0, rivais = 1, de = 0, quando = 'ja', mais = 6, h = .94, volta, olho }) => {
  const j = __jogo; await j.ir({ percurso, rivais }, de, h); const q = j.partida(), r = q.corrida, p = r.player, frente = () => r.rivals.map(b => b.s - p.s).filter(d => d > 0);
  if (volta !== undefined) { j.foto({ volta }); return 'largada'; }
  const ok = { ja: () => true, atras: () => frente().some(d => d > 5 && d < 13), pelotao: () => frente().filter(d => d < 45).length > 1, ar: () => p.air > 0 && q.noAr > .1, rapido: () => p.v > 74, deitado: () => Math.abs(p.lean) > .62, chegando: () => q.caminho > .985, chegou: () => q.acabou }[quando];
  let n = 0; for (; n < 60 * 200 && !q.acabou && !ok(); n++) q.passo(1 / 60, null, h);
  for (let i = 0; i < mais; i++) j.quadro(1 / 60, h);
  j.foto(olho ? { olho } : null); return `${quando} ${ok()}, ${(q.caminho * 100).toFixed(0)}%, ${(p.v * 3.6).toFixed(0)} km/h, ${q.lugar} lugar, ${(p.lean * 57).toFixed(0)} graus, frente ${frente().map(d => d.toFixed(0))}`;
};
