import {clamp,mix,random} from '../math.js'
import {local,tint} from '../mesh.js'

// Small silhouettes on the surrounding roofs. The gable is exactly the
// one built on the property ring in town.js. Use the same ridge endpoints
// even on a skewed plot. All offsets and sheet widths are in metres.
function gable(m,lot,rng){
  const {ring,eave,ridge:{axis},sq}=lot
  const v=i=>ring[(axis+i)%4]
  const [a,b,c,d]=[v(0),v(1),v(2),v(3)]
  const H=clamp(Math.sqrt(sq)*.126,.32,1.85)
  const span=Math.min(Math.hypot(a[0]-d[0],a[1]-d[1]),Math.hypot(b[0]-c[0],b[1]-c[1]))
  if(span<2.3)return
  function p(u,t,y=0){
    const at=k=>mix(mix(a[k],b[k],u),mix(d[k],c[k],u),t)
    return [at(0),eave+H*(1-Math.abs(2*t-1))+y,at(1)]
  }
  const ridge=tint(lot.roof,.86)
  for(const k of [-1,1]){
    const t=.5+k*.18/span
    m.quad(p(0,t,.035),p(1,t,.035),p(1,.5,.072),p(0,.5,.072),ridge)
  }
  for(const t of [0,1]){
    m.rod(p(-.01,t),p(1.01,t),.065,0x8e887e,4)
    m.quad(p(0,t,-.141),p(1,t,-.141),p(1,t),p(0,t),tint(lot.roof,.71))
    if(rng()<.37)m.rod(p(.026,t),p(.026,t,-2.61),.049,0x8d8075,4)
  }
  const side=rng()<.5
  const pos=p(.22+.56*rng(),side?.33:.67,-.184)
  if(rng()<.69)vent(m,pos,rng)
  if(rng()<.34){
    // A replacement sheet below the ridge.
    const u=.03+.74*rng(),w=.096+rng()*.067,t=side?.5:0
    const colour=[0x949795,0xc4bba3,0x9f4b37,0x857b6c][rng()*4|0]
    m.face('roof',p(u,t,.055),p(u+w,t,.055),p(u+w,t+.49,.055),p(u,t+.49,.055),colour,0,0,1.19,span*.5)
  }
}

function vent(m,base,rng){
  const p=y=>[base[0],base[1]+y,base[2]]
  const h=.87+rng()*.84
  const pipe=rng()<.49?0x734837:0x9a978b
  m.rod(base,p(.37),.245,0x696464,6,false,.171)
  m.rod(p(.33),p(h),.124,pipe,7)
  m.rod(p(h-.16),p(h+.033),.118,0x2a2929,7)
  m.rod(p(h),p(h+.164),.22,0x97948d,7,true,.041)
}

// Distance to the nearest boundary, with concave lots and recessed
// courtyards excluded before placing any roof furniture.
function radius(ring,x,z){
  let near=1e8,inside=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j],dx=c-a,dz=d-b
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))
    if((b>z)!==(d>z)&&x<a+(z-b)*dx/dz)inside=!inside
    near=Math.min(near,(x-a-dx*t)**2+(z-b-dz*t)**2)
  }
  return inside?Math.sqrt(near):0
}
function flat(m,lot,rng){
  const {ring,eave:y,x,z,ridge:{axis}}=lot
  const a=ring[axis],b=ring[(axis+1)%ring.length]
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
  const p=local([x,y,z],angle)
  const space=radius(ring,x,z)
  const high=lot.sq>186
  if(high){
    const shade=tint(lot.color,.83)
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
      m.quad([x,y,z],[u,y,v],[u,y+.32,v],[x,y+.32,z],shade)
      m.rod([x,y+.32,z],[u,y+.32,v],.109,0xd6c7ab,4)
    }
  }
  if(space<1.48)return
  const scale=Math.min(space,6.47)
  if(high&&space>3.68){
    // Skylights in pairs, with raised glass protected by glazing bars.
    const wide=scale*.65,depth=scale*.37
    for(const dz of [-scale*.36,scale*.36]){
      m.box(p(0,.178,dz),wide*2,.36,depth,0x726859,angle)
      const low=dz-.5*depth,up=dz+.5*depth
      m.quad(p(-wide,.39,low),p(wide,.39,low),p(wide,.84,up),p(-wide,.84,up),0x547184)
      m.quad(p(-wide,.36,up),p(wide,.36,up),p(wide,.84,up),p(-wide,.84,up),0xb3a998)
      for(const k of [-wide,wide])m.tri(p(k,.36,low),p(k,.36,up),p(k,.84,up),0x807a71)
      const N=Math.ceil(wide*1.48)
      for(let j=0;j<=N;j++){
        const k=wide*(-1+j*2/N)
        m.rod(p(k,.381,low),p(k,.856,up),.046,0xc5bcae,4)
      }
    }
  }else if(rng()<.27){
    const at=v=>p(-scale*.3,v,0)
    m.box(at(.122),1.35,.256,1.35,0x726f67,angle)
    const colour=rng()<.61?0x292c2e:0x275878
    m.rod(at(.21),at(1.32),.56,colour,11,true)
    for(const h of [.36,.74,1.11])m.rod(at(h),at(h+.052),.594,tint(colour,1.27),11)
    m.rod(at(1.31),at(1.52),.57,colour,11,true,.38)
    m.rod(at(1.49),at(1.61),.225,0x323334,9,true)
    m.rod(at(.46),p(.71,.46,0),.044,0x9a8e73,5)
    m.rod(p(.71,.46,0),p(.71,0,0),.044,0x9a8e73,5)
  }else vent(m,p(.36*scale,0,.17*scale),rng)
}
export function roofline(parcels,collect,mat){
  const batch=collect(mat,'Rooftop fittings',80,206)
  for(const lot of parcels){
    if(!lot.ridge||lot.id===337283090||lot.id===442376069||lot.id===1363579309)continue
    const rng=random(lot.id^192038)
    if(rng()<.14)continue
    const m=batch(lot.r.s)
    if(lot.ridge.pitch)gable(m,lot,rng)
    else flat(m,lot,rng)
  }
  batch.flush()
}
