// Testa sem navegador quando os jogos tentam devolver a nitidez.
const { criarSubida, LISO } = await import('../../jogos/comum/nitidez.ts');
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
  console.log('ok nitidez volta em 60 Hz, e a espera dobra quando a tentativa pesa');
} catch (e) { console.error('Falhou:', e.message); process.exitCode = 1; }
