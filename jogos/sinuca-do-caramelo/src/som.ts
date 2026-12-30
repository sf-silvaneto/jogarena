// Som gerado em codigo. As batidas sao as do original (GPTGames, MIT). Ligar, desligar e o volume sao de jogos/comum/som-geral.ts.
const limitar = (v: number) => Math.min(1, Math.max(.03, v));

export function criarSom(mudo: boolean, volume: number) {
  let c: AudioContext | undefined, saida: GainNode | undefined, chiado: AudioBuffer | undefined, calado = mudo, forca = volume;
  const acertar = () => { if (c && saida) saida.gain.setTargetAtTime(calado ? 0 : forca, c.currentTime, .02); };
  const pode = () => !!c && !!saida && !calado && c.state === 'running';
  function envelope(dura: number, alto: number, espera: number) {
    const g = c!.createGain(), t = c!.currentTime + espera;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(alto, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + dura); g.connect(saida!); return { g, t };
  }
  function nota(tipo: OscillatorType, de: number, ate: number, dura: number, alto: number, espera = 0) {
    if (!pode()) return; const { g, t } = envelope(dura, alto, espera), o = c!.createOscillator();
    o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, ate), t + dura); o.connect(g); o.start(t); o.stop(t + dura + .02);
  }
  function sopro(freq: number, q: number, dura: number, alto: number, espera = 0, tipo: BiquadFilterType = 'bandpass') {
    if (!pode()) return; const { g, t } = envelope(dura, alto, espera), s = c!.createBufferSource(), f = c!.createBiquadFilter();
    s.buffer = chiado!; f.type = tipo; f.frequency.value = freq; f.Q.value = q; s.connect(f); f.connect(g); s.start(t, Math.random() * .3); s.stop(t + dura + .02);
  }
  return {
    get mudo() { return calado; },
    ajustar(m: boolean, v: number) { calado = m; forca = v; acertar(); },
    /** So depois do primeiro toque da pessoa, por regra dos navegadores. */
    abrir() {
      if (typeof AudioContext === 'undefined') return;
      if (!c) {
        c = new AudioContext(); saida = c.createGain(); saida.gain.value = 0; const aperto = c.createDynamicsCompressor(); saida.connect(aperto); aperto.connect(c.destination);
        chiado = c.createBuffer(1, c.sampleRate / 2, c.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      void c.resume().catch(() => { /* sem som */ }); acertar();
    },
    pausar(x: boolean) { if (c) void (x ? c.suspend() : c.resume()).catch(() => { /* sem som */ }); },
    batida(v: number) { const a = limitar(v / 2600); nota('sine', 3400 + a * 900, 2600, .045, .55 * a); nota('triangle', 5200, 4100, .02, .25 * a); sopro(4800, 3, .03, .5 * a); },
    tabela(v: number) { const a = limitar(v / 2600); nota('sine', 150, 70, .09, .5 * a); sopro(500, 1, .06, .3 * a, 0, 'lowpass'); },
    taco(p: number) { const a = .25 + p * .75; nota('triangle', 1300, 600, .03, .4 * a); sopro(2200, 2, .025, .45 * a); },
    cacapa() { nota('sine', 110, 55, .16, .55); sopro(700, 1.5, .12, .3); [.07, .12, .19].forEach((w, i) => nota('sine', 1400 - i * 200, 900, .03, .12, w)); sopro(380, 4, .6, .14, .22); },
    estalo() { nota('sine', 1900, 1500, .03, .08); },
    falta() { nota('sawtooth', 220, 150, .22, .07); },
    vitoria() { [523, 659, 784].forEach((f, i) => nota('triangle', f, f, .5, .12, i * .1)); },
  };
}
