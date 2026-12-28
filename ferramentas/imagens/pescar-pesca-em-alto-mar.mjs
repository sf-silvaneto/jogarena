// Abre a Pesca em Alto-Mar na versao de teste e monta uma cena para foto. Precisa de placa de video (WebGPU).
export async function abrirMar(p, base) {
  await p.goto(base + '#manual'); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 150000 });
  await p.click('#escolha button:last-child'); await p.click('#jogar');
}
/** roteiro e semente: a pescaria do dia. quando: ate onde o robo pesca (lanca, boia, briga, cartao). camera: [x,y,z, olhaX,olhaY,olhaZ] solta a camera. baleia: ['blow' ou 'flukeUp', distancia x, altura, distancia z]. peixe: [especie, kg], so ele na tela. vira: gira a pessoa. */
export async function cenaDoMar({ roteiro = 0, semente = 3, quando = '', forca = .5, camera = null, vira = 0, inclina = 0, hora = null, mar = null, nuvens = null, hud = false, baleia = null, peixe = null, onde = null, assenta = 40 }) {
  const j = window.__jogo, a = j.app, g = a.game; a.setRenderScale(1); a.freeCam = false; document.querySelectorAll('[style*=visibility]').forEach(e => { e.style.visibility = ''; }); g.hud?.hideCatch(); j.ir(roteiro, semente);
  a.tempo({ ...(hora !== null && { hora }), ...(mar && { mar }), ...(nuvens !== null && { nuvens }) }); if (onde) a.colocar(onde);
  const quadro = async n => { for (let i = 0; i < n; i++) { j.avancar(1 / 30); if (i % 2) await new Promise(r => setTimeout(r)); } };
  a.player.yaw += vira; a.player.pitch = inclina; await quadro(6);
  if (baleia) { const b = a.whale.brain, [quando, dx, y, dz] = baleia; for (let i = 0; i < 40000 && !(b[quando] > .75); i++) a.whale.update(1 / 30, a.camera); const w = b.position; camera = [w.x + dx, y, w.z + dz, w.x, 1, w.z]; }
  const robo = j.criarRobo({ cartao: 99 }), pronto = { lanca: () => g.rod.state === 'flying', boia: () => g.bite?.phase === 'take', briga: () => g.fight && g.fight.tension > forca && g.fight.distance < 16, cartao: () => g.hud.catchOpen, '': () => true }[quando];
  for (let i = 0; i < 4000 && !pronto(); i++) { robo(1 / 30); j.avancar(1 / 30); if (i % 3 === 2) await new Promise(r => setTimeout(r)); }
  document.querySelectorAll(hud ? '#recado,#conselho,#aviso-tempo' : '#hud,#aviso-tempo').forEach(e => { e.style.visibility = 'hidden'; });
  if (camera) { const [x, y, z, ...o] = camera; a.freeCam = true; a.passeio = (_, c) => { c.position.set(x, y, z); c.lookAt(...o); }; }
  // so o peixe, sem as letras do cartao
  if (peixe) { g.state.addFish(peixe[0], peixe[1], 9); const i = g.state.lastCatch; g.hud.showCatch(i, 99999); document.querySelectorAll('.gm-catch-top,.gm-catch-bottom,.gm-map,#acao,.placar,#resta,#pausar,.gm-purse').forEach(e => { e.style.visibility = 'hidden'; }); }
  for (let i = 0; i < assenta; i++) { if (quando) robo(1 / 60); j.avancar(1 / 60); await new Promise(r => requestAnimationFrame(r)); }
  return JSON.stringify(j.estado()).slice(0, 90);
}
