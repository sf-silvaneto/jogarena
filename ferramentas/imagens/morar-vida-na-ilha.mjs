// Monta uma cena de Vida na Ilha para a foto: usado pelas fotos, pelas artes, pelas conquistas e pelo trailer.
/** Abre o jogo e deixa so a ilha na tela. */
export async function abrirIlha(p, base) {
  await p.goto(`${base}#manual`); await p.waitForFunction(() => window.__jogo && document.getElementById('carga').hidden, null, { timeout: 120000 });
  await p.addStyleTag({ content: '#hud,#tela,#fim,#toque,#dlg,#panel,#carga,#tutorial,#recado,#aviso-tempo{visibility:hidden!important}#hud *{visibility:hidden!important}' });
}
/**
 * Roda dentro da pagina. A pessoa fica no lugar `onde` e faz `faz`.
 * onde: praca, praia, rio, casa, museu, prefeitura, floresta. quando: [mes, dia, hora]. poe: moveis ao redor, [id, dx, dy]. zoom, dx, dy: a camera, em quadrados.
 * faz: pesca (peixe na linha), puxa (peixe mordendo), rede, cava, bicicleta.
 */
export const cenaDaIlha = async ({ semente = 7, onde = 'praca', quando = [2, 10, 10], look = {}, poe = [], flores = 0, faz, bichos = 0, zoom = 3, dx = 0, dy = 0, vizinhos = 0, lado = 1, espera = .4, ferramenta = -1, passos = 0 }) => {
  const j = __jogo.ilha, I = j.interno, { G, TS } = I;
  if (!window.__base) { window.__base = j.aparencia(); }
  j.ACASO.f = (s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(semente);
  j.gincana({ semente: semente * 2654435761 >>> 0, quando: new Date(2026, quando[0] - 1, quando[1], quando[2], 12).getTime(), look: { ...window.__base, ...look } });
  const W = I.W, B = t => W.B.find(b => b.t === t), agua = (x, y) => I.isWaterT(I.terAt(x, y)), livre = (x, y) => !I.blockedTile(x, y) && !I.objAt(x, y);
  // o lugar: perto do centro da ilha, com a cara certa em volta
  const nota = { praia: (x, y) => { let a = 0; for (let k = 1; k < 5; k++) a += agua(x + k * lado, y) ? 1 : 0; const o = [[-2, 0], [-1, -1], [0, 1], [-3, 1]].filter(([a, b]) => I.terAt(x + a, y + b) === I.terAt(x, y)).length; return agua(x + lado, y) && !agua(x - lado, y) && !agua(x, y + 1) ? a * 2 + o + (I.objAt(x - lado * 3, y - 2)?.k === 'palm' ? 6 : 0) : -1; },
    rio: (x, y) => agua(x + lado, y) && agua(x + lado * 2, y) && !agua(x + lado * 6, y) && livre(x, y) ? 5 - Math.hypot(x - W.plaza.x, y - W.plaza.y) * .1 + ([[-2, -2], [-3, 1], [-2, 2]].filter(([a, b]) => I.objAt(x + a * lado, y + b)?.k === 'tree').length) * 2 : -1,
    floresta: (x, y) => { let n = 0; for (let b = -4; b <= 4; b++) for (let a = -5; a <= 5; a++) n += I.objAt(x + a, y + b)?.k === 'tree' ? 1 : I.objAt(x + a, y + b)?.k === 'flw' ? .6 : 0; return livre(x, y) && livre(x + 1, y) && livre(x - 1, y) ? n : -1; } }[onde];
  let x = W.plaza.x, y = W.plaza.y + 1;
  if (nota) { let m = -1; for (let b = 6; b < W.H - 6; b++) for (let a = 6; a < W.W - 6; a++) if (livre(a, b)) { const n = nota(a, b); if (n > m) { m = n; x = a; y = b; } } } else if (onde !== 'praca') { const b = B({ casa: 'home', museu: 'museum', prefeitura: 'hall', loja: 'shop' }[onde]); x = b.door.x; y = b.door.y + 2; }
  G.px = (x + .5) * TS; G.py = (y + .5) * TS; G.fx = lado; G.fy = 0; I.S.eq = ferramenta;
  for (const [id, a, b] of poe) { if (W.obj[(y + b) * W.W + x + a]?.k !== 'bld') I.setObj(x + a, y + b, id.startsWith('flw') ? { k: 'flw', sp: id.split(':')[1], c: id.split(':')[2], st: 3, w: -9 } : { k: 'furn', id }); }
  if (flores) for (let n = 0, k = 0; n < flores && k < 400; k++) { const a = Math.round((j.ACASO.f() - .5) * 13), b = Math.round((j.ACASO.f() - .5) * 8); if ((Math.abs(a) > 1 || Math.abs(b) > 1) && livre(x + a, y + b) && I.terAt(x + a, y + b) === I.terAt(W.plaza.x + 7, W.plaza.y + 7)) { I.setObj(x + a, y + b, { k: 'flw', sp: ['tulip', 'rose', 'cosmos'][n % 3], c: ['red', 'yellow', 'white', 'pink'][n % 4], st: 3, w: -9 }); n++; } }
  I.updBloom?.(); for (let i = 0; i < 30; i++) j.passo(1 / 30);
  G.px = (x + .5) * TS; G.py = (y + .5) * TS; G.fx = lado; G.fy = 0;
  if (bichos) { const L = I.BUGS.filter(b => b.w !== 'ground' && b.p > 100); for (let i = 0; i < bichos; i++) { const b = I.spawnBug('fly', x + 1 + i % 4 * lado, y - 2 + i % 3); if (b) { b.b = L.find(q => /Borboleta/.test(q.n) && q.p > 1000) ?? L[i % L.length]; } } }
  if (faz === 'pesca' || faz === 'puxa') { I.act(); for (let i = 0; i < 25; i++) j.passo(1 / 30); const c = G.cast; if (c && faz === 'puxa') { const f = I.spawnFishAt(Math.floor(c.x / TS), Math.floor(c.y / TS), 'S') ?? I.fishes[0]; if (f) { f.x = c.x + 8 * lado; f.y = c.y + 4; c.fish = f; f.st = 'bite'; f.t = 0; c.under = true; } j.passo(1 / 30); } }
  if (faz === 'rede' || faz === 'cava') { I.act(); j.passo(1 / 30); j.passo(1 / 30); j.passo(1 / 30); }
  else for (let i = 0; i < espera * 30; i++) j.passo(1 / 30);
  for (let i = 0; i < passos; i++) { G.joy = { x: lado, y: 0, m: 1 }; j.passo(1 / 30); }
  // os vizinhos entram por ultimo, para ninguem andar antes da foto; na praia, so do lado da areia
  const lugares = onde === 'praia' ? [[-3.3, .9], [-1.9, -.5], [-.7, 1.7], [-3, -1]] : [[-2.1, .5], [2.1, .4], [-1.2, 1.9], [1.5, 1.8]];
  if (vizinhos) I.villActors().slice(0, vizinhos).forEach((v, i) => { v.x = (x + .5 + lugares[i][0] * (onde === 'praia' ? lado : 1)) * TS; v.y = (y + .5 + lugares[i][1]) * TS; v.home = v.ind = false; v.st = 'idle'; v.fx = i % 2 ? -1 : 1; });
  const quadro = () => I.foto(zoom * innerHeight / 720, G.px + dx * TS, G.py + dy * TS); quadro(); await new Promise(r => setTimeout(r, 120)); quadro();
  return `${onde} ${x},${y}${G.cast ? ' ' + G.cast.st : ''} ${I.weather()}`;
};
