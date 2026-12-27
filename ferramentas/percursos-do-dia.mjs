// Escolhe e confere os percursos do Axolote na Tinta: um para cada dia do ano, em jogos/axolote-na-tinta/src/percursos.json.
// Cada um e [semente dos obstaculos, metro da pista em que comeca]. So entram os que o piloto vence por 5 minutos e que nao sao faceis nem dificeis demais no comeco.
// Rode com `node ferramentas/percursos-do-dia.mjs`. Refazer a lista muda o desafio de hoje no meio do dia: so faca isso com motivo.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Run, tick } from '../jogos/axolote-na-tinta/src/motor/race.js';
import { Piloto } from '../jogos/axolote-na-tinta/src/motor/piloto.js';

const TOTAL = 366;
/** Comecos de mundo longe das descidas, para a primeira dobra aparecer em terreno calmo. */
export const INICIOS = [0, 374, 836, 1342, 510, 1700, 182, 1008, 674, 1170];
const acaso = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Joga ate bater ou dar o tempo. Devolve segundos, metros, cristais, bichos e pontos. */
export function jogar(semente, inicio, erro, vez = 1, atira = true, limite = 300) {
  const r = new Run(semente, inicio), p = new Piloto(r, erro, acaso(vez * 7919 + semente), atira);
  while (!r.impact && r.seconds < limite) { p.passo(); r.advance(tick); }
  const m = Math.floor(r.s - r.base); return { t: r.seconds, m, c: r.crystals, b: r.blasts, pontos: Math.min(9999, m + r.crystals * 2 + r.blasts * 10), motivo: r.impact?.species ?? r.impact?.kind };
}
export const doMeio = l => l.sort((a, b) => a - b)[l.length >> 1];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const bons = [], fora = {}, inicial = acaso(191); let vistos = 0;
  while (bons.length < TOTAL && vistos < 5000) {
    const s = Math.floor(inicial() * 2 ** 31), i = INICIOS[bons.length % INICIOS.length]; vistos++;
    const semTinta = jogar(s, i, 0, 1, false), comTinta = jogar(s, i, 0), n = doMeio(Array.from({ length: 41 }, (_, k) => jogar(s, i, .12, k).pontos));
    const motivo = semTinta.t < 300 ? 'sem saida sem tinta: ' + semTinta.motivo : comTinta.t < 300 ? 'sem saida com tinta' : comTinta.b < 20 ? 'poucos bichos' : n < 380 ? 'dificil' : n > 1000 ? 'facil' : ''; if (motivo) { fora[motivo] = (fora[motivo] ?? 0) + 1; continue; }
    bons.push([s, i, n]);
  }
  const l = bons.map(b => b[2]).sort((a, b) => a - b); console.log(`${bons.length} de ${vistos}. Pontos do comum: ${l[0]} / ${l[l.length >> 1]} / ${l.at(-1)}. Fora: ${JSON.stringify(fora)}`);
  for (const e of [.2, .12, .06, .03]) { const f = [], t = []; for (let k = 0; k < 600; k++) { const x = jogar(bons[k % bons.length][0], bons[k % bons.length][1], e, k); f.push(x.pontos); t.push(x.t); } f.sort((a, b) => a - b); console.log(`erra ${e * 100}%: ${doMeio(t).toFixed(0)} s, pontos do meio ${f[300]}, melhor de 10 ${f[540]}`); }
  if (bons.length === TOTAL) writeFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'jogos/axolote-na-tinta/src/percursos.json'), JSON.stringify(bons.map(b => b.slice(0, 2))) + '\n');
}
