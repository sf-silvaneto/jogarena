// O replay da propria volta. A tecnica e a do Fuji Drift: guarda os comandos e, a cada oito passos, o carro inteiro;
// entre um e outro, refaz a fisica, que da sempre o mesmo resultado. Assim uma volta cabe em pouca memoria.
import * as T from 'three'
import { renderCar } from './chase.ts'
import { type Car, type Input, drive, step } from './driving.ts'
import { clamp, frame, length, meters, roadProfile, wrap } from './map.ts'

export type Placar = { pontos: number, combo: number, metros: number, andou: number, ms: number }
const intervalo = 8

export class Gravacao {
  private comandos: Input[] = []
  private marcas: Car[] = []
  private placares: Placar[] = []
  /** Onde a pessoa apertou "voltar para a pista": a fisica nao explica esse pulo. */
  private saltos = new Map<number, Car>()
  private estados: Car[] = []
  private primeiro = -1

  /** Um passo da corrida: o carro antes dele, o comando e o placar depois. */
  gravar(antes: Car, comando: Input, placar: () => Placar) {
    if (this.comandos.length % intervalo === 0) { this.marcas.push({ ...antes }); this.placares.push(placar()) }
    this.comandos.push({ ...comando })
  }
  saltar(carro: Car) { this.saltos.set(this.comandos.length, { ...carro }) }
  get segundos() { return this.comandos.length * step }

  /** O carro antes do comando n; no ultimo, como ele parou. */
  estado(n: number): Car {
    let primeiro = n - n % intervalo
    if (!this.marcas[primeiro / intervalo]) primeiro -= intervalo
    if (primeiro !== this.primeiro) { this.primeiro = primeiro; this.estados = [this.marcas[primeiro / intervalo]] }
    for (let i = this.estados.length; i <= n - primeiro; i++) {
      const carro = { ...this.estados[i - 1] }
      drive(carro, this.comandos[primeiro + i - 1])
      this.estados.push(this.saltos.get(primeiro + i) ?? carro)
    }
    return this.estados[n - primeiro]
  }
  /** O carro, o comando e o placar em um instante qualquer. */
  em(segundos: number) {
    const total = this.comandos.length, t = clamp(segundos / step, 0, total), a = Math.floor(t), b = Math.min(total, a + 1)
    const antes = this.estado(a), depois = this.estado(b)
    // Quem voltou para a pista nao desliza ate la: aparece.
    const pulou = depois.recovered || this.saltos.has(b)
    return { carro: a === b || pulou ? (pulou && t > a ? depois : antes) : renderCar(antes, depois, t - a), comando: this.comandos[Math.min(a, total - 1)], placar: this.placares[Math.min(Math.floor(a / intervalo), this.placares.length - 1)] }
  }
}

// --- camera da pista: fica parada na beira da estrada e acompanha o carro, como na televisao
const trecho = 62 / meters, postos = Math.floor(length / trecho), olhar = new T.Vector3()
export function cameraDaPista(camera: T.PerspectiveCamera, carro: Car, centro: T.Vector3) {
  const posto = Math.min(postos - 1, Math.floor(wrap(carro.s) / (length / postos))), s = (posto + .5) * length / postos
  // Por dentro da curva, para o carro derrapar para longe da camera.
  const antes = frame(s - 18 / meters).dir, depois = frame(s + 18 / meters).dir, vira = antes.x * depois.z - antes.z * depois.x
  const lado = (Math.abs(vira) > .06 ? Math.sign(vira) : posto % 2 ? 1 : -1) * 5.6
  const { offset } = frame(s)
  camera.position.copy(offset(lado))
  camera.position.y += roadProfile(s, lado) + 1.35 / meters
  olhar.copy(centro).y += .55 / meters
  const longe = camera.position.distanceTo(olhar) * meters
  camera.fov = clamp(T.MathUtils.radToDeg(2 * Math.atan(4.4 / longe)), 15, 80)
  camera.updateProjectionMatrix()
  camera.lookAt(olhar)
  camera.rotateX(-T.MathUtils.degToRad(camera.fov) * .09) // o carro acima da barra do replay
}
