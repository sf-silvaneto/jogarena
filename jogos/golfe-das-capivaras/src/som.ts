// Som gerado em codigo: o taco, a bola em cada chao, a agua, as folhas, as capivaras e os passarinhos. Ligar, desligar e o volume sao de jogos/comum/som-geral.ts.
export type Som = ReturnType<typeof criarSom>;
export function criarSom(mudo: boolean, volume: number) {
  let c: AudioContext | undefined, saida: GainNode | undefined, chiado: AudioBuffer | undefined, brisa: GainNode | undefined, calado = mudo, forca = volume, baixo = 1, canto = 2;
  const acertar = () => { if (c && saida) saida.gain.setTargetAtTime(calado ? 0 : forca * baixo, c.currentTime, .02); }, pronto = () => !!c && !!saida && !calado && c.state === 'running';
  /** Um sopro de ruido filtrado: serve ao taco, a grama, a areia e a agua. */
  function sopro(nota: number, dura: number, vol: number, tipo: BiquadFilterType = 'bandpass', q = 1, espera = 0, ate = nota) {
    if (!pronto()) return; const s = c!.createBufferSource(), f = c!.createBiquadFilter(), g = c!.createGain(), t = c!.currentTime + espera; s.buffer = chiado!; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(nota, t); f.frequency.exponentialRampToValueAtTime(ate, t + dura);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + Math.min(.008, dura * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + dura); s.connect(f).connect(g).connect(saida!); s.start(t, Math.random()); s.stop(t + dura + .02);
  }
  function nota(freq: number, dura: number, vol: number, espera = 0, tipo: OscillatorType = 'sine', ate = freq) {
    if (!pronto()) return; const o = c!.createOscillator(), g = c!.createGain(), t = c!.currentTime + espera; o.type = tipo; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(ate, t + dura); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dura); o.connect(g).connect(saida!); o.start(t); o.stop(t + dura + .02);
  }
  return {
    get mudo() { return calado; }, nota,
    ajustar(m: boolean, v: number) { calado = m; forca = v; acertar(); }, baixar(x: boolean) { baixo = x ? .35 : 1; acertar(); },
    /** So depois do primeiro toque da pessoa, por regra dos navegadores. */
    abrir() {
      if (typeof AudioContext === 'undefined') return;
      if (!c) {
        c = new AudioContext(); saida = c.createGain(); saida.gain.value = 0; saida.connect(c.destination); chiado = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const s = c.createBufferSource(), f = c.createBiquadFilter(); brisa = c.createGain(); s.buffer = chiado; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; brisa.gain.value = .02; s.connect(f).connect(brisa).connect(saida); s.start();
      }
      void c.resume().catch(() => { /* sem som */ }); acertar();
    },
    pausar(x: boolean) { if (c) void (x ? c.suspend() : c.resume()).catch(() => { /* sem som */ }); },
    vento(v: number) { if (c && brisa) brisa.gain.setTargetAtTime(.012 + v * .012, c.currentTime, .6); },
    /** Passarinhos ao longe, de vez em quando. */
    ambiente(dt: number) { if ((canto -= dt) > 0) return; canto = 3 + Math.random() * 6; const f = 2300 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) nota(f * (1 + Math.random() * .12), .07 + Math.random() * .06, .018, i * .12, 'sine', f * (.85 + Math.random() * .4)); },
    tacada(f: number, putt: boolean) { if (putt) { nota(900, .05, .16, 0, 'triangle', 620); sopro(1900, .03, .12); return; } sopro(700, .16, .1 + f * .16, 'bandpass', .8, 0, 2400); sopro(3200, .05, .3 + f * .5, 'highpass', .7); nota(1500 + f * 500, .07, .16 + f * .22, 0, 'triangle', 700); nota(190, .09, .25 * f + .05, 0, 'sine', 90); },
    chao(oque: string, v: number) {
      const f = Math.min(1, v / 22); if (f < .02) return;
      if (oque === 'water') { sopro(900, .5, .55, 'bandpass', .7, 0, 240); sopro(2600, .3, .22, 'highpass', .6, .05); for (let i = 0; i < 4; i++) nota(420 + Math.random() * 500, .09, .07, .12 + i * .07, 'sine', 900 + Math.random() * 400); }
      else if (oque === 'sand' || oque === 'waste') sopro(2300, .18, .1 + f * .4, 'bandpass', .5, 0, 900); else if (oque === 'folhas') { sopro(3400, .32, .1 + f * .2, 'bandpass', .5); sopro(4300, .22, .08 + f * .1, 'bandpass', .6, .09); }
      else if (oque === 'tronco') { nota(330, .12, .3 + f * .3, 0, 'triangle', 170); sopro(900, .06, .3); } else if (oque === 'pedra' || oque === 'rock' || oque === 'scree') { nota(1250, .06, .1 + f * .3, 0, 'triangle', 800); sopro(2800, .04, .2); }
      else if (oque === 'haste') { nota(1830, .35, .22, 0, 'triangle'); nota(2750, .28, .12); } else if (oque === 'cova') { nota(520, .07, .12 + f, 0, 'triangle', 330); sopro(1100, .05, .1); }
      else if (oque === 'capivara') { nota(980, .12, .16, 0, 'triangle', 1650); nota(1250, .16, .16, .13, 'triangle', 820); } else { nota(150, .08, .06 + f * .32, 0, 'sine', 70); sopro(620, .06, .03 + f * .14, 'lowpass'); }
    },
    toque(cima: boolean) { nota(cima ? 660 : 520, .05, .08, 0, 'triangle'); }, trava() { nota(740, .07, .13, 0, 'triangle'); }, mosca() { nota(1175, .12, .12, 0, 'triangle'); nota(1760, .18, .1, .06, 'triangle'); },
    /** saldo: tacadas menos o par. Palmas quando foi bom, duas notas quando nao foi. */
    buraco(saldo: number) {
      const l = saldo < 0 ? [523, 659, 784, 1047, 1319] : saldo === 0 ? [523, 659, 784] : [440, 392]; l.forEach((n, i) => nota(n, .28, .15, .25 + i * .1, 'triangle'));
      if (saldo <= 0) { const n = saldo < 0 ? 90 : 34; for (let i = 0; i < n; i++) sopro(1200 + Math.random() * 1500, .035, .05 + Math.random() * .07, 'bandpass', 1.2, .35 + Math.random() * (saldo < 0 ? 2 : 1.1)); }
    },
  };
}
