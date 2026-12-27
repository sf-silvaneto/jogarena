// O motor, o vento e os avisos do Flyby (RafalOfficial, MIT), feitos na hora, sem arquivo de som.
import { clamp } from './motor/math.js'

// Entirely local mechanical effects. Each buffer is a pressure or turbulence signal.
function noise(context, seconds) {
  const b = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate)
  const data = b.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return b
}
function ignition(context) {
  const b = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
  const data = b.getChannelData(0)
  // 72 exhaust pulses with uneven firing strength and timing, two seconds at nominal RPM.
  for (let i = 0; i < 72; i++) {
    const start = Math.floor(((i + Math.random() * 0.086) * data.length) / 72)
    const strength = (i % 2 ? 0.54 : 1) * (0.78 + Math.random() * 0.22)
    for (let j = 0; j < context.sampleRate * 0.048; j++) {
      const t = j / context.sampleRate
      const impulse = Math.sin(t * 562) * Math.exp(-t * 142) + 0.4 * Math.sin(t * 1101) * Math.exp(-t * 198)
      data[(start + j) % data.length] +=
        strength * (impulse + 0.153 * (Math.random() - 0.5) * Math.exp(-t * 41))
    }
  }
  return b
}
function route(ctx, output, buffer, kind, hz, q = 0.55) {
  const source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    filter = ctx.createBiquadFilter()
  source.buffer = buffer
  source.loop = true
  filter.type = kind
  filter.frequency.value = hz
  filter.Q.value = q
  gain.gain.value = 0
  source.connect(filter).connect(gain).connect(output)
  source.start()
  return { source, filter, gain: gain.gain }
}
export class Som {
  constructor(mudo, volume) {
    this.mudo = mudo
    this.volume = volume
    this.vivo = false
  }
  ajustar(mudo, volume) {
    this.mudo = mudo
    this.volume = volume
    this.nivel()
  }
  nivel() {
    this.master?.gain.setTargetAtTime(this.mudo ? 0 : this.volume * 0.5, this.ctx.currentTime, 0.03)
  }
  pausar(parado) {
    this.vivo = !parado
    if (parado) this.silence()
  }
  abrir() {
    try {
      if (!this.ctx) {
        const ctx = (this.ctx = new AudioContext({ latencyHint: 'interactive' }))
        const mix = (this.mix = ctx.createGain())
        this.master = ctx.createGain()
        mix.gain.value = 0
        this.master.gain.value = 0
        mix.connect(this.master).connect(ctx.destination)
        const fx = (this.fx = ctx.createGain())
        fx.connect(this.master)
        this.wind = route(ctx, mix, noise(ctx, 3.8), 'bandpass', 618, 0.53)
        this.exhaust = route(ctx, mix, ignition(ctx), 'lowpass', 700)
        this.prop = route(ctx, mix, ignition(ctx), 'bandpass', 188, 1.33)
        this.jet = route(ctx, mix, noise(ctx, 2.77), 'bandpass', 680, 1.7)
        this.air = route(ctx, mix, noise(ctx, 3.16), 'lowpass', 352)
        this.transient = noise(ctx, 2.6)
      }
      this.nivel()
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    } catch {
      this.ctx = null
    }
  }
  // Filtered pressure impulses. Impact layers have independent envelopes
  // so the structural crack leads the deeper pressure wave and debris.
  burst(delay, seconds, from, to, amount, type = 'bandpass', q = 0.63) {
    if (!this.ctx || !this.transient) return
    const ctx = this.ctx,
      start = ctx.currentTime + delay
    const src = ctx.createBufferSource(),
      gain = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    src.buffer = this.transient
    filter.type = type
    filter.Q.value = q
    filter.frequency.setValueAtTime(from, start)
    filter.frequency.exponentialRampToValueAtTime(to, start + seconds * 0.91)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.linearRampToValueAtTime(amount, start + Math.min(0.011, seconds * 0.071))
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds)
    src.connect(filter).connect(gain).connect(this.fx)
    src.start(start, Math.random() * 0.43)
    src.stop(start + seconds + 0.01)
    src.onended = () => {
      src.disconnect()
      filter.disconnect()
      gain.disconnect()
    }
  }
  /** Uma nota curta e redonda, para os aros e os recados. */
  nota(hz, seg, quando = 0, forte = 0.2) {
    if (!this.ctx) return
    const t = this.ctx.currentTime + quando,
      o = this.ctx.createOscillator(),
      g = this.ctx.createGain()
    o.type = 'triangle'
    o.frequency.value = hz
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(forte, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + seg)
    o.connect(g).connect(this.fx)
    o.start(t)
    o.stop(t + seg + 0.02)
    o.onended = () => g.disconnect()
  }
  /** O ar do aro passando e uma nota que sobe a cada acerto seguido. */
  aro(centro, seguidos) {
    this.burst(0, 0.49, 213, 2100, 0.3, 'bandpass', 0.84)
    const hz = 523 * 2 ** (Math.min(12, seguidos) / 12)
    this.nota(hz, 0.28)
    if (centro) this.nota(hz * 1.5, 0.4, 0.09)
  }
  perdeu() {
    this.nota(262, 0.3, 0, 0.16)
  }
  /** Batida abafada, sem estrondo. */
  bateu(agua) {
    this.burst(0, 0.5, agua ? 900 : 420, 90, 0.7, 'lowpass', 0.8)
    if (agua) this.burst(0.06, 0.9, 1888, 400, 0.35, 'bandpass', 0.4)
  }
  etapa() {
    for (const [i, hz] of [523, 659, 784, 1047].entries()) this.nota(hz, 0.5, i * 0.11)
  }
  venceu() {
    for (const [i, hz] of [784, 1047, 1319].entries()) this.nota(hz, 0.45, i * 0.1)
  }
  silence() {
    if (this.mix) {
      this.mix.gain.setTargetAtTime(0, this.ctx.currentTime, 0.041)
      this.fx.gain.setTargetAtTime(0, this.ctx.currentTime, 0.031)
    }
  }
  update(sim, voando) {
    if (!this.ctx || !this.wind) return
    const t = this.ctx.currentTime
    const set = (p, v, r = 0.143) => p.setTargetAtTime(v, t, r)
    set(this.mix.gain, voando && this.vivo && !(sim.recovery > 0) ? 0.8 : 0, 0.058)
    set(this.fx.gain, this.vivo ? 1 : 0, 0.018)
    if (!voando || this.mudo) return
    const { id, max } = sim.plane
    const jet = id === 'vector'
    const rpm = (0.716 + sim.throttle * 0.89 + (sim.speed / max) * 0.151) 
    const throttle = 0.27 + 0.73 * sim.throttle
    const ratio = clamp(sim.speed / max, 0, 1.09)
    set(this.exhaust.source.playbackRate, rpm * (id === 'finch' ? 1.26 : id === 'moth' ? 0.787 : 1), 0.31)
    set(this.exhaust.gain, jet ? 0 : (0.19 + throttle * 0.23))
    set(this.exhaust.filter.frequency, (294 + 562 * throttle))
    set(this.prop.source.playbackRate, rpm * (id === 'marlin' ? 2.081 : 1.48), 0.243)
    set(this.prop.gain, jet ? 0 : throttle * 0.173)
    set(this.prop.filter.frequency, rpm * 137)
    const moving = clamp(sim.speed / 10, 0, 1)
    set(this.wind.gain, (0.096 + ratio * 0.244 + Math.abs(sim.slip) * 0.073) * moving)
    set(this.wind.filter.frequency, (280 + ratio * 1277))
    set(this.jet.gain, jet ? 0.31 * throttle : 0)
    set(this.jet.filter.frequency, 521 + throttle * 2046, 0.4)
    set(this.air.gain, jet ? 0.869 * throttle : 0.099 * ratio)
    set(this.air.filter.frequency, jet ? 386 : 197)
  }
}
