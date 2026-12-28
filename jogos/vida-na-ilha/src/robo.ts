// Joga a gincana sozinho, com o mesmo analogico e o mesmo botao A de quem joga. So os testes e os roteiros de imagem usam: nao vai para a versao publicada.
// jeito: 0 passeia e erra bastante, 1 joga direito, 2 conhece bem o jogo.
interface Alvo { tipo: 'item' | 'cava' | 'inseto' | 'peixe'; x: number; y: number; ref: any; ferramenta: number; caminho: [number, number][] }
export function criarRobo(I: any, jeito = 1, dobro = '') {
  const { G, TS } = I, chave = (x: number, y: number) => y * 1000 + x, acaso = Math.random;
  const ERRA = [.35, .1, .02][jeito]!, PENSA = [2.2, .8, .25][jeito]!, REFLEXO = [.55, .32, .18][jeito]!;
  let alvo: Alvo | null = null, espera = .5, prazo = 0, mordida = 0, lancou = false; const evita = new Map<string, number>();
  const marca = (a: { tipo: string; x: number; y: number }) => `${a.tipo}${a.x},${a.y}`;
  /** Distancia a pe ate cada quadrado por perto, e de onde se chega. */
  function alcance() {
    const px = Math.floor(G.px / TS), py = Math.floor(G.py / TS), de = new Map<number, number>([[chave(px, py), -1]]), fila: [number, number, number][] = [[px, py, 0]];
    for (let i = 0; i < fila.length && fila.length < 1400; i++) {
      const [x, y, d] = fila[i]!; if (d > 26) break;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const k = chave(x + a, y + b); if (!de.has(k) && !I.blockedTile(x + a, y + b)) { de.set(k, chave(x, y)); fila.push([x + a, y + b, d + 1]); } }
    }
    return { de, fila };
  }
  function escolher() {
    const { de, fila } = alcance(), ops: { a: Alvo; nota: number }[] = [], perto = new Map(fila.map(([x, y, d]) => [chave(x, y), d]));
    const vizinho = (x: number, y: number, r = 1) => { let m = 99, q: [number, number] | null = null; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.abs(a) + Math.abs(b) > r) continue; const d = perto.get(chave(x + a, y + b)); if (d !== undefined && d < m) { m = d; q = [x + a, y + b]; } } return { m, q }; };
    const poe = (tipo: Alvo['tipo'], x: number, y: number, ref: any, ferramenta: number, valor: number, lento: number, r: number) => {
      if ((evita.get(marca({ tipo, x, y })) ?? -1) > G.t) return;
      const { m, q } = vizinho(x, y, r); if (!q) return;
      const caminho: [number, number][] = []; for (let k = chave(q[0], q[1]); k !== -1; k = de.get(k)!) caminho.unshift([k % 1000, Math.floor(k / 1000)]);
      ops.push({ a: { tipo, x, y, ref, ferramenta, caminho }, nota: valor / (lento + m * .28) * (.75 + acaso() * .5) });
    };
    for (const [x, y] of fila) { const o = I.objAt(x, y); if (o?.k === 'it') poe('item', x, y, o, -1, dobro === 'tesouro' ? 20 : 10, .5, 0); else if (o?.k === 'dig') poe('cava', x, y, o, 2, (o.t === 'fossil' ? 30 : 10) * (dobro === 'tesouro' ? 2 : 1), .9, 1); }
    for (const b of I.bugs) if (b.st === 'idle' && !b.b.chase && b.sp !== 'wasp') poe('inseto', Math.floor(b.x / TS), Math.floor(b.y / TS), b, 0, (dobro === 'inseto' ? 56 : 28) * (1 - ERRA), 2, 1);
    for (const f of I.fishes) if (f.st === 'swim') poe('peixe', Math.floor(f.x / TS), Math.floor(f.y / TS), f, 1, (dobro === 'peixe' ? 150 : 75) * (1 - ERRA), 8, 2);
    ops.sort((a, b) => b.nota - a.nota); return ops[0]?.a ?? null;
  }
  const anda = (x: number, y: number, m = 1) => { const dx = x - G.px, dy = y - G.py, d = Math.hypot(dx, dy) || 1; G.joy = { x: dx / d, y: dy / d, m }; return d; };
  const larga = () => { if (alvo) evita.set(marca(alvo), G.t + 12); alvo = null; G.joy = null; espera = PENSA * (.4 + acaso()); };
  return {
    passo(dt: number) {
      if (G.busy || G.pose > 0 || G.swing > 0 || G.faint > 0) { G.joy = null; return; }
      if (G.cast) {
        G.joy = null; const f = G.cast.fish;
        if (f?.st === 'bite') { mordida += dt; if (mordida > REFLEXO * (.8 + acaso() * .4)) { mordida = 0; I.act(); larga(); } }
        else { mordida = 0; if (f?.st === 'nibble' && acaso() < ERRA * dt * .5) { I.act(); larga(); } else if (!f && G.t > prazo) { I.act(); larga(); } }
        return;
      }
      if (lancou) { lancou = false; larga(); }
      if ((espera -= dt) > 0) { G.joy = null; return; }
      if (!alvo) { alvo = escolher(); prazo = G.t + 14; if (!alvo) { espera = 1; G.joy = { x: Math.cos(G.t), y: Math.sin(G.t), m: 1 }; } return; }
      if (G.t > prazo || alvo.tipo === 'inseto' && !I.bugs.includes(alvo.ref) || alvo.tipo === 'peixe' && !I.fishes.includes(alvo.ref) || (alvo.tipo === 'item' || alvo.tipo === 'cava') && I.objAt(alvo.x, alvo.y) !== alvo.ref) { larga(); espera *= .5; return; }
      I.S.eq = alvo.ferramenta;
      const bicho = alvo.tipo === 'inseto' || alvo.tipo === 'peixe', ax = bicho ? alvo.ref.x : (alvo.x + .5) * TS, ay = bicho ? alvo.ref.y : (alvo.y + .5) * TS, d = Math.hypot(ax - G.px, ay - G.py);
      if (d < TS * { item: .5, cava: 1.1, inseto: 1.45, peixe: 3 }[alvo.tipo]) {
        G.joy = null; G.fx = (ax - G.px) / (d || 1); G.fy = (ay - G.py) / (d || 1);
        I.act(); if (alvo.tipo === 'peixe') { lancou = !!G.cast; prazo = G.t + 9; if (!G.cast) larga(); } else larga(); return;
      }
      while (alvo.caminho.length && Math.hypot((alvo.caminho[0]![0] + .5) * TS - G.px, (alvo.caminho[0]![1] + .5) * TS - G.py) < 6) alvo.caminho.shift();
      const p = alvo.caminho[0], devagar = alvo.tipo === 'inseto' && d < 3 * TS ? .4 : 1;
      if (p) anda((p[0] + .5) * TS, (p[1] + .5) * TS, devagar); else if (alvo.tipo === 'inseto') anda(ax, ay, .4); else larga();
    },
  };
}
