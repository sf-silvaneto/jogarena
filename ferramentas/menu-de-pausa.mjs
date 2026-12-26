// O mesmo menu em todos os jogos: Esc abre e fecha, as setas andam, Encerrar pergunta antes. O Brasa confere o dele em testar-brasa.mjs.
export const ORDEM = 'continuar,recomecar,encerrar,como-pausa';
/** Os botoes a vista, na ordem da tela, e o nome da saida. */
export const lerMenu = p => p.evaluate(() => { const l = [...document.querySelectorAll('#pausa button, #pausa a')].filter(e => e.checkVisibility()); return { ids: l.slice(0, 4).map(e => e.id).join(), saida: l.at(-1)?.textContent, foco: document.activeElement.id }; });
const seta = p => p.evaluate(() => ['body', 'canvas', '#pausar', '#continuar'].map(s => getComputedStyle(document.querySelector(s)).cursor));
export async function conferirMenu(p, pausado, exigir) {
  exigir((await seta(p)).every(c => c === 'none'), 'a setinha do mouse aparece durante a partida');
  await p.keyboard.press('Escape'); await p.locator('#pausa').waitFor({ timeout: 5000 }).catch(() => { throw new Error('Esc nao abre o menu de pausa'); });
  let m = await lerMenu(p); exigir(await pausado() && m.ids === ORDEM && m.saida === 'Sair para a Jogarena' && m.foco === 'continuar', 'menu de pausa diferente dos outros jogos: ' + JSON.stringify(m));
  exigir(!(await seta(p)).includes('none'), 'a setinha do mouse nao volta no menu');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); m = await lerMenu(p); exigir(m.foco === 'encerrar', 'as setas nao andam no menu: ' + m.foco);
  await p.keyboard.press('Enter'); exigir(await pausado() && await p.textContent('#encerrar') === 'Encerrar mesmo?', 'encerrar nao perguntou antes');
  await p.keyboard.press('Escape'); exigir(!(await pausado()) && await p.isHidden('#pausa'), 'Esc nao volta ao jogo'); exigir((await seta(p)).every(c => c === 'none'), 'a setinha ficou depois do menu');
}
