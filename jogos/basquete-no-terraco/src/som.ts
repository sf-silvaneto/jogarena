// Os seis sons gravados do original, todos em dominio publico (CC0; autores em public/licencas.txt), e a buzina do fim, gerada em codigo.
// Ligar, desligar e o volume sao de jogos/comum/som-geral.ts.
import aro from '../assets/aro.mp3?url';
import lanca from '../assets/lanca.mp3?url';
import pega from '../assets/pega.mp3?url';
import quadra from '../assets/quadra.mp3?url';
import rede from '../assets/rede.mp3?url';
import tabela from '../assets/tabela.mp3?url';

const ARQUIVOS = { aro, lanca, pega, quadra, rede, tabela }, NOMES = Object.keys(ARQUIVOS) as Som[], prender = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export type Som = keyof typeof ARQUIVOS;

export function criarSom(mudo: boolean, volume: number) {
  let c: AudioContext | undefined, saida: GainNode | undefined, buzina: AudioBuffer | undefined, calado = mudo, forca = volume;
  const prontos = new Map<Som, AudioBuffer>(), baixados = new Map<Som, Promise<ArrayBuffer>>();
  const acertar = () => { if (c && saida) saida.gain.setTargetAtTime(calado ? 0 : forca, c.currentTime, .02); };
  /** Baixa antes do primeiro arremesso, sem segurar a abertura. Se um falhar, o jogo segue sem ele. */
  const baixar = () => { for (const n of NOMES) if (!baixados.has(n)) { const b = fetch(ARQUIVOS[n]).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(n))); b.catch(() => baixados.delete(n)); baixados.set(n, b); } };
  function sair(som: AudioBuffer, alto: number, lado: number, ritmo: number, de = 0) {
    const s = c!.createBufferSource(), g = c!.createGain(); s.buffer = som; s.playbackRate.value = ritmo; g.gain.value = alto; s.connect(g);
    // O Safari antigo nao tem os lados.
    if ('createStereoPanner' in c!) { const e = c!.createStereoPanner(); e.pan.value = prender(lado, -.74, .74); g.connect(e).connect(saida!); } else g.connect(saida!); s.start(0, de);
  }
  function nota(freq: number, dura: number, espera = 0) {
    if (!c || !saida || calado || c.state !== 'running') return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + espera;
    o.type = 'triangle'; o.frequency.value = freq; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.0005, t + dura); o.connect(g).connect(saida); o.start(t); o.stop(t + dura + .02);
  }
  return {
    get mudo() { return calado; }, baixar, nota,
    ajustar(m: boolean, v: number) { calado = m; forca = v; acertar(); },
    /** So depois do primeiro toque da pessoa, por regra dos navegadores. */
    abrir() {
      if (typeof AudioContext === 'undefined') return;
      if (!c) {
        const a = c = new AudioContext({ latencyHint: 'interactive' }); saida = a.createGain(); saida.gain.value = 0; const aperto = a.createDynamicsCompressor();
        aperto.threshold.value = -6; aperto.knee.value = 4; aperto.ratio.value = 16; aperto.attack.value = .002; aperto.release.value = .09; saida.connect(aperto).connect(a.destination);
        baixar(); for (const [n, b] of baixados) void b.then(x => a.decodeAudioData(x)).then(x => { prontos.set(n, x); }).catch(() => { /* sem este som */ });
        buzina = a.createBuffer(1, Math.floor(a.sampleRate * .52), a.sampleRate); const d = buzina.getChannelData(0);
        for (let i = 0; i < d.length; i++) { const t = i / a.sampleRate, f = 2 * Math.PI * (t - .006 * (1 - Math.exp(-t * 100))); d[i] = .53 * Math.tanh(2.4 * (Math.sin(164 * f) + .63 * Math.sin(218 * f))) * Math.min(1, t * 70) * Math.exp(-Math.max(0, t - .35) * 40); }
      }
      void c.resume().catch(() => { /* sem som */ }); acertar();
    },
    pausar(x: boolean) { if (c) void (x ? c.suspend() : c.resume()).catch(() => { /* sem som */ }); },
    toca(n: Som, alto: number, lado = 0, ritmo = 1) { const s = prontos.get(n); if (s && c && !calado && c.state === 'running') sair(s, alto, lado, ritmo * (.965 + Math.random() * .07), n === 'tabela' ? .018 : 0); },
    buzina() { if (buzina && c && !calado && c.state === 'running') sair(buzina, .38, 0, 1); },
  };
}
