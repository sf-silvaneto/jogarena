// Short, reusable excitations. There is no audio file or per-sample work in the game loop.
import { clamp, smooth } from '../math.js'

export const rate = 24000
export const turn = 2 * Math.PI

// Same sequence as random() in math.js. Noise bursts can keep the
// seed in a local variable through the entire filter pass.
function advance(seed) { return Math.imul(seed, 1664525) + 1013904223 | 0 }
export class Noise {
  constructor(seed) { this.seed = seed }
  next() {
    this.seed = advance(this.seed)
    return (this.seed >>> 0) / 4294967296
  }
}

// One cycle per table. Advancing by phaseStep per sample gives 1 Hz.
// Fixed harmonic blends use a single interpolated lookup per sample.
const size = 16384
export const phaseStep = size / rate
const cycle = new Float64Array(size + 1)
for (let i = 0; i < cycle.length; i++) cycle[i] = Math.sin(i * turn / size)

export function partials(h1, h2, h3, h4 = 0, h6 = 0) {
  const table = new Float64Array(size + 1)
  const mask = size - 1
  for (let i = 0; i < table.length; i++) {
    table[i] = h1 * cycle[i] + h2 * cycle[i * 2 & mask] + h3 * cycle[i * 3 & mask]
      + h4 * cycle[i * 4 & mask] + h6 * cycle[i * 6 & mask]
  }
  return table
}

export function lookup(angle, table = cycle) {
  const n = angle | 0, i = n & (size - 1)
  return table[i] + (table[i + 1] - table[i]) * (angle - n)
}

function maximum(samples, peak) {
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.abs(samples[i])
    if (sample > peak) peak = sample
  }
  return peak
}

function scale(samples, gain) {
  for (let i = 0; i < samples.length; i++) samples[i] *= gain
}

export function wave(ctx, duration, draw, stereo = false, loop = false) {
  const n = Math.round(rate * duration)
  const out = ctx.createBuffer(stereo ? 2 : 1, n, rate)
  const overlap = loop ? 640 : 0
  let peak = 1e-6
  for (let c = 0; c < out.numberOfChannels; c++) {
    const dst = out.getChannelData(c)
    const samples = loop ? new Float32Array(n + overlap) : dst
    draw(samples, c)
    if (loop) {
      dst.set(samples.subarray(0, n))
      for (let i = 0; i < overlap; i++) {
        dst[i] += (samples[n + i] - dst[i]) * (1 - i / overlap)
      }
    } else {
      for (let i = 0; i < 80; i++) dst[n - 1 - i] *= i / 80
    }
    peak = maximum(dst, peak)
  }
  for (let c = 0; c < out.numberOfChannels; c++) {
    scale(out.getChannelData(c), .94 / peak)
  }
  return out
}

// Bandpass biquad in transposed direct form II. Two delays per resonator.
export class Band {
  constructor(hz, width) {
    const r = Math.exp(-Math.PI * width / rate)
    this.a = 2 * r * Math.cos(turn * hz / rate)
    this.b = r * r
    this.c = (1 - this.b) * .5
    this.u = this.v = 0
  }
  feed(x) {
    const input = this.c * x
    const y = input + this.u
    this.u = this.a * y + this.v
    this.v = -input - this.b * y
    return y
  }
}

// Damped mechanical modes, with an optional high initial pitch for soft impacts.
export function ring(dst, at, seconds, hz, gain, bend = 0) {
  const i0 = Math.floor(rate * at)
  const i1 = Math.min(dst.length, i0 + rate * seconds)
  const decay = Math.exp(-6 / (rate * seconds))
  let phase = 0
  const increment = hz * phaseStep
  bend *= phaseStep
  for (let i = i0; i < i1; i++) {
    dst[i] += gain * lookup(phase)
    phase += increment + bend
    gain *= decay
    bend *= decay * decay
  }
}

