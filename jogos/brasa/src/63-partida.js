// Partida da Jogarena: abertura com demonstracao, inicio, fim e aviso para o portal.
Object.assign(G, { demo: true, semente: 1, novoRecorde: false, inicioMs: 0, doDia: false, ultima: null, encerrou: false, alvo: 0 });

function avisarPortal(msg) {
  if (window.parent === window) return;
  try { window.parent.postMessage(Object.assign({ origem: 'jogarena', jogo: 'brasa' }, msg), location.origin); } catch (e) {}
}
function sortearSemente() { return HASH.seed ? +HASH.seed : 1 + Math.floor(Math.random() * 999999); }

// Desafio do dia: muda a meia-noite de Brasilia. A mesma conta existe em site/src/desafio.ts.
function sementeDoDia() { return Math.floor((Date.now() - 3 * 3600000) / 86400000); }
const META = Math.min(999, Math.max(0, Math.floor(+HASH.meta) || 0));
// Chamada a cada onda, para nao perder o dia de quem sai antes do fim.
function guardarDesafio(r) {
  const a = ALBUM.registrar('brasa', r.onda, G.doDia ? r.semente : null, { chefes: G.chefes, abates: G.slain, limpas: G.limpas });
  G.album = Object.assign(a, { novas: G.album.novas.concat(a.novas) });
}
// O mesmo texto existe em site/src/desafio.ts.
function linkDoConvite(r) {
  const texto = 'Cheguei à onda ' + r.onda + ' no jogo Defenda o Fogo. Duvido você passar! https://jogarena.pages.dev/jogar/brasa/#semente=' + r.semente + '&meta=' + r.onda;
  return 'https://wa.me/?text=' + encodeURIComponent(texto);
}

function iniciarPartida() {
  if (G.phase !== 'crumble' && G.phase !== 'rise') startCrumble();
  G.demo = false; G.paused = false; G.speed = 1; G.slowmo = 0; G.level = 0; G.press = 1; G.advance = false; G.slain = 0; G.novoRecorde = false; G.seen = {}; G.ultima = null; G.encerrou = false; G.chefes = G.limpas = 0; G.vazou = false;
  G.album = { novas: [] }; G.semente = sortearSemente(); G.boardSeed = G.semente; G.boardIndex = 0; BIOME.start = G.semente % BIOMES.length;
  G.lives = G.maxLives; G.gold = 300; UI.novaPartida(); G.k = 0;
  G.inicioMs = Date.now(); G.doDia = G.semente === sementeDoDia(); // vale o dia em que a partida comecou
  G.alvo = META ? META + 1 : G.doDia ? ALBUM.desafioDe('brasa', G.semente).meta : 0; // a onda que o painel mostra como meta
  RANK.comecar(); RANK.contar(); ALBUM.comecou('brasa');
  avisarPortal({ tipo: 'inicio', semente: G.semente });
  setPhase('rise');
}
function encerrarPartida() {
  G.ultima = { onda: Math.max(1, waveNumber()), abates: G.slain, semente: G.semente, segundos: Math.round((Date.now() - G.inicioMs) / 1000), recorde: G.novoRecorde };
  guardarDesafio(G.ultima);
  avisarPortal(Object.assign({ tipo: 'fim' }, G.ultima));
}
/** Da pausa: guarda a onda, como em Encerrar, e comeca outra. As cartas ganhas aparecem no proximo resultado. */
function recomecarPartida() { encerrarPartida(); const novas = G.album.novas; iniciarPartida(); G.album.novas = novas; }
function mostrarResultado() { G.demo = true; UI.novaPartida(); TELA.resultado(G.ultima); }

