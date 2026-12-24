// Do Fuji Drift, (c) 2026 Diffusion Studio Inc., licenca MIT (public/licencas.txt).
import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'

// Keep the north-up painting's pixels as plan coordinates. +x east, +z south.
export const meters = 1250 / 1448
export const { clamp, lerp, smoothstep: smooth } = MathUtils
export type Point = [number, number]

export function millRoad(x: number, z: number) {
  return 1 - smooth(Math.hypot((x - 881) * .64, z - 155), 28, 54)
}

// Clockwise from the village turnoff. Heights above lake level are in map units.
const knots: [number, number, number][] = [
  [450, 754, 6],
  [389, 745, 6.6],
  [308, 716, 8],
  [217, 703, 10],
  [148, 677, 13],
  [126, 637, 16],
  [138, 595, 20],
  [194, 562, 25],
  [244, 538, 29],
  [261, 509, 32],
  // Alternate arcs between the cedar hairpins.
  [246, 472, 36],
  [211, 452, 40],
  [163, 453, 44],
  [122, 436, 48],
  [99, 400, 52],
  [113, 368, 56],
  [152, 354, 60],
  [201, 367, 64],
  [285, 332, 72],
  [334, 339, 76],
  [387, 319, 81],
  [404, 292, 84],
  [384, 264, 87],
  [338, 254, 91],
  [299, 249, 94],
  [263, 264, 97],
  [231, 273, 100],
  [185, 264, 104],
  [172, 235, 107],
  [192, 204, 111],
  [238, 190, 115],
  [295, 194, 120],
  [355, 147, 125],
  [412, 148, 129],
  [472, 138, 132],
  [519, 145, 130],
  [584, 202, 119],
  [620, 212, 114],
  [672, 214, 109],
  [724, 215, 104],
  [756, 207, 102],
  [825, 160, 111],
  [877, 155, 116],
  [911, 173, 118],
  [946, 220, 116],
  [980, 230, 113],
  [1059, 200, 105],
  [1107, 210, 100],
  // Round the terraces and reverse the turn as the road passes the paddies.
  [1139, 249, 94],
  [1152, 307, 88],
  [1181, 347, 83],
  [1238, 363, 77],
  [1293, 389, 70],
  [1317, 429, 65],
  [1295, 469, 60],
  [1252, 496, 56],
  [1194, 490, 51],
  [1145, 501, 47],
  [1106, 531, 43],
  [1125, 577, 39],
  [1210, 605, 32],
  [1238, 656, 29],
  [1210, 696, 26],
  // Crest above the lake before descending through Cherry Lane.
  [1144, 701, 20],
  [1056, 750, 10.5],
  [950, 710, 19],
  [888, 756, 11],
  [811, 777, 8],
  [749, 786, 6],
  [699, 781, 6],
  [646, 776, 6],
  [580, 769, 6],
  [515, 762, 6]
]
export const route = new CatmullRomCurve3(
  knots.map(([x, z, y]) => new Vector3(x, y, z)),
  true
)
route.arcLengthDivisions = 6000
export const length = route.getLength()
export const wrap = (s: number) => MathUtils.euclideanModulo(s, length)

// The closed centripetal spline never moves. Retain the cubic for each
// knot interval in double precision. Keep Three's parameterization and
// evaluation order so the 120 Hz physics and recorded laps agree exactly.
const spans = route.points.map((p, i, points) => {
  const n = points.length
  const a = points[(i + n - 1) % n], q = points[(i + 1) % n], b = points[(i + 2) % n]
  const before = a.distanceToSquared(p) ** .25
  const dt = p.distanceToSquared(q) ** .25
  const after = q.distanceToSquared(b) ** .25
  function cubic(axis: 'x' | 'y' | 'z') {
    const start = p[axis], end = q[axis], delta = (end - start) / dt
    const m = ((start - a[axis]) / before - (end - a[axis]) / (before + dt) + delta) * dt
    const k = (delta - (b[axis] - start) / (dt + after) + (b[axis] - end) / after) * dt
    return [start, m, -3 * start + 3 * end - 2 * m - k, 2 * start - 2 * end + m + k]
  }
  return { x: cubic('x'), y: cubic('y'), z: cubic('z') }
})

// Start at the arc sample just before each whole unit of distance.
// Interpolate within the original arc table, including across the seam.
const arcs = route.getLengths()
const firstArc = new Uint16Array(Math.ceil(length))
for (let s = 0, i = 0; s < firstArc.length; s++) {
  while (arcs[i + 1] <= s) i++
  firstArc[s] = i
}
export function at(s: number) {
  const distance = (wrap(s) / length) * length
  if (distance === length) return route.points[0].clone()
  let i = firstArc[Math.floor(distance)]
  while (arcs[i + 1] <= distance) i++
  const f = (distance - arcs[i]) / (arcs[i + 1] - arcs[i])
  const p = spans.length * ((i + f) / (arcs.length - 1))
  const j = Math.floor(p)
  const span = spans[j % spans.length]
  const t = p - j, t2 = t * t, t3 = t2 * t
  const value = (c: number[]) => c[0] + c[1] * t + c[2] * t2 + c[3] * t3
  return new Vector3(value(span.x), value(span.y), value(span.z))
}
export function frame(s: number) {
  const p = at(s),
    dir = at(s + 0.5)
      .sub(at(s - 0.5))
      .normalize()
  const right = new Vector3(-dir.z, 0, dir.x).normalize()
  return { p, dir, right, offset: (d: number) => p.clone().addScaledVector(right, d) }
}