export function puff(dst, rnd, at, seconds, hz, width, gain) {
  const f = new Band(hz, width)
  const i0 = Math.floor(rate * at)
  const i1 = Math.min(dst.length, i0 + rate * seconds)
  const decay = Math.exp(-5 / (rate * seconds))
  let seed = rnd.seed
  for (let i = i0; i < i1; i++) {
    seed = advance(seed)
    dst[i] += gain * f.feed((seed >>> 0) / 2147483648 - 1)
    gain *= decay
  }
  rnd.seed = seed
}

function ground(ctx, rnd, gravel) {
  return wave(ctx, 2.4, dst => {
    const body = new Band(158, 138)
    const dirt = new Band(gravel ? 1600 : 680, gravel ? 1900 : 510)
    let pressure = .5, next = .5
    for (let i = 0; i < dst.length; i++) {
      if (i % 1290 === 0) next = .38 + .62 * rnd.next()
      pressure += (next - pressure) * .004
      const x = 2 * rnd.next() - 1
      // Changes in tread pressure ride on top of the continuous noise.
      const tread = 1 + .19 * lookup(size * i / 102)
      dst[i] = pressure * (body.feed(x) * 2 + dirt.feed(x) * tread * .73 + .017 * x)
    }
    for (let i = 0; i < (gravel ? 446 : 107); i++) {
      const at = rnd.next() * 2.43
      const loud = rnd.next() ** 4
      if (gravel) {
        puff(dst, rnd, at, .022, 1300 + 1900 * rnd.next(), 1820, loud)
        ring(dst, at, .018, 270 + 510 * rnd.next(), .20 * loud, 400)
      } else {
        puff(dst, rnd, at, .061, 270, 140, loud)
      }
    }
  }, false, true)
}

function mixVoice(dst, voice, offset, gain) {
  const end = Math.min(voice.length, dst.length - offset)
  for (let j = 0; j < end; j++) dst[offset + j] += voice[j] * gain
  for (let j = end; j < voice.length; j++) dst[j - end] += voice[j] * gain
}

function crowdVoice(ctx, rnd, index) {
  // Duration, pitch, the first three vowel formants, and the pitch contour.
  // Each person has their own length and timing for the rising/falling shout.
  const [duration, freq, a, b, c, peak, rise, drop] = [
    [.64, 186, 690, 1580, 2350, .11, .42, .36],
    [.88, 292, 810, 1310, 2820, .21, .59, .31],
    [1.31, 263, 412, 871, 2485, .33, .71, .59],
    [.49, 334, 574, 1860, 3150, .16, .46, .49],
    [1.13, 218, 783, 1350, 2580, .09, .26, .23],
    [.71, 300, 760, 1610, 2960, .08, .53, .38],
    [.69, 206, 483, 992, 2350, .31, .34, .44],
    [1.43, 361, 540, 984, 2760, .24, .54, .71],
  ][index]
  return wave(ctx, duration, dst => {
    const f1 = new Band(a, 131), f2 = new Band(b, 181), f3 = new Band(c, 321)
    const close = new Band(.73 * a, 109)
    let phase = 0, fall = 0, jitter = 0
    for (let i = 0; i < dst.length; i++) {
      const t = i / dst.length
      const fade = smooth(peak + .13, 1, t)
      const env = smooth(0, .061, t) * (1 - fade ** 2)
      jitter += .011 * (rnd.next() - .5) - .009 * jitter
      const pitch = freq * (.91 + rise * smooth(0, peak, t) - drop * fade
        + .023 * Math.sin(t * (24 + index)) + jitter)
      phase += pitch / rate
      if (phase >= 1) phase--
      fall += .2 * ((phase < .37 ? phase * (1 - phase / .37) * 12 : 0) - fall)
      const x = fall + .19 * (rnd.next() - .5)
      dst[i] = env * ((1 - fade) * f1.feed(x) + fade * close.feed(x) + .72 * f2.feed(x) + .38 * f3.feed(x))
    }
  })
}

