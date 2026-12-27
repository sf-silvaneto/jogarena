// Escolhe e confere os caminhos do Samurai Saltador: um para cada dia do ano, em jogos/samurai-saltador/src/caminhos.json.
// O jogo monta o caminho a partir do numero guardado; aqui so entram os que dao para vencer e que nao sao faceis nem dificeis demais.
// Rode com `node ferramentas/caminhos-do-dia.mjs`. Refazer a lista muda o desafio de hoje no meio do dia: so faca isso com motivo.
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { Partida } from '../jogos/samurai-saltador/src/partida.ts';
import { buildLevel, RETORNO, rng } from '../jogos/samurai-saltador/src/motor/caminho.js';
import { Bot, HANDS } from '../jogos/samurai-saltador/src/motor/piloto.js';
import { Sim } from '../jogos/samurai-saltador/src/motor/sim.js';

const TOTAL = 366, DT = 1 / 120;
/** O que ha de errado com um caminho, ou texto vazio. */
export function defeito(semente) {
  const l = buildLevel(semente), n = l.count - 1;
  for (const a of l.plats) { if (a.by - a.gy < 3.8) return 'perto da agua'; for (const b of l.plats) if (b.i > a.i + 1 && Math.hypot(a.bx - b.bx, a.bz - b.bz) - a.r - b.r < .6) return 'bambus encostados'; }
  // De cada ponto de retorno, maos perfeitas chegam ao sino; e cada salto, sozinho, da para fazer.
  const jogar = (de, ate) => { const s = new Sim(l); s.from = de; s.reset(); const b = new Bot(s); for (let t = 0; t < 200 && s.state !== 'win' && s.state !== 'dead' && s.max < ate; t += DT) { s.step(DT, b.update(DT)); s.events.length = 0; } return s; };
  for (let i = 0; i < n; i += RETORNO) if (jogar(i, n).state !== 'win') return 'sem saida do ' + i;
  for (let i = 0; i < n; i++) if (jogar(i, i + 1).max <= i) return 'salto impossivel no ' + i;
  return '';
}
/** Pontos de uma pessoa de mentira: 'newbie', 'player' ou 'master'. */
export function pontosDe(semente, quem, vez) { const p = new Partida(semente); p.trocarPiloto(new Bot(p.sim, rng(vez * 31 + 7), HANDS[quem])); while (!p.acabou) p.passo(.1, null); return p.pontos; }
export const doMeio = l => l.sort((a, b) => a - b)[l.length >> 1];

if (!isMainThread) {
  for (let s = workerData.k; ; s += workerData.de) { const d = defeito(s), n = d ? 0 : doMeio(Array.from({ length: 15 }, (_, i) => pontosDe(s, 'newbie', i))), m = d ? 0 : doMeio(Array.from({ length: 9 }, (_, i) => pontosDe(s, 'player', i))); parentPort.postMessage({ s, d, n, m }); }
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const quantos = Number(process.argv[2]) || TOTAL, de = Math.max(1, Math.min(8, availableParallelism() - 2)), t0 = Date.now(), bons = [], ruins = {}; let vistos = 0;
  await new Promise(fim => { const ws = Array.from({ length: de }, (_, k) => new Worker(fileURLToPath(import.meta.url), { workerData: { k, de } })); for (const w of ws) { w.on('error', e => { throw e; }); w.on('message', x => {
    vistos++; const motivo = x.d ? x.d.replace(/ \d+$/, '') : x.n < 28 ? 'dificil' : x.n > 46 ? 'facil' : ''; if (motivo) { ruins[motivo] = (ruins[motivo] ?? 0) + 1; return; } bons.push(x); if (bons.length === quantos) { ws.forEach(o => o.terminate()); fim(); } }); } });
  bons.length = quantos; bons.sort((a, b) => a.s - b.s); const faixa = f => { const l = bons.map(f).sort((a, b) => a - b); return `${l[0]} / ${l[l.length >> 1]} / ${l.at(-1)}`; };
  console.log(`${quantos} de ${vistos} caminhos em ${((Date.now() - t0) / 1000).toFixed(0)} s. menor / do meio / maior: iniciante ${faixa(x => x.n)}, acostumado ${faixa(x => x.m)}. Fora: ${JSON.stringify(ruins)}`);
  if (quantos === TOTAL) writeFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'jogos/samurai-saltador/src/caminhos.json'), JSON.stringify(bons.map(x => x.s)) + '\n');
}