// Index short road segments once for terrain grading, planting and picking.
const cell = 48
const cells = new Map<number, number[]>()
const count = Math.ceil(length / 4)
const samples = route.getSpacedPoints(count)
const key = (i: number, j: number) => i + j * 1024
for (let n = 0; n < count; n++) {
  const p = samples[n],
    i = Math.floor(p.x / cell),
    j = Math.floor(p.z / cell)
  for (let u = i - 1; u <= i + 1; u++)
    for (let v = j - 1; v <= j + 1; v++) {
      const k = key(u, v)
      if (!cells.has(k)) cells.set(k, [])
      cells.get(k)!.push(n)
    }
}
// Narrow the original 48-unit bins. Distance to a segment changes by at
// most the displacement of the query, so a lead of one tile diagonal at
// its centre cannot be overturned anywhere inside. Preserve ties in order.
const tile = cell / 8
const segments = samples.slice(0, count).map((a, n) => {
  const b = samples[n + 1], dx = b.x - a.x, dz = b.z - a.z
  return { a, b, dx, dz, square: dx * dx + dz * dz, n }
})
const candidates = new Map<number, typeof segments>()
for (const [id, indices] of cells) {
  const z = Math.round(id / 1024), x = id - 1024 * z
  const group = indices.map(n => segments[n])
  for (let j = z * 8; j < z * 8 + 8; j++)
    for (let i = x * 8; i < x * 8 + 8; i++) {
      const px = (i + .5) * tile, pz = (j + .5) * tile
      const distances = group.map(({ a, dx, dz, square }) => {
        const t = clamp(((px - a.x) * dx + (pz - a.z) * dz) / square, 0, 1)
        return Math.hypot(a.x + t * dx - px, a.z + t * dz - pz)
      })
      const limit = Math.min(...distances) + Math.SQRT2 * tile + 1e-8
      candidates.set(key(i, j), group.filter((_, n) => distances[n] <= limit))
    }
}
cells.clear()
export function nearby(x: number, z: number) {
  let best = Infinity,
    s = 0,
    y = 0
  const group = candidates.get(key(Math.floor(x / tile), Math.floor(z / tile)))
  if (group)
    for (const { a, b, dx, dz, square, n } of group) {
      const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / square, 0, 1)
      const d = (a.x + t * dx - x) ** 2 + (a.z + t * dz - z) ** 2
      if (d < best) {
        best = d
        s = ((n + t) * length) / count
        y = lerp(a.y, b.y, t)
      }
    }
  return { d: Math.sqrt(best), s, y }
}
// Shared by the inside edge of each curb and the car contact model.
export const bridgeClearance = 5.85
export const bridges = [
  { s: nearby(673, 214).s, half: 42 },
  { s: nearby(646, 776).s, half: 50 }
]
export const pavementEnd = 230 / meters,
  pavementStart = nearby(722, 783).s
export function surface(s: number) {
  s = wrap(s)
  if (Math.abs(s - bridges[0].s) < bridges[0].half) return 'Concrete'
  return s < pavementEnd || s > pavementStart ? 'Asphalt' : 'Gravel'
}

// Moisture left in the wheel tracks after rain. More water remains in
// shaded cuts than on the exposed slopes above the lake.
export function moisture(x: number, z: number) {
  const shade = (1 - smooth(x, 362, 488)) * smooth(z, 139, 253) * (1 - smooth(z, 452, 585))
  const stream = 1 - smooth(Math.abs(x - river(z)) - width(z), 25, 115)
  const north = (1 - millRoad(x, z)) * (1 - smooth(z, 170, 265)) * smooth(x, 475, 585) * (1 - smooth(Math.abs(x - 865), 238, 317))
  const cherry = 1 - smooth(Math.hypot((x - 857) * 0.6, z - 766), 26, 79)
  const seep = Math.sin(0.042 * x + 0.083 * z) * Math.cos(0.065 * x - 0.021 * z)
  return clamp(
    0.13 + Math.max(0.69 * shade, 0.65 * stream, 0.27 * north, 0.19 * cherry) + (0.085 + 0.21 * shade) * seep,
    0.04,
    1
  )
}

// The route is the survey grade. Cut a shallow bed into the gravel and
// feather it into the verge at -0.16, without a ridge at the road edge.
export function gravelFade(s: number) {
  const bridge = Math.abs(s - bridges[0].s) - bridges[0].half
  return smooth(Math.min(s - pavementEnd, pavementStart - s, bridge), 0, 12)
}

// Bridge decks end flush with the rail posts. Elsewhere carry the gravel
// margin past the pavement so the outer tires can roll onto the grass.
export function vergeFade(s: number) {
  const [upper, lower] = bridges
  return smooth(Math.min(Math.abs(s - upper.s) - upper.half, Math.abs(s - lower.s) - lower.half), 0, 5)
}

