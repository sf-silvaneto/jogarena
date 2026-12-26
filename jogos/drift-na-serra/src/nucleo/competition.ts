// Do Fuji Drift, (c) 2026 Diffusion Studio Inc., licenca MIT (public/licencas.txt).
import { type Car, slip, step } from './driving.ts'
import { clamp, length, meters, wrap } from './map.ts'

export const circuit = length * meters
export type Run = { points: number, distance: number, ms: number }

export function driftAngle(car: Car) {
  const angle = Math.round(slip(car) * 180 / Math.PI)
  return car.forward > 0 && Math.abs(angle) >= 9 && Math.hypot(car.forward, car.sideways) > 6 ? angle : 0
}

export class Lap {
  ticks = 0
  progress = 0
  distance = 0
  points = 0
  combo = 1
  private station: number
  private furthest = 0
  private lastSlide = -Infinity
  private direction = 0
  private linkedMeters = 0

  constructor(start: number) {
    this.station = start
  }

  get finished() { return this.progress >= circuit }
  get result(): Run {
    return { points: Math.round(this.points), distance: Math.round(this.distance), ms: Math.round(this.ticks * step * 1000) }
  }

  advance(car: Car, hit: boolean) {
    this.ticks++
    // Unwrap the start-line seam in both directions. Only newly covered
    // road scores, even when the player reverses across the same bend.
    this.progress += (wrap(car.s - this.station + length / 2) - length / 2) * meters
    this.station = car.s
    const gained = Math.max(0, Math.min(this.progress, circuit) - this.furthest)
    this.furthest += gained
    if (hit || car.recovered || (this.ticks - this.lastSlide) * step > 2) {
      this.combo = 1
      this.direction = this.linkedMeters = 0
    }
    const angle = driftAngle(car)
    if (!angle || !gained || hit || car.recovered) return
    this.lastSlide = this.ticks
    const side = Math.sign(angle)
    if (this.direction !== side) {
      if (this.linkedMeters >= 8) this.combo = Math.min(3, this.combo + 0.5)
      this.direction = side
      this.linkedMeters = 0
    }
    this.linkedMeters += gained
    const speed = Math.hypot(car.forward, car.sideways)
    this.distance += gained
    this.points += gained * 5 * (1 + clamp((Math.abs(angle) - 9) / 36, 0, 1))
      * (1 + clamp((speed - 6) / 24, 0, 1)) * this.combo
  }
}
