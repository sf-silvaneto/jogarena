// Leva a Trinca do Totó ate a cena da foto: usado pelas fotos, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so o desenho na tela. */
export async function abrirTabuleiro(p, base) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 60000 });
  await p.addStyleTag({ content: '#hud,#barra,#tela,#veu,#aviso-tempo{visibility:hidden!important}html,body{background:#1f6b2e}' });
}
/**
 * Roda dentro da pagina.
 * fase: qual, contada do zero. n: jogadas do robo antes. poe: [coluna, linha, item] de cada peca trocada: numero (bola, esquilo, gato, meia, poodle, graveto, brinquedo), 'linha', 'coluna', 'bomba' ou 'dourado'.
 * faz: 'disparar', 'pedir', 'cansar' ou [coluna, linha, coluna, linha] da troca; seg: segundos depois dela. humor: a cara do Toto.
 * frente: Toto na frente do tabuleiro, a direita. desvio: quanto o tabuleiro vai para a direita, em partes da tela. foco: [quem, zoom, dx, dy], em volta do 'toto', do 'quadro' ou de uma casa [coluna, linha]; dx e dy sao partes da tela.
 */
export const cenaDoTabuleiro = async ({ fase = 0, n = 0, poe = [], faz, seg = 0, frente = false, desvio = 0, humor, foco }) => {
  const J = __jogo, D = J.tela.dan, andar = s => { for (let i = 0; i < s * 60; i++) J.avancar(1 / 60); };
  document.querySelectorAll('#cena,#letras').forEach(e => { e.style.transform = ''; }); J.fase(fase); const zoom = foco?.[1] ?? 1;
  const medir = () => { J.tela.medir({ l: innerWidth, a: innerHeight, nitidez: zoom * devicePixelRatio, topo: innerHeight * .02, pe: innerHeight * .02, esq: 0, dir: 0, placar: innerHeight * .1, barra: 0, rico: true, titulo: frente ? 0 : -1 }); J.tela.lugares.bx += innerWidth * desvio; };
  medir(); await J.tela.vestir(); J.parar(); andar(2.5); if (n) { J.robo(n, 0); andar(1); } document.getElementById('cartao').className = '';
  const T = D.partida.tab, COL = 7;
  for (const [x, y, qual] of poe) {
    const i = y * COL + x, q = T.pecas[i]; if (!q) continue; const tipo = q.item.tipo ?? 0, item = qual === 'dourado' ? { e: 'dourado' } : typeof qual === 'number' ? { e: 'peca', tipo: qual, poder: '' } : Array.isArray(qual) ? { e: 'peca', tipo: qual[0], poder: qual[1] } : { e: 'peca', tipo, poder: qual };
    T.pecas[i] = { id: q.id, item }; D.pecas.find(p => p.id === q.id).item = item;
  }
  if (faz === 'disparar') { J.encherMedidor(); D.disparar(); } else if (faz === 'pedir') { const p = D.partida; p.tab.pontos = Math.round(p.alvos()[0].precisa * .9); p.tab.carga = 0; p.restam = 1; const j = J.acharJogada(); D.trocar(j.a, j.b); for (let i = 0; i < 1200 && D.fase.e !== 'pede'; i++) J.avancar(1 / 60); }
  else if (Array.isArray(faz)) D.trocar(faz[1] * COL + faz[0], faz[3] * COL + faz[2]);
  if (humor) { J.tela.toto.descansar(humor); J.tela.toto.reagir(humor, 9); } andar(seg); medir(); await J.tela.vestir(); J.desenhar();
  if (foco) {
    const [quem, z, dx = 0, dy = 0] = foco, L = J.tela.lugares, c = quem === 'toto' ? J.tela.toto.cabeca : quem === 'quadro' ? { x: L.bx + L.c * 3.5, y: L.by + L.c * (L.linhas[0] + L.linhas[1] + 1) / 2 } : J.naTela(quem[1] * COL + quem[0]);
    const dentro = (v, t) => Math.min(0, Math.max(t - t * z, v)), tx = dentro(innerWidth * (.5 + dx) - c.x * z, innerWidth), ty = dentro(innerHeight * (.5 + dy) - c.y * z, innerHeight);
    document.querySelectorAll('#cena,#letras').forEach(e => { e.style.transformOrigin = '0 0'; e.style.transform = `translate(${tx}px,${ty}px) scale(${z})`; });
  }
  await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))); return `${D.fase.e}, ${D.partida.pontos} pontos`;
};