function horn(ctx) {
  // Two independently starting and detuning reeds.
  return wave(ctx, 1.1, dst => {
    const reedTone = partials(1, .68, .44, .28, -.14)
    function reed(base, at) {
      let phase = 0
      const end = Math.min(dst.length, (at + .61 + 1 / 3) * rate)
      for (let i = Math.floor(at * rate); i < end; i++) {
        const t = i / rate - at
        const attack = clamp(t * 24)
        const release = clamp((t - .61) * 3)
        const f = base * (.91 + .09 * attack - .052 * release + .002 * Math.sin(t * 39))
        phase += phaseStep * f
        dst[i] += attack * (1 - release) ** 2 * lookup(phase, reedTone)
      }
    }
    reed(347, 0)
    reed(435, .041)
  })
}

// Air across the helmet and sleeves. The mixer moves this mono layer
// across the field as the rider turns broadside to the flow.
function slipstream(ctx) {
  const rnd = new Noise(80147)
  return wave(ctx, 1.72, dst => {
    const body = new Band(330, 284), fabric = new Band(952, 779), air = new Band(2430, 1830)
    let flutter = 0
    for (let i = 0; i < dst.length; i++) {
      const noise = 2 * rnd.next() - 1
      flutter += .004 * (noise - flutter)
      dst[i] = 1.8 * body.feed(noise) + (1 + 3.4 * flutter) * fabric.feed(noise) + .35 * air.feed(noise)
    }
  }, false, true)
}

// Low, short spring knock followed by the rush through the damper valve.
// The high end closes up as the fork slows near the end of its travel.
function valve(ctx) {
  const rnd = new Noise(9234)
  return wave(ctx, .27, dst => {
    const pressure = new Band(564, 377), rush = new Band(1435, 885), edge = new Band(2700, 1480)
    for (let i = 0; i < dst.length; i++) {
      const t = i / rate, x = rnd.next() * 2 - 1
      const env = smooth(0, .021, t) * Math.exp(-14 * t)
      dst[i] = env * (pressure.feed(x) * 2.4 + rush.feed(x) + edge.feed(x) * Math.exp(-26 * t))
    }
    ring(dst, 0, .114, 112, .19, 89)
    ring(dst, .006, .071, 341, .084, 46)
  })
}

