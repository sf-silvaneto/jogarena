// O voo do Flyby (RafalOfficial, MIT), sem pouso, sem voo solto e sem quebrar o aviao. As regras da partida ficam em ../partida.ts.
import points from './route.json' with { type: 'json' }
import { DEG, clamp, mix, damp, wrap } from './math.js'
import { contacts } from './damage.js'
export { DEG, clamp, mix, damp, wrap }

// World units are metres, north is -Z. Positive heading, bank and rudder turn right.
export const step = 1 / 120
export const aircraft = [
  {
    id: 'kestrel',
    span: 10.2,
    eye: [0.91, 0.21],
    min: 14,
    max: 98,
    cruise: 57,
    scenic: 24.5,
    agility: 1,
    color: '#ff4818',
  },
  {
    id: 'vector',
    span: 12.16,
    eye: [1.11, 2.85],
    min: 28,
    max: 178,
    cruise: 92,
    scenic: 55,
    agility: 1.37,
    color: '#748799',
  },
  {
    id: 'finch',
    span: 10.5,
    eye: [0.6, 0.75],
    min: 10,
    max: 72,
    cruise: 44,
    scenic: 22.2,
    agility: 0.86,
    color: '#1eaa8e',
  },
  {
    id: 'moth',
    span: 9.7,
    eye: [0.924, 0.56],
    min: 13,
    max: 88,
    cruise: 51,
    scenic: 24,
    agility: 1.08,
    color: '#efb021',
  },
  {
    id: 'marlin',
    span: 15.4,
    eye: [0.84, 2.32],
    min: 16,
    max: 104,
    cruise: 61,
    scenic: 26.4,
    agility: 0.77,
    color: '#2878df',
  },
]
export const regions = [
  [0, 'Baía Azul'],
  [8, 'Vale dos Ciprestes'],
  [16, 'As Curvas'],
  [23, 'Serra Alta'],
  [33, 'Desfiladeiro'],
  [46, 'Ilhas do Poente'],
  [55, 'Cabo do Sol'],
]
export const regionAt = (index) => regions.findLast(([n]) => index >= n)[1]
export const gates = points.map(([x, north, y], i) => {
  const [ax, an, ay] = points[Math.max(0, i - 1)],
    [bx, bn, by] = points[Math.min(i + 1, points.length - 1)]
  const len = Math.hypot(bx - ax, bn - an, by - ay)
  return {
    x,
    y,
    z: -north,
    nx: (bx - ax) / len,
    ny: (by - ay) / len,
    nz: -(bn - an) / len,
    radius: i === 1 ? 45 : i === 60 ? 54 : i < 8 ? 49 : i < 16 ? 45 : i < 35 ? 43 : i < 48 ? 41 : 40,
  }
})
export const total = gates.length - 1
export const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
export const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z)
export const climbAngle = (a, b) => Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z))
export const courseLength = gates.slice(1).reduce((d, g, i) => d + distance(gates[i], g), 0)

// Cubic flight line. Matching tangents on both sides of a ring let the pilot
// lead a turn without steering back towards the ring at the last instant.
const paths = gates.slice(1).map((b, i) => {
  const a = gates[i],
    len = distance(a, b)
  const axis = (k, n) => {
    const da = a[n] * len,
      db = b[n] * len,
      change = b[k] - a[k]
    return [a[k], da, 3 * change - 2 * da - db, da + db - 2 * change]
  }
  return { x: axis('x', 'nx'), y: axis('y', 'ny'), z: axis('z', 'nz'), len }
})
const cubic = (v, t) => v[0] + t * (v[1] + t * (v[2] + t * v[3]))
const slope = (v, t) => v[1] + t * (2 * v[2] + 3 * t * v[3])
export function leadPoint(plane, i, lead, target) {
  let path = paths[i]
  const a = gates[i],
    b = gates[i + 1]
  let t =
    ((plane.x - a.x) * (b.x - a.x) + (plane.y - a.y) * (b.y - a.y) + (plane.z - a.z) * (b.z - a.z)) /
    path.len ** 2
  t = clamp(t, 0, 1)
  for (let k = 0; k < 2; k++) {
    const dx = slope(path.x, t),
      dy = slope(path.y, t),
      dz = slope(path.z, t)
    const error =
      (plane.x - cubic(path.x, t)) * dx +
      (plane.y - cubic(path.y, t)) * dy +
      (plane.z - cubic(path.z, t)) * dz
    t = clamp(t + error / (dx * dx + dy * dy + dz * dz), 0, 1)
  }
  t += lead / path.len
  if (t > 1 && i + 1 < paths.length) {
    t = ((t - 1) * path.len) / paths[i + 1].len
    path = paths[i + 1]
  } else if (t < 0 && i > 0) {
    t = 1 + (t * path.len) / paths[i - 1].len
    path = paths[i - 1]
  }
  target.x = cubic(path.x, t)
  target.y = cubic(path.y, t)
  target.z = cubic(path.z, t)
  return target
}

