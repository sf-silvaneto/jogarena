import * as T from 'three'
import {terrain} from '../data/district.js'
import {ground} from '../ground.js'
import {mix,smooth,random} from '../math.js'
import {local} from '../mesh.js'
import {StreetBatch} from '../city/swatches.js'

// The back of the container terminal is oblique to the northern edge
// of the survey. U runs along the berth and V points inland.
const heading=.785,sn=Math.sin(heading),cs=Math.cos(heading)
const along=(x,z)=>(x-150)*cs+(z+802)*sn
const across=(x,z)=>(z+802)*cs-(x-150)*sn
const edge=terrain.z0
const west=-144,east=31
const level=17.58,road=17.4,plaza=17.38
const steel=0x2b434c,grey=0x84817b,stone=0xc5b6a4
const p=local([150,0,-802],heading)

// Keep the same bed cut as the two-metre mesh on the square side of
// the seam, then drop under the upper pavement and the working yard.
export function apronBed(x,z,y){
  if(z>edge||z<edge-260||x < -92||x>190)return y
  if(z===edge)return ground(1,x,z)
  const u=along(x,z),v=across(x,z)
  const weight=smooth(-209,-151,u)*smooth(69,30,u)*smooth(183,127,v)
  const h=mix(5.5,16.32,smooth(27,48,v))
  return mix(y,Math.min(y,h),weight)
}

export function underTerminal(p){
  const u=along(p[0],p[2])
  const t=smooth(-209,-151,u)*smooth(170,151,u)
  p[1]=mix(p[1],Math.min(6.65,p[1]),t)
}

// The coarse triangles spanning the drop would emerge through the yard.
// Cull only cells with all four corners inside the combined floor plan.
// North of the survey edge any point east of U=31 has V below 9, so
// that part of the footprint is already floored by the dock itself.
export function coveredByApron(x,z,u,v){
  return along(x,z)>west&&along(u,v)<149&&across(u,z)>-101&&across(x,v)<66
}

