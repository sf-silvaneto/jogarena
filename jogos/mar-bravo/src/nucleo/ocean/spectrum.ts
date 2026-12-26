// Three non-commensurate, directional, deep water wave bands. The CPU and renderer
// share the same Lagrangian displacement grids, including horizontal chop.
import { randomStream, smooth, TAU } from '../simulation/math.ts'

export const N = 128
const MASK = N - 1
const CELLS = N * N
const rev = new Int32Array(N)
const twiddle = new Float32Array(N * 2)
for (let i = 0; i < N; i++) {
  for (let k = 1; k < N; k <<= 1) rev[i] = rev[i] * 2 + Number(Boolean(i & k))
  twiddle[i * 2] = Math.cos((TAU * i) / N)
  twiddle[i * 2 + 1] = Math.sin((TAU * i) / N)
}

// Two complex transforms in parallel. The input is already bit reversed on
// both axes. Omit inverse normalization because the spectrum is in metres.
// Radix 4: junta duas etapas em uma e passa metade das vezes pela memoria, que e o que pesa no celular.
// step separa os vizinhos da transformada; de start a end, de 4 em 4, ficam as linhas feitas juntas.
function inverseFFT(a: Float32Array, step: number, start: number, end: number) {
  let half = 1
  for (; half * 4 <= N; half *= 4) {
    const width = half * step
    for (let j = 0; j < half; j++) {
      const t = (j * N) / (half * 2)
      const c1 = twiddle[t * 2], s1 = twiddle[t * 2 + 1]
      const c2 = twiddle[t], s2 = twiddle[t + 1]
      const c3 = c1 * c2 - s1 * s2, s3 = c1 * s2 + s1 * c2
      for (let block = j * step; block < N * step; block += width * 4) {
        for (let i = block + start, last = block + end; i < last; i += 2) {
          const p = i + width, q = p + width, r = q + width
          const ar = a[i], ai = a[i + 1]
          const br = a[p] * c1 - a[p + 1] * s1, bi = a[p] * s1 + a[p + 1] * c1
          const cr = a[q] * c2 - a[q + 1] * s2, ci = a[q] * s2 + a[q + 1] * c2
          const dr = a[r] * c3 - a[r + 1] * s3, di = a[r] * s3 + a[r + 1] * c3
          const er = ar + br, ei = ai + bi, fr = ar - br, fi = ai - bi
          const gr = cr + dr, gi = ci + di, hr = cr - dr, hi = ci - di
          a[i] = er + gr
          a[i + 1] = ei + gi
          a[p] = fr - hi
          a[p + 1] = fi + hr
          a[q] = er - gr
          a[q + 1] = ei - gi
          a[r] = fr + hi
          a[r + 1] = fi - hr
        }
      }
    }
  }
  // N = 128 e impar em potencias de 2: sobra uma etapa simples.
  const width = half * step
  for (let j = 0; j < half; j++) {
    const cos = twiddle[(j * N) / half], sin = twiddle[(j * N) / half + 1]
    for (let i = j * step + start, last = j * step + end; i < last; i += 2) {
      const k = i + width
      const r = a[k] * cos - a[k + 1] * sin, q = a[k] * sin + a[k + 1] * cos
      a[k] = a[i] - r
      a[k + 1] = a[i + 1] - q
      a[i] += r
      a[i + 1] += q
    }
  }
}

type Band = {
  span: number
  minLength: number
  maxLength: number
  rms: number
  chop: number
  breaking: number
  life: number
  peak: number
  seed: number
}

