import {angle} from '../route.js'
import {at,local} from '../mesh.js'
import {mix,clamp} from '../math.js'
import {bed} from '../ground.js'
import {parkingFrame} from '../vehicles/frame.js'
import {compact} from '../vehicles/compact.js'
import {person} from '../city/sides.js'

// Cochrane crosses Plaza Sotomayor below the jump. Points in the
// station grid of the plaza, sampled from the four mapped street nodes.
// Ease the first metres down to the underpass on the other side of the kerb.
const grid=local(at(1,938),angle(1,938))
function cross(x,u,h=0){
  const s=(x<14.7?914.5+.089*(x-5.7):915.3+.103*(x-14.7))+u
  const p=grid(x,0,938-s)
  const upper=x<14.7?20.1-.14*(14.7-x):20.1+.103*(x-14.7)
  p[1]=mix(bed(1,s)-.026,upper+.37-.075*u,clamp((x-5.2)/11))+h
  return p
}

export function parked(near,decals){
  for(const [x,u,L,id] of [[19.8,2.85,4.75,2],[26.4,2.85,4.48,6],[32.8,2.85,4.07,11]]){
    const end=t=>{
      const [X,Y,Z]=cross(x+t,u)
      return {x:X,y:Y,z:Z}
    }
    const {len,p}=parkingFrame(end(-L*.5),end(L*.5),false)
    compact(near(917),decals,{L:len,p},id)
  }
}
export function cochrane(m,stands){
  const w=3.85
  for(let i=5;i<39;i++){
    const x=i===5?4.72:i,t=i+1
    const strip=(a,b,k,h,c)=>m.face(k,cross(x,a,h),cross(t,a,h),cross(t,b,h),cross(x,b,h),c,x,a,t,b)
    strip(-w,w,'asphalt',0,0xd7d5d1)
    strip(0,-.125,'concrete',.01,0xe2ac36)
    for(const side of [-1,1]){
      const a=w*side,b=side*(side===1?9.53:5.18),c=side*(w+.23)
      m.quad(cross(x,a,-.38),cross(t,a,-.38),cross(t,a,.101),cross(x,a,.101),0x968e86)
      strip(a,c,'concrete',.101,0xc3ad7d)
      strip(c,b,'tile',.099,0xe2d7cd)
      m.face('block',cross(x,b,-1.6),cross(t,b,-1.6),cross(t,b,.099),cross(x,b,.099),0xbfac94,x,0,t,1.69)
    }
    if(i>13&&i%5<3)strip(1.64,1.738,'concrete',.014,0xe9ddbf)
    if(i>=9&&i<=11)for(let j=-4;j<5;j++)strip(j*.78-.196,j*.78+.196,'concrete',.017,0xe8e5d5)
  }
  // Portable closure and a team of onlookers across the street mouth.
  for(let i=-2;i<=2;i++){
    const a=i*1.51-.742,b=a+1.48
    const p=(u,h)=>cross(8.03,u,h)
    m.rod(p(a,-.01),p(a,1.065),.036,0x454c53,5)
    m.rod(p(a,1.05),p(b,1.05),.045,0xc0bcb2,5)
    m.quad(p(a,.18),p(b,.18),p(b,.941),p(a,.941),i%2?0x177c76:0x17263f)
    for(let j=0;j<2;j++){
      const u=a+.33+j*.704
      person(stands,cross(8.51,u),angle(1,917)-Math.PI/2,917+u)
    }
  }
}
