// Sorteia e confere as pistas do desafio de Desenhe e Corra: uma para cada dia do ano, em jogos/desenhe-e-corra/src/pistas.json.
// Ficam prontas de antemao, e nao sorteadas no aparelho, para serem iguais em todos eles e para cada uma ser corrida antes por oito carros sem ninguem ficar pelo caminho.
// Rode com `node ferramentas/pistas-do-dia.mjs`. Refazer a lista muda o desafio de hoje no meio do dia: so faca isso com motivo.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { build } from 'vite';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), jogo = join(raiz, 'jogos', 'desenhe-e-corra'), TOTAL = 366, VOLTAS = 2;

/** O motor da pista e da corrida, sem tela, montado para o Node. */
export async function montarMotor() {
  const pasta = mkdtempSync(join(tmpdir(), 'pistas-')), saida = join(pasta, 'motor.mjs');
  await build({ root: jogo, configFile: false, logLevel: 'error', build: { ssr: join(jogo, 'src', 'sem-tela.ts'), outDir: pasta, emptyOutDir: false, rollupOptions: { output: { entryFileNames: 'motor.mjs' } } }, ssr: { noExternal: true } });
  return { motor: pathToFileURL(saida).href, limpar: () => rmSync(pasta, { recursive: true, force: true }) };
}
const sorteio = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** Uma volta em torno do meio da folha, com cantos de raios diferentes. Com `oito`, ela passa por cima dela mesma, e o cruzamento vira ponte. */
function desenho(r, oito) {
  const v = [], canto = () => 24 + r() * r() * 150;
  if (oito) {
    const n = 10 + Math.floor(r() * 3) * 2, lado = r() < .5 ? 1 : -1;
    for (let i = 0; i < n; i++) { const a = (i + .5 + (r() - .5) * .3) / n * 6.283, d = .8 + r() * .3; v.push([800 + Math.cos(a) * 590 * d, 500 + lado * Math.sin(2 * a) * 330 * d, 40 + canto()]); }
    return v;
  }
  const n = 8 + Math.floor(r() * 5), giro = r() * 6.283;
  for (let i = 0; i < n; i++) { const a = giro + (i + (r() - .5) * .55) / n * 6.283, d = .52 + r() * .48; v.push([800 + Math.cos(a) * 590 * d, 500 + Math.sin(a) * 370 * d, canto()]); }
  return v;
}
if (!isMainThread) {
  const { motor, fila } = workerData, m = await import(motor);
  for (const dia of fila) {
    for (let vez = 0; ; vez++) {
      const r = sorteio(dia * 1009 + vez * 7919 + 17), pista = await m.fazer(desenho(r, dia % 4 === 1), { seed: Math.floor(r() * 65536), style: { relief: Math.floor(r() * 7), walls: Math.floor(r() * 4), bank: Math.floor(r() * 3) }, clean: true }, 2500 + r() * 1100);
      if (!pista) continue;
      const c = await m.correr(pista.code, VOLTAS, 'club', dia);
      if (c.terminou && c.segundos < 170 && c.segundos > 70 && c.anuladas === 0 && c.ritmo < 1.2) { parentPort.postMessage({ dia, code: pista.code, curvas: pista.curvas, km: pista.km, pontes: pista.pontes, vez, ...c }); break; }
    }
  }
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const quantas = Number(process.argv[2]) || TOTAL, { motor, limpar } = await montarMotor(), nucleos = Math.max(1, Math.min(8, availableParallelism() - 2)), feitas = [], t0 = Date.now();
  await Promise.all(Array.from({ length: nucleos }, (_, k) => new Promise((ok, ruim) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { motor, fila: Array.from({ length: quantas }, (_, i) => i).filter(i => i % nucleos === k) } });
    w.on('message', x => feitas.push(x)); w.on('error', ruim); w.on('exit', c => c ? ruim(new Error('parou no meio')) : ok());
  })));
  limpar(); feitas.sort((a, b) => a.dia - b.dia);
  const faixa = f => { const l = feitas.map(f).sort((a, b) => a - b); return `${l[0].toFixed(1)} / ${l[l.length >> 1].toFixed(1)} / ${l.at(-1).toFixed(1)}`; };
  console.log(`${feitas.length} pistas em ${((Date.now() - t0) / 1000).toFixed(0)} s. menor / do meio / maior: km ${faixa(p => p.km)}, curvas ${faixa(p => p.curvas)}, segundos ${faixa(p => p.segundos)}, melhor volta sobre a referencia ${faixa(p => p.ritmo * 100)}, tentativas ${faixa(p => p.vez)}, pontos do piloto ${faixa(p => p.pontos)}, volta do piloto ${faixa(p => p.volta)}, com ponte ${feitas.filter(p => p.pontes).length}, letras do codigo ${faixa(p => p.code.length)}`);
  if (quantas === TOTAL) writeFileSync(join(jogo, 'src', 'pistas.json'), JSON.stringify(feitas.map(p => p.code), null, 0).replaceAll('","', '",\n"') + '\n');
}
