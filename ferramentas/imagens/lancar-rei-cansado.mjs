// Leva Rei Cansado ate um momento do jogo, para as fotos, as cartas e o trailer. A pagina ja precisa estar aberta em um jogo de teste.

/** Abre o jogo na abertura. */
export async function abrirRei(p, base) {
  await p.goto(base + '#manual'); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 180000 });
}

/** modo: desafios ou partida. linha: italiana ou louco. n: quantas jogadas da linha. marca: a casa escolhida, para os alvos aparecerem. Roda dentro da pagina. */
export function cenaDoRei({ modo = 'partida', linha = 'italiana', n = 0, marca = null, resolve = 0 }) {
  const casa = t => (Number(t[1]) - 1) * 8 + t.charCodeAt(0) - 97;
  const LINHAS = {
    italiana: 'e2e4,e7e5,g1f3,b8c6,f1c4,f8c5,c2c3,g8f6,d2d4,e5d4,c3d4,c5b4,b1c3,f6e4,e1g1,b4c3,d4d5,c3f6,f1e1,c6e7,e1e4,d7d6,c1g5,f6g5,f3g5,h7h6',
    louco: 'f2f3,e7e5,g2g4,d8h4',
  };
  const j = __jogo, clicar = s => document.querySelector(s).click(), passar = s => { for (let i = 0; i < s * 30; i++) j.avancar(1 / 30); };
  clicar(`[data-modo=${modo}]`); clicar('[data-rival=amigo]');
  clicar(j.estado().fase === 'jogo' ? '#recomecar' : '#jogar'); const ok = document.getElementById('tt-ok'); if (ok?.checkVisibility()) ok.click(); passar(.5);
  if (modo === 'desafios') {
    for (let i = 0; i < 600 && j.estado().resolvidos < resolve; i++) { const e = j.estado(); if (e.daPessoa && !e.esperando) { const m = j.certa(); j.escolher(m.de); j.escolher(m.para); if (m.vira) clicar(`#promo [data-peca=${m.vira}]`); } passar(.25); }
    passar(2); if (marca === null) marca = j.certa().de;
  } else for (const t of LINHAS[linha].split(',').slice(0, n)) { j.escolher(casa(t)); j.escolher(casa(t.slice(2))); passar(.7); }
  if (marca !== null) j.escolher(typeof marca === 'string' ? casa(marca) : marca);
  passar(.3); j.justo(); document.querySelectorAll('#hud,#tela,#aviso-tempo').forEach(e => { e.style.visibility = 'hidden'; });
  return `${modo}: ${j.estado().lances} jogadas`;
}
