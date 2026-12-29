import * as T from 'three'
import { batch, flushBatch } from './mesh.js'

// Pedacinhos do que o monstro come, poeira do impulso e festa ao crescer. Um lote so, com lugar fixo: nunca passa de MAX pecas.
const MAX = 150
const put = new T.Object3D(), tint = new T.Color()
export function crumbs(parent, geo) {
  const lot = batch(parent, new T.SphereGeometry(1, 7, 5), new T.MeshLambertMaterial(), MAX, false)
  lot.setColorAt(0, tint.set(0xffffff))
  lot.instanceColor.setUsage(T.DynamicDrawUsage)
  const live = []
  const rnd = (a, b) => a + Math.random() * (b - a)
  function add(o) {
    if (live.length >= MAX) live.shift()
    live.push({ age: 0, ...o })
  }
  /** A cor sai de um ponto qualquer do proprio modelo: hamburguer solta pao, alface e carne. */
  function colorOf(kind) {
    const a = geo[kind]?.attributes.color
    if (!a) return tint.set(0xffe2a0).clone()
    return new T.Color().fromBufferAttribute(a, Math.floor(Math.random() * a.count)).multiplyScalar(1.15)
  }
  return {
    clear() { live.length = 0 },
    bite(kind, tier, mouth, r) {
      const n = [5, 8, 13, 16, 16][tier] ?? 8
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2), v = r * rnd(0.9, 2.7)
        add({ x: mouth.x, y: mouth.y, z: mouth.z, vx: Math.cos(a) * v, vy: r * rnd(1.4, 4.2), vz: Math.sin(a) * v, s: r * rnd(0.045, 0.1) * (tier > 1 ? 1.35 : 1), life: rnd(0.5, 0.85), g: r * 11, spin: rnd(-9, 9), color: colorOf(kind) })
      }
    },
    /** Bolinhas claras que incham e somem no chao, atras de quem corre. */
    dust(x, z, r, n = 1) {
      for (let i = 0; i < n; i++)
        add({ x: x + rnd(-0.4, 0.4) * r, y: r * 0.16, z: z + rnd(-0.4, 0.4) * r, vx: rnd(-0.5, 0.5) * r, vy: r * rnd(0.2, 0.7), vz: rnd(-0.5, 0.5) * r, s: r * rnd(0.06, 0.13), life: rnd(0.3, 0.46), g: 0, spin: 1, puff: true, color: tint.set(0xdcdcf0).clone() })
    },
    party(x, y, z, r) {
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * Math.PI * 2, v = r * rnd(2.2, 3.6)
        add({ x, y, z, vx: Math.cos(a) * v, vy: r * rnd(1.5, 4.5), vz: Math.sin(a) * v, s: r * rnd(0.05, 0.1), life: rnd(0.6, 0.95), g: r * 8, spin: rnd(-10, 10), color: tint.set([0xffdb23, 0xffffff, 0xff4b84, 0x35d6ff][i % 4]).clone() })
      }
    },
    draw(dt) {
      lot.count = 0
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i]
        p.age += dt
        if (p.age >= p.life) { live.splice(i, 1); continue }
        p.vy -= p.g * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.z += p.vz * dt
        if (p.y < p.s) { p.y = p.s; p.vy *= -0.38; p.vx *= 0.6; p.vz *= 0.6 }
        const f = p.age / p.life, s = p.s * (p.puff ? Math.sin(Math.PI * Math.min(1, f * 0.85 + 0.15)) * (1 + f) : f < 0.6 ? 1 : (1 - f) / 0.4)
        put.position.set(p.x, p.y, p.z)
        put.scale.setScalar(Math.max(s, 0.0001))
        put.rotation.set(p.age * p.spin, p.age * p.spin * 0.7, 0)
        put.updateMatrix()
        lot.setMatrixAt(lot.count, put.matrix)
        lot.setColorAt(lot.count++, p.color)
      }
      flushBatch(lot)
      if (lot.count) lot.instanceColor.needsUpdate = true
    },
  }
}
