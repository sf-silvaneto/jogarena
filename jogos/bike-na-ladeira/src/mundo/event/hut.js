import * as T from 'three'
import {angle,width} from '../route.js'
import {at,local} from '../mesh.js'
import {red,sun,navy,cream,steel,alloy,black,flag,both,slice} from './signs.js'

// The start platform carries a lightweight tent. Keep the side panels
// below eye height so the bay still fills the windows of the hut.
export function hut(scene,line,m,cloth,crew){
  const a=angle(line,0),o=at(line,0),p=local(o,a)
  const d=width(line,0)/2
  const front=-3.36,rear=5.82,floor=rear-front
  const top=2.97,ridge=3.42,overhang=d+1.019
  const roof=(x,z,h=0)=>p(x,ridge-(ridge-top)*Math.abs(x)/overhang+h,z)
  for(const side of both){
    const x=(d+.052)*side
    // Uprights, braced corners and collar plates.
    for(const z of [front,-.26,2.84,rear]){
      m.box(p(x,1.476,z),.087,3.03,.087,cream,a)
      m.box(p(x,.043,z),.184,.095,.168,black,a)
      for(const h of [1.032,2.794]){
        m.box(p(x,h,z),.105,.103,.106,steel,a)
        m.rod(p(x-.057,h,z),p(x+.057,h,z),.016,alloy,6,true)
      }
      m.rod(roof(side*(overhang-.038),z,-.057),p(0,ridge-.052,z),.031,cream,6)
      m.rod(p(x,top-.47,z),roof(x*.64,z,-.051),.018,cream,5)
      m.rod(p(x,top-.22,z),roof(x,z,-.06),.033,alloy,6)
      const sign=z===rear?-1:1
      m.rod(p(x,top-.61,z),p(x,top-.05,z+sign*.55),.021,steel,5)
    }
    m.rod(p(x,top-.027,front),p(x,top-.027,rear),.045,cream,6)
    m.rod(p(x,1.026,front),p(x,1.026,rear),.038,cream,6)
    m.box(p(x,.039,(front+rear)*.5),.069,.076,floor,steel,a)
    // Recess the officials' positions into side bays. The round rail
    // still marks the exact collision edge for a rider turning early.
    const bay=x+side*.817
    const zMid=front+floor/6
    m.box(p(x+side*.387,-.093,zMid),.938,.18,floor/3,0x957468,a)
    m.box(p((x+bay)*.5,.519,-.256),.833,1.023,.061,navy,a)
    m.box(p((x+bay)*.5,.917,-.256),.829,.075,.078,red,a)
    m.box(p((x+bay)*.5,.978,-.256),.829,.027,.078,sun,a)
    m.rod(p(x,.52,front),p(x,.52,-.256),.029,steel,6)
    for(const z of [front,-.256]){
      m.box(p(bay,1.462,z),.078,3,.078,cream,a)
      m.rod(p(x,1.034,z),p(bay,1.034,z),.035,cream,6)
      m.rod(p(x,-.818,z),p(bay,-.125,z),.047,alloy,6)
      m.box(p(x,-.46,z),.12,.893,.116,alloy,a)
    }
    m.rod(p(bay,1.03,front),p(bay,1.03,-.256),.038,cream,6)
    for(let j=0;j<3;j++){
      const center=front+floor*(j+.5)/3
      const wall=j?x:bay
      m.box(p(wall,.5,center),.034,.997,floor/3,navy,a)
      const inner=local(p(wall-side*.02,0,0),a+Math.PI*.5*side)
      const outer=local(p(wall+side*.02,0,0),a-Math.PI*.5*side)
      m.face(inner,side*center,.518,0,floor/3-.11,.927,'crewBoard')
      m.face(outer,-side*center,.518,0,floor/3-.11,.927,j===1?'day':'event')
    }
    // The fabric sags between supports and has a turned-down valance.
    const lip=side*overhang
    for(let j=0;j<12;j++){
      const z=front-.22+j*(floor+.44)/12,t=z+(floor+.44)/12
      const drop=k=>-.048*Math.sin((k%4)*Math.PI/4)
      const l=drop(j),r=drop(j+1)
      m.quad(roof(0,z),roof(lip,z,l),roof(lip,t,r),roof(0,t),cream)
      m.quad(roof(lip,z,l-.207),roof(lip,t,r-.207),roof(lip,t,r),roof(lip,z,l),red)
      m.quad(roof(lip,z,l-.246),roof(lip,t,r-.246),roof(lip,t,r-.207),roof(lip,z,l-.207),sun)
      const crown=(w,z,d)=>roof(w*lip,z,d*w+.017)
      if(j>=2&&j<10){
        const k=side===1?9-j:j-2
        const uv=slice(m.tiles.day,k/8,(k+1)/8)
        const a=w=>side===1?crown(w,t,r):crown(w,z,l)
        const b=w=>side===1?crown(w,z,l):crown(w,t,r)
        m.quad(a(.923),b(.923),b(.077),a(.077),0xffffff,uv)
      }
      if(j%4===0)m.rod(crown(0,z,l),crown(1,z,l),.011,steel,4)
    }
    // Freestanding deck return with the local event mark.
    const upright=d+.54+(side>0?.305:0)
    m.box(p(side*upright,1.314,front),.981,2.86,.17,navy,a)
    for(const back of both){
      const f=local(p(side*upright,0,front+.091*back),a+(back===1?0:Math.PI))
      m.face(f,0,2.223,0,.884,.887,'badge')
      for(const [j,id] of ['rider','gear','fruit','tyre'].entries())
        m.face(f,0,1.473-.363*j,0,.843,.259,id)
    }
    for(const j of [-1,1])m.box(p(side*upright+j*.45,1.31,front),.031,2.83,.19,cream,a)
    // A flag above the hut, one braced end panel and two more low walls
    // that dip with the launch beside the timber ramp.
    if(side===-1){
      m.rod(p(side*upright,.47,front),p(side*upright,4.94,front),.024,steel,6)
      flag(cloth,local(p(side*upright,4.9,front),a+Math.PI),0,0,0,1.91)
    }
    const s0=-front+.12
    for(let i=0;i<3;i++){
      const start=s0+(7-s0)*i/3,end=s0+(7-s0)*(i+1)/3
      const q=(s,h)=>at(line,s,side*(d+.046),h)
      m.rod(q(start,-.094),q(start,1.072),.034,steel)
      m.rod(q(start,1.047),q(end,1.047),.038,steel)
      const l=side===1?end:start,t=side===1?start:end
      m.quad(q(l,.046),q(t,.046),q(t,1.04),q(l,1.04),0xffffff,side===1?'crest':'badge')
    }
  }
  m.rod(p(0,ridge-.022,front),p(0,ridge-.022,rear),.032,cream,7)
  for(const z of [front-.22,rear+.22]){
    m.tri(roof(-overhang,z),roof(overhang,z),roof(0,z),red)
    m.box(p(0,2.866,z),2*overhang,.224,.049,red,a)
    m.box(p(0,2.751,z),2*overhang,.034,.049,sun,a)
    for(const i of both){
      const f=local(p(0,0,z+i*.03),a+(i===1?0:Math.PI))
      m.face(f,0,2.986,0,1.47,.461,'partida')
    }
  }
  // Floor stencil and a rubber non-slip mat at the start slot.
  const deck=(x,z)=>p(x,.008,z)
  m.quad(deck(-.97,3.72),deck(.97,3.72),deck(.97,-2.93),deck(-.97,-2.93),0x36393c)
  m.quad(p(-.85,.013,-.95),p(.85,.013,-.95),p(.85,.013,-1.74),p(-.85,.013,-1.74),0xffffff,'wide')
  for(const side of both){
    m.box(p(side*.939,.013,0),.035,.009,5.835,cream,a)
    for(let j=0;j<4;j++)m.box(p(side*.831,.014,-2.66+j*.232),.086,.007,.166,sun,a+.34*side)
    for(let j=0;j<3;j++){
      const h=.721+j*.137,x=(d+.034)*side
      m.rod(p(side*(d+.172),h,-.58),p(x,h,-.58),.029,alloy)
      m.rod(p(x,h,-.728),p(x,h,-.43),.023,black,6,true)
    }
  }
  // Two officials stand just behind the rail, close to the rider.
  crew.push({p:p(-d-.44,0,-2.073),s:0,angle:a+Math.PI*.759,pose:'camera'})
  crew.push({p:p(d+.403,0,-1.867),s:0,angle:a-Math.PI*.744,pose:'starter'})
  // Contact darkening beneath the shoes, even in the shade of the canopy.
  for(const person of crew)for(const i of both){
    const f=local(person.p,person.angle+Math.PI)
    const center=f(i*.151,0,i*.069+.041)
    const q=local(center,person.angle+Math.PI+i*.211)
    const toe=t=>q(Math.sin(t)*.177,0,Math.cos(t)*.246)
    for(let j=0;j<12;j++){
      m.tri(center,toe(j*Math.PI/6),toe((j+1)*Math.PI/6),[0x272323,0x957468,0x957468])
    }
  }
  // Starting lights face uphill so the staging rider can read them.
  const lamps=[]
  const x=d+.164
  m.box(p(x,1.592,front+.16),.322,1.015,.19,black,a)
  m.box(p(x,1.064,front+.16),.31,.25,.188,navy,a)
  m.face(p,x,1.077,front+.258,.215,.215,'crest')
  const disc=new T.CircleGeometry(.097,18)
  let i=0
  for(const y of [1.925,1.704,1.483,1.262]){
    m.rod(p(x,y,front+.25),p(x,y,front+.304),.112,0x0d1013,12,true)
    m.box(p(x,y+.105,front+.332),.225,.018,.129,black,a)
    const mat=new T.MeshBasicMaterial()
    const light=new T.Mesh(disc,mat)
    light.name='Start lamp '+i++
    light.position.fromArray(p(x,y,front+.309))
    light.rotation.y=-a
    scene.add(light)
    lamps.push(light)
  }
  return b=>{
    const t=b.countdown??(b.time>0?0:3)
    for(let i=0;i<4;i++){
      const light=lamps[i]
      light.visible=b.s<40
      const green=i===3
      const active=green?t<=0:t>0&&t<=3-i
      light.material.color.setHex(active?(green?0x38ff77:0xff3110):(green?0x18312c:0x4c1f22))
      if(active)light.material.color.multiplyScalar(3)
    }
  }
}
