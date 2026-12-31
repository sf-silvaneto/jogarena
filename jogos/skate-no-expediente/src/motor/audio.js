// All sound is synthesised: urethane on stone, steel on steel, a grown man on porcelain.
import { HARD, BELL } from './core/level.js';
const ROLL = { towel: 0.10, porcelain: 0.17, wood: 0.27, soap: 0.12, desk: 0.24, keys: 0.10, paper: 0.15, card: 0.24, screen: 0.20, tray: 0.27, cloth: 0.12, glass: 0.18, dough: 0.07, cheese: 0.06, foil: 0.20 }, PITCH = { towel: 0.45, porcelain: 1.35, wood: 0.75, desk: 0.85, paper: 0.7, card: 0.65, screen: 1.25, tray: 1.1, cloth: 0.45, glass: 1.3, dough: 0.4, cheese: 0.4, foil: 1.5, keys: 0.8 };
export class Sound {
  constructor(mudo = false, volume = 1) {
    const C = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.muted = mudo; this.volume = volume; this.ligado = false; this.out = C.createGain(); this.out.gain.value = 0; const cp = C.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; this.out.connect(cp).connect(C.destination);
    const n = C.sampleRate * 3, b = this.noise = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; p = p * 0.965 + w * 0.035; d[i] = w * 0.45 + p * 4.2; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); }
    const ir = C.createBuffer(2, C.sampleRate * 2.3, C.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 4.2) * (i < 260 ? i / 260 : 1) * (1 + 1.6 * Math.exp(-(((i - 1500) / 260) ** 2)) + 1.2 * Math.exp(-(((i - 3100) / 300) ** 2))); } const rv = C.createConvolver(); rv.buffer = ir; this.wet = C.createGain(); this.wet.gain.value = 0.34; this.wet.connect(rv).connect(this.out);
    const loop = (fs) => { const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.start(0, Math.random() * 2); const g = C.createGain(); g.gain.value = 0; for (const [t, f, q, a = 1] of fs) { const k = C.createBiquadFilter(); k.type = t; k.frequency.value = f; k.Q.value = q; const h = C.createGain(); h.gain.value = a; s.connect(k); k.connect(h).connect(g); (g.f ??= []).push(k); } g.connect(this.out); g.connect(this.wet); g.src = s; return g; };
    this.roll = loop([['lowpass', 420, 0.7, 1.1], ['bandpass', 1250, 0.8, 0.5]]); this.steel = loop([['bandpass', 2350, 9, 1.5], ['bandpass', 3900, 12, 1.1], ['bandpass', 6100, 9, 0.7], ['bandpass', 720, 3, 0.5]]); this.stone = loop([['bandpass', 1500, 1.1, 1], ['highpass', 3600, 0.7, 0.28], ['lowpass', 260, 1, 0.9]]); this.slide = loop([['bandpass', 1050, 2.6, 1], ['bandpass', 2100, 5, 0.5]]); this.wind = loop([['lowpass', 380, 0.6, 1]]);
    this.rush = loop([['bandpass', 700, 0.7, 1], ['highpass', 2600, 0.6, 0.22]]); this.scrub = loop([['bandpass', 640, 1.6, 1], ['bandpass', 1750, 3.5, 0.55], ['highpass', 4200, 0.7, 0.25]]); this.bowl = loop([['bandpass', 176, 14, 2.2], ['bandpass', 283, 16, 1.8], ['bandpass', 447, 18, 1.1]]); // air past the ears; urethane going sideways; the hollow under a basin this.dripT = 3; this.air = 0; this.dist = 0;
  }
  get mudo() { return this.muted; }
  /** Ligar, desligar e o volume sao de jogos/comum/som-geral.ts. */
  ajustar(mudo, volume) { this.muted = mudo; this.volume = volume; this.start(this.ligado); }
  /** So depois do primeiro toque da pessoa, por regra dos navegadores. */
  start(ligar = true) { this.ligado = ligar; if (ligar) void this.c.resume().catch(() => {}); this.out.gain.setTargetAtTime(ligar && !this.muted ? 0.85 * this.volume : 0, this.c.currentTime, 0.1); }
  pausar(x) { if (this.ligado) void (x ? this.c.suspend() : this.c.resume()).catch(() => {}); }
  set(g, v, k = 0.04) { g.gain.setTargetAtTime(v, this.c.currentTime, k); }
  hit(f, dur, vol, type = 'bandpass', q = 1.2, at = 0) { const C = this.c, t = C.currentTime + at, s = C.createBufferSource(); s.buffer = this.noise; const k = C.createBiquadFilter(); k.type = type; k.frequency.value = f; k.Q.value = q; const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(k).connect(g); g.connect(this.out); g.connect(this.wet); s.start(t, Math.random() * 2.5, dur + 0.05); }
  tone(f, dur, vol, f2 = f, type = 'sine', at = 0) { const C = this.c, t = C.currentTime + at, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(this.out); g.connect(this.wet); o.start(t); o.stop(t + dur + 0.05); }
  /** porcelain is a bell with a man in it: a few inharmonic modes, the low ones last */
  ring(v, f = 196) { for (const [k, a, d] of [[1, 1, 0.85], [1.62, 0.7, 0.6], [2.55, 0.45, 0.42], [4.1, 0.2, 0.22]]) this.tone(f * k, d, v * a, f * k * 0.995); }
  /** a calendar chime: meeting survived */
  done(all) { const v = 0.11; [659, 988].concat(all ? [1319, 1760, 2093] : []).forEach((f, i) => { this.tone(f, 0.9, v, f, 'sine', 0.12 + i * 0.13); this.tone(f * 2, 0.35, v * 0.3, f * 2, 'sine', 0.12 + i * 0.13); }); }
  /** the phone, on stone */
  buzz(d) { const v = 0.32 / (1 + d * d * 0.03); for (let k = 0; k < 2; k++) for (let i = 0; i < 14; i++) { const at = k * 0.42 + i * 0.019; this.tone(148, 0.022, v, 140, 'square', at); this.hit(900, 0.016, v * 0.6, 'bandpass', 2, at); } }
  drip() { const f = 900 + Math.random() * 500, v = 0.05 + Math.random() * 0.03; this.tone(f, 0.05, v, f * 1.9); this.tone(f * 0.6, 0.12, v * 0.5, f * 0.9, 'sine', 0.03); }
  thud(n, v) { for (let i = 0; i < n; i++) { const at = Math.random() ** 1.5 * 0.5, f = 90 + Math.random() * 120; this.tone(f, 0.09, v * (0.4 + Math.random() * 0.6), f * 0.6, 'sine', at); this.hit(500 + Math.random() * 900, 0.05, v * 0.5, 'bandpass', 1.5, at); } }
  paper(n) { for (let i = 0; i < n; i++) this.hit(3200 + Math.random() * 3000, 0.06 + Math.random() * 0.1, 0.05 + Math.random() * 0.06, 'bandpass', 0.8, 0.1 + Math.random() * 1.3); }
  glide(p, v, k = 0.05) { p.setTargetAtTime(v, this.c.currentTime, k); }
  update(dt, sk, ts, feel) {
    const g = sk.state === 'ground', v = sk.speed, air = sk.state === 'air', basin = sk.surf === 'porcelain' && (sk.basin ?? 'sink'), china = !!basin && BELL.test(basin), soft = basin === 'chair', what = soft ? 'cloth' : sk.surf, slip = g ? Math.abs(Math.sin(feel?.slip ?? sk.slide)) : 0, load = g ? Math.min(2.2, Math.max(0.5, feel?.g ?? 1)) : 0;
    // wheels: louder and higher with speed, heavier when the ground pushes back
    const r = g ? Math.min(1.45, Math.pow(v / 8, 1.25)) * (0.75 + 0.25 * load) : 0; this.glide(this.roll.src.playbackRate, (0.62 + Math.min(1.15, v * 0.092)) * ts); this.set(this.roll, r * (ROLL[what] ?? 0.22) * (sk.manual ? 0.65 : 1), g ? 0.04 : 0.018); { const k = PITCH[what] ?? 1; this.glide(this.roll.f[0].frequency, (200 + v * 78) * k); this.glide(this.roll.f[1].frequency, (650 + v * 230) * k); }
    this.set(this.bowl, g && basin && !soft ? Math.min(1, v / 9) * (0.10 + 0.07 * load) : 0, 0.08); this.glide(this.bowl.src.playbackRate, (0.8 + v * 0.03) * ts);
    // sideways: a hiss in a hard carve, a proper bark in a slide
    { const carve = g ? Math.max(0, Math.abs(feel?.lat ?? 0) - 3.5) / 9 : 0, s = Math.max(0, slip - 0.10) / 0.9, k = Math.min(1.1, v / 6.5); this.set(this.scrub, Math.min(0.55, s * k * 0.62 + carve * k * 0.13), 0.025); this.glide(this.scrub.f[0].frequency, 430 + v * 48 + slip * 160); this.glide(this.scrub.f[1].frequency, (1150 + v * 125) * (china ? 1.25 : 1)); this.set(this.slide, s > 0.25 ? s * k * 0.16 : 0, 0.03); this.glide(this.slide.f[0].frequency, 820 + v * 55); }
    // air: nothing below a jog, then it builds; a whoosh over the top of a big one
    { const w = Math.max(0, v - 5) / 9, big = air ? Math.min(1, Math.max(0, sk.airT - 0.22) * 2.2) * Math.min(1, v / 5) : 0; this.set(this.rush, Math.min(0.34, w * w * 0.42 + w * 0.05 + big * 0.13), air ? 0.10 : 0.16); this.glide(this.rush.f[0].frequency, 360 + v * 62 + big * Math.abs(sk.vel.y) * 70, 0.1); }
    const gr = sk.state === 'grind' ? sk.grind : null, steel = gr && HARD.test(gr.s.e.name), gv = gr ? Math.min(1, 0.35 + gr.v / 8) : 0; this.set(this.steel, gr && steel ? gv * (gr.par ? 0.5 : 0.2) : 0, 0.015); this.set(this.stone, gr && (!steel || !gr.par) ? gv * 0.24 : 0, 0.015); this.steel.src.playbackRate.value = (0.8 + (gr ? gr.v * 0.05 : 0)) * ts;
    this.set(this.wind, 0.045 + Math.min(0.14, v * v * 0.0018) + 0.02 * Math.sin(this.c.currentTime * 0.6), 0.3);
    if (g && v > 1 && sk.surf === 'wood') { this.dist += v * dt; if (this.dist > 0.8) { this.dist = 0; const a = Math.min(0.3, 0.06 + v * 0.03); this.hit(420, 0.05, a, 'bandpass', 2); this.tone(125, 0.05, a, 80); } } // boards of the bath tray
    if (g && v > 0.6 && (sk.surf === 'keys' || sk.surf === 'foil')) { this.dist += v * dt; if (sk.surf === 'keys' ? this.dist > 0.42 : Math.random() < v * dt * 2.4) { this.dist = 0; if (sk.surf === 'foil') this.hit(4200 + Math.random() * 3800, 0.03, 0.05 + Math.random() * 0.10, 'bandpass', 2.5); else for (const [at, a] of [[0, 1], [0.05, 0.5]]) { this.hit(2300 + Math.random() * 900, 0.022, 0.34 * a, 'bandpass', 2, at); this.tone(190, 0.03, 0.16 * a, 130, 'triangle', at); } } } // two rows of keys at a time; tin foil
    this.china = china; this.dripT -= dt; if (this.dripT < 0) { this.dripT = 1.6 + Math.random() * 3.5; this.drip(); }
  }
  event(e) {
    switch (e.type) {
      case 'pop': { const k = 0.75 + 0.45 * Math.min(1, (e.h ?? 0.5) / 0.86); this.hit(2500, 0.035, 0.8 * k, 'bandpass', 0.9); this.hit(760, 0.06, 0.75 * k, 'bandpass', 2.2); this.tone(410, 0.045, 0.30 * k, 300, 'triangle'); this.tone(185, 0.10, 0.6 * k, 80); if (this.china) this.ring(0.07 * k); break; }
      case 'flick': this.hit(3800, 0.03, 0.10, 'highpass', 0.7); break; case 'catch': this.hit(1500, 0.03, 0.34, 'bandpass', 1.6); this.tone(330, 0.035, 0.16, 210); break;
      case 'land': { const k = Math.min(1, e.impact / 6.5), k2 = 0.35 + 0.65 * k; for (const [at, a] of [[0, 1], [0.014 + 0.012 * (1 - k), 0.7]]) { this.hit(1500, 0.04, 0.55 * k2 * a, 'bandpass', 1.1, at); this.hit(520, 0.075, 0.9 * k2 * a, 'bandpass', 1.5, at); this.tone(330, 0.05, 0.22 * k2 * a, 230, 'triangle', at); } this.hit(260, 0.13, 0.35 + 0.8 * k, 'lowpass', 0.8); this.tone(118, 0.10 + 0.08 * k, 0.25 + 0.6 * k, 48); if (this.china) this.ring(0.05 + 0.13 * k); if (e.sketchy) this.hit(900, 0.25, 0.25, 'bandpass', 1.5); break; } // two axles, never quite together
      case 'slide': this.hit(1100, 0.12, 0.3, 'bandpass', 1.6); break; case 'revert': this.hit(1350, 0.10, 0.34, 'bandpass', 1.8); this.tone(240, 0.05, 0.14, 150); break;
      case 'grindEnd': if (e.hop || e.roll) { const k = e.hop ? 0.45 : 0.7; this.hit(1500, 0.04, 0.5 * k, 'bandpass', 1.2); this.hit(480, 0.08, 0.8 * k, 'bandpass', 1.6, e.roll ? 0.05 : 0); this.tone(150, 0.09, 0.4 * k, 70); if (e.roll === 'in') this.ring(0.09); } break;
      case 'grind': { const st = HARD.test(e.edge); this.hit(st ? 2900 : 1300, 0.16, 0.7, 'bandpass', st ? 5 : 1.2); if (st) for (const f of [1460, 2310, 3720]) this.tone(f, 0.5, 0.055, f * 0.995); this.tone(140, 0.09, 0.4, 70); if (BELL.test(e.edge)) this.ring(0.10, 232); break; }
      case 'push': this.hit(900, 0.28, 0.17, 'bandpass', 0.7); break; case 'scrape': this.hit(1500, 0.35, 0.5, 'bandpass', 1); break; case 'bump': this.hit(300, 0.09, 0.5, 'lowpass', 1); break;
      case 'bail': this.hit(260, 0.22, 1.1, 'lowpass', 0.8); this.tone(85, 0.25, 0.6, 40); this.thud(9, 0.34); this.paper(26); break;
    }
  }
}
