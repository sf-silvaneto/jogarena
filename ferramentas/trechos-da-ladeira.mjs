// Mede os trechos do Bike na Ladeira: o tempo de uma descida sem erro e os pontos de pessoas de varios niveis. Serve para escolher `bom`, em jogos/bike-na-ladeira/src/partida.ts, e as metas do dia.
//   node ferramentas/trechos-da-ladeira.mjs
import { fileURLToPath } from 'node:url';
import { Partida, planoDoDia, TRECHOS } from '../jogos/bike-na-ladeira/src/partida.ts';

const DT = 1 / 60, um = n => Math.max(-1, Math.min(1, n));
const acaso = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** atraso: segundos para reagir. erro: quanto a mao treme. mira: chance de ir atras de cada estrela. manobra: chance em cada salto. freia: se usa o freio. */
export const GENTE = {
  parado: { atraso: 0, erro: 0, mira: 0, manobra: 0, freia: false, solto: true },
  comecando: { atraso: .32, erro: .5, mira: .5, manobra: .3, freia: false },
  comum: { atraso: .25, erro: .3, mira: .75, manobra: .6, freia: false },
  bom: { atraso: .18, erro: .18, mira: .95, manobra: .9, freia: true },
  otimo: { atraso: .1, erro: .06, mira: 1, manobra: 1, freia: true },
};
export function descer(numero, semente, g, vez = 1) {
  const p = new Partida(numero, semente), r = acaso(vez * 7919 + semente), fila = [], quer = new Map(); let vies = 0, i = 0, salto = null;
  while (!p.acabou) {
    if (i++ % 15 === 0) vies = (r() - .5) * 2 * g.erro;
    const b = p.b; let lado = 0;
    if (!g.solto) {
      // Olha um pouco a frente: a proxima estrela que decidiu pegar, ou o meio da rua. No teclado, o guidao e tudo ou nada.
      const q = p.estrelas.find(e => { if (e.pega || e.s < b.s + 2 || e.s > b.s + 22) return false; if (!quer.has(e)) quer.set(e, r() < g.mira); return quer.get(e); });
      const falta = q ? (q.x - b.x) / Math.max(4, q.s - b.s) : -b.x / 14, torto = b.yaw - Math.atan(falta) * 1.3, rumo = p.rumo ?? 0; lado = um(-(torto - rumo) * 4 + vies);
    }
    fila.push(lado); const l = fila.length > g.atraso / DT ? fila.shift() : 0, noAr = !b.grounded && b.lip, manobra = !!noAr && salto !== b.lip && r() < g.manobra; if (noAr) salto = b.lip;
    p.rumo = g.rumo(b); p.passo(DT, { lado: Math.abs(l) > .22 ? Math.sign(l) : 0, freio: g.freia && b.speed > g.alvo(b) * 1.1, manobra });
  }
  return p;
}
export const doMeio = l => l.sort((a, b) => a - b)[l.length >> 1];

const { angle } = await import('../jogos/bike-na-ladeira/src/mundo/route.js'), { targetSpeed } = await import('../jogos/bike-na-ladeira/src/mundo/dynamics.js');
for (const g of Object.values(GENTE)) { g.rumo = b => angle(b.line, b.s + b.speed * .12); g.alvo = b => targetSpeed(b.line, b.s); }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  TRECHOS.forEach((t, n) => { const p = new Partida(n, 1); while (!p.acabou) p.passo(1 / 60, null); console.log(`${t.nome}: ${p.fim - p.inicio | 0} m, piloto ${p.segundos.toFixed(1)} s (bom: ${t.bom}), ${p.pegas} estrelas, ${p.manobras} manobras em ${p.saltos} saltos, ${p.quedas} quedas, ${p.pontos} pontos`); });
  for (const [nome, g] of Object.entries(GENTE)) { const l = Array.from({ length: 25 }, (_, k) => { const d = planoDoDia(20800 + k); return descer(d.trecho, d.semente, g, k); }), f = p => l.map(p).sort((a, b) => a - b), q = (p, x) => f(p)[Math.floor(x * l.length)];
    console.log(`${nome}: ${q(p => p.segundos, .5).toFixed(0)} s, ${q(p => p.quedas, .5)} quedas, ${q(p => p.pegas, .5)} estrelas, ${q(p => p.manobras, .5)} manobras, pontos ${q(p => p.pontos, .1)} / ${q(p => p.pontos, .5)} / ${q(p => p.pontos, .9)}, por trecho ${TRECHOS.map((_, n) => doMeio(l.filter(p => p.numero === n).map(p => p.pontos))).join(' ')}`); }
}
