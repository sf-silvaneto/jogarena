// Leva Pedra no Rio ate um momento do jogo, para as fotos, as cartas e o trailer. A pagina ja precisa estar aberta em um jogo de teste.

/** Abre o jogo na partida, com as pedras raras liberadas e a pedra pedida na mao. */
export async function abrirPedra(p, base, pedra = 'sun') {
  await p.addInitScript(id => { localStorage.setItem('pedra-no-rio.melhor', '40'); localStorage.setItem('pedra-no-rio.pedra', id); }, pedra);
  await p.goto(base + '#manual'); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 60000 });
  await p.locator('#jogar').click({ timeout: 60000 }); await p.locator('#tt-ok').click({ timeout: 800 }).catch(() => {});
}

/** tipo: 'mira' (carregando na margem), 'voo' (seg segundos depois de soltar) ou 'pedras' (a colecao aberta). Roda dentro da pagina. */
export function cenaDaPedra({ tipo, seg = .6, angulo = 20, pedra }) {
  const passar = s => { for (let i = 0; i < Math.round(s * 30); i++) __jogo.avancar(1 / 30); };
  const tecla = (tipo, code) => dispatchEvent(new KeyboardEvent(tipo, { code }));
  // Termina o arremesso que estiver no ar e comeca um novo: as cartas usam a mesma pagina, uma depois da outra.
  for (let i = 0; i < 600 && !['mirar', 'andar', 'depois'].includes(__jogo.estado().momento); i++) { if (__jogo.estado().momento === 'carregar') tecla('keyup', 'Space'); passar(1 / 30); }
  if (__jogo.estado().fase === 'fim') document.getElementById('jogar').click(); else if (__jogo.estado().momento === 'depois') document.getElementById('proximo').click();
  if (pedra !== undefined) { document.getElementById('pedra').click(); document.querySelectorAll('#grade button')[pedra].click(); document.getElementById('usar').click(); }
  passar(1.6); for (let i = __jogo.estado().angulo; i !== angulo; i += Math.sign(angulo - i)) tecla('keydown', i < angulo ? 'ArrowUp' : 'ArrowDown');
  if (tipo === 'pedras') { document.getElementById('pedra').click(); passar(.5); return; }
  tecla('keydown', 'Space'); passar(tipo === 'mira' ? .9 : 1.08);
  if (tipo === 'voo') { tecla('keyup', 'Space'); passar(seg); }
  __jogo.desenhar();
  for (const e of document.querySelectorAll('#hud,#aviso-tempo')) e.style.visibility = 'hidden';
}
