// Leva o Drift no Lago até a cena da foto, com a poeira no ar: usado pelas fotos e pelas artes.
/** Abre o jogo, deixa só o cenário na tela e prende o relógio: só anda quando mandamos. */
export async function abrirDrift(p, base) {
  await p.goto(base + '#direto=1'); await p.waitForFunction(() => window.__lago && document.getElementById('loading').hidden, null, { timeout: 90000 });
  await p.addStyleTag({ content: 'header,#lap-hud,#speedometer,#north,#pausar,#tela,#fim,#aviso{display:none!important}' });
  await p.evaluate(async () => { const fila = []; let t = performance.now(); window.requestAnimationFrame = f => fila.push(f); await new Promise(ok => setTimeout(ok, 200)); window.__passo = () => { t += 1000 / 60; for (const f of fila.splice(0)) f(t); }; });
}
/** Roda dentro da página: sai do metro `s`, dirige até derrapar (ou por `seg` segundos), solta a poeira e filma. foto: giro, altura, quanto aproxima e lado (ver foto, em src/jogo.ts). */
export const cenaDoDrift = ({ s, seg = 0, foto: [giro, ...resto] }) => {
  const j = window.__lago; dispatchEvent(new Event('resize')); j.ir(s); let e = j.estado();
  if (seg) { j.correr(seg, true); e = j.estado(); } else for (let i = 0; i < 300; i++) { j.correr(.05, true); e = j.estado(); if (i > 20 && Math.abs(e.angulo) > 20 && e.v > 10) break; }
  j.ligarRobo(true); for (let n = 0; n < 90; n++) { __passo(); e = j.estado(); if (n > 25 && Math.abs(e.angulo) > 33) break; }
  j.foto(giro * Math.sign(e.angulo || 1), ...resto); return `angulo ${e.angulo.toFixed(0)}, ${(e.v * 3.6).toFixed(0)} km/h, metro ${e.s.toFixed(0)}`;
};
