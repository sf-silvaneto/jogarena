import {bend,point,height,width} from '../route.js'
import {terraceRanges} from '../ground.js'
import {tint} from '../mesh.js'
import {random,mix} from '../math.js'
import {siding,zinc} from './town.js'
import {person,viewer} from './sides.js'
import {roomKind} from './rooms.js'

// Cross-slope roofs from the stair rail. Individual flashing, patched
// panels, stovepipes, dishes and a few terraces with people looking up.
function lowRoof(m,l,a,b,side,r,stands){
  const s=(a+b)*.5
  const roof=zinc[Math.floor(r()*zinc.length)]
  const walls=siding[Math.floor(r()*siding.length)]
  const near=.36+r()*.65
  const depth=4.6+r()*3.51
  const y=Math.min(height(l,a)-.06,height(l,s)+.14)-r()*.45+.035
  const fall=r()*.56+.38
  const terrace=r()<.23
  const h=t=>y-(terrace?0:fall*t)
  const p=(u,t,z=0)=>{
    const x=mix(a,b,u)
    const q=point(l,x,side*(width(l,x)*.5+near+t*depth))
    return [q.x,h(t)+z,q.z]
  }
  const len=b-a
  for(const u of [0,1]){
    const end=t=>p(u,t,-3.46)
    m.face('sheet',end(.015),end(.985),p(u,.985,-.066),p(u,.015,-.066),walls,0,0,depth,3.4)
    for(const t of [.013,.986]){
      m.rod(p(u,t,-4.26),p(u,t,-.055),.083,0x5c544c,5)
      m.rod(p(u,t,-.06),p(u,1-t,-2.89),.052,0x675342,4)
    }
    if(len>4.5){
      const f=.54
      const sill=p(u,f,-2.18)
      m.quad(sill,p(u,.8,-2.18),p(u,.8,-.76),p(u,f,-.76),0x202e39,undefined,roomKind(sill))
      for(const d of [-2.19,-1.47,-.76])m.rod(p(u,f,d),p(u,.8,d),.053,0xf7efdc,4)
      for(const t of [f,.67,.8])m.rod(p(u,t,-2.18),p(u,t,-.76),.044,0xf9e8d2,4)
    }
  }
  for(const t of [.012,.988])m.face('sheet',p(0,t,-3.85),p(1,t,-3.85),p(1,t,-.062),p(0,t,-.062),walls,0,0,len,3.8)
  const panels=Math.ceil(len/.89)
  for(let i=0;i<panels;i++){
    const l=i/panels,d=(i+1)/panels
    const paint=r()<.13?zinc[r()*zinc.length|0]:tint(roof,.94+r()*.09)
    m.face(terrace?'tile':'roof',p(l,0),p(d,0),p(d,1),p(l,1),terrace?0xcbbea5:paint,len*l,0,len*d,depth)
    if(!terrace){
      const shade=tint(paint,.73)
      m.rod(p(l,0,.024),p(l,1,.024),.026,shade,4)
      if(r()<.52){
        const t=.14+r()*.46,end=Math.min(.93,t+.32)
        const color=zinc[r()*zinc.length|0]
        m.face('roof',p(l,t,.019),p(d,t,.019),p(d,end,.019),p(l,end,.019),color,0,0,.89,1.67)
      }
    }
    for(const t of [0,1]){
      m.quad(p(l,t,-.166),p(d,t,-.166),p(d,t),p(l,t),0x766658)
      m.rod(p(l,t,.036),p(d,t,.036),.047,0xafa59b,6)
      if(terrace){
        m.rod(p(l,t),p(l,t,.93),.024,0x41575c)
        for(const v of [.31,.68,.93])m.rod(p(l,t,v),p(d,t,v),.018,0x2c3939,5)
      }
    }
  }
  for(const u of [0,1])m.quad(p(u,0,-.16),p(u,1,-.16),p(u,1),p(u,0),0x624d43)
  if(terrace){
    if((l||s>201&&s<207&&side<0)&&m.positions){
      const patios=m.patios??=[]
      patios.push({a,b,s,p,depth,side})
    }
    for(let i=0;i<3;i++){
      const u=.24+.163*i
      person(stands,p(u,.094),viewer(l,s,side),s)
    }
  }else{
    // Small chimney and hood.
    const v=.22+.46*r()
    m.rod(p(v,.5),p(v,.5,1.16),.118,0x977d6b,8,true)
    m.rod(p(v,.5,1.05),p(v,.5,1.23),.218,0x6b716a,8,true,.092)
    m.rod(p(v,.5,-.03),p(v,.5,.117),.287,0x918475,7,true)
    if(r()<.7){
      const t=.17+r()*.61
      const p1=p(.21,t)
      m.rod(p1,p(.21,t,.91),.041,0x383936)
      const a=p(.21,t,.79),b=p(.21,t,.88)
      b[0]+=.086;b[2]-=.11
      m.rod(a,b,.125,0xcabda6,12,true,.35)
      const tip=[b[0]+.26,b[1]+.17,b[2]-.32]
      m.rod(a,tip,.021,0x36434b)
      m.box(tip,.092,.08,.11,0x283243)
    }
  }
}
export function downhillRoofs(l,core,stands){
  const r=random(l?61203:15542)
  for(const [a,b,side] of terraceRanges(l)){
    const n=Math.ceil((b-a)/6.8)
    for(let i=0;i<n;i++){
      const u=mix(a,b,i/n)+.09,v=mix(a,b,(i+1)/n)-.12
      const s=(u+v)/2
      if(bend(l,s,4)*side>.06||!l&&s>344&&s<396)continue
      lowRoof(core(s),l,u,v,side,r,stands)
    }
  }
}