export function makeWaves(ctx) {
  const rnd = new Noise(19007)
  const wind = wave(ctx, 4.3, dst => {
    const gust = new Band(97, 104), rumble = new Band(380, 300), air = new Band(1870, 1470)
    for (let i = 0; i < dst.length; i++) {
      const x = rnd.next() * 2 - 1
      dst[i] = gust.feed(x) * 3.1 + rumble.feed(x) * .99 + air.feed(x) * .26 + x * .019
    }
  }, true, true)
  const dirt = ground(ctx, rnd, false)
  const gravel = ground(ctx, rnd, true)
  const planks = wave(ctx, 1.5, dst => {
    // Wheelbase offset splits the front and rear board strikes.
    for (let i = 0; i < 96; i++) {
      const at = i / 60 + rnd.next() * .0007
      const hit = .14 + .86 * rnd.next()
      ring(dst, at, .094, 98 + 30 * rnd.next(), hit, 70)
      ring(dst, at + .008, .053, 244 + 80 * rnd.next(), hit * .56, 73)
      puff(dst, rnd, at, .035, 1190, 1150, hit * .52)
    }
  }, false, true)
  const hub = wave(ctx, 1.5, dst => {
    // At 12 m/s the wheel does about 5.3 turns a second. 27 teeth per turn.
    for (let i = 0; i < 224; i++) {
      const at = (i + rnd.next() * .019) / 144
      const v = (.7 + rnd.next() * .3) * (.83 + .17 * Math.cos(turn * i / 27))
      ring(dst, at, .013, 1115, v * .49)
      ring(dst, at, .004, 2200, v)
      ring(dst, at, .009, 3671, v * .41)
      puff(dst, rnd, at, .0053, 3050, 3400, v * 1.3)
    }
  }, false, true)
  const skid = wave(ctx, 1.82, dst => {
    const grit = new Band(1440, 1530), low = new Band(535, 350)
    for (let i = 0; i < dst.length; i++) {
      const x = rnd.next() * 2 - 1
      dst[i] = (grit.feed(x) * .69 + low.feed(x)) * (.86 + .14 * Math.sin(i * .011))
    }
  }, false, true)
  const brake = wave(ctx, 1.96, dst => {
    let p = 0
    const rub = new Band(1540, 128)
    for (let i = 0; i < dst.length; i++) {
      const t = phaseStep * i
      p += (1490 + 34 * lookup(7.2 * t) + 25 * rnd.next()) * phaseStep
      const pulse = .53 + .25 * lookup(3.8 * t + size / 4) + .22 * lookup(1.1 * t)
      dst[i] = rub.feed(rnd.next() * 2 - 1) + pulse * (.5 * lookup(p) + .2 * lookup(2.03 * p))
    }
  }, false, true)
  const hiss = wave(ctx, .31, dst => {
    puff(dst, rnd, 0, .24, 2100, 1090, 1)
    puff(dst, rnd, 0, .3, 450, 290, .93)
  })
  const bump = wave(ctx, .42, dst => {
    puff(dst, rnd, 0, .12, 497, 781, 1.4)
    puff(dst, rnd, 0, .31, 147, 109, 2)
    ring(dst, 0, .38, 63, 1, 121)
    ring(dst, .003, .21, 133, .42, 74)
  })
  const chain = wave(ctx, .42, dst => {
    for (let i = 0; i < 8; i++) {
      const at = i * .023 + .022 * rnd.next()
      const v = (1 - i / 9) * (.46 + .54 * rnd.next())
      ring(dst, at, .087, 590 + 180 * rnd.next(), .6 * v)
      ring(dst, at, .025, 2600 + 710 * rnd.next(), .5 * v)
      puff(dst, rnd, at, .05, 2870, 3420, v * 1.8)
    }
  })
  const bell = wave(ctx, 1.1, dst => {
    ring(dst, 0, 1.1, 733, .89)
    ring(dst, 0, .63, 1468, .51)
    ring(dst, 0, .18, 3108, .38)
    ring(dst, .001, .092, 238, .45, 292)
  })
  const voices = Array.from({ length: 8 }, (_, i) => crowdVoice(ctx, rnd, i))
  const crowd = wave(ctx, 4.9, dst => {
    const mass = new Band(461, 310), high = new Band(1220, 800), edge = new Band(2320, 1370)
    for (let i = 0; i < dst.length; i++) {
      const x = rnd.next() * 2 - 1
      dst[i] = mass.feed(x) + .5 * high.feed(x) + .15 * edge.feed(x)
    }
    for (let i = 0; i < 64; i++) {
      const voice = voices[i % 8].getChannelData(0)
      const offset = Math.floor(rnd.next() * dst.length)
      const gain = .024 + .06 * rnd.next()
      mixVoice(dst, voice, offset, gain)
    }
  }, true, true)
  const applause = wave(ctx, 3.29, dst => {
    for (let fan = 0; fan < 17; fan++) {
      const period = .29 + .18 * rnd.next()
      const level = .24 + .76 * rnd.next()
      for (let at = rnd.next() * period; at < 3.32; at += period + .054 * (rnd.next() - .5)) {
        const v = level * (.68 + .32 * rnd.next())
        puff(dst, rnd, at, .084, 1524, 2370, v)
        puff(dst, rnd, at + .009, .054, 2130, 3250, v * .83)
        ring(dst, at, .05, 670 + 240 * rnd.next(), v * .37, 390)
      }
    }
  }, true, true)
  const whistle = wave(ctx, .87, dst => {
    let p = 0
    for (let i = 0; i < dst.length; i++) {
      const t = i / rate
      p += phaseStep * (1620 + 580 * Math.sin(4.5 * t) + 16 * rnd.next())
      dst[i] = lookup(size * t / 1.74) * (.72 + .28 * Math.sin(146 * t)) * lookup(p)
    }
  })
  return { wind, dirt, gravel, planks, hub, skid, brake, hiss, bump, chain, bell,
    slipstream: slipstream(ctx), valve: valve(ctx),
    voices, crowd, applause, whistle, horn: horn(ctx) }
}
