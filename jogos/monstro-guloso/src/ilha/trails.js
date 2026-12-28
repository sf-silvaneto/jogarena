// Authored in world coordinates. Motion and warning markers share the simulation clock.
const { sin, cos, hypot, PI } = Math
const tau = 2 * PI
const signs = [-1, 1]
export const syrup = [[-5, -4], [4, -10], [6, 3], [-4, 10], [11, 9], [-11, -9]]
export const orbits = [[-7,-7], [7,-7], [-7,7], [7,7]]
export const clouds = [[-4,-4],[7,-10],[10,6],[-8,9]]
export const pads = [[0,-6], [-9,4], [9,4]]
export const stone = r => r < 3 || Math.abs(r - 9) < 1.45 || r > 15
export const ring = (i, n, r) => [sin(i * tau / n) * r, cos(i * tau / n) * r]

export function layout(c, put) {
  function add(x, z, kind = c.art, tier = 0, size = 1, flags = {}) {
    const o = put(kind, x, z, tier, 0.51 * size, 1.15 * size, 0, size)
    return Object.assign(o, { marked: kind === c.art, ox: x, oz: z }, flags)
  }
  function circle(n, radius, ...args) {
    for (let i = 0; i < n; i++) add(...ring(i, n, radius), ...args)
  }
  switch (c.id) {
    case 6:
      for (let i = 0; i < 18; i++) add(5 * sin(i * 0.84), -14 + i * 1.7)
      break
    case 7:
      circle(15, 4.7, 'strawberry', 0, 1, { marked: true })
      circle(7, 11, 'castle', 1, 1.65, { wall: true })
      break
    case 8:
      for (let i = 0; i < 15; i++) add((i % 2 ? 5 : -4) + sin(i * 0.5) * 2, i * 2 - 14)
      break
    case 9:
      for (const z of [-12, -5, 5, 12])
        for (const x of [-8, 0, 8]) add(x, z)
      break
    case 10:
      for (const x of [-10, 0, 10])
        for (let i = -7; i <= 7; i++) if (i || x) add(x, i * 2, 'strawberry', 0, 1, { refill: true })
      for (const z of [-14,14])
        for (const x of [-7,-4,4,7]) add(x, z, 'strawberry', 0, 1, { refill: true })
      break
    case 12:
      for (const [x,z] of orbits)
        for (let i = 0; i < 6; i++) add(x, z, 'block', 0, 1, { slot: i })
      break
    case 13:
      for (const [x,z] of orbits)
        for (const offset of [0, PI]) add(x, z, 'marble', 0, 1, { offset })
      break
    case 14:
    case 17:
    case 20: {
      const stops = c.id === 20 ? clouds : pads
      stops.forEach(([x,z],i) => add(x, z, c.id === 20 ? 'butter' : 'springPad', 0, 1.65,
        { pad: true, slot: i, marked: c.id === 14 || (c.id === 20 && !i) }))
      break
    }
    case 15:
      for (const z of [-12,-3,3,12])
        for (const x of [-12,-6,0,6,12]) add(x,z)
      break
    case 16:
      for (const s of signs) {
        for (let i = -6; i <= 6; i++) {
          if (i !== 4 * s) add(5 * s, i * 2, 'brickWall', 1, 1.95, { wall: true, mass: 7 })
          if (i !== -3 * s) add(11 * s, i * 2, 'brickWall', 2, 1.95, { wall: true, mass: 15 })
          add(s * 1.6, i * 2, 'block', 0, 1, { mass: 2, marked: true })
        }
      }
      break
    case 18:
      for (let i = 0; i < 20; i++) add(...ring(i, 13, 3 + i * 0.61))
      break
    case 19:
      for (let i = 0; i < 16; i++) add(9 * sin(i * 0.72), i * 1.9 - 14)
      break
    case 21:
      for (const x of [-10,-4,4,10])
        for (const z of [-10,-3,4,11]) add(x,z)
      break
    case 22:
      for (let i = 0; i < 40; i++) add(...ring(i,40,10), 'waffle', 0, 1, { refill: true, bridge: i % 10 >= 6 })
      for (let i = 1; i < 6; i++) add(0, -i * 1.65, 'waffle', 0, 1, { refill: true })
      break
    case 24:
      circle(10, 4)
      circle(17, 9)
      break
    case 25:
      for (let i = 0; i < 10; i++) add(...ring(i,10,8), 'fossil', 0, 1.22, { hidden: true, pair: Math.floor(i/2) })
      break
    case 26:
      for (let i = 0; i < 9; i++) add(...ring(i,9,[5,9,13][i%3]), 'pepper', 0, 2)
      break
    case 27:
    case 28:
      circle(13, 3.8, 'egg', 0, 1, { marked: true, mass: c.grow ? 6 : 1 })
      circle(20, 12, 'egg', 0, 1, { marked: true, mass: c.grow ? 6 : 1 })
      for (let i = 0; i < 12; i++) add(0, (i%6)*5-12.5, 'boulder', 1, 1.48, { marked: true, mass: 27, slot: i })
      break
  }
}