// Loading yard at +7 m, public walk at +17 m. The service lane is on
// the landward side, with a crossing to the rail above the wall.
export function quay(scene,emit){
  // The city already owns the pavement atlas and the two baked shadows.
  // Reuse that exact surface so the edge of the fair remains continuous.
  const street=scene.children.find(o=>o.geometry?.attributes.kind&&o.geometry.attributes.spill)
  const material=street?.material||new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const m=new StreetBatch()
  const flat=(u,v,w,t,h,kind,color)=>
    m.face(kind,p(u,h,t),p(w,h,t),p(w,h,v),p(u,h,v),color,u,-t,w,-v)
  const box=(x,y,z,w,h,d,c)=>m.box(p(x,y,z),w,h,d,c,heading)
  flat(west,13,east,18,7.18,'concrete',0x878581)
  m.face('block',p(east,3,18),p(west,3,18),p(west,level,18),p(east,level,18),
    0x827974,west,3,east,level)
  flat(west,18,east,26.7,level,'tile',stone)
  flat(west,26.7,east,39.3,road,'asphalt',0x939092)
  flat(west,39.3,east,41.3,level,'tile',0xd3c9b7)
  m.face('tile',p(west,plaza,46),p(east,plaza,46),p(east,level,41.3),p(west,level,41.3),
    0xc8bca9,west,-46,east,-41.3)
  flat(west,46,east,66.6,plaza,'tile',0xd3c9b7)
  flat(-101,66.6,-15,120,plaza,'tile',0xcbbda9)
  flat(west,66.6,-101,120,plaza,'concrete',0xababaa)
  m.face('block',p(west,3,120),p(-15,3,120),p(-15,plaza,120),p(west,plaza,120),
    0x837873,west,3,-15,plaza)
  m.face('block',p(west,3,66.6),p(west,3,120),p(west,plaza,120),p(west,plaza,66.6),
    0x837873,66.6,3,120,plaza)
  for(const u of [west,east]){
    m.face('block',p(u,3,18),p(u,3,66.6),p(u,level,66.6),p(u,level,18),
      0x837873,18,3,66.6,level)
  }
  for(const v of [26.7,39.3])box((west+east)*.5,road,v,east-west,.41,.36,0xbeb3a1)
  const stripe=(u,v,w,d,color)=>flat(u,v,u+w,v+d,road+.027,'plain',color)
  for(const v of [27.48,38.35])stripe(-130,v,144,.17,0xe3d8bd)
  for(let i=-126;i<10;i+=6)if(i < -24||i > -11)stripe(i,32.92,3.21,.16,0xf0b948)
  for(let i=0;i<12;i++)stripe(-19.6,27.81+i*.86,4.23,.57,0xe5ddc9)
  stripe(-21.59,33.53,.44,4.58,0xe6decc)
  stripe(-13.72,27.92,.44,4.46,0xe6decc)
  const hatch=(u,v)=>p(u,road+.032,v)
  for(let i=10;i<19;i+=1.74){
    m.quad(hatch(i,38.28),hatch(i+.29,38.28),hatch(i+4.9,33.6),hatch(i+4.61,33.6),0xf0b948)
  }
  for(const v of [22.6,24,46.3,47.6,56.2,57.55])
    flat(west,v,east,v+.37,(v<26?level:plaza)+.015,'tile',0x8b8172)
  for(let u=west;u<20;u+=8){
    box(u,11.84,17.71,.65,10.72,.83,grey)
    box(u+4,16.85,17.64,8,.63,.78,0x554d47)
    box(u+4,level+.235,18.23,8,.54,.85,0xd1c4b1)
    for(let i=0;i<3;i++)box(u+i*8/3,level+.87,18.21,.098,1.25,.098,steel)
    for(const h of [.83,1.435])box(u+4,level+h,18.21,8,.086,.097,steel)
  }
  for(let i=0;i<32;i++){
    const u=-62+i*2.46
    if(u > -21&&u < -14)continue
    const pin=y=>p(u,level+y,40.47)
    m.rod(pin(-.06),pin(.77),.119,steel,6,true,.096)
    m.rod(pin(.69),pin(.776),.107,0xffba42,6,true)
  }
  for(let u=-133;u<20;u+=24){
    const foot=p(u,level,24.87),tip=p(u,level+6.43,24.87)
    m.rod(foot,tip,.149,steel,7,false,.077)
    m.rod(tip,p(u,level+6.88,26.95),.066,steel,6)
    box(u,level+6.88,27.25,.48,.21,1.15,steel)
    box(u,level+6.76,27.25,.42,.084,1.02,0xffefcd)
    emit(p(u,level+6.6,27.25),0xffbe6f,.85,.41)
  }
  for(const u of [-122,6]){
    // Controlled entry to the terminal roadway.
    for(const v of [27.2,33,38.8]){
      box(u,road+.12,v,2.6,.24,.74,0xdbbf68)
      box(u,road+.81,v,.38,1.41,.41,0xd85328)
      box(u,road+1.43,v,.44,.15,.47,0xffe7b6)
    }
    for(let k=0;k<18;k++)box(u,road+1.1,27.6+k*.635,.12,.21,.64,k%2?0xdd3122:0xfcf0d8)
    for(const i of [-1,1])stripe(u+i*2.74,27.8,.32,10.36,0xfcf1ce)
  }
  planters(m,box)
  for(const u of [-134,-105])for(let i=0;i<7;i++){
    const v=72+i*6.84
    const a=u===-134?u-8:u-12
    flat(a,v,a+14.31,v+.19,plaza+.025,'plain',0xc49d4a)
  }
  for(const [u,v,base,color] of [
    [-135,75,0,0x295a7b],[-135,82,0,0xb4482b],[-134,102,0,0xb9b6a7],
    [-134,102,1,0x186068],[-110,89,0,0xc88e27],[-110,95,0,0x914838]
  ])container(m,box,u,plaza+2.61*base,v,11.97,color)
  lorry(m,box,15.44,30.16,-1,0xc34124,0xf1eadb)
  lorry(m,box,-111,30.16,-1,0x176c89,0xe6ae36)
  lorry(m,box,-132,35.92,1,0xdbd5c4,0x1c5475)
  m.mesh(scene,material,'Sotomayor • quay walk',false,true)
}

