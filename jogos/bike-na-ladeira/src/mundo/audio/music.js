import { random, smooth } from '../math.js'
import { wave, rate, Noise, Band, partials, phaseStep, lookup, ring, puff } from './waves.js'

// An instrumental for the descent, with a syncopated bass, paired strings
// and answering reeds. All notes use the audio clock.
export function instruments(ctx) {
  const rnd = new Noise(17171)
  const bass = wave(ctx, 1.8, dst => {
    ring(dst, 0, 1.65, 73.42, 1, 2.1)
    ring(dst, 0, .73, 146.9, .41, 4)
    ring(dst, 0, .36, 220.8, .26, 5.3)
    puff(dst, rnd, 0, .031, 639, 270, .43)
  })
  const string = wave(ctx, 2.8, dst => {
    // Slightly stretched harmonics, a detuned double and pick noise.
    for (let h = 1; h <= 10; h++) {
      const freq = 293.665 * h * (1 + h * h * .000084)
      const amp = Math.sin(.69 * h) / h
      ring(dst, 0, 2.75 / h ** .49, freq, amp, 1.6 * h)
      if (h <= 4) ring(dst, .016, 2.63 / h ** .52, freq * .9961, amp * .57)
    }
    puff(dst, rnd, 0, .056, 2500, 1710, .21)
  })
  const reed = wave(ctx, 1.8, dst => {
    const tone = partials(1, .71, .32)
    let phase = 0
    for (let i = 0; i < dst.length; i++) {
      const t = i / rate
      const vibrato = Math.sin(t * 32) * .006 * smooth(.12, .41, t)
      const f = 293.665 * (.99 + .01 * smooth(0, .058, t) + vibrato)
      phase += f * phaseStep
      const decay = Math.exp(-2.7 * t)
      dst[i] = decay * smooth(0, .035, t) * (lookup(phase, tone) + .62 * lookup(phase * 1.008)
        + decay * .232 * lookup(phase * 5.009))
    }
  })
  // Both channels share the slow attack and release. Interpolate the
  // envelope at the sample rate, keeping the original stereo detuning.
  const envelope = new Float64Array(8193)
  for (let i = 0; i <= 8192; i++) envelope[i] = Math.sin(Math.PI * i / 8192) ** 1.45
  const pad = partials(.72, .28, .1)
  const swells = wave(ctx, 4.25, (dst, c) => {
    const breath = new Band(815, 795)
    const freq = c ? 293.05 : 294.18
    let p = 0
    for (let i = 0; i < dst.length; i++) {
      const t = i / rate
      const at = i * (8192 / dst.length), n = at | 0
      const env = envelope[n] + (envelope[n + 1] - envelope[n]) * (at - n)
      p += (freq + .79 * Math.sin(t * 12.1 + c)) * phaseStep
      dst[i] = env * (lookup(p, pad) + .25 * breath.feed(rnd.next() * 2 - 1))
    }
  }, true)
  const kick = wave(ctx, .55, dst => {
    ring(dst, 0, .52, 49, 1, 91)
    ring(dst, 0, .095, 120, .42, 120)
    puff(dst, rnd, 0, .039, 875, 1430, .75)
  })
  const rim = wave(ctx, .32, dst => {
    ring(dst, 0, .16, 209, .44, 24)
    ring(dst, .002, .065, 427, .72)
    puff(dst, rnd, .003, .14, 2765, 4000, 1)
    puff(dst, rnd, .016, .26, 1700, 1130, .72)
  })
  const seed = wave(ctx, .16, dst => {
    for (let i = 0; i < 14; i++) {
      puff(dst, rnd, i * .0021, .073, 3200 + 3900 * rnd.next(), 2000, rnd.next())
    }
  })
  const drum = wave(ctx, .69, dst => {
    ring(dst, 0, .63, 108, 1, 41)
    ring(dst, .003, .29, 174, .59, 12.7)
    ring(dst, .001, .22, 234, .32, 26)
    puff(dst, rnd, 0, .079, 625, 660, .82)
    puff(dst, rnd, .008, .03, 2700, 1700, .45)
  })
  return { kick, rim, seed, drum, bass, string, reed, swells }
}

