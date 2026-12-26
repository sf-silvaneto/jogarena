// Quebra o jogo de proposito, no quadro, e confere o aviso de jogos/comum/erro-no-meio.ts. Vale para os quatro jogos.
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
/** quebrar(n): os proximos n quadros dao erro. A leitura do controle roda em todo quadro, e e por ali que o erro entra. */
export async function erroNoMeio(p, foto) {
  const quebrar = n => p.evaluate(n => { let faltam = n; navigator.getGamepads = () => { if (faltam-- > 0) throw new Error('quebra de teste'); return []; }; }, n);
  await quebrar(4); await p.waitForTimeout(900); exigir(!(await p.locator('#deu-erro').count()), 'um erro passageiro parou a partida');
  await p.evaluate(() => addEventListener('keydown', () => { window.__passou = (window.__passou || 0) + 1; }));
  await quebrar(1e9); await p.getByText('Algo deu errado nesta partida').waitFor({ timeout: 15000 }).catch(() => { throw new Error('erro no meio da partida congelou sem avisar'); });
  exigir((await p.textContent('#deu-erro p')).startsWith('Seus recordes e cartas estão guardados.'), 'o erro nao guardou a partida');
  exigir(await p.evaluate(() => [...document.querySelectorAll('#deu-erro button, #deu-erro a')].every(e => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })), 'o aviso de erro nao cabe');
  // Tecla com o foco fora do aviso nao pode chegar ao jogo parado, e o Tab so encontra o aviso.
  await p.evaluate(() => { window.__passou = 0; document.activeElement?.blur(); }); await p.keyboard.press('p'); await p.keyboard.press('m'); await p.keyboard.press('Tab');
  exigir(await p.evaluate(() => !window.__passou && !!document.activeElement.closest('#deu-erro')), 'as teclas passam pelo aviso de erro'); await p.focus('#deu-erro button');
  if (foto) await p.screenshot({ path: foto });
}
