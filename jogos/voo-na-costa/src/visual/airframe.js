import * as T from 'three'
import { common } from './atmosphere.js'
import { clamp, damp, wrap } from '../motor/flight.js'
import { onIsland, gearDown } from '../motor/airfield.js'
import { jetExhaust } from './exhaust.js'
import { skin, displayMetal } from './skin.js'
import { packSkins } from './coatings.js'

const up = new T.Vector3(0, 1, 0)
const offset = new T.Vector3()
const propBlur = new T.ShaderMaterial({
  uniforms: { uFade: { value: 1 } },
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  vertexShader: `
    varying vec2 vUV;
    void main(){vUV=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader: `
    uniform float uFade;
    varying vec2 vUV;
    void main(){
      float r=length(vUV);
      float tip=smoothstep(.91,.926,r)-smoothstep(.962,.984,r);
      gl_FragColor=vec4(mix(vec3(.085,.124,.152),vec3(.984,.779,.338),tip),
                       uFade*(.076+.18*tip+.24*(1.-smoothstep(.08,.57,r))));
    }
  `,
})

function glass(u) {
  return new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `
      varying vec3 vNormal,world;
      void main(){
        vNormal=mat3(modelMatrix)*normal;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:
      common +
      `
      varying vec3 vNormal,world;
      void main(){
        vec3 n=normalize(vNormal),dir=normalize(world-cameraPosition);
        vec3 d=reflect(dir,n);
        float f=pow(1.-clamp(dot(n,-dir),0.,1.),2.);
        vec3 sky=skyLight(d);
        vec2 uv=vec2(atan(d.x,-d.z)*.15915494+.5+uClock*.00032,asin(max(.0,d.y))*.63661977);
        vec3 cloud=texture2D(uCloud,uv).rgb;
        sky=mix(sky,cloud.g*uWarm+uShade*.55,cloud.r);
        vec3 color=mix(vec3(.074,.141,.196),sky*vec3(.55,.764,.914),.221+f*.776);
        color*=.44+.56*smoothstep(-.1,.19,d.y);
        color+=uWarm*pow(max(dot(uSun,d),0.),150.)*.94;
        gl_FragColor=vec4(color,.535+f*.46);
      }
    `,
    transparent: true,
    depthWrite: false,
  })
}

