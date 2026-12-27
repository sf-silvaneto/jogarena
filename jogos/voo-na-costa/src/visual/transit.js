import * as T from 'three'
import { random } from './forest.js'

export const roadPaints = [
  0xf7f4e4, 0x307aa4, 0xf5ebd8, 0xd6442c, 0x8c2332, 0xe39c2a, 0x2a8e8d, 0x384356, 0x1b3441, 0x7d95a2,
  0xfffcf6, 0xc0ccd0, 0x324a40, 0x2266ba, 0x92b476,
]
const types = ['Comet', 'Roamer', 'Ferry']
export function roadTraffic(length) {
  const rng = random(4981),
    cars = []
  for (const direction of [-1, 1])
    for (const lane of [0, 1]) {
      const count = lane ? 65 : 46
      let i = 0
      while (i < count) {
        const phase = (i + rng() * 0.467) / count
        const speed = (lane ? 17.2 : 25.48) + (direction === 1 ? 1.64 : 0)
        const model = lane ? (rng() < 0.34 ? 2 : rng() < 0.61 ? 1 : 0) : rng() < 0.66 ? 0 : 1
        const lateral = (lane ? 7.12 : 2.81) * direction + (rng() - 0.5) * 0.24
        const paint = roadPaints[Math.floor(rng() * roadPaints.length)]
        const row = {
          id: cars.length,
          phase,
          speed: speed * direction,
          lateral,
          model,
          paint,
          direction,
          yaw: -Math.PI * 0.5 * direction,
          half: [2.32, 2.38, 2.57][model],
          height: [1.44, 1.88, 2.44][model],
        }
        cars.push(row)
        i++
      }
    }
  return (time, fn) => {
    for (const car of cars) {
      const step = car.phase + (time * car.speed) / length
      const x = (step - Math.floor(step) - 0.5) * length
      fn(car, x)
    }
  }
}
function bridgeCars(scene, models, hit, x, n, y, length) {
  const next = roadTraffic(length)
  const grid = hit.traffic(x, n, y, length)
  const cars = []
  next(0, (car, pos) => {
    car.x = x + pos
    car.z = car.lateral - n
    car.ref = models?.add(types[car.model], car.x, -car.z, y, car.yaw, car.paint, 1, 1, 1, 102, 368, 2350)
    car.home = car.ref?.matrix.clone()
    cars.push(car)
  })
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {},
    vertexShader: `
      varying vec2 vUv;
      void main(){
       vUv=uv*2.-1.;
       gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      void main(){
        float p=length(max(abs(vUv)-vec2(.58,.42),0.));
        gl_FragColor=vec4(.023,.037,.053,.67*(1.-smoothstep(.0,.424,p)));
      }`,
  })
  const shadow = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, cars.length)
  shadow.name = 'Traffic · contact shadows'
  shadow.layers.set(1)
  shadow.frustumCulled = false
  shadow.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const matrix = new T.Matrix4()
  for (let i = 0; i < cars.length; i++)
    shadow.setMatrixAt(
      i,
      matrix.makeScale(cars[i].half * 2.74, 1, 3.54).setPosition(cars[i].x, y + 0.068, cars[i].z + 0.046),
    )
  scene.add(shadow)
  function animate(camera, time) {
    shadow.visible = Math.abs(camera.position.z + n) < 1200 && Math.abs(camera.position.x - x) < 1580
    const a = shadow.instanceMatrix.array
    let i = 0
    grid.clear()
    next(time, (car, pos) => {
      car.x = x + pos
      if (car.ref) car.ref.matrix.elements[12] = car.x
      grid.add(car)
      a[i * 16 + 12] = car.x
      a[i * 16 + 14] = car.z + 0.046
      i++
    })
    shadow.instanceMatrix.needsUpdate = true
  }
  animate({ position: new T.Vector3() }, 0)
  return animate
}

function railway(models, hit, x, n, y, length, angle, index) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const trains = []
  const timing = index * 0.21
  for (const sign of [-1, 1]) {
    const lane = sign * 3.53
    const speed = sign * (27.6 + timing * 6)
    const phase = (0.46 + timing + (sign > 0 ? 0 : 0.379)) % 1
    const cars = []
    const base = hit.train(x, n, y, length, angle, lane, speed)
    for (let i = 0; i < 7; i++) {
      const name = i === 6 ? 'Express' : i === 0 ? 'Cab' : 'Carriage'
      const turn = angle - (i === 0 ? -1 : 1) * sign * Math.PI * 0.5
      const car = models?.add(
        name,
        x,
        n,
        y,
        turn,
        [0xd13a29, 0x297ccc, 0xe89c26][index],
        1,
        1,
        1,
        149,
        561,
        2130,
      )
      if (car) cars.push({ car, offset: (i - 3) * 20.3 * sign })
    }
    trains.push((time) => {
      const travel = phase + (time * speed) / length
      base.t = (travel - Math.floor(travel) - 0.5) * length
      for (const { car, offset } of cars) {
        const t = base.t + offset
        car.matrix.setPosition(x + c * t - s * lane, y, -n - s * t - c * lane)
      }
    })
  }
  for (const go of trains) go(0)
  return (cam, time) => {
    for (const go of trains) go(time)
  }
}

export function transit(scene, models, hit) {
  const tracks = []
  return {
    road(x, n, y, length) {
      tracks.push(bridgeCars(scene, models, hit, x, n, y, length))
    },
    rail(x, n, y, length, angle, index) {
      tracks.push(railway(models, hit, x, n, y, length, angle, index))
    },
    update(camera, time) {
      for (const animate of tracks) animate(camera, time)
    },
  }
}
