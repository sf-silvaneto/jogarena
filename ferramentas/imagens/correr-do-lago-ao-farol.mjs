// Leva o Do Lago ao Farol ate a cena da foto: usado pelas fotos, pelas artes, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so o cenario na tela. */
export async function abrirLago(p, base) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
  await p.addStyleTag({ content: '#hud,#tela,#pausar,#carga,#tutorial{visibility:hidden!important}' });
}
/** Roda dentro da pagina: corre `de` segundos com o piloto, espera acontecer `quando` e filma. foto: a camera de fora ({ azimuth, pitch, radius, height, fov }) ou nada, para a de quem joga. */
export const cenaDoLago = async ([{ percurso = 0, carro = 0, clima = 1, de = 20, camera = 0, quando = 'ja', mais = 24, h = 1 }, foto]) => {
  const j = __jogo; await j.ir({ percurso, carro, clima }, de, camera, h); const q = j.partida(), s = j.drive, perto = () => [...(s.nearby ?? [])].filter(t => t.active);
  const ok = { ja: () => true, lado: () => perto().some(t => Math.abs(t.d - s.d) < 5), atras: () => perto().some(t => t.d - s.d > 7 && t.d - s.d < 15), rapido: () => s.kmh > 185, chegando: () => q.acabou || q.caminho > .985, chegou: () => q.acabou }[quando];
  let n = 0; for (; n < 60 * 150 && !q.acabou && !ok(); n++) q.passo(1 / 60, null, h);
  for (let i = 0; i < mais; i++) j.quadro(1 / 60);
  j.foto(foto ?? null); return `${quando} ${ok()}, ${(q.caminho * 100).toFixed(0)}%, ${s.kmh.toFixed(0)} km/h, ${q.lugar} lugar`;
};
