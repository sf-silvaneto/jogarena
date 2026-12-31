// De Gary vs. Gravity, de AIHubMix (MIT, Copyright (c) 2026 UESTC-NAD). Textos em português e ligação com a Jogarena por nós.
// Os sons, todos feitos na hora, como no original.
export function criarSom() {
  let ac = null, saida, vento, mudo = false, volume = 1, parado = false;
  function ligar() {
    if (ac) { if (!parado) void ac.resume(); return; }
    try { ac = new AudioContext(); } catch { return; }
    saida = ac.createGain(); saida.gain.value = mudo ? 0 : .8 * volume; saida.connect(ac.destination);
    const n = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) d[i] = l = l * .97 + (Math.random() * 2 - 1) * .06;
    const s = ac.createBufferSource(); s.buffer = n; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 400; f.Q.value = .6;
    vento = ac.createGain(); vento.gain.value = .1; s.connect(f).connect(vento).connect(saida); s.start(); vento.f = f;
  }
  function nota(f0, f1, d, type = 'sine', v = .15, vib = 0, form = 0, at = 0) {
    if (!ac || parado) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + d);
    if (vib) { const l = ac.createOscillator(), k = ac.createGain(); l.frequency.value = vib; k.gain.value = f0 * .1; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + d); }
    let e = o; if (form) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = form; b.Q.value = 3; o.connect(b); e = b; }
    e.connect(g).connect(saida); o.start(t); o.stop(t + d);
  }
  const aplicar = () => { if (saida) saida.gain.setValueAtTime(mudo ? 0 : .8 * volume, ac.currentTime); };
  return {
    destravar: ligar,
    get mudo() { return mudo; },
    ajustar(x, v) { mudo = x; volume = v; aplicar(); },
    pausar(x) { parado = x; if (!ac) return; if (x) void ac.suspend(); else void ac.resume(); },
    /** O vento sobe de tom e de volume com a altura e a velocidade. */
    vento(altura, velocidade) { if (!vento || parado) return; const t = ac.currentTime; vento.gain.setValueAtTime(.06 + Math.min(.12, Math.max(0, altura / 900)) + Math.min(18, Math.max(0, velocidade - 6)) * .02, t); vento.f.frequency.setValueAtTime(350 + velocidade * 40, t); },
    lick: () => nota(220, 900, .11, 'triangle'),
    stick: () => { nota(380, 80, .1, 'square', .07); nota(1400, 260, .07); },
    pop: () => nota(180, 520, .12),
    slip: () => nota(900, 160, .3, 'triangle', .12),
    thud: v => { nota(120, 40, .2, 'sine', .3 * v); nota(260, 60, .1, 'sawtooth', .1 * v); },
    scream: () => { nota(620, 210, 1.7, 'sawtooth', .5, 9, 1050); nota(610, 200, 1.7, 'sawtooth', .3, 9, 2300); },
    laugh: () => { for (let i = 0; i < 6; i++) nota(250 - i * 12, 170 - i * 8, .13, 'sawtooth', .5, 0, 800, i * .16); },
    coo: () => nota(480, 380, .5, 'sine', .15, 22),
    win: () => [392, 523, 659, 784].forEach((f, i) => nota(f, f, .7, 'triangle', .15, 0, 0, i * .15)),
  };
}
