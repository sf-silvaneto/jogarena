import * as T from 'three'
import { initSky } from './atmosphere.js'
import { landscape } from './terrain.js'
import { sea } from './water.js'
import { FlightCamera, airframe } from './airframe.js'
import { rings } from './rings.js'
import { forest } from './forest.js'
import { meadow } from './meadow.js'
import { scenery } from './scenery.js'
import { runway } from './runway.js'
import { flock } from './wildlife.js'
import { localShadows, flightShadow } from './shadows.js'
import { wake } from './wake.js'
import { Fidelity } from './fidelity.js'
export class Renderer {
  constructor(canvas, assets, settings, medidas) {
    this.medidas = medidas
    this.settings = settings
    const engine = (this.engine = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    }))
    engine.shadowMap.enabled = true
    engine.shadowMap.type = T.PCFSoftShadowMap
    engine.info.autoReset = false
    const world = (this.world = new T.Scene())
    this.sky = initSky(world, assets.textures)
    const { u } = this.sky
    this.ground = assets.map.ground
    this.shadows = localShadows(world, u)
    this.air = airframe(u)
    this.flightShadow = flightShadow(this.air, u)
    this.landscape = landscape(world, u, assets.map)
    this.sea = sea(world, u)
    this.wake = wake(world)
    this.rings = rings(world, u)
    this.scenery = scenery(world, u, assets.map, assets.coast)
    this.runway = runway(world, u)
    flock(world, u)
    this.forest = forest(world, u, assets.map, assets.textures.woodland, this.scenery.collision, assets.coast)
    this.meadow = meadow(world, u, assets.map, this.scenery.collision)
    this.rig = new FlightCamera()
    this.camera = this.rig.view
    this.camera.layers.enable(1)
    this.camera.layers.enable(3)
    this.fidelity = new Fidelity()
    this.resize()
  }
  get quality() {
    return this.fidelity.profile(this.settings, innerWidth)
  }
  resize() {
    const { camera, engine, quality } = this
    const scale = Math.min(
      window.devicePixelRatio || 1,
      Math.sqrt(quality.pixels / (this.medidas().w * this.medidas().h)),
    )
    const w = Math.round(scale * this.fidelity.scale * this.medidas().w)
    const h = Math.round(scale * this.fidelity.scale * this.medidas().h)
    if (engine.domElement.width !== w || engine.domElement.height !== h) engine.setSize(w, h, false)
    camera.aspect = this.medidas().w / this.medidas().h
    camera.updateProjectionMatrix()
    this.refresh = true
  }
  adapt(fps, target) {
    if (this.fidelity.tune(fps, target, this.settings, innerWidth)) this.resize()
  }
  /** Poe um aviao em cena. O corpo so vem na primeira vez. */
  async plane(type, body) {
    if (body) this.air.add(type, body)
    this.air.select(type, type.color)
    this.rig.reset()
    if (body) await this.engine.compileAsync(this.air.scene, this.camera)
  }
  async prepare(sim) {
    // O aeroporto e as luzes ficam escondidos ate o fim do percurso: prepara agora, para nada travar no meio do voo.
    const { engine, air, quality, camera } = this
    air.update(sim, sim, 0, quality.shadow)
    const shaders = Promise.all([engine.compileAsync(this.world, camera), engine.compileAsync(air.scene, camera)])
    this.runway.prepare(engine, innerWidth < 740 || engine.capabilities.maxTextureSize < 4096)
    this.flightShadow(engine, 0, quality, true)
    await shaders
  }
  /** Na abertura o menu cobre um lado da tela: empurra a cena para o outro, e volta aos poucos quando o voo comeca. */
  enquadrar(quanto) {
    const { w, h } = this.medidas(), { camera } = this, emPe = h > w && w <= 700 // o mesmo corte das telas, em comum/telas.css
    if (quanto > 0.004) camera.setViewOffset(w, h, emPe ? 0 : -w * (w < h ? 0.3 : 0.17) * quanto, emPe ? h * 0.25 * quanto : 0, w, h)
    else if (camera.view?.enabled) camera.clearViewOffset()
  }
  /** `state`: 'ready' na abertura, 'flying' na partida, 'paused' parado. */
  draw(sim, dt, state) {
    const { engine, sky, camera, settings, quality } = this
    engine.info.reset()
    const parado = state === 'paused', passo = parado ? 0 : dt
    const angles = this.rig.update(sim, dt, state, settings, this.ground)
    sky.u.uClock.value += passo
    this.enquadrar(this.rig.intro)
    this.landscape.update(camera, quality.detail)
    this.forest(camera, quality)
    this.meadow(camera, quality.detail)
    this.scenery.update(camera, passo, quality)
    this.runway.update(camera, sim)
    this.rings(sim, dt, state !== 'ready' || settings.aros)
    this.air.plane.visible = !(sim.recovery > 0)
    this.air.update(sim, angles, passo, quality.shadow)
    this.wake(sim, passo, camera, this.air.plane, state !== 'ready' && !sim.recovery)
    this.flightShadow(engine, sim.clearance, quality, !sim.recovery)
    this.shadows(engine, camera, quality, this.refresh)
    this.sea.update(engine, camera, quality, this.refresh || parado)
    this.refresh = false
    engine.render(this.world, camera)
    engine.autoClear = false
    engine.clearDepth()
    engine.render(this.air.scene, camera)
    engine.autoClear = true
  }
}