export function airframe(u) {
  const scene = new T.Scene()
  const light = new T.DirectionalLight(0xfff0d7, 2.4)
  const hemisphere = new T.HemisphereLight(0xe4f6ff, 0xa9d2dc, 1.86)
  const rim = new T.DirectionalLight(0xfff5ec, 1.1)
  const plane = new T.Group()
  scene.add(plane, light, light.target, hemisphere, rim, rim.target)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  Object.assign(light.shadow.camera, { left: -10, right: 10, bottom: -10, top: 10, near: 1, far: 60 })
  light.shadow.bias = -0.00033
  light.shadow.normalBias = 0.018
  light.shadow.radius = 1.5
  const frames = {}
  const jets = jetExhaust(scene)
  const canopy = glass(u)
  /** Prepara um aviao que acabou de chegar. Cada um so e baixado quando alguem escolhe. */
  function add(type, body) {
    // The exported airframe owns its moving assemblies. GLTFLoader can
    // split a single assembly into children with the same name suffix.
    const root = body.children[0]
    packSkins(root)
    const finish = skin()
    const paint = new Set(),
      props = [],
      burners = [],
      markers = [],
      surfaces = [],
      gear = []
    body.traverse((child) => {
      const assembly = child.parent === root
      if (assembly && child.name.endsWith('_Undercarriage')) gear.push(child)
      if (child.userData.control) {
        const { axis, control, side } = child.userData
        surfaces.push({ node: child, axis: new T.Vector3(...axis).normalize(), control, side })
      }
      if (assembly && /_Prop[LR]?$/.test(child.name)) props.push({ node: child })
      if (!child.isMesh) return
      finish.apply(child)
      const mat = child.material
      if (['Paint', 'Shade', 'Tint'].includes(mat.name)) paint.add(mat)
      if (mat.name === 'Canopy') child.material = canopy
      if (['Port', 'Starboard', 'Beacon', 'Burner'].includes(mat.name)) {
        mat.emissive.copy(mat.color)
        mat.emissiveIntensity = 1.45
        if (mat.name === 'Burner') burners.push(mat)
        else
          markers.push({ mat, side: mat.name === 'Port' ? 'left' : mat.name === 'Starboard' ? 'right' : '' })
      }
      child.castShadow = !child.name.includes('_Prop')
      child.receiveShadow = true
      if (mat.name === 'Aluminium') mat.metalness = 0.46
      if (mat.name === 'Ink') mat.color.set('#1a2a3e')
      if (mat.name === 'Paint') mat.metalness = 0.18
    })
    for (const prop of props) {
      let radius = 0
      const mats = new Map()
      prop.node.traverse((obj) => {
        if (!obj.isMesh) return
        const xyz = obj.geometry.attributes.position
        for (let i = 0; i < xyz.count; i++) radius = Math.max(radius, Math.hypot(xyz.getX(i), xyz.getY(i)))
        obj.castShadow = false
        if (!mats.has(obj.material)) {
          const blade = obj.material.clone()
          blade.onBeforeCompile = displayMetal
          blade.transparent = true
          blade.depthWrite = false
          blade.opacity = 0.146
          mats.set(obj.material, blade)
        }
        obj.material = mats.get(obj.material)
      })
      const disk = new T.Mesh(new T.CircleGeometry(radius, 54), propBlur)
      disk.position.copy(prop.node.position)
      root.add(disk)
    }
    frames[type.id] = {
      body,
      paint,
      props,
      burners,
      markers,
      surfaces,
      gear,
    }
    body.visible = false
    plane.add(body)
  }
  let current,
    time = 0
  function select(type, color) {
    if (current) current.body.visible = false
    current = frames[type.id]
    current.body.visible = true
    for (const mat of current.paint) {
      mat.color.set(color)
      if (mat.name === 'Shade') mat.color.multiplyScalar(0.551)
      if (mat.name === 'Tint') mat.color.lerp(new T.Color(0xe4f0ff), 0.215)
    }
  }
  function update(sim, angles, dt, shadows) {
    time += dt
    plane.position.set(sim.x, sim.y, sim.z)
    plane.rotation.set(angles.pitch + 0.021, -angles.yaw - sim.slip * 0.069, -angles.bank, 'YXZ')
    for (const { node, axis, control, side } of current.surfaces) {
      const angle =
        control === 'aileron'
          ? -0.122 * sim.rollRate - 0.041 * sim.bank
          : control === 'elevator'
            ? -side * (0.291 * sim.pitchRate + 0.18 * sim.pitch)
            : 0.39 * sim.slip
      node.quaternion.setFromAxisAngle(axis, clamp(angle, -0.38, 0.38))
    }
    for (const { node } of current.props) {
      node.rotation.z += dt * (64 + 81 * sim.throttle)
    }
    for (const node of current.gear) node.visible = gearDown(sim)
    for (const mat of current.burners)
      mat.emissiveIntensity = 0.79 + sim.throttle * 4.7 + Math.sin(time * 28) * 0.16
    for (const { mat, side } of current.markers) {
      mat.emissiveIntensity =
        side ? 1.45 : 0.354 + 2.55 * Math.max(0, 1 - (time % 1.38) * 8)
    }
    jets(plane, sim, time, sim.plane.id === 'vector')
    light.position.copy(u.uSun.value).multiplyScalar(23).add(plane.position)
    light.target.position.copy(plane.position)
    light.castShadow = shadows
    light.color.setRGB(...u.uWarm.value.toArray())
    const dusk = u.uTwilight.value
    light.intensity = 2.61 - dusk * 1.04
    hemisphere.intensity = 1.97 - dusk * 0.89
    rim.intensity = 0.93 - dusk * 0.51
    rim.position.copy(plane.position).add(offset.set(9, 7, 5))
    rim.target.position.copy(plane.position)
  }
  return { scene, update, select, add, has: (id) => !!frames[id], plane }
}

