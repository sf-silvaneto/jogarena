// Testa sem navegador quando os jogos tentam devolver a nitidez.
const { criarNitidez, criarSubida, LISO } = await import('../../jogos/comum/nitidez.ts');
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const ate = s => { let t = 0; while (!s.liso(16)) { t += 16; exigir(t < 200000, 'a nitidez nunca volta'); } return Math.round(t / 1000); };
try {
  exigir(LISO > 1000 / 60 && LISO < 20, 'tela de 60 Hz precisa contar como lisa, e 50 quadros por segundo nao');
  const s = criarSubida(), esperas = [];
  for (let i = 0; i < 6; i++) { esperas.push(ate(s)); s.caiu(); }
  exigir(esperas.join(' ') === '12 24 48 96 120 120', `esperas erradas depois de tentativas que falham: ${esperas.join(' ')}`);
  const b = criarSubida(); ate(b); for (let t = 0; t < 11000; t += 16) b.liso(16); // ainda na prova, sem nova tentativa
  b.caiu(); exigir(ate(b) === 24, 'cair durante a prova deveria dobrar a espera');
  const c = criarSubida(20000); ate(c); for (let t = 0; t < 16000; t += 16) c.liso(16);
  c.caiu(); exigir(ate(c) === 20, 'cair bem depois da tentativa nao deveria aumentar a espera');
  // Os degraus: `peso` diz quantos ms leva um quadro em cada degrau.
  const jogar = (n, seg, peso) => { for (let t = 0; t < seg * 1000;) { const ms = peso(n.nivel); n.quadro(ms); t += ms; } }, novo = (o = {}) => { let guardado = o.guardado ?? null; const n = criarNitidez({ ultimo: 4, aplicar() {}, ler: () => guardado, gravar: x => { guardado = x; }, ...o }); return Object.assign(n, { guardado: () => guardado }); };
  { const n = novo(); jogar(n, 2.8, () => 60); exigir(n.nivel === 0, 'o comeco da partida nao deveria contar'); n.quadro(0); jogar(n, 2.8, () => 60); exigir(n.nivel === 0, 'a partida seguinte tambem tem comeco'); }
  { const n = novo(); jogar(n, 60, x => [40, 30, 20, 16, 16][x]); exigir(n.nivel === 2 && n.guardado() === '2', `aparelho medio deveria parar no degrau 2, e parou no ${n.nivel}`); exigir(novo({ guardado: '2' }).nivel === 2, 'a proxima visita nao lembra o degrau'); }
  { const n = novo(); jogar(n, 8, x => x < 2 ? 35 : 16); exigir(n.nivel === 2, 'nao desceu com o aparelho quente'); jogar(n, 80, () => 16); exigir(n.nivel === 0, 'a nitidez nao voltou inteira'); }
  { const n = novo(); jogar(n, 90, () => 33); exigir(n.nivel === 0, 'presa em 30 quadros por outro motivo, a imagem deveria ficar nitida'); }
  { const n = novo({ topo: 1, inicio: 0, ler: undefined }); jogar(n, 30, x => x ? 16 : 40); jogar(n, 90, () => 16); exigir(n.nivel === 1, 'no computador, o detalhe nao volta no meio da partida'); }
  { const n = novo(); jogar(n, 30, x => [1500, 900, 700, 500, 300][x]); exigir(n.nivel === 4, `aparelho lento demais deveria ir ao ultimo degrau, e ficou no ${n.nivel}`); const m = novo(); for (let i = 0; i < 40; i++) { jogar(m, 2, () => 16); m.quadro(1200); } exigir(m.nivel === 0, 'uma parada sozinha nao deveria baixar a nitidez'); }
  { const n = novo({ guardado: '9' }); exigir(n.nivel === 0, 'degrau guardado que nao existe deveria ser ignorado'); }
  // Desenhe e Corra tem controle proprio: tambem precisa descer, voltar em tela de 60 Hz e parar onde o aparelho aguenta.
  const { createGovernor } = await import('../../jogos/desenhe-e-corra/src/motor/render/governor.ts'), p = { renderScale: 1, quality: 'low', gpuMs: 0, gpuTimer: false, contextLost: false, setQuality() {} }, g = createGovernor(p, { locked: true, floor: .5 });
  const correr = (seg, peso) => { for (let t = 0; t < seg;) { const dt = peso(p.renderScale) / 1000; g.frame(dt, 'race'); t += dt; } };
  correr(30, () => 60); exigir(p.renderScale === .5, `Desenhe e Corra nao desceu em aparelho lento: ${p.renderScale}`); correr(100, () => 16.7); exigir(p.renderScale === 1, `Desenhe e Corra nao devolveu a nitidez: ${p.renderScale}`);
  correr(60, e => e > .7 ? 26 : 16.7); exigir(p.renderScale <= .8, `Desenhe e Corra insistiu em uma nitidez pesada: ${p.renderScale}`);
  console.log('ok nitidez volta em 60 Hz, e a espera dobra quando a tentativa pesa');
} catch (e) { console.error('Falhou:', e.message); process.exitCode = 1; }
