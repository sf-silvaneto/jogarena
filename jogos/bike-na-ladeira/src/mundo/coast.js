import * as T from 'three'
import {skyAndSea} from './coast/air.js'
import {hills} from './coast/hills.js'
import {harbour} from './coast/harbour.js'
import {barrios} from './coast/barrios.js'
import {gulls} from './coast/gulls.js'
import {beacons} from './coast/beacons.js'
import {quay} from './coast/quay.js'

export function createCoast(scene,line){
  const clock={value:0}
  const lamps=beacons(scene,clock)
  const detail=barrios(scene,hills(scene,line),lamps.add)
  const port=harbour(scene,clock,lamps.add,line)
  if(line===1)quay(scene,lamps.add)
  const lighting=lamps.finish()
  const frustum=new T.Frustum(),projection=new T.Matrix4()
  gulls(scene,line,clock)
  skyAndSea(scene,clock,port.texture)
  return {
    update(b,dt,camera,quality){
      // Long narrow sectors need tighter tests than their bounding spheres.
      camera.updateMatrixWorld()
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      clock.value=b.time||0
      lighting(quality)
      port.update(clock.value,frustum)
      detail(quality,frustum)
    }
  }
}
