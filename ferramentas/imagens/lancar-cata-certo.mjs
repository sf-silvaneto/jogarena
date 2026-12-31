// Leva Cata-Certo ate um momento do jogo, para as fotos, as cartas e o trailer. A pagina ja precisa estar aberta em um jogo de teste.

/** Abre o jogo na partida. */
export async function abrirCata(p, base) {
  await p.goto(base + '#manual&dia=1'); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 180000 });
  await p.locator('#jogar').click({ timeout: 60000 }); await p.locator('#tt-ok').click({ timeout: 800 }).catch(() => {});
}

/** seg: ate que segundo do turno o robo separa. solta: segundos finais sem separar, para os itens aparecerem juntos na esteira. Roda dentro da pagina. */
export function cenaDoCata({ seg = 12, solta = 2.5 }) {
  const j = __jogo, tempo = () => window.__state().t;
  if (j.estado().fase !== 'jogo' || tempo() > seg) { document.getElementById(j.estado().fase === 'jogo' ? 'recomecar' : 'jogar').click(); }
  for (let i = 0; i < 6000 && tempo() < seg && j.estado().fase === 'jogo'; i++) {
    j.avancar(1 / 30);
    const aula = window.__state().keyLesson;
    if (aula.key) { j.desenhar(); dispatchEvent(new KeyboardEvent('keydown', { key: String(aula.key), bubbles: true })); continue; }
    if (tempo() < seg - solta) { const e = window.__state(), it = e.items.find(q => q.id === e.focus && q.state === 'belt'); if (it) window.__sort(it.id, it.cat); }
  }
  j.desenhar();
  for (const el of document.querySelectorAll('#hud,#aviso-tempo,#recado,#hudL,#pausar,#route,#loupe,#slowLine,#keyTip,#log,#toast,#keyLesson')) el.style.visibility = 'hidden';
  return `${tempo().toFixed(1)} s, ${window.__state().items.length} itens na esteira`;
}
