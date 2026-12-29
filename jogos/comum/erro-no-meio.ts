// Rede de seguranca: um erro que se repete a cada quadro congelaria o jogo sem explicar nada.
// O Defenda o Fogo recebe este arquivo pela montagem (construir-defenda-o-fogo.mjs); por isso, sem import aqui.

let primeiro: unknown;
/** Um erro solto passa, e o jogo segue. Dez, com menos de 2 segundos entre um e outro, param a partida. */
export function protegerQuadro(quadro: (agora: number) => void, falhar: () => void): (agora: number) => void {
  let erros = 0, ultimo = 0, parou = false;
  return agora => {
    if (parou) return;
    if (erros && agora - ultimo > 2000) erros = 0;
    try { quadro(agora); } catch (e) {
      if (!erros) { console.error(e); primeiro = e; }
      ultimo = agora;
      if (++erros >= 10) { parou = true; falhar(); }
    }
  };
}

/** Guarda o que der e mostra as duas saidas. Nada aqui pode depender do jogo, que ja quebrou. */
export function pararComAviso(motivo: 'erro' | 'video', guardar: () => void): void {
  if (document.getElementById('deu-erro')) return;
  // public/estado.js conta a parada para o painel do dono.
  window.dispatchEvent(new CustomEvent('jogarena:erro', { detail: { tipo: motivo === 'video' ? 'video' : 'parou', erro: primeiro } }));
  let guardou = true;
  try { guardar(); } catch (e) { guardou = false; console.error(e); }
  const caixa = document.createElement('section'); caixa.id = 'deu-erro'; caixa.setAttribute('role', 'alert');
  caixa.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:99;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding:24px max(24px,min(64px,6vw));box-sizing:border-box;overflow-y:auto;text-align:left;background:#0d0a14;color:#fff;font:500 17px/1.4 Rubik,system-ui,sans-serif;touch-action:manipulation';
  caixa.innerHTML = '<h2 style="margin:0;max-width:11em;color:#fff;font:800 34px/1.05 Rubik,system-ui,sans-serif"></h2><p style="margin:10px 0 18px;max-width:24em"></p><button type="button" style="width:min(100%,380px);min-height:50px;padding:0 20px;border:0;border-radius:12px;background:#ffc933;color:#1c0b28;font:650 21px/1.2 Rubik,system-ui,sans-serif;text-align:left;cursor:pointer">Abrir de novo</button><a href="/" style="display:flex;align-items:center;box-sizing:border-box;width:min(100%,380px);min-height:50px;margin-top:2px;padding:0 20px;color:#fff;font:650 21px/1.2 Rubik,system-ui,sans-serif;text-decoration:none">Sair</a>';
  caixa.querySelector('h2')!.textContent = motivo === 'video' ? 'O aparelho parou de mostrar o jogo' : 'Algo deu errado nesta partida';
  caixa.querySelector('p')!.textContent = (guardou ? 'Seus recordes e cartas estão guardados. ' : '') + (motivo === 'video' ? 'Feche outros aplicativos ou abas e abra o jogo de novo.' : 'Abra o jogo de novo para começar outra.');
  // Os jogos escutam a janela inteira; sem isto, eles pegariam o toque e as teclas destes botoes.
  for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'keydown', 'keyup', 'wheel']) caixa.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  // Com o foco fora do aviso, as teclas chegariam ao jogo parado. O navegador continua com o Tab e o Enter dele.
  for (const ev of ['keydown', 'keyup']) window.addEventListener(ev, e => e.stopImmediatePropagation(), true);
  for (const e of [...document.body.children]) e.setAttribute('inert', '');
  const botao = caixa.querySelector('button')!; botao.addEventListener('click', () => location.reload());
  document.body.classList.remove('sem-seta'); document.body.append(caixa); botao.focus();
}
