import { smooth } from '../math.js'
import { Noise, Band, partials, phaseStep, lookup, wave, ring, puff, rate, turn } from './waves.js'

// Loops run at a reference road speed of 12 m/s. Their cadence follows the
// wheels, independently of the fork and drivetrain sounds. Impacts from the
// rear tyre follow the front tyre by one wheelbase.
function road(ctx, rnd) {
  const asphalt = wave(ctx, 2.26, dst => {
    const roll = new Band(205, 147), tread = new Band(418, 128), hiss = new Band(1870, 1800)
    let pressure = 0
    for (let i = 0; i < dst.length; i++) {
      const t = phaseStep * i
      const x = 2 * rnd.next() - 1
      pressure += (x - pressure) * .003
      const tyre = 1 + .09 * lookup(t * 5.3) + .17 * lookup(t * 294)
      dst[i] = (roll.feed(x) + tread.feed(x) * 1.27 + hiss.feed(x) * .29) * tyre * (1 + 3.4 * pressure)
    }
  }, false, true)
  const seams = wave(ctx, 2.5, dst => {
    for (let i = 0; i < 11; i++) {
      const at = i / 4 + rnd.next() * .031
      const force = .26 + .74 * rnd.next()
      for (const t of [at, at + .103]) {
        ring(dst, t, .137, 98, force, 63)
        puff(dst, rnd, t, .049, 873, 670, force)
        puff(dst, rnd, t + .005, .062, 220, 98, force * 2)
      }
    }
  }, false, true)
  const roof = wave(ctx, 1.8, dst => {
    for (let i = 0; i < 28; i++) {
      const at = i / 15 + rnd.next() * .006
      const gain = .28 + .72 * rnd.next()
      ring(dst, at, .26, 149, gain, 28)
      ring(dst, at + .006, .21, 319 + 10 * rnd.next(), .61 * gain)
      ring(dst, at + .012, .119, 621, .42 * gain)
      puff(dst, rnd, at, .085, 1740, 1910, gain)
    }
  }, false, true)
  const cobble = wave(ctx, 1.8, dst => {
    for (let at = 0; at < 1.83; at += .011 + .013 * rnd.next()) {
      const force = .23 + .77 * rnd.next() ** 2
      for (const t of [at, at + .1]) {
        ring(dst, t, .071, 137 + 88 * rnd.next(), force, 92)
        puff(dst, rnd, t, .047, 737 + 170 * rnd.next(), 930, force * 1.8)
        ring(dst, t + .004, .034, 1070 + 730 * rnd.next(), force * .19)
      }
    }
  }, false, true)
  // 48 tread edges in 1.6 seconds. The mixer corrects this loop's rate
  // for the tread depth of the flight, using horizontal travel speed.
  const stairs = wave(ctx, 1.6, dst => {
    for (let i = 0; i <= 48; i++) {
      const at = i / 30 + rnd.next() * .001
      const force = (.65 + .35 * rnd.next()) * (.7 + .3 * Math.cos(turn * i / 6))
      for (const t of [at, at + .105]) {
        ring(dst, t, .127, 93 + 12 * rnd.next(), force, 68)
        ring(dst, t, .059, 268 + 10 * rnd.next(), .66 * force, 34)
        puff(dst, rnd, t, .065, 592, 642, 2.3 * force)
        puff(dst, rnd, t + .004, .021, 2500, 1900, .91 * force)
      }
      // Chain slap is aperiodic even on regularly spaced steps.
      const slap = at + .014 * rnd.next()
      ring(dst, slap, .048, 760 + 170 * rnd.next(), .24 * rnd.next())
      puff(dst, rnd, slap, .062, 2334, 2146, .55 * rnd.next())
    }
  }, false, true)
  return { asphalt, seams, roof, cobble, stairs }
}

// Brief impact on the bar end, then metal dragging over rough paint.
function scrape(ctx, rnd) {
  return wave(ctx, .38, dst => {
    const grit = new Band(1820, 1370), edge = new Band(3400, 1980), rub = new Band(690, 142)
    let p = 0, pressure = 0
    for (let i = 0; i < dst.length; i++) {
      const t = i / rate
      const x = 2 * rnd.next() - 1
      pressure += .024 * (x - pressure)
      const env = smooth(0, .006, t) * (1 - smooth(.108, .38, t))
      p += (930 - 710 * t + 496 * pressure) * phaseStep
      dst[i] = env * (.44 * lookup(p) + 2 * rub.feed(x) + grit.feed(x) + .56 * edge.feed(x)) * (1 + pressure * 3)
    }
    for (let i = 0; i < 12; i++) {
      const at = .22 * rnd.next() ** 2
      ring(dst, at, .074, 560 + 1320 * rnd.next(), .73 * (1 - 3.8 * at), 198)
      puff(dst, rnd, at, .068, 2320, 3550, 3 * (1 - 3.5 * at))
    }
    ring(dst, 0, .134, 207, 1.58, 146)
  })
}