export function chaseTarget(id, t) {
  // Gradually ease the chase speed so a young player can catch up.
  const a = t * 0.43 + Math.min(14,t) * 0.24
  if (id === 11) return { x: 12 * Math.max(-1, Math.min(1, 1.22 * cos(a))), z: -6 }
  if (id === 17) {
    const turn = a - 0.29 * sin(2*a)
    return { x: 13 * cos(turn), z: 8 * sin(2*turn) }
  }
  if (id === 23) return { x: 11 * cos(a), z: 11 * sin(a) + 2 * sin(3*a) }
  return { x: 13 * cos(a), z: 13 * sin(a) }
}

function shove(r, x, z) {
  if (r.boost || r.spring || r.bumpAge < 0.78) return
  const speed = 21 / (hypot(x,z) || 1)
  r.vx = x * speed
  r.vz = (x || z) ? z * speed : 21
  r.bumpAge = 0
  r.events.push({ type: 'bump' })
}

function bounce(r, pad) {
  if (r.spring || r.padTimer || pad.used || (r.challenge.pads && !pad.marked)) return
  r.spring = 0.6
  r.padTimer = 1.05
  r.cool = 0
  r.events.push({ type: 'spring' })
  if (r.challenge.pads) {
    pad.used = true
    pad.marked = false
    r.landing = true
  }
}

