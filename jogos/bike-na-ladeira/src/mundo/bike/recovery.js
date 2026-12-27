import {clamp,mix,smooth} from '../math.js'
import {angle,bend,bounds,COURSES,height} from '../route.js'

// Spot the landing while there's still time to bring the hands back
// or straighten a sideways whip. Predict from the recorded trajectory
// so a replay seek can go straight to the same pose.
function releaseRoom(b){
  if(b.grounded)return 0
  const {line=0,s,x,speed,vy,y}=b
  if(!Number.isFinite(s+x+speed+vy+y+b.yaw))return 1
  const r=b.yaw-angle(line,s)
  const v=Math.sqrt(Math.max(0,speed*speed-vy*vy))
  const forward=v*Math.cos(r)/Math.max(.55,1-x*bend(line,s))
  const across=v*Math.sin(r)
  let last=Infinity
  for(let i=1;i<=6;i++){
    const t=i*.032
    const gap=y+t*(vy-4.905*t)-height(line,s+t*forward,x+t*across)
    if(gap<=0){
      const time=last===Infinity?0:t-.032*gap/(gap-last)
      return smooth(.014,.184,time)
    }
    last=gap
  }
  return 1
}

export function reachRoom(b){
  if(!Number.isFinite(b.s+b.x))return 1
  const lane=bounds(b.line??0,b.s)
  const x=b.x+1.56*Math.sin(b.lean||0)
  // Leave room for spectators sitting on the wall with their legs out.
  const span=Math.min(x-lane.left,lane.right-x)
  return smooth(.54,1.08,span)*(.075+.925*releaseRoom(b))
}

// In the narrow stair lanes the rider keeps both feet on the pedals
// and swings the rear wheel into the open side of the lane.
export function sidewaysWhip(b){
  const {line=0,s=0,x=0,trickPhase=0}=b
  const jump=COURSES[line].jumps.find(j=>j.side&&s>=j.s-.1&&s<=j.landing+14)
  const side=jump?-jump.side:1
  const lane=bounds(line,s)
  const room=side>0?lane.right-x:x-lane.left
  const swing=Math.sin(Math.PI*trickPhase)**2
  return side*.54*swing*smooth(.4,1.25,room)*(.08+.92*releaseRoom(b))
}

// Recover the hands or pedals over the next few frames at touchdown.
// The visual follow-through has no effect on the rider's speed.
export function landedGrab(b){
  const c=b.catchPose
  if(!c||b.trick)return null
  const {name,phase,time}=c
  const whip=name==='tailwhip'||name==='whip'
  const end=whip&&phase>.5?1:0
  const duration=clamp(Math.abs(end-phase)*(whip?.74:.16),.05,.19)
  const t=clamp((b.time-time)/duration)
  if(t>=1)return null
  return {name,phase:mix(phase,end,whip?t:t+t*t*(1-t))}
}
