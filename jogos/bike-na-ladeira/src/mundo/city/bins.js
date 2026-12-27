import {Batch} from '../mesh.js'
import {StreetBatch} from './swatches.js'

// Merge by short runs along the street. The UV layer selects the finish,
// so a steel gutter, a wood deck and four houses can share a draw call.
export function bins(scene){
  const groups=[]
  function collect(material,name,span=47,reach=180,schema=StreetBatch,cast=true){
    const batches=new Map()
    const at=s=>{
      const k=Math.floor((s+5)/span)
      if(!batches.has(k))batches.set(k,new schema())
      return batches.get(k)
    }
    at.flush=()=>{
      for(const [i,b] of batches){
        const mesh=b.mesh(scene,material,name+' '+i,cast)
        if(mesh)groups.push({s:(i+.5)*span-5,reach,mesh})
      }
      batches.clear()
    }
    return at
  }
  function update(b,dt,camera,quality){
    const f=quality==='low'?.55:quality==='balanced'?.78:1
    for(const g of groups)g.mesh.visible=Math.abs(b.s-g.s)<g.reach*f
  }
  return {collect,update}
}
