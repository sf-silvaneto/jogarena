// Leva Pingue-Pongue Relâmpago ate um momento do jogo, para as fotos, as cartas e o trailer. A pagina ja precisa estar aberta em um jogo de teste.

/** Abre o jogo na partida. */
export async function abrirPingue(p, base) {
  await p.goto(base + '#manual'); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 60000 });
  await p.locator('#jogar').click({ timeout: 60000 }); await p.locator('#tt-ok').click({ timeout: 800 }).catch(() => {});
}

/** tipo: 'saque', 'rali' (a bola indo para o outro lado, depois de vez rebatidas), 'cortada' ou 'volta' (a camera girando em torno da mesa). Roda dentro da pagina. */
export function cenaDoPingue({ tipo, vez = 3, seg = .1, camera = 'PRO', nivel }) {
  const j = __jogo, m = j.mesa, passo = () => j.robo(1 / 60);
  if (j.estado().fase !== 'jogo') document.getElementById('jogar').click();
  else { document.getElementById('pausar').click(); document.getElementById('recomecar').click(); }
  if (nivel) m.nivel = nivel;
  // Golpe forte e certeiro, para a bola sair como numa cortada.
  if (!m._r) { m._r = m._rebater.bind(m); m._rebater = (quem, onde) => { if (quem === 'PLAYER' && m.forte) m.playerSmoothVel.set(-3, 3, 0); return m._r(quem, onde); }; }
  m.forte = tipo === 'cortada'; m.camMode = camera; m.calmo = false;
  for (let i = 0; i < 45; i++) j.avancar(1 / 30);
  if (tipo === 'volta') { m.demo(); for (let i = 0; i < seg * 30; i++) j.avancar(1 / 30); }
  else if (tipo !== 'saque') {
    let batidas = 0, antes = null;
    for (let i = 0; i < 3000 && batidas < vez; i++) { passo(); if (m.lastHitBy !== antes) { antes = m.lastHitBy; if (antes === 'PLAYER' && m.phase === 'RALLY' && m.rallyCount > 0) batidas++; } }
    for (let i = 0; i < Math.round(seg * 60); i++) passo();
  }
  j.desenhar();
  for (const e of document.querySelectorAll('#hud,#aviso-tempo')) e.style.visibility = 'hidden';
}
