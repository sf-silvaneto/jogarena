// O mesmo menu em todos os jogos: Esc abre e fecha, as setas andam, Encerrar pergunta antes. O Defenda o Fogo confere o dele em testar-defenda-o-fogo.mjs.
export const ORDEM = 'continuar,recomecar,encerrar,como-pausa';
/** Os botoes a vista, na ordem da tela, e o nome da saida. */
export const lerMenu = p => p.evaluate(() => { const l = [...document.querySelectorAll('#pausa button, #pausa a')].filter(e => e.checkVisibility()); return { ids: l.slice(0, 4).map(e => e.id).join(), saida: l[4]?.textContent, foco: document.activeElement.id }; });
const seta = p => p.evaluate(() => ['body', 'canvas', '#pausar', '#continuar'].map(s => getComputedStyle(document.querySelector(s)).cursor));
/** O volume vai de 0 a 100%, pelo teclado e pelo toque; o zero desliga, e a tecla M volta ao de antes. Com a pausa aberta. */
export async function conferirVolume(p, exigir) {
  // Computador com janela baixa: o som e as opcoes cabem sem rolar. A tela cheia liga e desliga pela chave, sem sair da pausa.
  const janela = p.viewportSize();
  if (janela.width >= 900) {
    for (const height of [599, 720]) { await p.setViewportSize({ width: 1280, height }); const sobra = await p.evaluate(() => { const d = document.querySelector('#pausa>div'); return d.scrollHeight - d.clientHeight; }); exigir(sobra <= 1, `a pausa nao cabe em 1280x${height}: sobram ${sobra} px`); }
    await p.setViewportSize(janela);
    if (await p.evaluate(() => document.fullscreenEnabled)) {
      const cheia = quer => p.waitForFunction(q => !!document.fullscreenElement === q && document.getElementById('tela-cheia').getAttribute('aria-pressed') === String(q), quer, { timeout: 60000, polling: 100 }).catch(() => { throw new Error(`a chave Tela cheia nao ${quer ? 'liga' : 'desliga'}`); });
      await p.click('#tela-cheia'); await cheia(true); await p.click('#tela-cheia'); await cheia(false); exigir(await p.isVisible('#pausa'), 'a tela cheia fechou a pausa');
      // O F11 apertado no jogo liga a mesma tela cheia, e a chave desliga.
      await p.keyboard.press('F11'); await cheia(true); exigir(await p.isVisible('#pausa') && !(await p.textContent('#tela-cheia')).includes('Para sair'), 'o F11 fechou a pausa, ou a chave ainda manda apertar F11');
      await p.click('#tela-cheia'); await cheia(false); exigir(await p.isVisible('#pausa'), 'desligar a tela cheia do F11 fechou a pausa');
      // Quem ja chegou em tela cheia, pelo navegador: a chave aparece ligada e diz como sair.
      const c = await p.context().newCDPSession(p), { windowId } = await c.send('Browser.getWindowForTarget'), janelaCheia = windowState => c.send('Browser.setWindowBounds', { windowId, bounds: { windowState } });
      const f11 = quer => p.waitForFunction(q => { const b = document.getElementById('tela-cheia'); return b.getAttribute('aria-pressed') === String(q) && b.textContent.includes('Para sair') === q; }, quer, { timeout: 20000, polling: 100 }).catch(() => { throw new Error(`com F11, a chave Tela cheia nao ${quer ? 'liga' : 'desliga'}`); });
      await janelaCheia('fullscreen'); await f11(true); await janelaCheia('normal'); await f11(false); await c.detach();
    }
  }
  const ler = () => p.evaluate(() => [document.getElementById('volume').value, document.getElementById('volume-valor').textContent, document.getElementById('som').getAttribute('aria-pressed'), document.getElementById('volume-inicio').value, localStorage.getItem('jogarena.volume'), localStorage.getItem('jogarena.mudo')].join());
  const ver = async (certo, quando) => { const v = await ler(); exigir(v === certo, `volume ${quando}: esperava ${certo}, veio ${v}`); };
  await p.focus('#volume'); await p.keyboard.press('Home'); await p.keyboard.press('End'); await ver('100,100%,true,100,100,0', 'no fim'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await ver('90,90%,true,90,90,0', 'com a seta');
  await p.keyboard.press('Home'); await ver('0,0%,false,0,90,1', 'no zero'); await p.keyboard.press('m'); await ver('90,90%,true,90,90,0', 'com M'); await p.click('#som'); await ver('0,0%,false,0,90,1', 'no botao');
  // O mouse andando escolhe; parado, um aviso que empurra a lista nao troca a escolha.
  const r = await p.locator('#sair').boundingBox(), x = r.x + 60; await p.mouse.move(x, r.y + 5); await p.mouse.move(x, r.y + 9); const foco = () => p.evaluate(() => document.activeElement.id); exigir(await foco() === 'sair', 'o mouse nao escolhe o item: ' + await foco());
  await p.focus('#continuar'); await p.evaluate(() => { document.getElementById('pausa-estado').style.marginTop = '60px'; }); await p.waitForTimeout(250); const ficou = await foco(); await p.evaluate(() => { document.getElementById('pausa-estado').style.marginTop = ''; }); exigir(ficou === 'continuar', 'o menu mudou de altura e a escolha pulou para ' + ficou);
  // Onde ha musica, a chave dela desliga so a musica, guarda a escolha e nao mexe no volume.
  if (await p.locator('#musica').count()) {
    const musica = () => p.evaluate(() => [document.getElementById('musica').getAttribute('aria-pressed'), Object.keys(localStorage).filter(k => k.endsWith('.musica')).map(k => localStorage.getItem(k)).join(), document.getElementById('volume').value].join()), antes = await p.getAttribute('#musica', 'aria-pressed') === 'true', volume = await p.inputValue('#volume');
    for (const quer of [!antes, antes]) { await p.click('#musica'); const v = await musica(); exigir(v === `${quer},${quer ? 'sim' : 'nao'},${volume}`, `a chave Musica nao ${quer ? 'liga' : 'desliga'}: ${v}`); }
  }
  const b = await p.locator('#volume').boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await ver('50,50%,true,50,50,0', 'no meio da barra');
}
/** Na abertura: volume de 0 a 100%, com 50% para quem nunca mexeu, e o Esc usa a saida para a Jogarena. */
export async function conferirAbertura(p, exigir, jogo) {
  await p.locator('#volume-inicio').waitFor({ timeout: 90000 });
  await p.waitForFunction(() => !document.getElementById('carga')?.checkVisibility(), null, { timeout: 90000 }); // antes disso o volume ainda nao responde
  exigir(await p.evaluate(() => ['volume', 'volume-inicio'].every(i => document.getElementById(i).value === '50' && document.getElementById(`${i}-valor`).textContent === '50%')), `${jogo}: o volume nao comeca em 50%`);
  await p.focus('#volume-inicio'); await p.keyboard.press('ArrowRight'); exigir(await p.evaluate(() => document.getElementById('volume').value === '55' && localStorage.getItem('jogarena.volume') === '55'), `${jogo}: o volume da abertura nao vale na pausa`);
  await p.evaluate(() => { window.__saiu = ''; addEventListener('click', e => { const a = e.target.closest('a[href="/"]'); if (a) { e.preventDefault(); window.__saiu += a.id; } }, true); });
  await p.keyboard.press('Escape'); exigir(await p.evaluate(() => window.__saiu) === 'voltar', `${jogo}: o Esc nao sai da abertura: ${await p.evaluate(() => window.__saiu)}`);
}
/** comMouse: o jogo usa o mouse na partida, e a setinha tem de ficar a vista o tempo todo. */
export async function conferirMenu(p, pausado, exigir, comMouse = false) {
  const setaCerta = async () => (await seta(p)).every(c => (c === 'none') !== comMouse);
  exigir(await setaCerta(), comMouse ? 'a setinha do mouse some durante a partida' : 'a setinha do mouse aparece durante a partida');
  await p.keyboard.press('Escape'); await p.locator('#pausa').waitFor({ timeout: 5000 }).catch(() => { throw new Error('Esc nao abre o menu de pausa'); });
  let m = await lerMenu(p); exigir(await pausado() && m.ids === ORDEM && m.saida === 'Sair' && m.foco === 'continuar', 'menu de pausa diferente dos outros jogos: ' + JSON.stringify(m));
  exigir(!(await seta(p)).includes('none'), 'a setinha do mouse nao volta no menu');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); m = await lerMenu(p); exigir(m.foco === 'encerrar', 'as setas nao andam no menu: ' + m.foco);
  await p.keyboard.press('Enter'); exigir(await pausado() && await p.textContent('#encerrar') === 'Encerrar mesmo?', 'encerrar nao perguntou antes');
  // O iPhone tira o foco do botao antes do segundo toque valer: a pergunta tem de continuar. Ir para outro item desfaz.
  const pergunta = () => p.textContent('#encerrar');
  await p.evaluate(() => document.activeElement.blur()); exigir(await pergunta() === 'Encerrar mesmo?', 'perder o foco desfez a pergunta de encerrar: no iPhone, a partida nunca encerra');
  await p.focus('#continuar'); exigir(await pergunta() !== 'Encerrar mesmo?', 'ir para outro item nao desfez a pergunta de encerrar: ' + await pergunta()); await p.focus('#encerrar'); await p.keyboard.press('Enter');
  await p.keyboard.press('Escape'); exigir(!(await pausado()) && await p.isHidden('#pausa'), 'Esc nao volta ao jogo'); exigir(await pergunta() !== 'Encerrar mesmo?', 'a pergunta de encerrar ficou para a pausa seguinte'); exigir(await setaCerta(), 'a setinha ficou errada depois do menu');
}
