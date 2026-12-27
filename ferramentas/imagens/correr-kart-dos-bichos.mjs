// Leva o Kart dos Bichos ate a cena da foto: usado pelas fotos, pelas artes, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so o cenario na tela. */
export async function abrirKart(p, base) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
  await p.addStyleTag({ content: '#hud,#tela,#toque,#recado,#aviso-tempo,#tutorial,#pausar,#carga,#veu{visibility:hidden!important}' });
}
/** Roda dentro da pagina: corre `de` segundos, espera acontecer `quando` e filma. Devolve o que achou. */
export const cenaDoKart = ([{ percurso = 0, ceu = 0, bicho = 0, semente = 5, de = 6, quando = 'ja', mais = 6, item, juntos }, foto]) => {
  const j = __jogo; j.ir({ percurso, ceu, bicho, semente }); const q = j.partida(), k = q.eu;
  // Os efeitos andam junto, senao se acumulam ate a foto. juntos: traz os rivais para perto, em fila dupla atras do carro (e um ao lado), como em uma disputa apertada.
  const passo = () => { const a = q.passo(1 / 60, null); j.cena.andar(1 / 60, q.tempo, q.karts); return a; };
  for (let i = 0; i < de * 60; i++) passo();
  const perto = (r, frente) => q.karts.filter(o => { if (o === k) return false; const x = o.position.x - k.position.x, z = o.position.z - k.position.z, f = x * Math.sin(k.heading) + z * Math.cos(k.heading); return Math.hypot(x, z) < r && (frente === undefined || f * frente > 1.5); }).length;
  if (item) { k.item = item; k.itemCount = 1; }
  const l = [], ok = { ja: () => true, grupo: () => perto(13, -1) >= 3, frente: () => perto(16, 1) >= 3, derrapa: () => k.drifting && k.driftLevel >= 2, superturbo: () => k.drifting && k.driftLevel >= 3, briga: () => k.drifting && perto(12) >= 2, acertou: () => l.includes('acertou'), chegou: () => q.acabou, turbo: () => l.includes('turbo') }[quando];
  let n = 0; for (; n < 60 * 90 && !ok(); n++) l.splice(0, 9, ...passo());
  if (!ok()) { for (n = 0; n < 60 * 90 && !ok(); n++) l.splice(0, 9, ...passo()); }
  if (juntos) {
    const w = j.cena.pista, t = w.getSurfaceInfo(k.position).t; k.position.copy(w.getPointAt(t));
    q.karts.forEach((o, i) => { if (o !== k) { const [atras, lado] = [[3.4, 3.6], [5.6, -2.6], [9.5, 1.4], [12.5, -4], [15.5, 4.2], [20, 0], [24, -3]][i - 1], v = w.getTangentAt((t - atras / w.length + 1) % 1), p = w.getPointAt((t - atras / w.length + 1) % 1); o.position.set(p.x + v.z * lado, p.y, p.z - v.x * lado); } const v = w.getTangentAt(w.getSurfaceInfo(o.position).t); o.heading = Math.atan2(v.x, v.z); o.speed = 30; });
  }
  for (let i = 0; i < mais; i++) j.quadro(1 / 60);
  j.foto(...foto); j.foto(...foto); return `${quando} ${ok()}, ${q.tempo.toFixed(0)} s, ${q.colocacao} lugar, perto ${perto(13)}, turbo ${k.driftLevel}`;
};
