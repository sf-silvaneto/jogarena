// Partida da Jogarena: abertura com demonstracao, inicio, fim e aviso para o portal.
Object.assign(G, { demo: true, semente: 1, novoRecorde: false, inicioMs: 0, ultima: null });

function avisarPortal(msg) {
  if (window.parent === window) return;
  try { window.parent.postMessage(Object.assign({ origem: 'jogarena', jogo: 'brasa' }, msg), location.origin); } catch (e) {}
}
function sortearSemente() { return HASH.seed ? +HASH.seed : 1 + Math.floor(Math.random() * 999999); }

function iniciarPartida() {
  if (G.phase !== 'crumble' && G.phase !== 'rise') startCrumble();
  G.demo = false; G.paused = false; G.speed = 1; G.slowmo = 0; G.level = 0; G.press = 1; G.advance = false; G.slain = 0; G.novoRecorde = false; G.seen = {}; G.ultima = null;
  G.semente = sortearSemente(); G.boardSeed = G.semente; G.boardIndex = 0; BIOME.start = G.semente % BIOMES.length;
  G.lives = G.maxLives; G.gold = 300; UI.novaPartida(); G.k = 0;
  G.inicioMs = Date.now();
  avisarPortal({ tipo: 'inicio', semente: G.semente });
  setPhase('rise');
}
function encerrarPartida() {
  G.ultima = { onda: Math.max(1, waveNumber()), abates: G.slain, semente: G.semente, segundos: Math.round((Date.now() - G.inicioMs) / 1000), recorde: G.novoRecorde };
  avisarPortal(Object.assign({ tipo: 'fim' }, G.ultima));
}
function mostrarResultado() { G.demo = true; UI.novaPartida(); TELA.resultado(G.ultima); }

const TELA = (() => {
  const $ = id => document.getElementById(id);
  const T = { aberta: true };
  T.init = () => {
    const el = $('tela'), jogar = () => { if (!T.aberta) return; T.aberta = false; el.hidden = true; if (!AU.ready) AU.unlock(); iniciarPartida(); };
    // O jogo escuta a janela inteira; sem isto, tocar no botao tambem mexeria na camera.
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'wheel', 'dblclick']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    $('jogar').addEventListener('click', jogar);
    if (G.best > 0) { $('recorde').textContent = 'Seu recorde: onda ' + G.best; $('recorde').hidden = false; }
    el.hidden = false; $('jogar').focus({ preventScroll: true });
  };
  T.resultado = r => {
    $('tela-titulo').textContent = 'Onda ' + r.onda; $('tela-titulo').classList.add('fim');
    $('tela-texto').textContent = r.recorde ? 'Novo recorde! O fogo apagou, mas você foi mais longe do que nunca.' : 'O fogo apagou. Você derrubou ' + r.abates + (r.abates === 1 ? ' monstro.' : ' monstros.');
    $('recorde').textContent = 'Seu recorde: onda ' + G.best; $('recorde').hidden = false;
    $('jogar').textContent = 'Jogar de novo'; $('tela').hidden = false; T.aberta = true; $('jogar').focus({ preventScroll: true });
  };
  return T;
})();
