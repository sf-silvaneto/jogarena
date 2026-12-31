// Poe Skate no Expediente em uma cena escolhida, para as fotos, as cartas e o trailer.
export async function abrirSkate(p, base) {
  await p.goto(`${base}#manual&dia=1`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 180000 });
  await p.addStyleTag({ content: '#hud,#tela,#toque,#pausa,#tutorial,#aviso,#aviso-tempo{display:none!important}' });
}
/**
 * Roda dentro da pagina. sala: 0 banheiro, 1 mesa, 2 cozinha. Joga com o piloto por `seg` segundos e, se `ar`, espera ele sair do chao.
 * lente: [lado, altura, frente, alvo, abertura, desvio], em volta do skatista (desvio: quanto ele sai do meio para a direita); sem ela, a camera do jogo.
 */
export async function cenaDoSkate({ sala = 0, seg = 1, ar = false, mais = 0, lente = null }) {
  const J = window.__jogo, espera = () => new Promise(ok => setTimeout(ok, 100));
  J.cena.G.hook = null;
  if (J.estado().fase !== 'jogo') { document.getElementById('jogar').click(); document.getElementById('tt-ok')?.click(); }
  await J.sala(sala); while (J.estado().ocupado) await espera();
  if (J.estado().fase !== 'jogo') { document.getElementById('jogar').click(); document.getElementById('tt-ok')?.click(); }
  J.cena.zerar(); J.cena.G.time = 0; J.cena.G.acc = 0;
  J.robo(seg);
  const passar = () => J.avancar(1 / 30, 1 / 30, false);
  if (ar) for (let i = 0; i < 600 && J.estado().estado !== 'air'; i++) J.robo(1 / 30);
  for (let i = 0; i < mais; i++) passar();
  if (lente) {
    const [a, b, c, h, fov, desvio = 0] = lente;
    J.cena.G.hook = (cam, view) => {
      const P = view.pos; cam.up.set(0, 1, 0); cam.position.set(P.x + view.x.x * a + view.f.x * c, P.y + b, P.z + view.x.z * a + view.f.z * c);
      const d = Math.hypot(a, c) || 1, rx = (view.x.z * a + view.f.z * c) / d, rz = -(view.x.x * a + view.f.x * c) / d;
      cam.lookAt(P.x - rx * desvio, P.y + h, P.z - rz * desvio); cam.fov = fov; cam.updateProjectionMatrix(); return Math.hypot(a, b - h, c);
    };
  }
  J.avancar(1 / 30); J.desenhar();
  return `${sala} ${J.estado().estado}`;
}