// Roots, chord tones and the tune are semitones above D. The same four
// falling notes return in the middle of a second, faster drum pattern.
const roots = [0,5,-4,-5,3,2,5,-2]
const chord = [
  [3,7,14], [5,9,12], [0,3,7], [-1,2,5],
  [3,7,12], [5,9,12], [5,8,12], [2,5,10]
]
const lines = [
  {0:14,3:12,6:7,8:5,11:3,15:5},
  {0:7,3:9,7:12,10:9,14:5},
  {1:7,5:8,6:7,10:3,12:0},
  {2:5,4:2,9:-1,14:2},
  {0:7,3:12,6:15,11:12,13:10},
  {1:9,4:7,6:5,10:2,14:5},
  {0:5,3:8,7:12,10:14,14:12},
  {0:10,3:7,6:5,8:2,10:5,15:7}
]
const response = [
  {2:0,7:3,10:7,14:5}, {0:5,5:7,10:9}, {0:7,3:3,11:0},
  {1:-1,6:2,9:5,12:7}, {0:0,3:3,6:7,11:10}, {2:9,7:7,10:5},
  {1:8,5:5,10:7,14:5}, {0:2,5:5,10:7}
]
const progressions = [
  [0,1,0,7,2,4,6,3], [4,7,0,0,4,7,6,3],
  [0,5,1,1,0,7,2,3], [2,4,7,6,2,7,0,0]
]
// Eight bars per part. Leave the music clock running between attempts.
const parts = [
  [0,'build','hook'], [1,'step','reply'], [2,'rush','hook'], [3,'rest','strum'],
  [3,'step','hook'], [1,'rush','strum'], [0,'break','reply'], [2,'build','strum'],
  [1,'step','hook'], [3,'rest','reply'], [0,'rush','hook'], [0,'step','strum'],
  [2,'break','hook'], [3,'step','reply'], [1,'rush','hook'], [0,'rest','strum']
]
const pitch = note => 2 ** (note / 12)
const tick = 60 / 126 / 4
export const echoTime = tick * 3

export function sequencer(sound, music, echo, hit) {
  const rnd = random(51742)
  let step = 0, next = 0
  function schedule(time) {
    const n = step % 16
    const bar = Math.floor(step / 16) % 8
    const [sequence, rhythm, tune] = parts[Math.floor(step / 128) % parts.length]
    const degree = progressions[sequence][bar]
    const tones = chord[degree], root = roots[degree]
    const quiet = rhythm === 'rest', hand = rhythm === 'break'
    const build = rhythm === 'build' && bar < 4, rush = rhythm === 'rush'
    const at = time + (n % 2 ? .009 : 0)
    if (n === 0) {
      for (const note of tones) hit(music, sound.swells, at, quiet ? .089 : .068, pitch(note))
    }
    if (!quiet) {
      if (!hand && (n === 0 || n === 10 || (n === 6 && !build) || (rush && n === 14))) {
        hit(music, sound.kick, at, n === 0 ? .48 : .32)
      }
      if (!build && (n === 4 || n === 12)) {
        hit(echo, sound.rim, at + .005, .23, 1.06 + .04 * rnd(), -.14)
      }
      if ((n === 3 || n === 11) && !build || hand && (n === 0 || n === 6 || n === 9 || n === 15)) {
        hit(music, sound.drum, at, hand ? .27 : .18, n === 3 || n === 9 ? 1.34 : .91, .23)
      }
      if (n % 2 === 0 || rush && (n === 3 || n === 15)) {
        hit(music, sound.seed, at + rnd() * .006, (n % 4 === 2 ? .116 : .061) * (.8 + .25 * rnd()),
          .8 + .16 * rnd(), n % 4 === 2 ? -.42 : .32)
      }
    }
    if (n === 0 || !quiet && (n === 6 || n === 10 || !build && n === 15)) {
      const note = root + (n === 6 ? 7 : n === 10 ? 12 : 0)
      hit(music, sound.bass, at, n === 0 ? .34 : .236, pitch(note), 0, (n === 0 ? 4.8 : n === 15 ? .77 : 2.4) * tick)
    }
    const answering = tune === 'reply'
    const lead = (answering ? response : lines)[degree][n]
    if (tune !== 'strum' && lead !== undefined && (!quiet || n <= 8)) {
      hit(echo, answering ? sound.reed : sound.string, at, answering ? .122 : .174 + .045 * rnd(),
        pitch(lead), answering ? .26 : -.19, answering ? tick * 2.7 : 0)
    }
    if (tune === 'strum' || rush || answering) {
      if (n === 2 || n === 6 || n === 10 || n === 14) {
        const gain = tune === 'strum' ? .124 : .079
        const accent = n === 6 || n === 14
        hit(music, sound.string, at, gain, pitch(tones[accent ? 1 : 0] - 12), .4, tick * 1.26)
        hit(music, sound.string, at + .014, gain * .84, pitch(tones[accent ? 2 : 1]), .39, tick * 1.17)
      }
    }
  }
  return (now, enabled) => {
    if (!enabled) return
    if (next < now) next = now + .018
    while (next < now + .18) {
      schedule(next)
      next += tick
      step++
    }
  }
}
