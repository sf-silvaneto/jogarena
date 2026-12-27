// Leva o Rali na Chuva ate a cena da foto: usado pelas fotos, pelas artes, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so o cenario na tela. */
export async function abrirRali(p, base) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
  await p.addStyleTag({ content: '#hud,#tela,#toque,#recado,#aviso-tempo,#tutorial,#pausar,#carga,#veu{visibility:hidden!important}' });
}
/** Roda dentro da pagina: corre `de` segundos com o piloto, espera acontecer `quando` e filma. foto: ver foto, em src/jogo.ts. */
export const cenaDoRali = ([{ lugar = 0, semente = 5, de = 12, camera = 1, quando = 'ja', mais = 40 }, foto]) => {
  const j = __jogo; j.ir({ lugar, semente }, de); j.cena.camera = camera; const q = j.partida(), k = q.carro, l = [];
  const ok = { ja: () => true, curva: () => Math.abs(k.r) > .32 && k.u > 14, rapido: () => k.u > 37, desliza: () => Math.abs(k.slip) > .1 && k.u > 12, chegando: () => q.estrada.finish - k.s < 55, chegou: () => q.acabou }[quando];
  let n = 0; for (; n < 60 * 150 && !ok(); n++) l.splice(0, 9, ...q.passo(1 / 60, null));
  // As gotas e o limpador andam com a imagem: alguns quadros antes da foto.
  for (let i = 0; i < mais; i++) j.quadro(1 / 60);
  if (foto) { j.foto(...foto); j.foto(...foto); } return `${quando} ${ok()}, ${k.s.toFixed(0)} m, ${(k.u * 3.6).toFixed(0)} km/h, giro ${k.r.toFixed(2)}, desliza ${k.slip.toFixed(2)}`;
};
