// Leva o Robôs no Subsolo ate a cena da foto: usado pelas fotos, pelas artes, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so o cenario na tela. */
export async function abrirRobos(p, base) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 90000 });
  await p.addStyleTag({ content: '#hud,#tela,#toque,#recado,#aviso-tempo,#tutorial,#pausar,#carga,#implante,#descendo,.painel,.painel *{visibility:hidden!important}' });
}
/** Roda dentro da pagina: vai ao andar, joga `de` segundos com o robo dos testes, espera acontecer `quando` e filma. foto: [distancia, para o lado, para baixo] da camera. */
export const cenaDosRobos = async ([{ semente = 5, andar = 1, de = 14, quando = 'cerco', mais = 0, armas = true }, foto]) => {
  const j = __jogo, espera = ms => new Promise(r => setTimeout(r, ms)); j.comecar(semente); await espera(500); if (andar > 1) { await j.andar(andar); await espera(300); }
  const g = j.partida(), p = g.player; if (armas) j.armar(); j.robo(de, true);
  if (foto) j.foto(foto[0]);
  // Vai direto para a proxima sala com luta: o caminho a pe demoraria demais.
  const salas = g.plan.rooms.filter(r => r.waves.length && r.state === 'idle').sort((a, b) => (b.kind === 'boss') - (a.kind === 'boss') || b.w * b.h - a.w * a.h); if (quando !== 'chefe') salas.sort((a, b) => (a.kind === 'boss') - (b.kind === 'boss'));
  const pular = () => { const r = salas.shift(); if (!r) return; for (let i = 0; i < 60; i++) { const x = r.cx + (i % 8 - 4) * .8, z = r.cz + Math.floor(i / 8) * .8 + 1; if (g.level.free(x, z, .5)) { p.x = x; p.z = z; return; } } };
  const vivos = (r = 9) => g.foes.filter(f => f.alive && f.awake && f.state !== 'spawn' && !f.hidden && g.td.inView(f.x, f.z, 1.2) && Math.hypot(f.x - p.x, f.z - p.z) < r && g.level.los(p.x, 1.15, p.z, f.x, 1.15, f.z)); let raio = 0, od = 0, mortos = 0;
  const ok = { ja: () => true, cerco: () => vivos().length >= 3 && g.bullets.list.length >= 2, tres: () => vivos().length >= 3, raio: () => g.arcCd > raio && vivos(8).length >= 1, descarga: () => g.od < od - .5, tombo: () => g.stats.kills > mortos && vivos(7).length >= 1, chefe: () => g.foes.some(f => f.kind === 'matriarch' && f.alive && f.awake && f.state !== 'spawn' && g.td.inView(f.x, f.z, 1)) && n > 150 && g.bullets.list.length >= 3, sala: () => g.plan.rooms.some(r => r.state === 'locked') && vivos().length >= 1 }[quando];
  if (quando === 'descarga') g.od = 1; let n = 0;
  for (; n < 30 * 90; n++) { raio = g.arcCd; od = g.od; mortos = g.stats.kills; if (quando === 'descarga' && vivos(12).length < 4) g.od = Math.min(g.od, .99); else if (quando === 'descarga') g.od = 1; j.quadro(1 / 30, true); if (j.estado().fase !== 'jogo' || j.estado().escolhendo) return 'SAIU DO ANDAR: troque a semente'; if (n > 40 && ok()) break; if (n % 450 === 0) { if (quando !== 'ja' && !g.plan.rooms.some(r => r.state === 'locked')) pular(); await espera(1); } }
  for (let i = 0; i < mais; i++) j.quadro(1 / 60, true);
  // Com o guardiao, a camera olha para o meio entre os dois.
  const chefe = quando === 'chefe' && g.foes.find(f => f.kind === 'matriarch'); if (chefe) foto = [foto[0], (chefe.x - p.x) / 2, (chefe.z - p.z) / 2];
  if (foto) { j.foto(...foto); j.foto(...foto); } return `${quando} ${n}, andar ${g.depth}, ${g.theme.key}, ${vivos().length} robos perto, ${g.stats.kills} destruidos`;
};