const TELA = (() => {
  const $ = id => document.getElementById(id);
  const T = { aberta: true };
  T.init = () => {
    const el = $('tela'), jogar = () => { if (!T.aberta || TEMPO.naTela()) return; if (!TUTORIAL.visto()) { primeira(); return; } T.aberta = false; el.hidden = true; if (!AU.ready) AU.unlock(); iniciarPartida(); };
    const primeira = () => TUTORIAL.primeira(jogar, ALBUM.metaDaPartida('brasa', META, +HASH.seed === sementeDoDia() ? +HASH.seed : 0));
    // O jogo escuta a janela inteira; sem isto, tocar no botao tambem mexeria na camera.
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'wheel', 'dblclick']) for (const c of [el, $('pausa'), $('tutorial')]) c.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    for (const c of [el, $('pausa'), $('tutorial')]) c.addEventListener('keydown', e => { if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && MENU.andar(c, e.key === 'ArrowDown' ? 1 : -1)) { e.preventDefault(); e.stopPropagation(); } });
    $('pausa').addEventListener('keydown', e => { if (!/^(p|m|escape)$/i.test(e.key)) e.stopPropagation(); });
    let onde = ''; // so o mouse andando escolhe: parado, um menu que muda de altura nao troca o item
    for (const c of [el, $('pausa'), $('tutorial')]) c.addEventListener('pointermove', e => { const antes = onde; onde = e.screenX + ',' + e.screenY; const b = e.pointerType === 'mouse' && antes && antes !== onde && e.target.closest('.p-lista > button, .p-lista > a'); if (b) b.focus({ preventScroll: true }); });
    RANK.init(); TEMPO.init(); TUTORIAL.init();
    $('continuar').addEventListener('click', () => { G.paused = false; });
    $('jogar').addEventListener('click', jogar);
    if (G.best > 0) { $('recorde').textContent = 'Seu recorde: onda ' + G.best; $('recorde').hidden = false; }
    if (META) $('tela-texto').textContent = 'Você foi desafiado! Passe da onda ' + META + ' neste mesmo mapa.' + ALBUM.cartaNoConvite('brasa', +HASH.seed);
    else if (+HASH.seed === sementeDoDia()) $('tela-texto').textContent = 'Desafio do dia: chegue à onda ' + ALBUM.desafioDe('brasa', +HASH.seed).meta + ' neste mapa e ganhe a carta de hoje, ' + ALBUM.cartaDoDia(+HASH.seed).nome + '.';
    // Quem vem do portal ja escolheu jogar. O som liga no primeiro toque (audioGesture, em 72-ui.js).
    const semTempo = TEMPO.naTela();
    if (HASH.direto && !semTempo && !TUTORIAL.visto()) { primeira(); return; }
    if (HASH.direto && !semTempo) { T.aberta = false; iniciarPartida(); return; }
    el.hidden = false; $(semTempo ? 'voltar' : 'jogar').focus({ preventScroll: true });
  };
  T.pausa = () => { const v = G.paused && !G.demo, el = $('pausa'); if (el.hidden === v) { el.hidden = !v; if (v) TEMPO.abrirPausa(); } };
  T.resultado = r => {
    $('tela-titulo').textContent = 'Onda ' + r.onda; $('tela-titulo').classList.add('fim');
    // Quem escolheu parar nao perdeu: o texto fica neutro.
    const abates = r.abates < 1 ? 'Nenhum monstro caiu desta vez.' : 'Você derrubou ' + r.abates + (r.abates === 1 ? ' monstro.' : ' monstros.');
    $('tela-texto').textContent = G.encerrou ? 'Partida encerrada. ' + abates + (r.recorde ? ' É o seu novo recorde!' : '') : r.recorde ? 'Novo recorde! O fogo apagou, mas você foi mais longe do que nunca.' : 'O fogo apagou. ' + abates;
    if (META && r.semente === +HASH.seed) $('tela-texto').textContent = r.onda > META ? 'Desafio vencido! Você passou da onda ' + META + '.' : r.onda === META ? 'Empatou na onda ' + META + '. Falta uma para vencer o desafio.' : G.encerrou ? 'Você parou na onda ' + r.onda + '. Para vencer o desafio, passe da onda ' + META + '.' : 'O fogo apagou antes da onda ' + META + '. Tente de novo!';
    $('recorde').textContent = 'Seu recorde: onda ' + G.best; $('recorde').hidden = !(G.best > 0);
    const frase = ALBUM.fraseDoResultado('brasa', G.album); $('ganhou').hidden = !frase; $('ganhou').firstChild.textContent = frase + ' ';
    $('desafiar').href = linkDoConvite(r); $('desafiar').hidden = G.encerrou && r.onda < 2; RANK.oferecer(r);
    $('jogar').textContent = 'Jogar de novo'; $('tela').hidden = false; T.aberta = true; $(TEMPO.naTela() ? 'voltar' : 'jogar').focus({ preventScroll: true });
  };
  return T;
})();
