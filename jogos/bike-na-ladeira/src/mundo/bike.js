import * as T from 'three'
import {machine} from './bike/machine.js'
import {kitMaterials} from './bike/surface.js'
import {createRider} from './bike/pose.js'
import {landedGrab,sidewaysWhip} from './bike/recovery.js'
import {bounds,angle,bank,bend,COURSES} from './route.js'
import {clamp,smooth} from './math.js'

// Bars are roughly 82 cm across, the helmet narrower but higher. Test
// both silhouettes including the forward reach of the fork on a grade.
// Keep the rider upright in the last centimetres beside the wall.
const leanLimit=gap=>Math.max(-.16,Math.min((gap-.422)/1.19,(gap-.166)/1.76))
export function visualLean(b){
  const {s,line=0,x,lean=0,yaw=0,pitch=0}=b
  if(!Number.isFinite(x+s)||b.crash)return lean
  const relative=yaw-angle(line,s)
  const reach=clamp(.352-1.19*Math.sin(pitch),.05,1.16)
  const lead=reach*Math.cos(relative)
  const far=x+reach*Math.sin(relative)-.5*lead*lead*bend(line,s)
  const a=bounds(line,s),z=bounds(line,s+lead)
  let max=leanLimit(Math.min(a.right-x,z.right-far))
  let min=-leanLimit(Math.min(x-a.left,far-z.left))
  // The front of the bike enters an opening first. The rider's
  // shoulders must clear the back of the frame before leaning out.
  for(const o of COURSES[line].obstacles){
    if(o.s>s+2.3)break
    if(o.side||s>o.end+1.82)continue
    const aperture=o.opening*.5+.48*Math.max(0,o.s-s-.56,s-o.end-.24)
    max=Math.min(max,leanLimit(aperture-x))
    min=Math.max(min,-leanLimit(aperture+x))
  }
  // A steeply banked turn sets a second roll limit. Check the rise
  // between the two grips so the uphill hand can't touch the boarding.
  const w=COURSES[line].wall
  if(w&&s>w.s&&s<w.end){
    const d=w.side*.38
    const slope=Math.atan(2.5*(bank(line,s,x+d)-bank(line,s,x-d))/.76)
    const limit=1-.4*smooth(0,.28,slope)-slope
    if(w.side<0)min=Math.max(min,-limit)
    else max=Math.min(max,limit)
  }
  return clamp(lean,min,max)
}

// Ground contact midpoint at (0,0,0), rolling along -Z. All pose data comes
// from the fixed-step state, so seeking and slow motion need no warm-up.
export function createBike() {
  const root=new T.Group()
  const materials=kitMaterials()
  const bike=machine(root,materials.lit)
  const rider=createRider(root,bike,materials)

  function update(state={},helmet=false) {
    const saved=landedGrab(state)
    if(saved)state={...state,trick:saved.name,trickPhase:saved.phase}
    const swing=state.trick==='whip'?sidewaysWhip(state):0
    // Give each hand/foot time to disengage before the moving part sweeps by.
    let phase=T.MathUtils.smoothstep(state.trickPhase||0,.082,.918)
    if(state.crash&&phase>0&&phase<1){
      phase=T.MathUtils.lerp(phase,phase<.16?0:1,T.MathUtils.smoothstep(state.crashTime||0,0,.42))
    }
    bike.tumble.position.set(0,.547,0)
    bike.tumble.quaternion.identity()
    bike.update(state,state.trick==='tailwhip'?phase:swing/(2*Math.PI),helmet)
    rider.update(state,helmet,swing)
  }
  update()
  return {root,update,kit:materials.kit,crashView:rider.crashView,impact:rider.impact}
}