export function roadProfile(s: number, x: number) {
  const d = Math.abs(x)
  const verge = vergeFade(s)
  if (!verge) return 0
  const dirt = gravelFade(s)
  const bed = dirt * lerp(-0.25, -0.12, smooth(d, 1.65, 5.85))
  return lerp(bed, -0.16, smooth(d, 4.95 + 0.9 * dirt, 7) * verge)
}

function profile(points: Point[]) {
  return (x: number) => {
    let i = 0
    while (i < points.length - 2 && points[i + 1][0] < x) i++
    const a = points[Math.max(0, i - 1)],
      b = points[i],
      c = points[i + 1],
      d = points[Math.min(points.length - 1, i + 2)]
    const w = c[0] - b[0],
      t = clamp((x - b[0]) / w, 0, 1)
    return (
      lerp(b[1], c[1], t * t * (3 - 2 * t)) +
      w * t * (1 - t) * (((1 - t) * (c[1] - a[1])) / (c[0] - a[0]) - (t * (d[1] - b[1])) / (d[0] - b[0]))
    )
  }
}
export const shore = profile([
  [-600, 830],
  [0, 776],
  [83, 794],
  [171, 863],
  [279, 878],
  [410, 912],
  [550, 916],
  [646, 945],
  [794, 907],
  [977, 825],
  [1130, 838],
  [1233, 788],
  [1448, 804],
  [2350, 800]
])
export const river = profile([
  [-600, 718],
  [-100, 815],
  [0, 790],
  [108, 678],
  [160, 693],
  [213, 673],
  [327, 714],
  [441, 600],
  [534, 702],
  [593, 667],
  [660, 569],
  [712, 593],
  [776, 646],
  [838, 637],
  [960, 674]
])
export const water = profile([
  [-600, 202],
  [-70, 148],
  [120, 109],
  [215, 87],
  [360, 62],
  [540, 28],
  [680, 9],
  [780, 1.3],
  [916, 0],
  [960, 0]
])
export const width = (z: number) => 14 + 3 * Math.sin(z * 0.054) + 5 * smooth(z, 540, 770)
const west = profile([
  [-600, 245],
  [0, 161],
  [142, 126],
  [235, 97],
  [350, 68],
  [450, 41],
  [530, 25],
  [641, 14],
  [754, 6],
  [920, 0]
])
const east = profile([
  [-600, 209],
  [0, 151],
  [150, 115],
  [284, 88],
  [429, 61],
  [545, 39],
  [643, 24],
  [732, 13],
  [896, 0]
])
export function ground(x: number, z: number, road = nearby(x, z)) {
  const bank = Math.abs(x - river(z)) - width(z),
    coast = shore(x) - z
  const hill = smooth(coast, 80, 335)
  const rough = Math.sin(x * 0.042 + z * 0.019) * Math.cos(z * 0.047) + 0.4 * Math.cos(x * 0.083 - z * 0.06)
  let h = lerp(west(z), east(z), smooth(x, 510, 820))
  h += hill * (Math.cos(x * 0.024 - z * 0.012) * 6 + rough * 3.2 + Math.sin(z * 0.011 + x * 0.028) * 4)
  h += smooth(-x, -115, 400) * hill * 95 + smooth(x, 1320, 1830) * hill * 83
  h = lerp(0.047 * coast, h, smooth(coast, 25, 132))
  // Leave clearance under the worn middle even on the coarser terrain grid.
  const bed = 0.29 * gravelFade(road.s) * (1 - smooth(road.d, 3.8, 6.7))
  h = lerp(h, road.y - 0.16 - bed, 1 - smooth(road.d, 8, Math.min(31, 21 + z * 0.013)))
  const canyon = 1 - smooth(z, 500, 745)
  const cut = water(z) + Math.min(0.5, bank * 0.52)
  return lerp(cut, h, Math.max(smooth(bank, -1, 16 + canyon * 13), smooth(z, 946, 968)))
}

// The stone faces follow the old 8-unit boundary along the uphill cuts.
export const retainingWalls = [
  [1317, 421, 1, 93, 4.7],
  [316, 342, -1, 142, 5.3],
  [136, 442, 1, 96, 3.8],
  [206, 267, 1, 75, 3.2],
  [740, 212, -1, 46, 3],
  [966, 228, -1, 68, 2.7]
].map(([x, z, side, run, height]) => ({ x, start: nearby(x, z).s, side, run, height }))

// Outer rails on the hillside drop-offs, with a break for the lookout.
export const rails = [
  [114, 430, 119, -1],
  [273, 347, 171, 1],
  [224, 273, 80, -1], // Last post before the shrine footpath.
  [204, 198, 180, 1],
  [514, 144, 82, 1],
  [912, 174, 45, -1],
  [935, 208, 76, 1],
  [1050, 202, 99, 1],
  [1148, 296, 96, 1],
  [1316, 422, 95, -1, 8.2]
].map(([x, z, run, side, offset = 7]) => ({ start: nearby(x, z).s, run, side, offset }))
