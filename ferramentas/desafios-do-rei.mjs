// Gera os desafios de Rei Cansado (jogos/rei-cansado/src/desafios.json): posições em que as brancas obrigam as pretas a dar xeque-mate, com uma só chave.
// Uso: node ferramentas/desafios-do-rei.mjs <segundos> <semente>   (imprime um desafio por linha)
import { fazer, ler, legais, emXeque, semMaterial, texto } from '../jogos/rei-cansado/src/regras/xadrez.ts';
import { chaves } from '../jogos/rei-cansado/src/regras/avesso.ts';
let a = Number(process.argv[3]) || 1; const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const um = l => l[Math.floor(rnd() * l.length)];
function posicao() {
  const tab = Array.from({ length: 8 }, () => Array(8).fill(''));
  const poe = (p, x, y) => { if (tab[y][x]) return false; if ((p === 'P' || p === 'p') && (y === 0 || y === 7)) return false; tab[y][x] = p; return true; };
  // O rei branco num canto ou na borda, e o resto por perto: é onde os mates ao contrário aparecem.
  const kx = um([0, 0, 1, 6, 7, 7, 3]), ky = um([0, 0, 0, 1, 2]); poe('K', kx, ky);
  const perto = (r) => [Math.min(7, Math.max(0, kx + Math.floor(rnd() * (2 * r + 1)) - r)), Math.min(7, Math.max(0, ky + Math.floor(rnd() * (2 * r + 1)) - r))];
  for (let i = 0, n = 2 + Math.floor(rnd() * 3); i < n; i++) poe(um(['P', 'P', 'R', 'B', 'N', 'Q']), ...perto(2));
  for (let i = 0, n = 2 + Math.floor(rnd() * 3); i < n; i++) poe(um(['p', 'r', 'b', 'n', 'q', 'p']), ...perto(3));
  while (!poe('k', Math.floor(rnd() * 8), Math.floor(rnd() * 8)));
  const linhas = tab.slice().reverse().map(l => l.reduce((s, c) => c ? s + c : /\d$/.test(s) ? s.slice(0, -1) + (Number(s.slice(-1)) + 1) : s + '1', ''));
  return `${linhas.join('/')} w - - 0 1`;
}
const fim = Date.now() + Number(process.argv[2] ?? 60) * 1000;
while (Date.now() < fim) {
  const fen = posicao(), p = ler(fen);
  // As pretas não podem estar em xeque na vez das brancas.
  if (emXeque(p, 'b') || semMaterial(p) || (emXeque(p) && rnd() < .8)) continue;
  const todas = legais(p); if (todas.length < 6) continue;
  const um1 = chaves(p);
  if (um1.length === 1) { console.log(JSON.stringify({ n: 1, fen, sol: texto(um1[0]) })); continue; }
  if (um1.length) continue;
  // Em duas: cada resposta das pretas (no máximo três) deixa uma jogada que obriga o mate.
  const boas = [];
  for (const m of todas) {
    const q = fazer(p, m), resp = legais(q); if (!resp.length || resp.length > 3) continue;
    const linhas = {}; let ok = true;
    for (const r of resp) { const s = chaves(fazer(q, r), 1); if (!s.length) { ok = false; break; } linhas[texto(r)] = texto(s[0]); }
    if (ok) boas.push({ m: texto(m), linhas }); if (boas.length > 1) break;
  }
  if (boas.length === 1) console.log(JSON.stringify({ n: 2, fen, sol: boas[0].m, segue: boas[0].linhas }));
}
