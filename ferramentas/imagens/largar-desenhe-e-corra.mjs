// Leva o Desenhe e Corra ate a largada, um quadro por vez e na imagem mais bonita. Usado pelas fotos, artes e trailer.
/** `h`: o que vai no endereco. dia=1 e uma pista ao meio-dia; dia=3, uma ao entardecer. */
export async function largar(p, base, h) {
  await p.goto('about:blank'); await p.goto(`${base}#manual&bonito&${h}`); await p.waitForFunction(() => window.__jogo, null, { timeout: 60000 });
  await p.evaluate(async () => {
    window.__t = 1000; window.__andar = n => { for (let i = 0; i < n; i++) __quadro(window.__t += 1000 / 30); };
    const j = window.__jogo, espera = ms => new Promise(ok => setTimeout(ok, ms)); await j.carregarJogo(); __andar(1);
    document.getElementById('jogar').click();
    for (let i = 0; i < 900 && j.jogo?.phase !== 'race'; i++) { __andar(4); if (j.jogo?.phase === 'reveal' && i % 10 === 9) dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); await espera(30); }
    if (j.jogo?.phase !== 'race') throw new Error('nao largou: ' + j.jogo?.phase);
  });
}
/** Corre `seg` segundos sozinho e assenta a imagem. */
export const correr = (p, seg) => p.evaluate(s => { __jogo.robo(s); __andar(4); }, seg);
/** So o cenario: some com placar e menus. */
export const limpar = p => p.addStyleTag({ content: '#hud,#aviso-tempo,#tela,#recado,#toque,.pph,.pph *,.touch{visibility:hidden!important}' });
/** Um pedaco de papel com o traco da pista, colado no canto da foto: a ideia do jogo em uma imagem so. */
export const colarPapel = (p, { x, y, largura, giro = -5 }) => p.evaluate(({ x, y, largura, giro }) => {
  const l = __jogo.folha.track.sheetLine, a = l.map(q => q.x ?? q[0]), b = l.map(q => q.y ?? q[1]), [x0, x1, y0, y1] = [Math.min(...a), Math.max(...a), Math.min(...b), Math.max(...b)], k = Math.min(240 / (x1 - x0), 150 / (y1 - y0));
  const ponto = i => `${(150 + (a[i] - (x0 + x1) / 2) * k).toFixed(1)} ${(100 + (b[i] - (y0 + y1) / 2) * k).toFixed(1)}`, d = document.createElement('div');
  d.style.cssText = `position:fixed;z-index:98;left:${x}px;top:${y}px;width:${largura}px;transform:rotate(${giro}deg);filter:drop-shadow(0 ${largura * .02}px ${largura * .035}px #0008)`;
  d.innerHTML = `<svg viewBox="0 0 300 200" style="display:block;width:100%"><path fill="#f4f5f0" d="M0 0h300v200H0z"/><path stroke="#c4dbe6" d="${[...Array(15)].map((_, i) => `M${i * 20 + 10} 0v200`).join('')}${[...Array(10)].map((_, i) => `M0 ${i * 20 + 10}h300`).join('')}"/><path d="M${l.map((_, i) => ponto(i)).join('L')}Z" fill="none" stroke="#2f3238" stroke-width="5" stroke-linejoin="round"/><circle cx="${ponto(0).split(' ')[0]}" cy="${ponto(0).split(' ')[1]}" r="8" fill="#d7141a"/></svg>`;
  document.body.append(d);
}, { x, y, largura, giro });