export class FlightCamera {
  constructor() {
    this.view = new T.PerspectiveCamera(54, 1, 0.63, 15000)
    this.yaw = this.pitch = this.roll = this.lookX = this.lookY = this.breeze = 0
    this.intro = 1
    this.smooth = false
  }
  reset() {
    this.lookX = this.lookY = 0
    this.smooth = false
  }
  /** settings.longe: camera mais afastada. settings.firme: a camera nao inclina nem balanca. */
  update(sim, dt, state, settings, ground) {
    const camera = this.view
    const aspect = camera.aspect
    if (state !== 'paused' && !settings.firme) this.breeze += dt
    const smooth = this.smooth
    const ease = (a, b, hz) => (smooth ? damp(a, b, hz, dt) : b)
    this.intro = ease(this.intro, state === 'ready' ? 1 : 0, 3.8)
    this.yaw = sim.yaw + ease(wrap(this.yaw - sim.yaw), 0, 11)
    this.pitch = ease(this.pitch, sim.pitch, 8.5)
    this.roll = ease(this.roll, sim.bank, 6)
    this.smooth = true
    const fov = (settings.longe ? 65 : 54) + Math.max(0, 1.27 - aspect) * 9 + clamp((sim.speed - sim.plane.cruise) * 0.134, -2, 7)
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    const half = Math.tan((fov * Math.PI) / 360)
    const span = sim.plane.span
    const t = this.breeze
    const wind = settings.firme ? 0 : clamp(sim.clearance / 16, 0, 1)
    const subject = {
      yaw: sim.yaw + this.intro * 0.232,
      pitch: sim.pitch + this.intro * 0.058 + wind * 0.0035 * Math.sin(1.82 * t),
      bank: sim.bank + this.intro * 0.161 + wind * (0.009 * Math.sin(1.31 * t) + 0.004 * Math.sin(3.21 * t)),
    }
    camera.position.set(sim.x, sim.y, sim.z)
    const bank = settings.firme ? 0 : clamp(this.roll * 0.29, -0.39, 0.39)
    const chase = settings.longe ? 0.29 : 0.394
    const shortDisplay = clamp((innerHeight - 335) / 335, 0, 1)
    const width = Math.min(chase * Math.max(1.57, aspect), 0.824 * aspect, 0.806) * (0.765 + 0.235 * shortDisplay)
    const radius = (span * (sim.plane.id === 'vector' ? 1.23 : 1)) / (width * 2 * half)
    const follow = this.pitch
    const upAngle = -follow + 0.27 + this.intro * (0.049 * shortDisplay - 0.041) + this.lookY
    offset.set(0, Math.sin(upAngle) * radius, Math.cos(upAngle) * radius)
    offset.y += 0.028 * wind * Math.sin(t * 1.49)
    offset.applyAxisAngle(up, -this.yaw - this.lookX)
    camera.position.add(offset)
    const { x, z } = camera.position
    camera.position.y = Math.max(camera.position.y, (onIsland(x, z) ? 4.2 : ground(x, z)) + 1.4)
    camera.rotation.set(follow - 0.121 - this.lookY, -this.yaw - this.lookX, -bank, 'YXZ')
    if (this.intro > 0.0001) {
      camera.rotateY(this.intro * 0.08 * clamp((aspect - 1.09) * 3, 0, 1))
      camera.rotateX(-this.intro * (aspect < 1 ? 0.054 : 0.024))
    }
    camera.updateMatrixWorld()
    return subject
  }
}
