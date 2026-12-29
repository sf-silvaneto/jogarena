// Partida da Jogarena: abertura com demonstracao, inicio, fim e aviso para o portal.
Object.assign(G, { demo: true, semente: 1, novoRecorde: false, inicioMs: 0, doDia: false, ultima: null, encerrou: false, alvo: 0 });

function avisarPortal(msg) {
  if (window.parent === window) return;
  try { window.parent.postMessage(Object.assign({ origem: 'jogarena', jogo: 'defenda-o-fogo' }, msg), location.origin); } catch (e) {}
}
function sortearSemente() { return HASH.seed ? +HASH.seed : 1 + Math.floor(Math.random() * 999999); }

// Desafio do dia: muda a meia-noite de Brasilia. A mesma conta existe em site/src/desafio.ts.
function sementeDoDia() { return Math.floor((Date.now() - 3 * 3600000) / 86400000); }
const META = Math.min(999, Math.max(0, Math.floor(+HASH.meta) || 0));
const feitosDaPartida = () => ({ chefes: G.chefes, abates: G.slain, limpas: G.limpas, voadores: G.voadores || 0, torres: G.tipos ? G.tipos.size : 0, maximas: G.maximas || 0 });
let missoes = null;
/** Confere as estrelas do dia ou as missoes. O recado e curto porque a letra em pixel e larga; o nome da missao aparece na pausa e no resultado. */
function verMissoes(fim) {
  if (!missoes || G.demo) return;
  const m = missoes.ver(Math.max(1, waveNumber()), feitosDaPartida, fim); if (m && !fim) UI.banner(m.split('!')[0] + '!', 2.2);
}
// Chamada a cada onda, para nao perder o dia de quem sai antes do fim.
function guardarDesafio(r) {
  const a = ALBUM.registrar('defenda-o-fogo', r.onda, G.doDia ? r.semente : null, feitosDaPartida()); verMissoes(true);
  G.album = Object.assign(a, { novas: G.album.novas.concat(a.novas) });
}
/** Semente de um desafio que ja passou. As sorteadas ficam longe destes numeros. */
function deOutroDia() { const s = +HASH.seed, hoje = sementeDoDia(); return s < hoje && s > hoje - 400; }
function iniciarPartida() {
  if (G.phase !== 'crumble' && G.phase !== 'rise') startCrumble();
  G.demo = false; G.paused = false; G.speed = 1; G.slowmo = 0; G.level = 0; G.press = 1; G.advance = false; G.slain = 0; G.novoRecorde = false; G.seen = {}; G.ultima = null; G.encerrou = false; G.chefes = G.limpas = G.voadores = G.maximas = 0; G.tipos = new Set(); G.vazou = false;
  G.album = { novas: [] }; G.semente = sortearSemente(); G.boardSeed = G.semente; G.boardIndex = 0; BIOME.start = G.semente % BIOMES.length;
  G.lives = G.maxLives; G.gold = 300; UI.novaPartida(); G.k = 0;
  G.inicioMs = Date.now(); G.doDia = G.semente === sementeDoDia(); // vale o dia em que a partida comecou
  G.alvo = META ? META + 1 : G.doDia ? ALBUM.desafioDe('defenda-o-fogo', G.semente).meta : 0; // a onda que o painel mostra como meta
  RANK.comecar(); RANK.contar(); ALBUM.comecou('defenda-o-fogo'); missoes.comecar();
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
    const el = $('tela'), jogar = () => { if (!T.aberta || TEMPO.naTela()) return; if (!TUTORIAL.visto) { primeira(); return; } T.aberta = false; el.hidden = true; if (!AU.ready) AU.unlock(); iniciarPartida(); };
    const primeira = () => TUTORIAL.primeira(jogar, META, +HASH.seed === sementeDoDia() ? +HASH.seed : 0);
    // O jogo escuta a janela inteira; sem isto, tocar no botao tambem mexeria na camera.
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'wheel', 'dblclick']) for (const c of [el, $('pausa'), $('tutorial')]) c.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    $('pausa').addEventListener('keydown', e => { if (!/^(p|m|escape)$/i.test(e.key)) e.stopPropagation(); });
    RANK.init(); TEMPO.init(); setasNasTelas(); missoes = MISSOES.criarMissoes('defenda-o-fogo', +HASH.seed === sementeDoDia() || deOutroDia() ? +HASH.seed : 0);
    $('continuar').addEventListener('click', () => { G.paused = false; });
    $('jogar').addEventListener('click', jogar);
    if (G.best > 0) { $('recorde').textContent = 'Seu recorde: onda ' + G.best; $('recorde').hidden = false; }
    if (META) $('tela-texto').textContent = 'Você foi desafiado! Passe da onda ' + META + ' neste mesmo mapa.' + ALBUM.cartaNoConvite('defenda-o-fogo', +HASH.seed);
    else if (+HASH.seed === sementeDoDia()) $('tela-texto').textContent = 'Desafio do dia: chegue à onda ' + ALBUM.desafioDe('defenda-o-fogo', +HASH.seed).meta + ' neste mapa e ganhe a carta de hoje, ' + ALBUM.cartaDoDia(+HASH.seed).nome + '.';
    else if (deOutroDia()) $('tela-texto').textContent = 'Desafio de outro dia: o mapa é o mesmo, mas não dá mais carta.';
    ALBUM.colorir($('tela-texto'));
    // Quem vem do portal ja escolheu jogar. O som liga no primeiro toque (audioGesture, em 72-ui.js).
    const semTempo = TEMPO.naTela();
    if (HASH.direto && !semTempo && !TUTORIAL.visto) { primeira(); return; }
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
    const frase = ALBUM.fraseDoResultado('defenda-o-fogo', G.album); $('ganhou').hidden = !frase; $('ganhou').firstChild.textContent = frase + ' ';
    $('desafiar').href = ALBUM.conviteDoFogo(r.onda, r.semente); $('desafiar').hidden = !G.doDia || (G.encerrou && r.onda < 2); RANK.oferecer(r);
    $('jogar').textContent = 'Jogar de novo'; $('tela').hidden = false; T.aberta = true; $(TEMPO.naTela() ? 'voltar' : 'jogar').focus({ preventScroll: true });
  };
  return T;
})();
