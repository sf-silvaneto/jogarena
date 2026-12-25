// Som do motor e da estrada. A mistura vem do Fuji Drift (MIT); o som e todo gerado em nucleo/motor.js.
import { type Car, slip } from './nucleo/driving.ts';
import { clamp, moisture, smooth, surface } from './nucleo/map.ts';
import { afterfire } from './nucleo/powertrain.ts';
import { comecaMudo, guardarMudo, proximoSom, volumeGeral } from '../../som-geral.ts';

function voz(car: Car) {
  const veloz = Math.hypot(car.forward, car.sideways), rola = smooth(veloz, .8, 11), terra = surface(car.s) === 'Gravel';
  const molhado = terra ? smooth(moisture(car.x, car.z), .27, .94) : 0, a = Math.abs(slip(car));
  const lado = Math.max(car.lock, smooth(Math.min(a, Math.PI - a), .04, .36));
  return {
    rpm: Math.max(655, car.rpm), load: (car.gear ? car.gas : .43) * (1 - .84 * smooth(car.shiftTime, 0, .082)), shift: car.gear,
    boost: car.boost, nitro: Number(car.nitroTicks > 0), lift: car.boost * car.lift, afterfire: afterfire(car) > 0 ? car.afterfireStrength : 0,
    speed: clamp(veloz / 46, 0, 1.3), skid: rola * lado * (terra ? .32 : 1), woods: .15, impact: clamp(car.impact * .14, 0, 1.4),
    gravel: terra ? rola * (1 - .64 * molhado) : 0, spray: rola * molhado,
    road: rola * (.18 + .36 * car.articulation + .27 * lado + .31 * smooth(veloz, 5, 32)),
  };
}

export function criarSom() {
  let ctx: AudioContext | null = null, no: AudioWorkletNode | null = null, ganho: GainNode | null = null, tocando = false, falhou = false;
  let mudo = comecaMudo();
  /** Chame dentro de um toque, clique ou tecla: antes disso o navegador nao deixa tocar. */
  function ligar() {
    if (mudo || falhou) return;
    if (typeof AudioContext === 'undefined' || typeof AudioWorkletNode === 'undefined') { falhou = true; return; }
    if (!ctx) {
      const c = ctx = new AudioContext({ latencyHint: 'interactive' });
      ganho = c.createGain(); ganho.gain.value = .75 * volumeGeral(); ganho.connect(c.destination);
      c.audioWorklet.addModule(new URL('./nucleo/motor.js', import.meta.url))
        .then(() => { no = new AudioWorkletNode(c, 'straight-six', { numberOfInputs: 0, outputChannelCount: [2] }); no.connect(ganho!); document.body.dataset.som = 'pronto'; })
        .catch((e: unknown) => { falhou = true; console.warn('O som do motor nao abriu', e); });
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => { /* o proximo toque tenta de novo */ });
  }
  function apito(nota: number, dura = .12, volume = .12) {
    if (!ctx || !ganho || mudo || ctx.state !== 'running') return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = 'triangle'; o.frequency.value = nota; g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.001, t + dura);
    o.connect(g).connect(ganho); o.start(t); o.stop(t + dura);
  }
  return {
    ligar, apito,
    get mudo() { return mudo; },
    /** Alto, medio, baixo e desligado, em roda. */
    trocar() { mudo = proximoSom(mudo); if (ganho && ctx) ganho.gain.setTargetAtTime(.75 * volumeGeral(), ctx.currentTime, .03); if (!mudo) ligar(); },
    alternar() { mudo = !mudo; guardarMudo(mudo); if (!mudo) ligar(); },
    atualizar(car: Car, ouvir: boolean) {
      if (!no) return;
      const agora = ouvir && !mudo && !document.hidden;
      if (agora || tocando) no.port.postMessage({ ...voz(car), audible: agora });
      tocando = agora;
    },
  };
}