function bark(ctx, rnd) {
  return wave(ctx, .35, dst => {
    const chest = new Band(404, 160), open = new Band(839, 204), high = new Band(1531, 242)
    let p = 0, coarse = 0
    for (let i = 0; i < dst.length; i++) {
      const t = i / rate
      const vowel = smooth(.008, .049, t) * (1 - smooth(.059, .216, t))
      const env = smooth(0, .014, t) * (1 - smooth(.121, .34, t)) ** 2
      const noise = rnd.next() * 2 - 1
      coarse += (noise - coarse) * .016
      const hz = 134 + 142 * vowel - 42 * smooth(.071, .25, t) + 139 * coarse
      p += hz / rate
      if (p >= 1) p--
      const voice = (p < .31 ? Math.sin(p * Math.PI / .31) : 0) + .25 * noise
      dst[i] = env * ((1.3 - vowel) * chest.feed(voice) + (1.2 * vowel + .33) * open.feed(voice)
        + .85 * high.feed(voice))
    }
  })
}

function harbour(ctx, rnd) {
  const gull = wave(ctx, 1.42, dst => {
    const breath = new Band(1860, 760)
    function call(when, length, pitch) {
      const start = Math.round(when * rate), n = length * rate
      let p = 0
      for (let i = 0; i < n; i++) {
        const u = i / n
        const env = smooth(0, .24, u) * (1 - smooth(.49, 1, u))
        const f = pitch * (.76 + .28 * smooth(0, .16, u) - .44 * smooth(.25, 1, u) + .016 * Math.sin(32 * u))
        p += f * phaseStep
        dst[start + i] += env * (lookup(p) + .41 * lookup(2 * p)
          + .18 * lookup(3.01 * p) + .62 * breath.feed(rnd.next() * 2 - 1))
      }
    }
    call(0, .64, 1087)
    call(.82, .31, 970)
    call(1.16, .25, 923)
  })
  const ship = wave(ctx, 2.9, dst => {
    const brass = partials(1, .48, .33)
    function tone(when, pitch) {
      let phase = 0
      const end = Math.min(dst.length, (when + 2.68) * rate)
      for (let i = Math.floor(when * rate); i < end; i++) {
        const t = i / rate - when
        const env = smooth(0, .23, t) * (1 - smooth(1.3, 2.68, t)) ** 2
        phase += phaseStep * pitch * (.96 + .04 * env + .0028 * Math.sin(t * 6.3))
        dst[i] += env * lookup(phase, brass)
      }
    }
    tone(0, 98.1)
    tone(.126, 146.9)
    tone(.177, 196.2)
  })
  return { gull, ship }
}

export function makeStreet(ctx) {
  const rnd = new Noise(24973)
  const rub = wave(ctx, 1.41, dst => {
    const rasp = new Band(1590, 1260), metal = new Band(2430, 670), bar = new Band(590, 156)
    let pressure = 0
    for (let i = 0; i < dst.length; i++) {
      const x = 2 * rnd.next() - 1
      pressure += (x - pressure) * .013
      dst[i] = (rasp.feed(x) + metal.feed(x) * .58 + bar.feed(x) * 1.7) * (1 + 6 * pressure)
    }
  }, false, true)
  const beep = wave(ctx, .23, dst => {
    for (let i = 0; i < dst.length; i++) {
      const t = i / rate, p = phaseStep * 876 * i
      const env = smooth(0, .003, t) * (1 - smooth(.147, .217, t))
      dst[i] = env * (lookup(p) + .115 * lookup(2 * p) + .051 * lookup(3 * p))
    }
  })
  const cowbell = wave(ctx, .39, dst => {
    ring(dst, 0, .35, 627, .95, 12)
    ring(dst, .002, .276, 868, .82, 21)
    ring(dst, 0, .22, 1252, .58)
    ring(dst, .003, .086, 1879, .34)
    puff(dst, rnd, 0, .027, 1780, 1430, .79)
  })
  return { ...road(ctx, rnd), ...harbour(ctx, rnd), scrape: scrape(ctx, rnd), bark: bark(ctx, rnd),
    cowbell, beep, rub }
}
