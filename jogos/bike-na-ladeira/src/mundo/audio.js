import { clamp, random, smooth } from './math.js'
import { makeWaves } from './audio/waves.js'
import { makeStreet } from './audio/street.js'
import { instruments, sequencer, echoTime } from './audio/music.js'

// Relative tyre level, air on the microphone, and the cutoff for detail
// on the bike. A chase view still needs enough tread to read traction.
const perspective = {
  helmet: [1, 1, 15900], chase: [.79, .52, 6800],
  drone: [.46, .28, 4240], track: [.7, .16, 6200]
}

function mixer(ctx, waves, notes) {
  const rnd = random(410)
  const targets = new WeakMap()
  function follow(param, value, seconds = .042) {
    if (Math.abs(targets.get(param) - value) < .0002) return
    targets.set(param, value)
    param.setTargetAtTime(value, ctx.currentTime, seconds)
  }
  function bus(out, level = 1) {
    const node = ctx.createGain()
    node.gain.value = level
    node.connect(out)
    return node
  }
  function pan(out, position = 0) {
    const node = ctx.createStereoPanner()
    node.pan.value = position
    node.connect(out)
    return node
  }
  function filter(out, type, hz) {
    const node = ctx.createBiquadFilter()
    node.type = type
    node.frequency.value = hz
    node.Q.value = -.9
    node.connect(out)
    return node
  }
  function reflection(source, out, seconds, hz, level, side, decay = 0) {
    const delay = ctx.createDelay(1)
    delay.delayTime.value = seconds
    source.connect(delay)
    const tap = bus(pan(out, side), level)
    const filtered = filter(tap, 'lowpass', hz)
    delay.connect(filtered)
    if (decay) filtered.connect(bus(delay, decay))
    return tap.gain
  }
  function echo(out, seconds, level) {
    const dry = bus(out)
    reflection(dry, out, seconds, 2800, level, -.53)
    reflection(dry, out, seconds * 1.68, 2100, level * .62, .57)
    return dry
  }

  // Leave peaks intact until several effects overlap. Keep headroom for
  // a hard impact on a stair flight with the horn and music sounding.
  const master = bus(ctx.destination, 0)
  const limiter = ctx.createWaveShaper()
  limiter.curve = Float32Array.from({ length: 2049 }, (_, i) => .966 * Math.tanh((i / 1024 - 1) * 3.1))
  limiter.connect(master)
  const sum = bus(filter(limiter, 'highpass', 30), 1 / 3)
  const worldTone = filter(sum, 'lowpass', Math.min(15800, .45 * ctx.sampleRate))
  const world = bus(worldTone, 0)
  const crowd = pan(world)
  const music = bus(sum, 0)
  const repeats = echo(music, echoTime, .26)
  const arena = echo(sum, .092, .22)
  const timing = bus(sum)
  const bike = bus(sum)
  const hits = bus(bike)
  const tails = new Set()
  const cues = Object.create(null)
  const levels = Object.create(null)
  const count = type => { cues[type] = (cues[type] || 0) + 1 }

  // Early wall returns are panned individually. The two longer paths
  // carry the room tail through the door as the rider drops to the road.
  const left = reflection(bike, sum, .0037, 6800, 0, -.81)
  const right = reflection(bike, sum, .0049, 7100, 0, .81)
  const hall = reflection(bike, sum, .023, 4300, 0, .54, .44)
  const room = reflection(bike, sum, .041, 3200, 0, -.62, .39)

  // All music and one-shot effects share this scheduler. Track race effects
  // separately so a quick restart can silence even the unsounded impacts.
  function hit(out, buffer, time, volume, rate = 1, side = 0, hold = 0) {
    if (wasVolume === 0) return
    const voice = ctx.createBufferSource()
    voice.buffer = buffer
    voice.playbackRate.value = rate
    const env = bus(side ? pan(out, side) : out, volume)
    voice.connect(env)
    voice.start(time)
    if (hold) {
      env.gain.setValueAtTime(volume, time + hold)
      env.gain.linearRampToValueAtTime(0, time + hold + .026)
      voice.stop(time + hold + .03)
    }
    if (out !== music && out !== repeats && out !== sum) {
      const tail = { voice, env }
      tails.add(tail)
      voice.onended = () => tails.delete(tail)
    }
  }
  function reset(now, moved = true) {
    for (const { voice, env } of tails) {
      env.gain.cancelScheduledValues(now)
      env.gain.setTargetAtTime(0, now, .009)
      voice.stop(now + .047)
    }
    tails.clear()
    nextYell = nextStone = duck = cheer = nextStyle = 0
    nextScrape = nextKerb = lastPreload = 0
    sampled = -1
    lever = pedal = false
    if (moved) {
      nextBark = 0
      dogNear = false
    }
    nextValve = now + .08
    nextBell = now + 1.2
    lastEye = null
  }
  function loop(name, out) {
    const voice = ctx.createBufferSource()
    voice.buffer = waves[name]
    voice.loop = true
    const env = bus(out, 0)
    voice.connect(env)
    voice.start(0)
    return (level, rate = 1, seconds = .035) => {
      if (!level && !levels[name]) return
      follow(env.gain, level, seconds)
      if (level) follow(voice.playbackRate, rate, .032)
      levels[name] = level
    }
  }

  const airTone = filter(world, 'lowpass', 1860)
  const wind = loop('wind', airTone)
  const airPan = pan(world), rush = loop('slipstream', airPan)
  const trebleLimit = .45 * ctx.sampleRate
  const wheelTone = filter(bike, 'lowpass', Math.min(15900, trebleLimit))
  const wheels = bus(wheelTone)
  const dirt = loop('dirt', wheels), gravel = loop('gravel', wheels)
  const asphalt = loop('asphalt', wheels), seams = loop('seams', wheels)
  const planks = loop('planks', wheels), roof = loop('roof', wheels)
  const stairs = loop('stairs', wheels), cobble = loop('cobble', wheels)
  const brake = loop('brake', wheels), skid = loop('skid', wheels), hub = loop('hub', wheels)
  const dragging = pan(wheels), rub = loop('rub', dragging)
  const murmur = loop('crowd', crowd), applause = loop('applause', crowd)
  const perform = sequencer(notes, music, repeats, hit)
  let nextYell = 0, nextStone = 0, nextBell = 0, duck = 0, cheer = 0, nextStyle = 0
  let nextGull = 1.1, nextShip = 5.2, nextBark = 0, dogNear = false
  let lastPreload = 0, pedal = false, lever = false, nextScrape = 0, nextKerb = 0
  let compression = 0, sampled = -1, nextValve = 0
  let lastMotion = 0, lastTime = 0, lastFilm = null, held = false
  let lastRange = 0, lastEye = null, camera = 'helmet', doppler = 1
  let lastUpdate = -1, changedAt = 0, wasScreen = '', wasMusic = false, wasVolume = -1
  let meter

  function audience(state, moving, results, open, now) {
    const side = clamp(state.crowdSide || 0, -1, 1)
    const finish = results ? 1 : clamp(state.nearFinish || 0)
    const fans = Math.max(finish, clamp(state.crowd || 0))
    const swell = clamp(cheer - now)
    follow(crowd.pan, .49 * side, .085)
    murmur((.024 + .253 * fans + .138 * finish) * open, .83 + .17 * fans, .119)
    applause((.129 * fans + .216 * finish + .31 * swell) * open, .97 + .08 * fans, .111)

    if (moving && now > nextYell && fans > .18 && state.speed > 2) {
      const n = Math.floor(rnd() * waves.voices.length)
      hit(crowd, waves.voices[n], now, (.113 + .096 * rnd()) * fans, .91 + .18 * rnd(), rnd() * 1.68 - .84)
      if (rnd() < .19 + .14 * finish) hit(crowd, waves.whistle, now + .16, .054 * fans, .88 + .18 * rnd(), rnd() - .5)
      nextYell = now + (.87 + 1.1 * rnd()) * (1 - .63 * finish)
    }
    if (moving && now > nextBell && fans > .39 && state.speed > 2) {
      const pos = rnd() < .5 ? -.79 : .79, pitch = .84 + .25 * rnd()
      if (rnd() < .36) {
        count('supporterHorn')
        hit(crowd, waves.horn, now, .204 * fans, pitch * .78, pos, .48)
      } else {
        count('cowbell')
        for (let i = 0; i < 5; i++) {
          hit(crowd, waves.cowbell, now + .14 * i + .024 * rnd(), (.16 + .09 * rnd()) * fans,
            pitch * (i % 2 ? 1 : .91), pos)
        }
      }
      nextBell = now + (2.4 + 4.7 * rnd()) * (1 - .48 * finish)
    }
    if (moving && state.dog > .21 && !dogNear && now > nextBark) {
      count('bark')
      const pos = clamp(state.dogSide || .72, -.95, .95), pitch = .87 + .3 * rnd()
      hit(world, waves.bark, now, .41, pitch, pos)
      hit(world, waves.bark, now + .28, .367, pitch * .92, pos)
      if (rnd() > .51) hit(world, waves.bark, now + .68, .179, pitch * .87, pos)
      dogNear = true
      nextBark = now + 2.5
    }
    if (!(state.dog > .05)) dogNear = false

    // Small hints of the port during still moments and on open streets.
    if (open && (!moving || finish > .1 || state.width > 7)) {
      if (now > nextGull) {
        hit(world, waves.gull, now, moving ? .052 : .077, .86 + .23 * rnd(), rnd() * 1.67 - .83)
        nextGull = now + 9.4 + 13 * rnd()
      }
      if (now > nextShip) {
        hit(world, waves.ship, now, moving ? .079 : .101, 1, -.35)
        nextShip = now + 27 + 31 * rnd()
      }
    }
  }

  function suspension(state, riding, ground, now) {
    const t = state.time ?? now, travel = state.compression || 0, load = state.preload || 0
    // Sample in race time so slow motion doesn't lose the rebound. Ignore
    // discontinuities from scrubbing, restarting or resuming the ride.
    const dt = t - sampled
    const rate = dt > .001 && dt < .14 ? (travel - compression) / dt : 0
    if (riding && load > .35 && lastPreload <= .35) {
      hit(hits, waves.valve, now, .29, .74)
      nextValve = now + .12
    } else if (riding && load > .83 && lastPreload <= .83) {
      hit(hits, waves.chain, now, .146, 1.32, -.12, .053)
    } else if (ground > 0 && now > nextValve) {
      if (rate > .65) {
        const force = smooth(.54, 1.83, rate)
        hit(hits, waves.valve, now, .13 + .19 * force, .94 - .28 * force)
        nextValve = now + .113
      } else if (rate < -.78 || (lastPreload > .35 && !load)) {
        const force = Math.max(lastPreload, smooth(.7, 2.1, -rate))
        hit(hits, waves.hiss, now, .11 + .125 * force, .61 + .21 * force, -.15)
        nextValve = now + .108
      }
    }
    lastPreload = load
    compression = travel
    sampled = riding ? t : -1
  }

  function update(state = {}, dt, options = {}) {
    const now = ctx.currentTime
    const { screen = 'ride', volume = .8, music: enabled = true } = options
    const active = screen === 'ride' || screen === 'replay'
    const film = screen === 'replay' ? options.film ?? null : null
    const hold = !!(film?.paused || film?.seeking)
    const clock = film?.time ?? state.time
    const step = clock - lastTime
    const seek = film && !hold && (step < 0 || step > .18)
    const muted = options.sound === false || !Number.isFinite(volume) || volume <= 0
    const musicOn = !muted && enabled
    const gain = muted ? 0 : clamp(volume)
    if (now - lastUpdate < 1 / 47 && wasScreen === screen && wasVolume === gain &&
        wasMusic === musicOn && hold === held && !seek && film === lastFilm) return
    // A horn or crash can have several pending strikes. Stop all of them
    // when leaving their place in the film, including a drag while paused.
    const moved = seek || film !== lastFilm
    if (moved || (hold && !held) || (muted && wasVolume > 0) ||
        (screen !== wasScreen && ['pause', 'title', 'select'].includes(screen))) reset(now, moved)
    if (screen !== wasScreen) changedAt = now
    if (clock !== lastTime || screen !== wasScreen || held !== hold) lastMotion = now
    held = hold
    lastFilm = film
    lastTime = clock
    wasVolume = gain
    wasMusic = musicOn
    wasScreen = screen
    lastUpdate = now
    follow(master.gain, gain, muted ? .008 : .024)
    perform(now, musicOn)

    const waiting = hold || (active && clock !== undefined && now - lastMotion > .16)
    const pause = screen === 'pause' || screen === 'settings' || screen === 'bindings' ||
      screen === 'withdraw' || waiting
    const results = screen === 'runout' || screen === 'results' || (film && state.finished)
    const rolling = (screen === 'runout' || film) && state.runout >= 0 && state.speed > .05
    const riding = !pause && !state.crash && ((active && !state.finished) || rolling)
    const v = riding ? clamp(state.speed || 0, 0, 40) : 0
    const speed = clamp(v / 24), moving = smooth(.3, 4.5, v)
    const airborne = riding && state.grounded === false
    const air = airborne ? 1 - .47 * smooth(.031, .38, state.airTime || 0) : 1
    const ground = airborne ? 0 : moving
    const inside = clamp(state.inside || 0)
    const outside = 1 - .89 * inside
    camera = film?.cam || options.camera || 'helmet'
    const worldVolume = pause ? .085 : riding ? 1 : results ? 1 - .67 * smooth(1, 5, now - changedAt) : .5
    follow(world.gain, camera === 'drone' ? .61 * worldVolume : worldVolume, pause ? .021 : .074)
    follow(worldTone.frequency, Math.min(trebleLimit, 15600 - inside * 14200), .036)
    const width = clamp(state.width || 10, .7, 30)
    const a = 1 - smooth(.4, 3.5, width / 2 + (state.x || 0))
    const b = 1 - smooth(.4, 3.5, width / 2 - (state.x || 0))
    const alley = (a + b) * .5
    follow(left, .257 * a + .129 * inside)
    follow(right, .257 * b + .129 * inside)
    follow(hall, .153 * alley + .32 * inside)
    follow(room, .108 * alley + .31 * inside)

    // The director uses the same scene camera for drones and tripods.
    // On a fixed mount, changes in its true 3D range give radial speed.
    // A cut between two mounts must never produce a pitch jump.
    const [tyre, breath, cutoff] = Object.hasOwn(perspective, camera) ? perspective[camera] : perspective.helmet
    let distanceGain = 1
    doppler = 1
    if (film && camera === 'track' && options.shot && !hold) {
      const { eye, at } = options.shot
      const range = Math.hypot(eye[0] - at[0], eye[1] - at[1], eye[2] - at[2])
      distanceGain = 1 - .69 * smooth(7, 48, range)
      if (lastEye && step > .001 && eye[0] === lastEye[0] && eye[1] === lastEye[1] && eye[2] === lastEye[2]) {
        doppler -= clamp((range - lastRange) / step, -v, v) / 343
      }
      lastRange = range
      lastEye = eye
    } else lastEye = null
    const focus = tyre * distanceGain
    const motionPitch = doppler * Math.sqrt(film?.rate ?? 1)
    follow(wheels.gain, focus, .072)
    follow(wheelTone.frequency, Math.min(trebleLimit, cutoff * (.6 + .4 * distanceGain)), .09)
    follow(hits.gain, pause ? .08 : Math.sqrt(focus), pause ? .026 : .06)
    const bed = pause ? .24 : screen === 'replay' ? .56 : riding ? .4 + .09 * (1 - speed) : .76
    const presence = pause ? 1 : now < duck ? .23 : air * (1 - .49 * inside)
    follow(music.gain, musicOn ? bed * presence : 0,
      !musicOn ? .01 : now < duck ? .039 : .17)
    audience(state, riding && !muted && !results, results, pause ? 0 : outside * (.65 + .35 * air), now)

    const gust = 1 + .116 * Math.sin(now * 1.34) + .094 * Math.sin(now * 4.7) + .067 * Math.sin(now * 13.2)
    follow(airTone.frequency, 940 + 1330 * speed * air * breath, .11)
    wind((.053 + .335 * speed ** 1.53 * breath) * gust * air * outside, .69 + .58 * speed * breath, .083)
    const squeeze = Math.max(a, b)
    follow(airPan.pan, clamp(.76 * (b - a) + .28 * (state.lean || 0), -.9, .9))
    rush(speed * breath * (.174 * squeeze + .063 * Math.abs(state.steer || 0)) * air, .74 + .56 * speed, .034)

    const surface = state.surface
    const loose = surface === 'dirt', stone = surface === 'cobble'
    const steps = surface === 'stairs', plank = surface === 'wood'
    const light = clamp(state.light || 0)
    const wheelRate = clamp(v / 12, .17, 2.46) * motionPitch
    const slide = clamp(state.skid || 0), frontSlip = clamp(state.frontSlide || 0)
    const drag = Math.max(slide, .93 * frontSlip) + .13 * Math.min(slide, frontSlip)
    const drive = clamp(state.pedal || 0)
    const scrub = Math.abs(state.steer || 0) * speed * .24
    const braking = Math.max(state.front || 0, .68 * (state.rear || 0))
    const roll = ground * (.094 + .239 * Math.sqrt(speed))
    const road = loose || plank ? 0 : steps ? .37 : stone ? .52 : 1
    asphalt(roll * road * .82, .42 + .58 * wheelRate)
    seams(surface === 'concrete' ? roll * 1.02 : 0, wheelRate)
    roof(surface === 'roof' ? roll * 1.11 : 0, wheelRate)
    dirt(loose ? roll : 0, .57 + .39 * wheelRate)
    gravel(roll * (loose ? 1.1 : stone ? .28 : 0), .71 + .3 * wheelRate)
    planks(plank ? roll * 1.11 : 0, wheelRate)
    cobble(stone ? roll * 1.36 : 0, wheelRate)
    const tread = clamp(state.stepDepth || .4, .21, 1.2)
    const stepRate = v * Math.cos(state.bodyPitch || 0) / (30 * tread) * motionPitch
    stairs(steps ? roll * 2.11 * (1 - .68 * light) : 0, clamp(stepRate, .23, 2.41), .019)
    skid(ground * (.323 * drag + scrub * .61), .78 + .14 * wheelRate + .28 * frontSlip - .083 * slide)
    brake(ground * ((.066 + .041 * speed) * braking + .014 * drag), .78 + .21 * speed + .028 * Math.sin(now * 9))
    // A single spark and jolt on contact, then a sustained grate until
    // the bike moves clear of the wall. Keep it on the bar end that hit.
    follow(dragging.pan, .81 * Math.sign(state.side || 0), .023)
    const touching = state.contactTime != null ? state.contactTime > .16 :
      state.contact && !state.contact.hard && state.time - state.contact.time < .083
    rub(touching ? moving * (.088 + .183 * speed) : 0, .49 + .75 * speed, .027)
    const hubRate = state.rearRoll == null ? wheelRate * (1 - slide) : motionPitch * state.rearRoll / 12
    hub(.25 * moving * (1 - .98 * drive) * (1 - slide) * air, clamp(hubRate, .12, 2.42))
    suspension(state, riding, ground, now)

    // A lever resets with a soft tap. Stones and rough steps shake the
    // frame at irregular intervals over the regular sound of the tyres.
    if (ground > 0 && (loose || stone || steps) && nextStone < now) {
      const weight = roll * (steps ? 1.46 - .8 * light : stone ? .96 : .83)
      hit(hits, waves.chain, now, (.38 + .52 * rnd()) * weight, .75 + .42 * rnd(), rnd() - .5)
      hit(hits, waves.bump, now, (.53 + .29 * rnd()) * weight, 1 + .38 * rnd())
      nextStone = now + (.074 + rnd() * .14) / clamp(wheelRate, .42, 1.29)
    }
    if (ground > 0 && pedal !== (drive > .5)) hit(hits, waves.chain, now, .125, 1.32, .22, .085)
    if (lever && braking < .12) {
      if (ground > 0) hit(hits, waves.chain, now, .097, 1.54, -.23, .036)
      lever = false
    } else if (braking > .54) lever = true
    pedal = drive > .5
  }

  function play(event) {
    const now = ctx.currentTime
    const type = typeof event === 'string' ? event : event.type
    count(type)
    switch (type) {
      case 'jump':
        hit(hits, waves.hiss, now, .22, .97)
        hit(hits, waves.chain, now + .032, .145, 1.11, -.15)
        break
      case 'land': {
        if (event.grade === 'crash') break
        const impact = clamp((event.impact ?? 6) / 12)
        const hard = event.grade === 'sketchy' || event.grade === 'heavy'
        const weight = .38 + impact * .91
        nextValve = now + .102
        hit(hits, waves.bump, now, weight, 1.19 - .41 * impact, -.085)
        hit(hits, waves.bump, now + (hard ? .078 : .046), .61 * weight, .79, .13)
        hit(hits, waves.hiss, now + .02, weight * .36, .62)
        hit(hits, waves.chain, now + .056, weight * (hard ? .72 : .39), .8 + rnd() * .22, .3)
        if (hard) {
          hit(hits, waves.chain, now + .19, .33, .86, -.43)
          duck = now + .18
          if (event.grade === 'sketchy') {
            // Sideways contact scrubs first one tyre, then the other.
            const side = event.yawError < 0 ? -.56 : .56
            hit(hits, waves.skid, now + .062, .31, .84, side, .162)
            hit(hits, waves.skid, now + .228, .23, 1.17, -side, .127)
          }
        } else if (event.air > .8) cheer = now + 1.4
        break
      }
      case 'scrape': {
        if (now < nextScrape) break
        const side = .78 * Math.sign(event.side || 0)
        const weight = clamp((event.speed ?? 13) / 21, .29, 1.08)
        hit(hits, waves.scrape, now, .46 + .44 * weight, .75 + .46 * weight, side)
        hit(hits, waves.chain, now + .047, .33 * weight, 1.21, side)
        nextScrape = now + .14
        break
      }
      case 'kerb':
        if (now < nextKerb) break
        hit(hits, waves.bump, now, .51, 1.37, .46 * Math.sign(event.side || 0))
        hit(hits, waves.chain, now + .032, .28, 1.34, -.14)
        nextKerb = now + .11
        break
      case 'crash': {
        duck = now + 1.39
        const side = .47 * Math.sign(event.side || 0)
        hit(hits, waves.bump, now, 1.38, .81, side)
        hit(hits, waves.hiss, now, .87, .46)
        hit(hits, waves.scrape, now + .073, .73, .58, side)
        hit(hits, waves.chain, now + .036, .92, .74, -.21)
        for (let i = 0; i < 4; i++) {
          const at = now + .163 + i * .18 + rnd() * .061
          hit(hits, waves.bump, at, .79 - .17 * i, .68 + .55 * rnd(), -.39)
          hit(hits, waves.chain, at, .7 - .14 * i, .69 + .34 * rnd(), .53)
        }
        break
      }
      case 'countdown': {
        const go = event.count === 0
        duck = now + .31
        hit(timing, waves.beep, now, go ? .33 : .238, go ? 1.5 : 1, 0, go ? 0 : .067)
        if (go) hit(timing, waves.chain, now + .023, .21, 1.31)
        break
      }
      case 'split':
        duck = now + .27
        hit(timing, waves.beep, now, .176, 1.19, 0, .042)
        hit(timing, waves.beep, now + .09, .211, 1.598, 0, .058)
        break
      case 'finish':
        duck = now + 1.26
        cheer = now + 2.5
        hit(arena, waves.horn, now, .56)
        for (let i = 0; i < 8; i++) {
          hit(arena, waves.voices[i], now + .12 + rnd() * 1.56, .115, .89 + .18 * rnd(), rnd() * 1.7 - .85)
        }
        hit(arena, waves.whistle, now + .84, .065, .98, -.67)
        break
      case 'style':
        cheer = now + 1.8
        // Don't stack the same roar on repeated taps during a no-hander.
        if (now < nextStyle) break
        nextStyle = now + .68
        hit(hits, waves.hiss, now, .17, .82, -.31)
        hit(crowd, waves.voices[Math.floor(rnd() * waves.voices.length)], now + .16, .181, .93, .29)
        break
      case 'recover':
        hit(hits, waves.chain, now, .24, 1.15, .18)
        hit(hits, waves.valve, now + .04, .28, .79)
        break
      case 'start':
      case 'retry':
        reset(now)
        lastFilm = null
        held = false
        hit(timing, waves.chain, now, .23, 1.38)
        hit(timing, waves.bump, now + .036, .34, 1.17)
        break
      case 'star':
        hit(sum, waves.bell, now, .2, 1.2 + .09 * Math.min(5, event.count || 0), 0, .16)
        break
      case 'select':
        hit(sum, waves.bell, now, .101, .8, 0, .118)
        hit(sum, waves.chain, now, .126, 1.13, .16, .094)
        break
    }
  }

  // The level meter is optional, so ordinary play needs no analyser.
  function debug() {
    if (!meter) {
      meter = ctx.createAnalyser()
      meter.fftSize = 2048
      master.connect(meter)
    }
    const samples = new Float32Array(meter.fftSize)
    meter.getFloatTimeDomainData(samples)
    let peak = 0, power = 0
    for (const v of samples) {
      peak = Math.max(peak, Math.abs(v))
      power += v * v
    }
    return { time: ctx.currentTime, sampleRate: ctx.sampleRate, screen: wasScreen, camera, doppler, peak,
      rms: Math.sqrt(power / samples.length), volume: master.gain.value, music: music.gain.value,
      active: tails.size, cues: { ...cues }, levels: { ...levels },
      echoes: [left.value, right.value, hall.value, room.value] }
  }
  return { update, play, debug }
}

