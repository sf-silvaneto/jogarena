// Leva o Golfe das Capivaras ate a cena da foto: usado pelas fotos, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so o campo na tela. */
export async function abrirCampo(p, base) {
  await p.goto(`${base}#manual&dia=1`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 60000 });
  await p.addStyleTag({ content: '#hud,#tela,#veu,#aviso-tempo{visibility:hidden!important}' });
}
/**
 * Roda dentro da pagina. dia: de 1 a 7, um para cada paisagem. buraco e n: qual, e depois de quantas tacadas do piloto. voo: segundos de bola no ar.
 * bola: [direita, tras] da bandeira, para por a bola parada ali.
 * olho e alvo: [para a direita, acima do chao, para tras], em metros, contados da bandeira para quem vem da saida; com daBola, contados da bola, a altura tambem.
 * bichos: [direita, tras, rumo, jeito, tamanho] de cada capivara, na mesma conta; sem isso, ficam as do buraco.
 * golfista: [quanto o taco sobe, de 0 a 1, e para onde ela olha, em radianos: negativo e para tras]. Ela fica do lado esquerdo da bola.
 */
export const cenaDoCampo = async ({ dia = 1, buraco = 0, n = 0, voo = 0, daBola = false, bola, olho, alvo, bichos, golfista }) => {
  const j = __jogo; j.posar(null); await j.cena(dia, dia, buraco, n); if (voo) { j.tacar(j.piloto()); for (let i = 0; i < voo * 60; i++) j.avancar(1 / 60); }
  const p = j.partida(), c = p.campo, f = c.bandeira, d = Math.hypot(f.x, f.z) || 1, fx = f.x / d, fz = f.z / d; let o = f; const em = ([l, , t]) => [o.x - fz * l - fx * t, o.z + fx * l - fz * t], ponto = v => { const [x, z] = em(v); return [x, (daBola ? o.y : c.altura(x, z)) + v[1], z]; };
  const P = () => j.estado().bola, b = P(); if (daBola) o = b;
  if (bola) { const [x, z] = em([bola[0], 0, bola[1]]); Object.assign(p.bola, { x, z, y: c.altura(x, z) }); j.mirar(); }
  if (bichos) { p.capivaras.length = 0; j.posar({ olho: ponto(olho), alvo: ponto(alvo) }); for (const [l, t, rumo, jeito = 'pasta', tamanho = 1] of bichos) { const [x, z] = em([l, 0, t]); p.capivaras.push({ x, z, rumo: Math.atan2(fx, fz) + rumo, jeito, tamanho }); } }
  // Duas vezes: a primeira escolhe as arvores de perto, a segunda ja pinta com elas.
  const pose = { olho: ponto(olho), alvo: ponto(alvo), golfista }; j.posar(pose); j.posar(pose); return `${p.roteiro.nome}, bola a ${Math.hypot(P().x - f.x, P().z - f.z).toFixed(1)} m`;
};