export function updateTrail(r, dt) {
  const { t, x, z, challenge: c } = r
  const { id } = c
  const active = r.started && !r.finish
  const hazards = r.obstacles
  hazards.length = 0
  function zone(kind, x, z, angle = 0, size = 1, warning = false) {
    hazards.push({kind, x, z, angle, size, warning})
  }
  if (active && r.landing && !r.spring) {
    r.landing = false
    r.xp += 15
    r.setScore(r.score + 1)
    if (id === 20 && !r.finish) r.items[r.score].marked = true
  }
  if (c.combo && !r.chain) r.score = 0
  const gust = t % 4
  const dir = Math.floor(t / 4) % 2 ? -1 : 1
  if ([18,21,22,23].includes(id)) {
    for (const side of signs) zone('windsock', side * 6, -5, dir < 0 ? PI : 0)
    if (gust > 1.4) {
      for (let i = -2; i <= 2; i++)
        zone('wind', dir * (((gust - 1.4) * 10 + 2*i + 20) % 20 - 10), 5*i, dir < 0 ? PI : 0, 1, gust < 2.5)
      if (gust >= 2.5 && !r.boost) r.x += dir * 3.4 * dt
    }
  }
  if (id === 6 || id === 10) {
    const phase = t % 5
    const wx = -14 + Math.max(0, phase - 1.2) * 8.6
    for (let i = -3; i <= 3; i++) zone('wave', wx, i * 3, 0, 1, phase < 1.2)
    if (Math.abs(x-wx) < 0.85 && Math.abs(z) < 10.5 && phase >= 1.2) shove(r,1,0)
  }
  if (id === 9) {
    for (const lane of [-8,0,8]) {
      const p = (t + Math.abs(lane)/4) % 4
      if (p > 3.1) continue
      for (const s of signs) {
        const cz = s * 8.5
        const cx = lane + sin(t*3)*1.45
        zone('crab',cx,cz,0,Math.min(1, (3.1-p)*2),p < 0.8)
        if (p >= 0.8 && hypot(x-cx,z-cz)<1.72) shove(r,x-cx,z-cz)
      }
    }
  }
  if (id === 15 || id === 17) {
    for (const side of signs) {
      const phase = (t + (side < 0 ? 0 : 2.5)) % 5
      const tz = side * 7.5
      if (phase < 1.5) {
        for (const sx of [-12,-6,0,6,12]) zone('gate', sx, tz, 0, 1, true)
      } else {
        const tx = side * ((phase-1.5)*13-22)
        zone('train',tx,tz,side < 0 ? PI : 0)
        if (Math.abs(x-tx)<3 && Math.abs(z-tz)<1.65) shove(r,side,z-tz)
      }
    }
  }
  if (id === 19 && !r.boost && syrup.some(([u,v]) => hypot(x-u,z-v)<2.5)) r.sticky = 0.18
  if (id === 24 || id === 25 || id === 28) {
    const beat = Math.floor(t / 3)
    const phase = t % 3
    const [u,v] = ring(beat*2+0.5,10,id === 25 ? 8 : 5)
    if (phase < 1.85) zone('foot',u,v,beat*1.2,1,phase < 1.35)
    if (phase >= 1.35 && beat !== r.lastStomp) {
      r.lastStomp = beat
      if (hypot(x-u,z-v) < 4.6) shove(r,x-u,z-v)
      for (const o of r.items) {
        if (o.pair === beat % 5) o.hidden = false
        if (o.kind !== 'egg' || o.state) continue
        const d = hypot(o.x-u,o.z-v)
        if (d < 5) {
          o.ox += (o.x-u) * 0.6
          o.oz += (o.z-v) * 0.6
        }
      }
    }
  }
  if (id === 26) {
    const a = t * 0.75
    zone('lava',0,0,a)
    if (!stone(hypot(x,z)) && Math.abs(x*sin(a)+z*cos(a))<0.88) shove(r,sin(a),cos(a))
  }
  if (id === 29 && hypot(x,z) < 8.5 && Math.abs(sin(Math.atan2(x,z)*1.5)) * hypot(x,z) > 1.92 && !r.boost) r.sticky = 0.2
  for (const o of r.items) {
    if (o.state) continue
    const {ox,oz,slot} = o
    if (o.pad && active && hypot(x-ox,z-oz) < 1.75) bounce(r, o)
    if (o.bridge) o.hidden = gust < 1.4
    if (id === 12) {
      const slide = Math.min(1,(t + slot*0.34)/3)
      o.x = Math.sign(ox) * (2.5 + (slot%3)*2 + slide*8)
      o.z = Math.sign(oz) * (3 + Math.floor(slot/3)*2 + slide*8)
      o.angle = slide*PI*4
    } else if (id === 13) {
      o.x = ox + 4.4 * sin(t*0.93 + o.offset)
      o.z = oz + 4.4 * cos(t*0.93 + o.offset)
    } else if (id === 21) {
      o.x = ox + dir * Math.max(0,gust-2.5) * (4-gust)*2
      o.z = oz + 3.1 * sin(t*0.92+o.phase)
    } else if (o.kind === 'egg') {
      o.x += (ox-o.x) * dt * 6
      o.z += (oz-o.z) * dt * 6
    } else if (o.kind === 'boulder') {
      const sign = slot % 2 ? 1 : -1
      const speed = id === 28 && t%3 < 1.85 ? 2 : 5
      o.travel = (o.travel ?? (slot*13+4)%34) + speed*dt
      o.x = sign * (o.travel%34 - 17)
      o.roll = -sign*o.travel
      if (active && !r.level && hypot(x-o.x,z-o.z) < 1.38) shove(r,sign,z-o.z)
    }
  }
}
