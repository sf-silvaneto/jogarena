// Poe Pula-Pula nas Nuvens em uma cena escolhida, para as fotos, as cartas e o trailer.
export async function abrirCorrida(p, base) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
  await p.addStyleTag({ content: '#hud,#tela,#toque,#pausa,#tutorial,#aviso{display:none!important}' });
}
/**
 * Roda dentro da pagina. podio: os tres monstrinhos da abertura. Senao, corre a pista ate passar do ponto `ate` (0 a 1 do caminho),
 * ou por `seg` segundos, e pula `pulo` segundos antes da foto.
 */
export function cenaDaCorrida({ podio = false, lado = false, pista = 0, bicho = 0, ate = 0, seg = 0, pulo = 0 }) {
  const J = window.__jogo;
  if (podio) { J.podio(bicho, 2.2, !lado); return 'podio'; }
  J.escolher(pista); document.getElementById('jogar').click(); document.getElementById('tt-ok')?.click();
  // Ja no meio de outra corrida: recomeca.
  if (J.estado().fase === 'jogo' && (J.estado().tempo > 0 || J.estado().pista !== pista)) { document.getElementById('pausar').click(); document.getElementById('recomecar').click(); }
  const passar = s => { for (let i = 0; i < s * 30; i++) J.avancar(1 / 30); J.desenhar(); };
  const robo = s => { J.robo(s); J.desenhar(); };
  robo(seg);
  for (let i = 0; i < 600 && J.estado().andou < ate && J.estado().fase === 'jogo'; i++) robo(.1);
  if (pulo) { J.pular(); passar(pulo); }
  J.mirar(); J.avancar(1 / 30); J.desenhar();
  return `${pista} ${Math.round(J.estado().andou * 100)}%`;
}
