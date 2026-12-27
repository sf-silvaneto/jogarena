// Onde o aviao encosta no chao, na agua, em predios e em arvores. No original isto quebrava o aviao em partes;
// aqui so responde se houve batida, e a partida leva a pessoa de volta ao ultimo aro.
import { Matrix4, Euler, Quaternion, Vector3 } from 'three'
import sections from './airfoils.json' with { type: 'json' }
import { onIsland, field, gearDown } from './airfield.js'
import { clamp, mix } from './math.js'

// Section coordinates are exported by Blender with each main lifting surface.
// Sample the leading edge, spar, trailing edge and tips, including both decks
// of the biplane. A broken panel stops participating in the next substep.
const ribs = new Map()
const ribStep = 0.49
const add = (array, x, y, z, r, part) => array.push({ x, y, z, r, part })
function stations(profile, x) {
  const keys = profile.stations
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1],
      b = keys[i]
    if (x <= b[0] + 1e-5) {
      const t = clamp((x - a[0]) / (b[0] - a[0]), 0, 1)
      return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)]
    }
  }
  return keys.at(-1).slice(1)
}
// Nose, tail, fuselage radius, tail height, tail span and tailplane height.
export const hulls = {
  kestrel: [2.91, 4.14, 0.523, 1.51, 1.84, 0.266],
  vector: [7.97, 5.84, 0.814, 3.124, 3.73, -0.241],
  finch: [2.06, 4.054, 0.348, 1.31, 1.55, 0.208],
  moth: [2.943, 4.34, 0.581, 1.449, 1.7, 0.117],
  marlin: [4.416, 6.17, 0.738, 2.573, 2.63, 0.65],
}
export function contactPoints(id) {
  if (ribs.has(id)) return ribs.get(id)
  const probes = []
  const [nose, tail, radius, fin, width, level] = hulls[id]
  const count = Math.ceil((tail + nose) / 0.511)
  for (let i = 0; i <= count; i++) {
    const z = mix(-nose, tail, i / count)
    const a = z < 0 ? -z / nose : z / tail
    const radiusAtStation = radius * (1 - (z < 0 ? 0.79 : 0.674) * a ** (z < 0 ? 4 : 1.6))
    add(probes, 0, z < 0 ? -0.119 * a : a * level, z, Math.max(0.24, radiusAtStation), 'hull')
  }
  add(probes, 0, id === 'vector' ? 1.112 : radius + 0.171, -nose * 0.314, 0.366, 'hull')
  for (const s of [-1, 1]) {
    for (let i = 1; i <= Math.ceil(width / 0.52); i++)
      add(
        probes,
        (s * width * i) / Math.ceil(width / 0.52),
        level,
        tail * (id === 'vector' ? 0.992 : 0.881),
        0.265,
        'tail',
      )
    if (id === 'vector' || s === 1) {
      for (let y = level + 0.44; y <= fin + 0.2; y += 0.41)
        add(
          probes,
          id === 'vector' ? s * (1.164 + y * 0.317) : 0,
          y,
          tail * (0.754 + (0.18 * y) / fin),
          0.246,
          'tail',
        )
    }
    if (id === 'vector') {
      for (let z = -2; z < 6.45; z += 0.78) add(probes, s * 0.955, -0.075, z, 0.68, 'hull')
      add(probes, s * 1.67, -1.62, 1.74, 0.34, 'gear')
    } else if (id === 'marlin') {
      for (let z = -3.6; z < 3.51; z += 0.52) {
        const y = -2.125 + Math.abs(z) ** 1.5 * 0.058
        add(probes, s * 1.622, y, z, 0.309, 'float')
      }
    } else {
      const [x, y, z, r] =
        id === 'moth'
          ? [1.01, -1.21, -0.883, 0.302]
          : id === 'finch'
            ? [0.97, -1.005, -0.37, 0.273]
            : [1.04, -1.132, -0.395, 0.208]
      add(probes, s * x, y, z, r, 'gear')
    }
  }
  if (id === 'vector') add(probes, 0, -1.65, -3.077, 0.297, 'gear')
  for (const s of [-1, 1]) {
    const part = s < 0 ? 'left' : 'right'
    for (const wing of sections[id]) {
      const tip = wing.stations.at(-1)[0]
      const n = Math.ceil((tip - wing.joint) / ribStep)
      for (let j = 0; j <= n; j++) {
        const span = mix(wing.joint + 0.091, tip - 0.073, j / n)
        const [lead, trail, y] = stations(wing, span)
        const thickness = (lead - trail) * wing.thickness
        const m = Math.ceil((lead - trail) / 0.641)
        for (let k = 0; k <= m; k++) {
          const f = mix(0.062, 0.941, k / m)
          const outline = 0.207 + Math.min(0.185, thickness * 0.367)
          add(probes, span * s, y, -mix(lead, trail, f), outline, part)
        }
      }
    }
    if (id === 'marlin') add(probes, 2.581 * s, 0.69, -2.047, 0.489, part)
  }
  ribs.set(id, probes)
  return probes
}
export const floorAt = (s, x, z) => (onIsland(x, z) ? field.elevation : s.ground(x, z))
const axes = new Euler(0, 0, 0, 'YXZ')
export const attitude = (s, q = new Quaternion()) =>
  q.setFromEuler(axes.set(s.pitch + 0.021, -s.yaw - s.slip * 0.069, -s.bank))
// Transform every probe by the pre- and post-step attitudes, then sweep it.
// Without substeps a jet at full power can cross a trunk or cable in one tick.
const before = new Matrix4(),
  after = new Matrix4()
const a = new Vector3(),
  b = new Vector3(),
  delta = new Vector3(),
  quat = new Quaternion()
/** O que o aviao acertou neste passo ('water', 'terrain', 'tree', 'structure'...) ou null. Folhas, velas e raspoes nao contam. */
export function contacts(s, prior) {
  const low = s.clearance < 43
  const woods = low && s.trees?.near(s.x, s.z)
  const structures = s.collision && (s.collision.near?.(s.x, s.y, s.z) ?? true)
  if (!low && !structures) return null
  before.makeRotationFromQuaternion(attitude(prior, quat)).setPosition(prior.x, prior.y, prior.z)
  after.makeRotationFromQuaternion(attitude(s, quat)).setPosition(s.x, s.y, s.z)
  for (const p of contactPoints(s.plane.id)) {
    if (p.part === 'gear' && s.plane.id === 'vector') continue
    a.copy(p).applyMatrix4(before)
    b.copy(p).applyMatrix4(after)
    delta.subVectors(b, a)
    const n = Math.max(1, Math.ceil(delta.length() / 0.324))
    for (let i = 1; i <= n; i++) {
      const t = i / n
      const x = a.x + t * delta.x,
        y = a.y + t * delta.y,
        z = a.z + t * delta.z
      const hit = (structures && s.collision.probe(x, y, z, p.r)) || (woods && s.trees.probe(x, y, z, p.r))
      if (hit && !SOFT.has(hit.kind)) return hit.kind
      if (low) {
        const height = floorAt(s, x, z)
        if (y - p.r <= height) return height === 0 ? 'water' : 'terrain'
      }
    }
  }
  return null
}
const SOFT = new Set(['leaves', 'sail', 'cable'])
