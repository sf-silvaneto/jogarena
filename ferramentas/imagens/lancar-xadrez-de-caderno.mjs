// Leva Xadrez de Caderno ate um momento do jogo, para as fotos, as cartas e o trailer. A pagina ja precisa estar aberta em um jogo de teste.

/** Abre o jogo na abertura. */
export async function abrirXadrez(p, base) {
  await p.goto(base + '#manual'); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 180000 });
}

/** modo: problemas, chess ou xiangqi. linha: italiana, pastor ou chines. n: quantas jogadas da linha. marca: a casa escolhida, para os alvos aparecerem. Roda dentro da pagina. */
export function cenaDoXadrez({ modo = 'chess', linha = 'italiana', n = 0, marca = null, resolve = 0 }) {
  const casa = t => [t.charCodeAt(0) - 97, Number(t.slice(1)) - 1];
  const LINHAS = {
    italiana: 'e2 e4,e7 e5,g1 f3,b8 c6,f1 c4,f8 c5,c2 c3,g8 f6,d2 d4,e5 d4,c3 d4,c5 b4,b1 c3,f6 e4,e1 g1,b4 c3,d4 d5,c3 f6,f1 e1,c6 e7,e1 e4,d7 d6,c1 g5,f6 g5,f3 g5,h7 h6',
    pastor: 'e2 e4,e7 e5,f1 c4,b8 c6,d1 h5,g8 f6,h5 f7',
    chines: 'h3 e3,h10 g8,h1 g3,i10 h10,i1 h1,b10 c8,g4 g5,h8 h4,b1 c3,c7 c6,b3 a3,b8 a8',
  };
  const j = __jogo, clicar = s => document.querySelector(s).click(), passar = s => { for (let i = 0; i < s * 30; i++) j.avancar(1 / 30); };
  clicar(`[data-modo=${modo}]`); clicar('[data-rival=amigo]');
  clicar(j.estado().fase === 'jogo' ? '#recomecar' : '#jogar'); const ok = document.getElementById('tt-ok'); if (ok?.checkVisibility()) ok.click(); passar(.5);
  if (modo === 'problemas') {
    for (let i = 0; i < 400 && j.estado().resolvidos < resolve; i++) { const e = j.estado(); if (e.daPessoa && !e.esperando) { const m = j.certa(); j.escolher(m.from); j.escolher(m.to); } passar(.25); }
    passar(2); if (!marca) marca = j.certa().from;
  } else for (const par of LINHAS[linha].split(',').slice(0, n)) { const [a, b] = par.split(' ').map(casa); j.escolher(a); j.escolher(b); passar(.7); }
  if (marca) j.escolher(marca);
  passar(.3); j.justo(); document.querySelectorAll('#hud,#tela,#aviso-tempo').forEach(e => { e.style.visibility = 'hidden'; });
  return `${modo}: ${j.estado().lances} jogadas`;
}