export function createAudio() {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext
  let ctx, engine, waves, notes, disabled = !Context
  let state, options, preparationMs = 0
  function prepare(factory) {
    const start = performance.now()
    waves = { ...makeWaves(factory), ...makeStreet(factory) }
    notes = instruments(factory)
    preparationMs = performance.now() - start
  }
  // Precompute the bank during scene setup. Only the user's first gesture
  // requests an audio device. Older contexts can still allocate buffers then.
  if (!disabled && globalThis.AudioBuffer) {
    try {
      prepare({ createBuffer: (numberOfChannels, length, sampleRate) =>
        new AudioBuffer({ numberOfChannels, length, sampleRate }) })
    } catch { waves = notes = null }
  }
  function visibility() {
    if (document.hidden) ctx.suspend().catch(() => {})
    else unlock()
  }
  function close() {
    globalThis.document?.removeEventListener('visibilitychange', visibility)
    engine = state = options = waves = notes = null
    disabled = true
    if (ctx?.state !== 'closed') ctx?.close?.().catch(() => {})
    ctx = null
  }
  function unlock() {
    if (disabled) return
    try {
      if (!ctx) {
        ctx = new Context({ latencyHint: 'interactive' })
        if (!waves) prepare(ctx)
        engine = mixer(ctx, waves, notes)
        if (state) engine.update(state, 0, options)
        globalThis.document?.addEventListener('visibilitychange', visibility)
      }
      if (ctx.state !== 'running' && !globalThis.document?.hidden) ctx.resume().catch(() => {})
    } catch { close() }
  }
  function update(rider, dt, settings) {
    state = rider || {}
    options = settings
    engine?.update(state, dt, options)
  }
  const status = () => disabled ? 'unavailable' : ctx?.state || 'pending'
  return {
    unlock, update, close,
    play: event => engine?.play(event),
    debug: () => ({ status: status(), preparationMs, ...engine?.debug() }),
    get status() { return status() }
  }
}
