// O motor sem tela, para o Node: ferramentas/pistas-do-dia.mjs sorteia as pistas com ele, e o teste do jogo confere as regras.
import { createField } from './motor/ai';
import { createRace } from './motor/race';
import { buildFromStroke, decodeTrack, finaliseTrack, type BuildOptions } from './motor/track';
import { filleted } from './motor/track/math';
import { brakeHelp, guiar, HELP, MARGEM_CALMO } from './motor/input/brakeHelp';
import type { Pace, Track } from './motor/contracts';
import { pontosDaCorrida, voltaDeReferencia } from './pontos';

export { pontosDaCorrida, voltaDeReferencia } from './pontos';
/** Transforma os cantos sorteados em pista, com cerca de `metros`. Nulo se o desenho nao presta. */
export async function fazer(cantos: [number, number, number][], opcoes: BuildOptions, metros: number) {
  try {
    const feito = (k: number) => buildFromStroke(filleted(cantos.map(([x, y, r]) => [800 + (x - 800) * k, 500 + (y - 500) * k, r / 1.75] as const)), opcoes);
    const antes = feito(1), k = metros / antes.track.length, { track, notes } = feito(k);
    if (notes.some(n => n.kind === 'untangled' || n.kind === 'scaled') || Math.abs(track.length - metros) > metros * .15 || track.corners.length < 6 || track.corners.length > 16) return null;
    return { code: track.code, km: track.length / 1000, curvas: track.corners.length, pontes: track.bridges.length };
  } catch { return null; }
}
/** Corre com o piloto automatico no lugar da pessoa, em passos de `dt`. */
export async function correr(code: string, voltas: number, ritmo: Pace, semente: number, dt = 1 / 30, rivais = 7) {
  const t: Track = decodeTrack(code); await finaliseTrack(t);
  const race = createRace(t, { laps: voltas, rivals: rivais, pace: ritmo, seed: semente }, createField(t, { pace: ritmo, seed: semente * 7 + t.seed % 1000 }));
  race.autopilot = true; race.start(); let n = 0, anuladas = 0; const nada = { throttle: 0, brake: 0, steer: 0, device: 'keys' as const, shift: 0 as const };
  while (!race.allFinished() && n++ < 600 / dt) { race.step(dt, nada); for (const e of race.events) if (e.t === 'lap' && !e.valid) anuladas++; race.events.length = 0; }
  const eu = race.state[0], melhor = Math.min(...race.state.map(s => s.bestLap || 1e9)), ref = voltaDeReferencia(t);
  return { terminou: race.allFinished(), segundos: Math.max(...race.state.map(s => s.finishTime)), posicao: eu.pos, volta: eu.bestLap, ritmo: melhor / ref, meuRitmo: eu.bestLap / ref, ref, anuladas, pontos: pontosDaCorrida(race).total };
}

/** Uma pessoa sem pratica: teclas inteiras, reacao de `atraso` segundos, pelo meio da pista, com a ajuda para frear. Como gente, ela preve para onde o carro vai virar enquanto reage. Serve para conferir se as metas do dia sao justas. */
export async function correrComoGente(code: string, semente: number, atraso = .25, ritmo: Pace = 'club', margem = ritmo === 'club' ? MARGEM_CALMO : HELP.margin, linha = .6, guia = ritmo === 'club') {
  const t = decodeTrack(code); await finaliseTrack(t); const dt = 1 / 30;
  const race = createRace(t, { laps: 2, rivals: 7, pace: ritmo, seed: semente }, createField(t, { pace: ritmo, seed: semente * 7 + t.seed % 1000 })), fila: number[] = Array(Math.round(atraso / dt)).fill(0);
  race.start(); let n = 0, foi = false, fora = 0, antes = race.views[0].yaw, giro = 0;
  while (!race.state[0].finished && n++ < 400 / dt) {
    const eu = race.views[0], l = race.locs[0], j = (l.i + Math.round((8 + eu.speed * (.4 + atraso)) / t.ds)) % t.n;
    giro += (Math.atan2(Math.sin(eu.yaw - antes), Math.cos(eu.yaw - antes)) / dt - giro) * .5; antes = eu.yaw;
    const lado = t.lines[0].off[j] * linha, px = t.x[j] - t.tz[j] * lado, pz = t.z[j] + t.tx[j] * lado;
    let erro = Math.atan2(px - eu.pos.x, pz - eu.pos.z) - eu.yaw - giro * (atraso + .12); erro = Math.atan2(Math.sin(erro), Math.cos(erro));
    fila.push(erro > .05 ? 1 : erro < -.05 ? -1 : 0); const mao = { throttle: foi ? 1 : 0, brake: 0, steer: fila.shift()!, device: 'keys' as const, shift: 0 as const };
    if (foi) { brakeHelp(t, l, eu.speed, eu.yaw, mao, margem); if (guia) guiar(t, l, eu.pos.x, eu.pos.z, eu.speed, eu.yaw, mao); } race.step(dt, mao); if (race.state[0].offTrack) fora += dt;
    for (const e of race.events) if (e.t === 'go') foi = true; race.events.length = 0;
  }
  for (let i = 0; i < 6 / dt; i++) race.step(dt, { throttle: 0, brake: 0, steer: 0, device: 'keys', shift: 0 });
  return { terminou: race.state[0].finished, lugar: race.state[0].pos, volta: race.state[0].bestLap, fora, pontos: pontosDaCorrida(race).total };
}
