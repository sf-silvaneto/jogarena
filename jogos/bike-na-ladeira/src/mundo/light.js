import * as T from 'three'

// The sky and the street shaders share these values. Both maps live on
// the same hillside, and only one district is resident at any moment.
export const noon=new T.Vector3(-.56,1.48,.74).normalize()
export const evening=new T.Vector3(-.965,.292,.08).normalize()
export const skyLight={dusk:{value:0},solar:{value:noon.clone()}}
export const lightGLSL='uniform float dusk; uniform vec3 solar;\n'

export function setLight(mode){
  const late=mode==='dusk'
  skyLight.dusk.value=Number(late)
  skyLight.solar.value.copy(late?evening:noon)
}
