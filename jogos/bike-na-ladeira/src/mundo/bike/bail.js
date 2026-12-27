import * as T from 'three'
import {clamp,mix,smooth,wrap} from '../math.js'
import {point as lane,height,bounds} from '../route.js'
import {v,turn} from './geometry.js'
import {roadFrame} from './road.js'

const {sin,cos,PI,max,min,abs}=Math
const up=v(0,1,0),axis=v(1,0,0)
const tread=Array.from({length:14},(_,i)=>v(0,.327*cos(i*turn/14),.327*sin(i*turn/14)))

// Each pose is a sample at crashTime, suitable for direct replay seeks.
// The frame kicks back, while the rider goes over the bars and rolls.
// Probe tyres, grips, limbs, helmet and soles against the lane separately.
export function createBail(root,bike,rider,rig,pairs,lid,belt,chest) {
  const normal=v(),across=v(),back=v(),origin=v()
  const target=v(),point=v(),pivot=v(),machine=v(),body=v(),outward=v()
  const slope=new T.Quaternion(),start=new T.Quaternion(),inverse=new T.Quaternion()
  const q=new T.Quaternion(),pointRotation=new T.Quaternion(),euler=new T.Euler(),frame=new T.Matrix4()
  const probes=new Float64Array(4*48)
  const road=roadFrame()
  let count,dir,line,s,x,angle,width,pace

  // Contact spheres allow for tyre, padding, sole and helmet thickness.
  function sample(part,position,radius){
    point.copy(position).applyMatrix4(part.matrixWorld)
    probes[count++]=point.x
    probes[count++]=point.y
    probes[count++]=point.z
    probes[count++]=radius
  }
  function at(part,x,y,z,radius){
    sample(part,point.set(x,y,z),radius)
  }
  function riderContacts(){
    count=0
    sample(rig,lid.position,.171)
    at(lid,0,.107,.099,.05)
    at(lid,0,-.036,.121,.047)
    at(lid,0,-.124,-.158,.062)
    at(lid,0,.133,-.246,.034)
    at(chest,0,.59,.01,.131)
    sample(rig,belt.position,.134)
    for(const arm of pairs){
      at(lid,arm.side*.092,.004,.049,.055)
      at(lid,arm.side*.068,.072,.115,.054)
      at(lid,arm.side*.096,.118,-.211,.039)
      at(lid,arm.side*.076,-.121,-.117,.059)
      sample(rig,arm.shoulder,.099)
      sample(rig,arm.elbow,.071)
      sample(rig,arm.wrist,.041)
      sample(rig,arm.hand.position,.055)
      at(arm.hand,-arm.side*.043,-.017,-.068,.019)
      sample(rig,arm.hip,.098)
      sample(rig,arm.knee,.08)
      sample(rig,arm.ankle,.063)
      at(arm.shoe,0,.054,-.06,.064)
      at(arm.shoe,0,.057,.116,.064)
    }
  }
  function bikeContacts(){
    count=0
    for(const p of tread){
      sample(bike.frontTire,p,.034)
      sample(bike.rearTire,p,.034)
    }
    at(bike.bars,.402,.064,-.04,.022)
    at(bike.bars,-.402,.064,-.04,.022)
    at(bike.triangle,0,.793,.334,.046)
    for(const side of [-1,1]){
      const foot=bike.shoes[side>0?1:0]
      at(foot,.029*side,.004,.03,.041)
      at(foot,.029*side,.004,-.03,.041)
    }
  }


  function support(node,t,bounce,speed){
    // Use the full contact envelope, not just the centre of mass. When
    // both walls touch, centre the body in the space available.
    let left=-10,right=10
    for(let i=0;i<count;i+=4){
      const p=road.sample(probes[i],probes[i+2],true)
      const r=probes[i+3]
      const lead=bounds(line,p.s+r)
      const tail=bounds(line,p.s-r)
      left=max(left,max(p.left,lead.left,tail.left)+r-p.x)
      right=min(right,min(p.right,lead.right,tail.right)-r-p.x)
    }
    const shift=right>left?clamp(0,left,right):(left+right)*.5
    outward.copy(across).multiplyScalar(shift)
    let rise=-1.85
    for(let i=0;i<count;i+=4){
      const p=road.sample(probes[i]+outward.x,probes[i+2]+outward.z,true)
      rise=max(rise,p.y+probes[i+3]/normal.y-probes[i+1]-outward.y)
    }
    const flight=t*(speed-5.3*t)
    const free=smooth(.03,.17,t)*(1-smooth(.39,.67,t))
    const lift=mix(rise+max(0,flight),max(rise,flight),free)+bounce
    outward.y+=lift
    node.position.add(outward.applyQuaternion(inverse))
  }

  function update(b){
    const t=clamp(b.crashTime||0,0,1.6)
    const heading=b.heading??b.yaw??0
    const {pitch=0,yaw=heading,lean=0}=b
    line=b.line??0
    s=b.s
    x=b.x
    angle=road.reset(b).angle
    dir=-(b.side||Math.sign(lean||b.steer)||1)
    const walls=bounds(line,s)
    width=walls.right-walls.left
    const acrossSlope=clamp((height(line,s,x+.18)-height(line,s,x-.18))/.36,-.75,.75)
    const along=clamp((height(line,s+.45,x)-height(line,s-.45,x))/.9,-.6,.6)
    back.set(-sin(angle),-along,cos(angle)).normalize()
    across.set(cos(angle),acrossSlope,sin(angle)).normalize()
    normal.crossVectors(back,across).normalize()
    across.crossVectors(normal,back).normalize()
    slope.setFromRotationMatrix(frame.makeBasis(across,normal,back))
    origin.copy(root.position)
    inverse.copy(root.quaternion).invert()
    const error=wrap(pitch-Math.atan(along))
    start.setFromEuler(euler.set(pitch,-yaw,-lean,'YXZ'))
    const split=smooth(0,.19,t)
    const narrow=1-smooth(1.2,3.1,width)
    pace=.52+.48*clamp((b.speed||0)/15)
    const slide=(1-(1-clamp(t/1.13))**2.85)*pace

    function place(node,centre,side,forward,endYaw,endPitch,roll,rotation){
      pivot.set(0,centre,0).applyQuaternion(start)
      point.copy(origin).addScaledVector(back,-forward*slide)
      point.addScaledVector(across,side*dir*slide*(1-.88*narrow))
      point.addScaledVector(pivot,1-split).addScaledVector(normal,centre*split)
      node.position.copy(point).sub(root.position).applyQuaternion(inverse)
      node.quaternion.copy(start).multiply(q.setFromAxisAngle(axis,-error))
      q.copy(slope).multiply(pointRotation.setFromAxisAngle(up,endYaw*dir*(1-.93*narrow)))
      node.quaternion.slerp(q,smooth(.01,.52,t))
      node.quaternion.multiply(q.setFromEuler(euler.set(mix(error,endPitch,rotation),0,roll)))
      node.quaternion.premultiply(inverse)
    }
    const roll=1-(1-clamp(t/1.02))**1.72
    const tumble=1-(1-clamp(t/.99))**1.58
    const rebound=sin(PI*clamp((t-.63)/.31))
    place(bike.tumble,.547,-.72,.58-.37*narrow,-.85,-PI-.265,
      -dir*(1.57*tumble+.14*rebound),tumble)
    place(rider,.969,1.09,2.12+.29*narrow,.96,-PI*1.5,
      dir*(.63*sin(PI*roll)+.09*roll-.083*rebound),roll)
    root.updateMatrixWorld(true)
    bikeContacts()
    support(bike.tumble,t,.097*sin(PI*clamp((t-.52)/.3)),3.02*pace)
    riderContacts()
    support(rider,t,.145*rebound,2.68*pace)
    machine.copy(bike.tumble.position).applyQuaternion(root.quaternion).add(root.position)
    body.copy(rider.position).applyQuaternion(root.quaternion).add(root.position)
  }

  function camera(eye,b){
    const time=b.crashTime||0
    const t=smooth(0,1.24,time)
    const narrow=1-smooth(1.4,3.6,width)
    const rear=3.12-.62*t
    target.lerpVectors(machine,body,.54)
    // Pull back on the path, banking toward the opposite wall. A lane
    // check shortens the boom before it crosses a tight inside corner.
    const eyeAt=distance=>{
      const station=s-distance,wall=bounds(line,station)
      const side=clamp(x*.28+dir*(1.1+t*.52)*(1-narrow),wall.left+.28,wall.right-.28)
      const p=lane(line,station,side)
      const lift=min(2.18+.85*t-.72*narrow,2.77-(b.inside||0)*.72)
      eye.position.set(p.x,max(p.y+lift,target.y+1.41-.6*narrow),p.z)
      return eye.position
    }
    let distance=rear
    for(let i=0;i<5;i++){
      const p=eyeAt(distance)
      let clear=true
      for(let j=1;j<8;j++){
        point.lerpVectors(p,target,j/8)
        const a=road.sample(point.x,point.z,true)
        if(a.x<a.left+.08||a.x>a.right-.08||a.y>point.y-.13){clear=false;break}
      }
      if(clear)break
      distance*=.76
    }
    eye.lookAt(target)
    eye.rotateZ(.16*dir*(1-t)*sin(time*14))
    return 66+9*narrow+max(0,.92-eye.aspect)*19+12*(1-distance/rear)-5*t
  }

  function impact(){
    const {x,y,z}=body
    const p=road.sample(x,z,true)
    return {x,y:min(y,p.y),z,s:p.s,yaw:angle,slope:-Math.asin(back.y)}
  }
  return {update,camera,impact}
}
