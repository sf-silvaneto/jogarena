import {ways} from '../data/district.js'
import {elevation} from '../path.js'
import {curve,mix,smooth} from '../math.js'
import {tint} from '../mesh.js'
import {parkingFrame} from '../vehicles/frame.js'
import {compact} from '../vehicles/compact.js'
import {car} from '../vehicles/car.js'
import {lookout} from './lookout.js'

// Foot of Almirante Montt, looking back from Plaza Aníbal Pinto.
// Keep the survey alignment. The concrete is level across each slab,
// raised onto a retaining wall on the downhill side of the cross slope.
const axis=ways.find(w=>w.id===25016950).pts
const profile=[[258,44.36,-.17],[271,42.03,-.177],[284,39.71,-.19],
  [301,37.08,-.112],[319,34.91,-.137],[334,32.91,-.135],[340,31.94,-.191],
  [348,30.03,-.244],[352,29.035,-.22]]
function centre(x){
  const i=axis.findIndex(p=>p[0]<x)
  const [a,,u]=axis[i-1],[b,,v]=axis[i]
  return mix(u,v,(x-a)/(b-a))
}
function road(x,off=0,y=0){
  const z=centre(x)+off
  let h=curve(profile,x)
  // Blend back into the district mesh beyond the last visible bend.
  if(x<270)h=mix(elevation(x,z)-.56,h,smooth(258,270,x))
  return [x,h+y,z]
}
const radius=x=>2.45+.87*smooth(318,342,x)
const kerb=(x,side,d=0,y=0)=>road(x,side*(radius(x)+d),y)
const charcoal=0x363838,ochre=0xdfaa40

function slabs(m){
  for(let a=258;a<352;a+=2){
    const b=a+2
    for(const side of [-1,1]){
      const u=side<0?a:b,v=side<0?b:a
      const p=(x,d,h=0)=>kerb(x,side,d,h)
      const base=a%4===0?0xc6c4c2:0xc4c3c1
      const dirt=tint(base,.69)
      m.face('concrete',road(u),road(v),p(v,-.24),p(u,-.24),[base,base,dirt,dirt],u,0,v,3)
      m.quad(p(u,-.24),p(v,-.24),p(v,0),p(u,0),0x726c66)
      m.quad(p(u,0),p(v,0),p(v,0,.174),p(u,0,.174),a%16?ochre:0xb9ac9b)
      m.quad(p(u,0,.174),p(v,0,.174),p(v,.185,.174),p(u,.185,.174),a%16?0xf3c347:0xd2c6b4)
      const depth=x=>side>0?1.42:Math.min(2.2+4*smooth(308,340,x),Math.max(1.1,centre(x)+198.6-radius(x)))
      const outer=(x,h)=>p(x,depth(x),h)
      const path=x=>outer(x,side>0?.15:.15+.47*smooth(352,347,x))
      m.face('tile',p(u,.185,.174),p(v,.185,.174),path(v),path(u),0xd2c9c0,u,0,v,2)
      m.face('block',path(u),path(v),outer(v,-4.1),outer(u,-4.1),
        [0xdecdb3,0xdecdb3,0x8f795f,0x8f795f],u,0,v,4.25)
      if(b===352)m.face('block',p(b,0,-.41),outer(b,-.41),path(b),p(b,0,.174),0xb8a696,0,0,depth(b),.58)
      if(!(a%4))m.quad(road(u,0,.005),road(u-.038*side,0,.005),p(u-.038*side,-.24,.005),p(u,-.24,.005),0x857e76)
    }
    m.quad(road(a,.028,.005),road(b,.028,.005),road(b,-.028,.005),road(a,-.028,.005),0x91897a)
    if(a%6===0&&a<338)m.quad(road(a,.076,.011),road(b,.076,.011),road(b,-.076,.011),road(a,-.076,.011),0xf1e2bc)
  }
  // Zebra crossing at the top of the last stair to the square.
  for(let j=-4;j<=4;j++){
    const z=j*.64
    for(const a of [344,346]){
      const b=a+2
      m.quad(road(a,z+.19,.017),road(b,z+.19,.017),road(b,z-.19,.017),road(a,z-.19,.017),0xe2ddcb)
    }
  }
  m.face('block',kerb(352,-1),kerb(352,1),kerb(352,1,0,-.41),kerb(352,-1,0,-.41),0xb8a696,0,0,6.64,.41)
}