export function intersectGate(g, x, y, z, X, Y, Z) {
  // Swept segment versus a finite disk. A fast pass between two frames counts.
  const a = (x - g.x) * g.nx + (y - g.y) * g.ny + (z - g.z) * g.nz
  const b = (X - g.x) * g.nx + (Y - g.y) * g.ny + (Z - g.z) * g.nz
  if (a * b > 0 || a === b) return Infinity
  const t = a / (a - b)
  return Math.hypot(mix(x, X, t) - g.x, mix(y, Y, t) - g.y, mix(z, Z, t) - g.z) / g.radius
}

export const neutral = Object.freeze({ bank: 0, pitch: 0, yaw: 0, thrust: 0 })
const lever = (plane, speed) => (speed - plane.min) / (plane.max - plane.min)

/** Quanto tempo o aviao some da tela depois de uma batida, em segundos. */
export const RETURN = 1.3

export class Flight {
  constructor(ground = () => 0, report = () => {}) {
    this.ground = ground
    this.report = report
    this.plane = aircraft[0]
    this.auto = false
    this.aim = {}
    this.clock = 0
    this.reset()
  }
  /** Comeca no aro `index` e termina no aro `end`. */
  reset(index = 0, end = total) {
    this.index = clamp(Math.trunc(index) || 0, 0, total - 1)
    this.end = clamp(end, this.index + 1, total)
    this.finished = false
    this.elapsed = 0
    this.spawn()
  }
  spawn() {
    const here = gates[this.index],
      target = gates[this.index + 1]
    this.x = here.x
    this.y = here.y
    this.z = here.z
    this.yaw = bearing(here, target)
    this.pitch = climbAngle(here, target)
    this.bank = this.rollRate = this.pitchRate = this.slip = this.recovery = this.stall = 0
    this.speed = this.plane.cruise
    this.throttle = lever(this.plane, this.speed)
    this.seekTime = 0
    this.closest = Infinity
    this.low = this.danger = false
    this.clearance = this.y - this.ground(this.x, this.z)
  }
  setPlane(plane) {
    this.plane = plane
    this.spawn()
  }
  guidance() {
    const f = this.plane
    const lead = clamp(this.speed * 2.38, 46, 132)
    const target = leadPoint(this, this.index, lead, this.aim)
    let error = wrap(bearing(this, target) - this.yaw)
    if (Math.abs(error) > 2.94 && Math.abs(this.bank) > 0.11) error = Math.sign(this.bank) * Math.abs(error)
    const turn = clamp(((2 * this.speed) / lead) * clamp(error, -1.26, 1.26), -0.71, 0.71)
    const bank = clamp(Math.atan((turn * this.speed) / this.gravity), -1.11, 1.11)
    const up = clamp(climbAngle(this, target) + 0.026 * (1 - Math.cos(bank)), -0.64, 0.64)
    return { bank, pitch: up, yaw: clamp(0.125 * error, -0.36, 0.36), throttle: lever(f, f.cruise) }
  }
  get gravity() {
    // Coordinated-turn authority. Increase the available load with airspeed
    // so the controls can still follow the switchbacks at rally power.
    const jet = this.plane.id === 'vector'
    return clamp(this.speed * (jet ? 0.373 : 0.324), jet ? 18.7 : 9.81, jet ? 54 : 31)
  }
  /** Bateu ou saiu do mapa: some por um instante e volta ao ultimo aro. */
  recover(cause) {
    if (this.finished || this.recovery > 0) return
    this.recovery = RETURN
    this.report('hit', cause)
  }
  /** Deixa o aro para tras, por dentro ou por fora. */
  leave(offset) {
    this.index++
    this.seekTime = 0
    this.closest = Infinity
    if (this.index === this.end) this.finished = true
    this.report('gate', { through: offset <= 1, centred: offset < 0.28, offset })
  }
  advance(dt, control = neutral) {
    if (this.finished) return
    this.clock += dt
    this.elapsed += dt
    if (this.recovery > 0) {
      this.recovery -= dt
      if (this.recovery <= 0) {
        this.spawn()
        this.report('back')
      }
      return
    }
    const f = this.plane
    const prior = { x: this.x, y: this.y, z: this.z, yaw: this.yaw, pitch: this.pitch, bank: this.bank, slip: this.slip }
    const { agility } = f
    this.seekTime += dt
    let cmd
    if (this.auto) {
      cmd = this.guidance()
      this.throttle = damp(this.throttle, cmd.throttle, 2.4, dt)
    } else {
      this.throttle = clamp(this.throttle + control.thrust * dt * 0.36, 0, 1)
      // At jet speeds a half-second key press covers almost 90 m.
      // Keep rudder and pitch precise, and reserve a few degrees of
      // extra bank for deliberate, coordinated turns at full power.
      const fast = f.id === 'vector' ? clamp((this.speed - f.cruise) / (f.max - f.cruise), 0, 1) : 0
      cmd = {
        bank: control.bank * 1.16 * (1 + 0.062 * fast) + control.yaw * 0.19 * (1 - 0.32 * fast),
        pitch: control.pitch * 0.68 * (1 - 0.3 * fast),
        yaw: control.yaw * (1 - 0.32 * fast),
      }
    }
    // Thrust, bank-induced drag, energy lost to climbing and gained in a dive.
    const engine = (mix(f.min, f.max, this.throttle) - this.speed) * 0.49
    const drag = (1 - Math.cos(this.bank)) * 0.045 * this.speed
    this.speed = clamp(this.speed + dt * (engine - drag - 5.7 * Math.sin(this.pitch)), f.min * 0.72, f.max * 1.13)
    const load = Math.sqrt(1 / Math.max(0.32, Math.cos(this.bank)))
    const stallSpeed = f.min * (1.11 + 0.258 * (load - 1))
    this.stall = clamp((stallSpeed - this.speed) / (f.min * 0.36), 0, 1)
    const authority = agility * (1 - 0.63 * this.stall)
    // Critically damped servos avoid instantaneous changes of attitude on key release.
    const r = 6.9 * authority,
      p = 4.64 * authority
    const newBank = clamp(cmd.bank, -1.31, 1.31)
    const newPitch = clamp(cmd.pitch - 0.77 * this.stall - 0.026 * (1 - Math.cos(this.bank)), -0.84, 0.77)
    this.rollRate += ((newBank - this.bank) * r * r - 1.96 * r * this.rollRate) * dt
    this.pitchRate += ((newPitch - this.pitch) * p * p - 2 * p * this.pitchRate) * dt
    this.bank += clamp(this.rollRate, -2.36, 2.36) * dt
    this.pitch += clamp(this.pitchRate, -0.84, 0.84) * dt
    this.slip = damp(this.slip, cmd.yaw, 5.9 * authority, dt)
    const yawRate = (this.gravity * Math.tan(this.bank)) / this.speed + this.slip * 0.369 * authority
    this.yaw = wrap(this.yaw + clamp(yawRate, -1.04, 1.04) * dt)
    const ds = this.speed * dt,
      hor = ds * Math.cos(this.pitch)
    this.x += Math.sin(this.yaw) * hor
    this.z -= Math.cos(this.yaw) * hor
    this.y += Math.sin(this.pitch) * ds
    this.clearance = this.y - this.ground(this.x, this.z)
    const look = this.speed * 2.35
    const ahead = (k) =>
      this.y +
      look * k * Math.sin(this.pitch) -
      this.ground(this.x + look * k * Math.sin(this.yaw), this.z - look * k * Math.cos(this.yaw))
    this.low = this.clearance < 35 || ahead(1) < 21
    this.danger = this.low && (this.clearance < 8 || ahead(0.536) < 9)
    const hit = contacts(this, prior)
    if (hit) {
      this.recover(hit)
      return
    }
    if (this.y > 3600 || Math.abs(this.x) > 10500 || this.z > 6500 || this.z < -26900) {
      this.recover('boundary')
      return
    }
    const gate = gates[this.index + 1]
    const offset = intersectGate(gate, prior.x, prior.y, prior.z, this.x, this.y, this.z)
    if (offset <= 1) {
      this.leave(offset)
      return
    }
    // Passou por fora: o aro fica perdido e o proximo acende. Ninguem precisa dar meia-volta.
    const d = distance(this, gate)
    this.closest = Math.min(this.closest, d)
    const past = (this.x - gate.x) * gate.nx + (this.y - gate.y) * gate.ny + (this.z - gate.z) * gate.nz
    if ((past > 0 && d < 420) || d > this.closest + 260 || this.seekTime > LOST) this.leave(Infinity)
  }
}
/** Quem se perde por este tempo perde o aro, e a partida sempre chega ao fim. */
const LOST = 40