// The variance is integrated explicitly, then normalized to the desired
// significant wave height. The 1/k Jacobian converts polar density to a grid.
function modesFor(band: Band) {
  const rand = randomStream(band.seed)
  const waves: number[] = []
  const { span, minLength, maxLength, rms, chop, peak } = band
  const dk = TAU / span
  const wp = Math.sqrt((9.81 * TAU) / peak)
  const directional = (x: number, z: number) => {
    const along = Math.max(0, z * 0.935 - x * 0.355)
    const cross = Math.max(0, z * 0.46 + x * 0.888)
    return along ** (span > 100 ? 6 : 3.7) + 0.23 * cross ** 5 + 0.012
  }
  let variance = 0
  for (let j = 0; j < N / 2; j++) {
    for (let i = j ? -N / 2 + 1 : 1; i < N / 2; i++) {
      const k = Math.hypot(i, j) * dk
      const wavelength = TAU / k
      if (wavelength < minLength || wavelength > maxLength) continue
      const omega = Math.sqrt(9.81 * k)
      const sigma = omega <= wp ? 0.07 : 0.09
      const r = Math.exp(-0.5 * ((omega - wp) / (sigma * wp)) ** 2)
      const spectrum = omega ** -5 * Math.exp(-1.25 * (wp / omega) ** 4) * 3.2 ** r
      const weight =
        ((spectrum * 0.5 * omega) / (k * k)) *
        smooth(minLength, minLength * 1.38, wavelength) *
        (1 - smooth(maxLength * 0.76, maxLength, wavelength))
      const x = (i * dk) / k
      const z = (j * dk) / k
      const ap = Math.sqrt(-Math.log(1 - rand()) * weight * directional(x, z))
      const an = Math.sqrt(-Math.log(1 - rand()) * weight * directional(-x, -z))
      const p = rand() * TAU
      const n = rand() * TAU
      variance += 2 * (ap * ap + an * an)
      waves.push(
        (rev[i & MASK] + rev[j] * N) * 4,
        (rev[-i & MASK] + rev[-j & MASK] * N) * 4,
        omega,
        x * chop,
        z * chop,
        k * chop,
        ap * Math.cos(p),
        ap * Math.sin(p),
        an * Math.cos(n),
        an * Math.sin(n),
      )
    }
  }
  const scale = rms / Math.sqrt(variance)
  for (let w = 0; w < waves.length; w += 10) {
    for (let c = 6; c < 10; c++) waves[w + c] *= scale
  }
  return Float32Array.from(waves)
}

export class WaveBand {
  readonly band: Band
  readonly data = new Float32Array(CELLS * 4)
  readonly white = new Float32Array(CELLS)
  /** Mudou desde o ultimo envio para a placa de video. */
  dirty = true
  private owed = 0
  private readonly modes: Float32Array
  /** Linhas do espectro que tem alguma onda. As outras sao zero e nao precisam de conta. */
  private readonly rows: number[]
  private readonly weights = new Float64Array(8)
  constructor(band: Band) {
    this.band = band
    this.modes = modesFor(band)
    const rows = new Set<number>()
    for (let q = 0; q < this.modes.length; q += 10) for (const p of [this.modes[q], this.modes[q + 1]]) rows.add(Math.floor(p / (N * 4)))
    this.rows = [...rows].sort((a, b) => a - b)
  }

  update(time: number, dt: number, scale: number) {
    dt += this.owed
    this.owed = 0
    this.dirty = true
    const m = this.modes
    const a = this.data
    a.fill(0)
    for (let q = 0; q < m.length; q += 10) {
      const p = m[q]
      const n = m[q + 1]
      const angle = time * m[q + 2]
      const c = Math.cos(angle) * scale
      const s = Math.sin(angle) * scale
      // H(k,t) = h0(k)e^-iwt + conj(h0(-k))e^iwt.
      const hr = (m[q + 6] + m[q + 8]) * c + (m[q + 7] + m[q + 9]) * s
      const hi = (m[q + 7] - m[q + 9]) * c + (m[q + 8] - m[q + 6]) * s
      const x = m[q + 3]
      const z = m[q + 4]
      const compress = m[q + 5]
      // Pack H + i Dx and Dz + i C, where C = -div(D). Each is Hermitian
      // before packing, so the four spatial fields are all real-valued.
      a[p] = hr * (1 - x)
      a[p + 1] = hi * (1 - x)
      a[n] = hr * (1 + x)
      a[n + 1] = -hi * (1 + x)
      a[p + 2] = -hi * (z + compress)
      a[p + 3] = hr * (z + compress)
      a[n + 2] = -hi * (z - compress)
      a[n + 3] = -hr * (z - compress)
    }
    // Uma linha por vez cabe na memoria rapida do aparelho.
    for (const row of this.rows) inverseFFT(a, 4, row * N * 4, row * N * 4 + 4)
    inverseFFT(a, N * 4, 0, N * 4)
    const decay = Math.exp(-dt / this.band.life)
    const threshold = this.band.breaking
    const white = this.white
    for (let i = 0, k = 3; i < CELLS; i++, k += 4) {
      const old = white[i] * decay
      const live = (a[k] - threshold) * 3.6
      a[k] = white[i] = live > old ? (live < 1 ? live : 1) : old
    }
  }

  /** Pula este quadro, mas guarda o tempo para a espuma sumir no ritmo certo. */
  skip(dt: number) {
    this.owed += dt
  }