// The camera never gets closer than the opposite side of the square.
// Reuse the district fleet with hand tinted glass in the pavement batch.
function parking(m){
  const rim=[0,0,1,0,1,1,0,1]
  const finish={rim0:rim,rim1:rim,rim2:rim,glass:[0x475967,0x1f3145,0x455b6b,0x7794aa],
    tail:[0x82141a,0x69101a,0xf7904b,0xf75b22],headlamp:[0xe5bb67,0xc5c5bb,0xfffeef,0xffffff],grille:0x524d51}
  const paint={
    tri:(...p)=>m.tri(...p),
    rod:(...p)=>m.rod(...p),
    quad(a,b,c,d,col,surface){
      m.quad(a,b,c,d,surface&&!d?0x756e67:surface||col)
    }
  }
  function space(x,id,side,L){
    const mark=x=>{
      const [u,y,z]=kerb(x,side,-1.12,.012)
      return {x:u,y,z}
    }
    const slot=parkingFrame(mark(x-L/2),mark(x+L/2),side<0)
    if(id===6){
      // Black-and-yellow colectivo facing downhill.
      const {p}=slot
      const origin=p(0,0,0),up=p(0,1,0).map((k,i)=>k-origin[i])
      const canopy=v=>v.reduce((h,k,i)=>h+(k-origin[i])*up[i],0)>1.04
      const taxi={...paint,quad(a,b,c,d,color,key){
        const top=color===0x232736&&[a,b,c,d].some(canopy)
        paint.quad(a,b,c,d,top?0xf0ac25:color,key)
      }}
      car(taxi,finish,slot,'sedan',1.81,0x232736,id)
      const s=(u,v)=>p(u,v,.02)
      m.quad(s(-.264,1.49),s(.264,1.49),s(.2,1.64),s(-.2,1.64),0xffefcb)
      m.rod(s(-.18,1.555),s(.18,1.555),.027,charcoal,4)
    }else{
      compact(paint,finish,{L:slot.len,p:slot.p},id)
      const rear=(x,h)=>slot.p(x,h,slot.len/2+.031)
      m.rod(rear(-.36,.606),rear(.36,.606),.022,0xb7b9ab,4)
      m.rod(slot.p(-.28,1,slot.len*.458),slot.p(.22,1.055,slot.len*.461),.021,charcoal,4)
    }
    const hull=(s,d)=>kerb(x+s,side,-1.12+d,.023)
    const tail=L*.44
    m.quad(hull(-tail,-.76),hull(-tail,.76),hull(tail,.76),hull(tail,-.76),0x4b4343)
  }
  space(337,6,1,4.52)
  space(316,8,-1,4.21)
  space(298,4,1,4.06)
}

// Close the side road to traffic behind the race fence.
function barricades(m){
  for(const z of [-1.46,1.5]){
    const p=(u,v,y)=>road(342.3+u,z+v,y)
    for(const v of [-.99,.99]){
      m.rod(p(0,v,1.05),p(-.35,v,0),.056,charcoal,4)
      m.rod(p(0,v,1.05),p(.35,v,0),.056,charcoal,4)
    }
    m.box(p(0,0,.93),.075,.25,2.71,0xe0dfd4)
    m.box(p(0,0,.57),.07,.109,2.32,0xea6318)
    for(let i=-1.27;i<1.09;i+=.436){
      m.quad(p(.043,i,.805),p(.043,i+.226,.805),p(.043,i+.348,1.055),p(.043,i+.122,1.055),0xe75721)
    }
  }
}

function streetFurniture(m,ink,art){
  const wire=0x222632,iron=0x314039
  // Follow the drop beside the café. The panels are cut to the grade.
  for(let i=2;i<9;i++){
    const x=328+i*2
    const p=(dx,h)=>kerb(x+dx,1,1.34,.15+h)
    ink.quad(p(0,0),p(2,0),p(2,.91),p(0,.91),0xffffff,art.rail)
    m.rod(p(0,-.06),p(0,.97),.051,iron,5)
    m.rod(p(0,.912),p(2,.912),.042,iron,5)
    if(i===8)m.rod(p(2,-.06),p(2,.97),.051,iron,5)
  }
  function cable(a,b,sag,r){
    let prev=a
    for(let i=1;i<=7;i++){
      const u=i/7,v=a.map((n,k)=>mix(n,b[k],u))
      v[1]-=4*u*(1-u)*sag
      m.rod(prev,v,r,wire,3)
      prev=v
    }
  }
  let last
  for(const x of [342,323,305,283]){
    const point=(y,d=0)=>{
      const v=kerb(x,-1,.53,y)
      v[2]+=d+.024*y
      return v
    }
    m.rod(point(-.18),point(7.05),.126,0x705b46,7,true,.092)
    m.rod(point(.07),point(1.12),.135,0x4f5045,7)
    m.rod(point(1.12),point(1.27),.135,ochre,7)
    m.rod(point(6.62,-.82),point(6.62,.82),.079,0x604d45,4)
    m.rod(point(4.79),point(5.39,1.31),.047,0x67696a,5)
    m.rod(point(5.39,1.31),point(5.55,2.06),.038,0x67696a,5)
    m.box(point(5.51,2.22),.392,.156,.68,0x697379)
    m.box(point(5.41,2.22),.344,.054,.59,0xfff1d5)
    for(const d of [-.72,-.33,.53]){
      m.rod(point(6.66,d),point(6.86,d),.068,0xc0cdc4,5,true)
      if(last)cable(last(6.84,d),point(6.84,d),.82,.019)
    }
    if(last)for(const [y,sag] of [[5.8,.77],[5.33,1.1],[5.16,1.15],[4.91,1.47]]){
      cable(last(y),point(y),sag,y===5.33?.034:.021)
    }
    if(x===342){
      const sign=(z,y)=>{
        const a=point(2.81+y,z-.48)
        a[0]+=.19
        return a
      }
      m.box(sign(0,0),.163,.641,1.69,wire)
      const face=(z,y)=>{
        const a=sign(z,y);a[0]+=.087
        return a
      }
      ink.quad(face(.82,-.308),face(-.82,-.308),face(-.82,.308),face(.82,.308),0xffffff,art.road2)
      const feed=(h,d=0)=>[328.32+d,39.15+h,-186.37]
      m.rod(feed(-1.04),feed(.33),.045,wire,5)
      for(const h of [-1.01,.26])m.rod(feed(h,-.51),feed(h),.061,iron,5)
      for(let i=0;i<2;i++)cable(point(5.23+i*.16),feed(i*.16),.88,.023)
    }
    last=point
  }
}

export function montt(ctx){
  const {batch,print,art}=ctx
  const m=batch(1677)
  slabs(m)
  parking(m)
  barricades(m)
  streetFurniture(m,print(1677),art)
  lookout(ctx)
}

