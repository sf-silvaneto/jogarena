// Leva o Duelo de Dragoes ate a cena da foto: usado pelas fotos, pelas artes, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so o cenario na tela. */
export async function abrirDuelo(p, base) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 120000 });
  await p.addStyleTag({ content: '#hud,#tela,#pausar,#carga,#tutorial,#recado,#toque{visibility:hidden!important}#hud *,canvas:not(#cena),#flash,#cut{visibility:hidden!important}' });
}
/**
 * Roda dentro da pagina.
 * filme: segundo do filme de abertura; rugido: o dragao solta o sopro de perto, depois de tantos segundos.
 * Sem os dois, e uma batalha com o piloto: roda `de` segundos, espera acontecer `quando` e filma.
 * foto: a camera, contada a partir do dragao: { lado, frente, alto, olhar }. desvio: quanto a cena anda para a direita, para o texto da pagina nao cobrir o dragao.
 */
export const cenaDoDuelo = async ([{ dragao = 0, semente = 7, filme, rugido, de = 4, quando = 'ja', mais = 0 }, foto]) => {
  const j = __jogo, { palco } = j, cam = palco.camera, livre = () => new Promise(r => setTimeout(r, 0)), id = j.DRAGOES[dragao].id; window.__dragonAces ??= {}; if (foto?.lado != null && palco.lens) palco.lens.render = () => {}; /* a lupa de quem joga */ palco.fx.q = { ...palco.fx.q, haze: false };
  const desviar = () => { if (!foto?.desvio) return; const c = document.getElementById('cena') ?? palco.renderer.domElement, w = c.width, h = c.height; cam.clearViewOffset(); cam.setViewOffset(w, h, -w * foto.desvio, 0, w, h); };
  if (filme != null || rugido != null) {
    if (j.estado().fase !== 'abertura') { j.abertura(); j.filme.clearEffects(); } const f = j.filme; f.setBreed(id, rugido != null); if (filme != null) f.seek(filme); if (foto?.lado != null) window.__dragonAces.showcaseCam = [foto.lado, foto.frente, foto.alto, foto.olhar ?? 0];
    for (let i = 0; i < (rugido ?? 1.2) * 60; i++) { f.update(1 / 60); if (i % 3 === 0) { desviar(); j.desenhar(1 / 20); } if (i % 20 === 0) await livre(); }
    f.update(1 / 60); desviar(); j.desenhar(1 / 60); return `filme ${f.time.toFixed(1)}`;
  }
  j.ir({ dragao, modo: 0, semente }); j.robo(de); const g = () => j.jogo(), q = j.partida(), perto = m => { const me = g().me.pos; for (const e of g().ents.values()) if (e !== g().me && e.id !== q.eu.id && e.alive && e.pos.distanceTo(me) < m) return true; return false; };
  const s0 = q.santuarios, k0 = q.eu.kills, t0 = q.teleguiados;
  const ok = { ja: () => true, fogo: () => g().firingVis > 0 && perto(230), sopro: () => g().breathing && perto(160), queda: () => q.eu.kills > k0, ilha: () => q.santuarios > s0, teleguiado: () => q.teleguiados > t0, perto: () => perto(110) }[quando];
  let n = 0; for (; n < 170 * 30 && !q.acabou && !ok(); n++) j.robo(1 / 30);
  const achou = ok(); j.filme.clearEffects(); // os efeitos de quando ninguem desenhava saem todos de uma vez
  for (let i = 0; i < 24 + mais; i++) { j.quadro(1 / 60); if (i % 8 === 0) await livre(); }
  if (foto?.lado != null) { const o = g().me.pos, fr = cam.position.clone().set(0, 0, -1).applyQuaternion(cam.quaternion), y = fr.clone().set(0, 1, 0), d = fr.clone().cross(y).normalize();
    fr.y = 0; fr.normalize(); cam.position.copy(o).addScaledVector(d, foto.lado).addScaledVector(fr, foto.frente).addScaledVector(y, foto.alto); cam.up.set(0, 1, 0); cam.lookAt(o.clone().addScaledVector(d, foto.olhar ?? 0)); cam.updateMatrixWorld(); }
  desviar(); for (let i = 0; i < 4; i++) palco.render(); return `${quando} ${achou}, quedas ${q.eu.kills}`;
};
