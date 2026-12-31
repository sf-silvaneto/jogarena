// De Hyper Ping Pong, de Danji Tosaka (MIT). Partes do original, com textos em portugues. Licenca em /licencas.txt.
// Os sons do original, feitos na hora: quique, raquete, rede, torcida e ponto.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 1;
    this.noiseBuf = null;
    this.master = null;
  }

  /** O volume e o mudo que a pessoa escolheu para todos os jogos. */
  ajustar(mudo, volume) { this.muted = mudo; this.volume = volume; if (this.master) this.master.gain.value = 0.72 * volume; }
  pausar(x) { if (!this.ctx) return; (x ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.72 * this.volume;
      this.master.connect(this.ctx.destination);

      // Pre-bake 1.5s pink-ish noise buffer
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 1.5);
      this.noiseBuf = this.ctx.createBuffer(1, len, sr);
      const d = this.noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        d[i] = (b0 + b1 + b2 + w * 0.18) * 1.6;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _panNode(xPos) {
    if (!this.ctx.createStereoPanner) return this.master;
    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-0.85, Math.min(0.85, xPos * 0.7));
    p.connect(this.master);
    return p;
  }

  playBounce(speed, xPos = 0) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const dest = this._panNode(xPos);
    const vol = Math.min(0.75, 0.14 + speed * 0.048);

    // Classic celluloid/ABS crisp table "tik" (dual modal resonance + woody knock)
    const freqs = [1280 + Math.random() * 70, 2620 + Math.random() * 120, 480];
    const gains = [vol * 0.55, vol * 0.32, vol * 0.25];
    const decays = [0.038, 0.024, 0.055];

    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freqs[i], now);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.72, now + decays[i]);
      g.gain.setValueAtTime(gains[i], now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + decays[i]);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + decays[i] + 0.005);
    }

    // 3ms transient click
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3400;
    bp.Q.value = 2.0;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.45, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.012);
    src.connect(bp); bp.connect(ng); ng.connect(dest);
    src.start(now, Math.random() * 0.8, 0.02);
  }

  playPaddleHit(speed, spinMag, isSmash, xPos = 0) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const dest = this._panNode(xPos);
    const vol = Math.min(0.95, 0.22 + speed * 0.055);

    // 5-ply carbon blade "tock-crack"
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const baseF = isSmash ? 340 : 410;
    osc.frequency.setValueAtTime(baseF + Math.random() * 45, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.055);
    g.gain.setValueAtTime(vol * 0.65, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g); g.connect(dest);
    osc.start(now); osc.stop(now + 0.065);

    // Rubber brush / crisp snap noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600 + Math.min(2200, spinMag * 12), now);
    bp.Q.value = 1.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.72, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    src.connect(bp); bp.connect(ng); ng.connect(dest);
    src.start(now, Math.random() * 0.8, 0.05);

    if (isSmash) {
      // Sub punch + supersonic whoosh
      const sub = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(110, now);
      sub.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      sg.gain.setValueAtTime(0.45, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      sub.connect(sg); sg.connect(dest);
      sub.start(now); sub.stop(now + 0.16);
    }
  }

  playNetClip(speed) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1900;
    bp.Q.value = 4.5;
    const g = this.ctx.createGain();
    const vol = Math.min(0.45, 0.15 + speed * 0.03);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    src.connect(bp); bp.connect(g); g.connect(this.master);
    src.start(now, Math.random() * 0.5, 0.1);
  }

  playCrowdCheer(intensity = 0.6) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950, now);
    bp.frequency.linearRampToValueAtTime(1400, now + 0.25);
    bp.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16 * intensity, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    src.connect(bp); bp.connect(g); g.connect(this.master);
    src.start(now, 0, 1.1);
  }

  playScoreChime(won, isBig = false) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = won ? (isBig ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880]) : [392.0, 293.66];
    notes.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.28);
      osc.connect(g); g.connect(this.master);
      osc.start(t); osc.stop(t + 0.3);
    });
  }
}
