import {point,height,bounds,bend} from '../route.js'
import {clamp} from '../math.js'

// The wheels and rig probes are in world space. Invert the short arc of
// road they touch at this station. Refine for probes farther than one
// wheelbase away, e.g. the fall camera in a tight turn.
export function roadFrame(){
  let line,s,origin,dx,dz,k
  const out={s:0,x:0,left:0,right:0,y:0}
  function reset(b){
    line=b.line??0
    s=b.s
    origin=point(line,s)
    dx=Math.sin(origin.angle)
    dz=-Math.cos(origin.angle)
    k=bend(line,s,.6)
    return origin
  }
  function sample(x,z,walls=false){
    const u=x-origin.x,v=z-origin.z
    const d=dx*u+dz*v
    const w=dx*v-dz*u
    const inv=1/clamp(1-w*k,.35,2)
    let station=s+d*inv,lateral=w-.5*k*d*d*inv
    if(Math.abs(d)>1.15&&walls){
      const p=point(line,station)
      const a=Math.sin(p.angle),b=Math.cos(p.angle)
      const ex=x-p.x,ez=z-p.z
      station+=a*ex-b*ez
      lateral=b*ex+a*ez
    }
    if(walls){
      const bar=bounds(line,station)
      out.left=bar.left
      out.right=bar.right
      out.y=height(line,station,clamp(lateral,bar.left,bar.right))
    }else out.y=height(line,station,lateral)
    out.s=station
    out.x=lateral
    return out
  }
  return {reset,sample}
}
