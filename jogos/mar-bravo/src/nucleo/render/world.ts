import {
  BufferGeometry,
  Camera,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
  type Texture,
  Vector2,
  Vector3,
  Vector4,
} from 'three'
import type { Vessel } from '../simulation/vessel.ts'

export function worldUniforms(maps: Record<'sky' | 'spray' | 'foam' | 'steel', Texture>) {
  return {
    uTime: { value: 0 },
    uFlash: { value: 0 },
    uStorm: { value: 0 },
    uLight: { value: new Vector3(-0.18, 0.21, -1).normalize() },
    uBolt: { value: new Vector3() },
    uHull: { value: new Vector3() },
    uStern: { value: new Vector3() },
    uAxis: { value: new Vector4() },
    uDeckL: { value: new Vector3() },
    uDeckR: { value: new Vector3() },
    uCabin: { value: new Vector3() },
    uSearch: { value: new Vector3() },
    uForward: { value: new Vector3() },
    uSky: { value: maps.sky },
    uSpray: { value: maps.spray },
    uFoam: { value: maps.foam },
    uSteel: { value: maps.steel },
    uSize: { value: new Vector2() },
  }
}
export type World = ReturnType<typeof worldUniforms>

export function placeLights(w: World, boat: Vessel) {
  w.uHull.value.copy(boat.position)
  w.uAxis.value.set(Math.cos(boat.heading), Math.sin(boat.heading), boat.speed, boat.impact)
  boat.local(w.uStern.value, 0, 0.93, 6.34)
  boat.local(w.uDeckL.value, -1.36, 2.62, 4.54)
  boat.local(w.uDeckR.value, 1.36, 2.62, 4.54)
  boat.local(w.uCabin.value, 0, 3.04, -0.71)
  boat.local(w.uSearch.value, 0, 4.501, -2.405)
  w.uForward.value.set(0, -0.227, -1).normalize().applyQuaternion(boat.attitude)
}

export const clipCamera = new Camera()
const screen = new BufferGeometry()
screen.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
export function fullScreen(fragment: string, uniforms: ShaderMaterial['uniforms']) {
  const mesh = new Mesh(
    screen,
    new ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = position.xy * .5 + .5;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
      fragmentShader: 'varying vec2 vUv;\n' + fragment,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}