// Container bays west of the public walk and three parked port lorries.
// Their size is set by the width of a box on the chassis.
function container(m,box,u,y,v,length,tone){
  const l=u-length*.5,r=u+length*.5,h=y+2.6
  box(u,y+1.29,v,length-.04,2.57,2.39,tone)
  for(const side of [-1,1]){
    const z=v+side*1.22
    const a=side===1?l:r,b=side===1?r:l
    m.face('sheet',p(a,y,z),p(b,y,z),p(b,h,z),p(a,h,z),tone,0,0,length*.55,2.6)
    box(a,y+1.3,v,.108,2.61,2.48,tone)
    for(const f of [-1,1])box(a,y+1.3,v+f*.54,.15,2.46,.073,0xa0a19c)
  }
  m.face('sheet',p(l,h,v+1.2),p(r,h,v+1.2),p(r,h,v-1.2),p(l,h,v-1.2),tone,0,0,length*.55,2.4)
}

function lorry(m,box,u,v,dir,load,cab){
  const dark=0x263442,tyre=0x191a1f
  const q=(x,y,z)=>p(u+dir*x,road+y,v+dir*z)
  const part=(x,y,z,w,h,d,c)=>box(u+dir*x,road+y,v+dir*z,w,h,d,c)
  part(0,.025,0,8.94,.03,2.52,0x332f34)
  part(0,.82,0,9.06,.53,2.28,dark)
  container(m,box,u-dir*1.26,road+1.09,v,6.08,load)
  part(3.36,1.66,0,2.23,1.41,2.39,cab)
  part(3.42,2.69,0,2.19,1.02,2.36,dark)
  part(3.28,3.27,0,2.22,.23,2.39,cab)
  part(4.49,1.57,0,.12,.67,1.62,dark)
  for(const h of [1.37,1.58,1.79])part(4.56,h,0,.047,.055,1.57,grey)
  part(4.51,.83,0,.22,.39,2.36,grey)
  for(const side of [-1,1]){
    part(3.36,2.71,1.11*side,2.3,1.16,.13,cab)
    part(3.62,2.68,1.19*side,1.47,.88,.044,dark)
    part(4.43,2.55,1.29*side,.14,.45,.32,dark)
    part(4.48,1.17,.95*side,.14,.28,.42,0xffefc8)
    for(const x of [-3.06,-1.87,3.34]){
      const at=t=>q(x,.497,t*side)
      m.rod(at(.91),at(1.22),.494,tyre,9,true)
      m.rod(at(1.22),at(1.26),.314,0xb9b7ad,7,true)
    }
  }
}

// Low salt-tolerant planting along the edge of the pavement. Leave the
// gangway at the crossing clear, and the crane booms visible from Prat.
function planters(m,box){
  const r=random(1511)
  for(const u of [-114,-94,-73,-55,-40,-27,-7,11]){
    const v=51.5,y=plaza+.63
    box(u,plaza+.28,v,8.45,.56,2.16,0x98785c)
    box(u,y-.04,v,8.67,.16,2.29,0xe4ccad)
    box(u,y+.03,v,8.1,.08,1.83,0x5e4930)
    for(let i=-3;i<=3;i++){
      const x=u+i*1.104,z=v+(r()-.5)*.58
      const root=p(x,y+.07,z)
      for(let j=0;j<10;j++){
        const a=j*2.4+r()*.3,c=Math.cos(a),s=Math.sin(a)
        const h=.38+r()*.86,d=.4+r()*.53
        const tip=p(x+c*d,y+h,z+s*d)
        const flank=t=>p(x+c*d*.32-s*t,y+h*.69,z+s*d*.32+c*t)
        m.tri(root,flank(-.23),tip,j%2?0x66934b:0x398858)
        m.tri(root,tip,flank(.21),j%2?0x395738:0x226148)
      }
    }
  }
}
