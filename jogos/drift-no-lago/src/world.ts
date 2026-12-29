import * as T from 'three'
import { roadReflection, uploadArtwork } from './materials.ts'
import { Props, V, windTime } from './geometry.ts'
import { loadCar } from './chase.ts'
import { bakeAmbient } from './ambientOcclusion.ts'
import { reflections } from './reflections.ts'
import { landscape } from './land.ts'
import { horizon } from './horizon.ts'
import { mountains } from './mountains.ts'
import { roads } from './road.ts'
import { places } from './places.ts'
import { petals, plant } from './trees.ts'
import { loadBoats, moorings } from './boats.ts'
import { reflectionLayer } from './jetty.ts'
import { bakeSunlight, prepareSunlight } from './landscapeShadow.ts'

export function worldRenderer(canvas: HTMLCanvasElement, antialias = false) {
  return new T.WebGLRenderer({ canvas, antialias, powerPreference: 'high-performance' })
}

/** Deixa a tela responder entre uma parte e outra da montagem. */
async function respiro() { for (let i = 0; i < 4; i++) await new Promise<void>(ok => setTimeout(ok)) }
interface Montagem { aerial?: boolean, /** Pede os programas de imagem do que ja esta na cena. */ preparar?: (scene: T.Scene) => void }

// The game and the offline aerial photograph share placement, materials and lighting.
export async function buildWorld(renderer: T.WebGLRenderer, progress: (fraction: number) => void, { aerial = false, preparar }: Montagem = {}) {
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene()
  const sun = new T.DirectionalLight(0xffdeae, 3.55)
  sun.castShadow = true
  sun.shadow.radius = .94
  sun.shadow.bias = -0.00015
  sun.shadow.normalBias = 0.065
  const skyLight = new T.HemisphereLight(0xd0e0ff, 0xbaa794, 1.42)
  scene.add(sun, sun.target, skyLight)
  for (const light of [sun, skyLight]) light.layers.enable(reflectionLayer)
  const sky = horizon(scene)
  for (const object of [sky, sun, skyLight]) object.layers.enable(1)
  const probe = reflections(renderer, scene, sky)
  roadReflection.value = probe.texture
  // Os arquivos descem e sobem para a placa enquanto o cenario e montado. So entram na cena no fim.
  const carro = loadCar(probe.texture), barcos = loadBoats(), texturas = uploadArtwork(renderer, progress)
  for (const p of [carro, barcos, texturas]) p.catch(() => {}) // o erro aparece no await la embaixo
  const sombra = prepareSunlight(renderer)
  /** A cada parte pronta, a placa ja vai compilando os programas dela enquanto o resto e montado. */
  async function pronta() { sombra.detalhar(scene); preparar?.(scene); await respiro() }
  T.MathUtils.seededRandom(34)
  const props = new Props()
  const time = landscape(scene, props)
  await pronta()
  const roadMesh = roads(scene, props)
  await pronta()
  places(scene, props)
  await pronta()
  plant(props)
  await respiro()
  const flutter = petals(scene, roadMesh.geometry)
  const finishCrowns = props.flush(scene, aerial)
  await pronta()
  const showMeadow = props.cover.build(scene, windTime)
  // Bake the roadside transforms once. Wind, grass and falling petals are
  // animated in shaders or instance buffers, independent of world matrices.
  scene.updateMatrixWorld()
  scene.traverse(node => {
    if (node !== sun && node !== sun.target && node !== sky) node.matrixAutoUpdate = false
  })
  const [vehicle, floatBoats, reflectMountains] = await Promise.all([carro, moorings(scene, probe.texture, barcos), mountains(scene)])
  scene.add(vehicle.car)
  await pronta()
  await texturas
  floatBoats(0, new V())
  bakeSunlight(renderer, scene, sun, roadMesh.geometry, sombra)
  bakeAmbient(renderer, scene, roadMesh)
  finishCrowns?.()
  return { scene, sun, skyLight, sky, probe, props, time, roadMesh, flutter, showMeadow,
    vehicle, floatBoats, reflectMountains }
}