  // Invert the horizontal displacement to sample a fixed world point, even
  // on a steep wave face. Each step re-evaluates bilinear interpolation.
  height(x: number, z: number, iterations = 2) {
    const scale = N / this.band.span
    const a = this.data
    const x0 = x * scale,
      z0 = z * scale
    let u = x0,
      v = z0
    for (let i = 0; ; i++) {
      const ix = Math.floor(u),
        iz = Math.floor(v)
      const fx = u - ix,
        fz = v - iz
      const x1 = (ix & MASK) * 4,
        x2 = ((ix + 1) & MASK) * 4
      const z1 = (iz & MASK) * N * 4,
        z2 = ((iz + 1) & MASK) * N * 4
      const p = z1 + x1,
        q = z1 + x2,
        r = z2 + x1,
        s = z2 + x2
      const w = (1 - fx) * (1 - fz),
        b = fx * (1 - fz)
      const c = (1 - fx) * fz,
        d = fx * fz
      if (i === iterations) return a[p] * w + a[q] * b + a[r] * c + a[s] * d
      u = x0 - scale * (a[p + 1] * w + a[q + 1] * b + a[r + 1] * c + a[s + 1] * d)
      v = z0 - scale * (a[p + 2] * w + a[q + 2] * b + a[r + 2] * c + a[s + 2] * d)
    }
  }

  // Same cubic basis as swell() in the surface vertex shader. Evaluate the
  // horizontal channels first to recover the point's material coordinates.
  smoothHeight(x: number, z: number, iterations = 3) {
    const scale = N / this.band.span
    const x0 = x * scale,
      z0 = z * scale
    const a = this.data,
      weights = this.weights
    let u = x0,
      v = z0
    for (let i = 0; ; i++) {
      const ix = Math.floor(u),
        iz = Math.floor(v)
      cubicBasis(u - ix, weights, 0)
      cubicBasis(v - iz, weights, 4)
      let dx = 0,
        dz = 0,
        h = 0
      for (let j = 0; j < 4; j++) {
        const row = ((iz + j - 1) & MASK) * N
        const wz = weights[4 + j]
        for (let k = 0; k < 4; k++) {
          const p = (row + ((ix + k - 1) & MASK)) * 4
          const w = wz * weights[k]
          if (i === iterations) h += w * a[p]
          else {
            dx += w * a[p + 1]
            dz += w * a[p + 2]
          }
        }
      }
      if (i === iterations) return h
      u = x0 - scale * dx
      v = z0 - scale * dz
    }
  }
}

function cubicBasis(t: number, out: Float64Array, offset: number) {
  const s = 1 - t
  out[offset] = (s * s * s) / 6
  out[offset + 1] = (4 - 6 * t * t + 3 * t * t * t) / 6
  out[offset + 2] = (4 - 6 * s * s + 3 * s * s * s) / 6
  out[offset + 3] = (t * t * t) / 6
}

export class Sea {
  /** Altura geral das ondas: menor para quem pede menos balanco. */
  force = 1
  /** Economia do processador: 0 calcula tudo, 1 alterna as ondas miudas, 2 calcula cada uma a cada quatro quadros. */
  thrift: 0 | 1 | 2 = 0
  private frame = 0
  readonly swell = new WaveBand({
    span: 318,
    minLength: 7.7,
    maxLength: 198,
    // Taller long swells need less horizontal pull per metre of height.
    // Keep the material grid invertible for both the hull and the camera.
    rms: 1.98,
    chop: 0.84,
    breaking: 0.324,
    life: 1.75,
    peak: 79,
    seed: 4185,
  })
  readonly chop = new WaveBand({
    span: 43.7,
    minLength: 1.07,
    maxLength: 10.8,
    rms: 0.132,
    chop: 1.23,
    breaking: 0.35,
    life: 0.81,
    peak: 53,
    seed: 5667,
  })
  readonly ripple = new WaveBand({
    span: 5.97,
    minLength: 0.148,
    maxLength: 1.6,
    rms: 0.015,
    chop: 1.08,
    breaking: 0.36,
    life: 0.26,
    peak: 19,
    seed: 77,
  })
  readonly bands = [this.swell, this.chop, this.ripple]
  surge = 0

  update(t: number, dt: number) {
    // Long groups interfere on a slower period than individual breakers.
    this.surge = smooth(
      -0.83,
      0.95,
      Math.cos(t * 0.177 + 0.7) * 0.84 + Math.cos(t * 0.318 - 0.24) * 0.34,
    )
    this.swell.update(t, dt, (0.68 + this.surge * 0.73) * this.force)
    // E a onda grande que mais move o barco. As miudas podem esperar a vez em aparelho simples.
    const turn = this.frame++ % [1, 2, 4][this.thrift]
    if (this.thrift === 0 || turn === 0) this.chop.update(t, dt, (0.95 + this.surge * 0.18) * (0.4 + 0.6 * this.force))
    else this.chop.skip(dt)
    if (this.thrift === 0 || turn === this.thrift) this.ripple.update(t, dt, 0.94 + this.surge * 0.12)
    else this.ripple.skip(dt)
  }

  height(x: number, z: number) {
    return this.swell.smoothHeight(x, z) + this.chop.height(x, z, 1)
  }
}
