import {local,tint} from '../mesh.js'
import {clamp,random,mix} from '../math.js'
import {shopPaint} from './glass.js'
import {landing} from './steps.js'

const iron=0x242732
// Stand on the pavement, looking at one surveyed edge. The wall is at
// depth 0, projecting trim and balconies at positive depths toward us.
function edge(lot,first,last,part){
  const a=lot.ring[first],b=lot.ring[last]
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])
  const [i,j]=part||[0,1]
  return {angle,w:length*(j-i),x:mix(a[0],b[0],i),z:mix(a[1],b[1],i)}
}

export function front({batch,print,art,stands},lot,s,first,last,style){
  const {angle,w,x,z}=edge(lot,first,last,style.part),grade=style.grade||29.16
  const p=local([x,grade,z],angle),m=batch(s),ink=print(s)
  const rand=random(lot.id^Math.imul(first+7,6181)^Math.imul(s,18559))
  const {wall,trim,shops}=style
  const cornice=tint(trim,.83),sill=tint(trim,.68),stone=tint(trim,.75)
  const H=lot.eave-grade,levels=style.levels||+lot.floors
  const lobby=clamp(H/levels*1.18,3.5,4.64)
  const h=levels>1?(H-lobby-.29)/(levels-1):0
  const n=style.n||Math.round(w/3.07),pitch=w/n,c=w/2
  landing(m,ink,art,p,w,style)
  if(style.queue){
    const [left,right]=style.balustrade
    const stream=random(s+lot.id)
    for(let t=w*left+.74;t<w*right-.57;t+=.64+stream()*.21){
      if(stream()<.24)continue
      const [x,y,z]=p(t,.014,.79+.082*stream())
      stands.push({x,y,z,s,angle:angle+Math.PI+stream()*.47-.235})
    }
  }
  // Keep the fascia inside the masonry. Most mouldings have only three
  // visible faces, so adjacent segments don't each pay for a closed box.
  const card=(key,u,y,width,height,d,color=0xffffff)=>{
    const a=u-width/2,b=u+width/2,t=y+height
    ink.quad(p(a,y,d),p(b,y,d),p(b,t,d),p(a,t,d),color,art[key])
  }
  const solid=(u,y,width,height,d,color,back=.06)=>
    m.box(p(u,y+height/2,(d+back)/2),width,height,d-back,color,angle)
  const trimStrip=(u,y,width,height,d,color,back=.055,vertical=false)=>{
    const a=u-width/2,b=u+width/2,t=y+height
    const A=p(a,y,d),B=p(b,y,d),C=p(b,t,d),D=p(a,t,d)
    m.quad(A,B,C,D,color)
    if(vertical){
      m.quad(p(a,y,back),A,D,p(a,t,back),tint(color,.84))
      m.quad(B,p(b,y,back),p(b,t,back),C,tint(color,.84))
    }else{
      m.quad(D,C,p(b,t,back),p(a,t,back),color)
      m.quad(p(a,y,back),p(b,y,back),B,A,tint(color,.68))
    }
  }
  const belt=(y,height,d,color)=>trimStrip(c,y,w+.24,height,d,color)
  const pilaster=(u,y,width,height,d,color)=>trimStrip(u,y,width,height,d,color,.056,true)
  // Deep basement course down the parts where the street turns downhill.
  const basement=tint(stone,.68)
  m.face('block',p(-.06,-11,.06),p(w+.06,-11,.06),p(w+.06,.63,.06),p(-.06,.63,.06),
    [basement,basement,0xf4e9dc,0xf4e9dc],0,0,w,11.63)
  m.face('render',p(-.06,.63,.06),p(w+.06,.63,.06),p(w+.06,lobby,.06),p(-.06,lobby,.06),
    [stone,stone,cornice,cornice],0,0,w,lobby)
  m.face('render',p(-.07,lobby,.06),p(w+.07,lobby,.06),p(w+.07,H,.06),p(-.07,H,.06),
    [tint(wall,.76),tint(wall,.76),wall,wall],0,0,w,H-lobby)
  belt(.56,.10,.19,sill)
  belt(lobby-.27,.22,.35,trim)
  belt(lobby-.05,.075,.44,stone)
  belt(lobby+.025,.115,.37,cornice)
  for(let j=1;j<levels-1;j++){
    const v=lobby+j*h
    belt(v-.07,.16,.22,j===1?trim:cornice)
    if(j===1)belt(v-.18,.085,.25,sill)
  }
  belt(H-.34,.15,.26,cornice)
  belt(H-.19,.075,.31,sill)
  belt(H-.115,.17,.53,trim)
  belt(H+.055,.095,.64,cornice)

  function pediment(u,y,span,rise,d,paint){
    const a=u-span/2,b=u+span/2,t=y+rise
    m.tri(p(a,y,d),p(b,y,d),p(u,t,d),paint)
    m.quad(p(a,y,d),p(u,t,d),p(u,t,.06),p(a,y,.06),paint)
    m.quad(p(u,t,d),p(b,y,d),p(b,y,.06),p(u,t,.06),paint)
    const r=rise*.24,d1=d+.055
    m.quad(p(a,y,d1),p(u,t,d1),p(u,t+r,d1),p(a,y+r,d1),trim)
    m.quad(p(u,t,d1),p(b,y,d1),p(b,y+r,d1),p(u,t+r,d1),trim)
  }
  function shop(u,j){
    const sign=shops[Math.min(shops.length-1,Math.floor(j*shops.length/n))]
    const door=j===Math.floor(n/2)||j%4===1
    const index=door?2+(j&1):[0,1,5,1,5,5,3,0,4,0,0,1,4,5,1,3][sign]
    const r=pitch*.5-.22
    if(style.closed===j)card('slats',u,0,r*2,lobby-1,.135,0xaeb9b6)
    else card('shop'+index,u,0,r*2,lobby-1,.135)
    for(let q of [-1,1])pilaster(u+q*r,.06,.11,lobby-.96,.197,shopPaint(sign))
    if(!door){
      const frame=shopPaint(sign)
      trimStrip(u,.04,r*2,.27,.205,frame)
      trimStrip(u,.31,r*2,.08,.24,stone)
    }
  }
  for(let j=0;j<shops.length;j++){
    const from=Math.ceil(j*n/shops.length)*pitch,to=Math.ceil((j+1)*n/shops.length)*pitch
    const u=(from+to)/2,length=to-from-.60,id=shops[j],color=shopPaint(id)
    solid(u,lobby-1.04,length+.14,.73,.35,color)
    card('name'+id,u,lobby-1.02,length,.69,.366)
    if(style.awning===j){
      const a=from+.27,b=to-.27,y=lobby-1.03,depth=1.59
      const A=p(a,y-.42,depth),B=p(b,y-.42,depth)
      if(style.stripe){
        ink.quad(A,B,p(b,y,.32),p(a,y,.32),0xffffff,art.awning)
        card('awning',u,y-.72,b-a,.31,depth)
      }else{
        m.quad(A,B,p(b,y,.32),p(a,y,.32),color)
        solid(u,y-.67,b-a,.26,depth,color,depth-.04)
        trimStrip(u,y-.65,b-a,.04,depth+.01,trim,depth)
      }
      for(let end of [a,b]){
        m.rod(p(end,y-.69,.22),p(end,y-.42,depth),.031,iron,4)
        m.rod(p(end,y,.32),p(end,y-.42,depth),.032,iron,4)
      }
    }
  }
  function balcony(u,v,span){
    const length=span*2,left=u-span,right=u+span
    solid(u,v-.18,length+.13,.18,1.39,trim)
    solid(u,v-.055,length+.22,.07,1.47,stone)
    card('rail',u,v,length,.91,1.34)
    solid(u,v+.87,length+.08,.06,1.395,iron,1.29)
    for(let a of [left,right]){
      ink.quad(p(a,v,.23),p(a,v,1.34),p(a,v+.9,1.34),p(a,v+.9,.23),0xffffff,art.rail)
      solid(a,v+.87,.07,.06,1.34,iron,.23)
      solid(a,v,.066,.91,1.37,iron,1.30)
      m.rod(p(a,v-.12,1.12),p(a,v-.67,.12),.071,iron,4)
    }
    if(!style.calm&&rand()<.82){
      const count=span>1.08&&rand()>.56?2:1
      for(let j=0;j<count;j++){
        const [x,y,z]=p(u+(j-.5*(count-1))*.82,v+.015,.89)
        stands.push({x,y,z,s,angle:angle+Math.PI+rand()*.4-.2})
      }
    }
  }
  function window(u,j,floor){
    const bottom=lobby+(floor-1)*h
    const deck=floor===1&&!style.calm&&(j+(style.phase||0))%2===0
    const ped=style.classic&&floor===1
    const arch=style.fan&&floor===levels-1
    const y=bottom+(deck?.10:.16*h),top=bottom+h-(arch?.85:ped?.8:.56)
    const r=Math.min(pitch*.265,(top-y)*.43,.84)
    const glass=style.dark?3+(rand()*5|0):rand()*8|0
    card('w'+glass,u,y,2*r,top-y,.101)
    for(let q of [-1,1]){
      pilaster(u+q*(r+.063),y,.126,top-y,.219,trim)
      if(ped||arch)solid(u+q*(r+.063),top-.105,.192,.135,.27,cornice)
      if(style.shutters&&j%3!==1)card('slats',u+q*(r+.324),y,.374,top-y,.117,style.shutters)
    }
    trimStrip(u,y-.10,2*r+.42,.11,.31,cornice)
    if(arch){
      card('fan',u,top-.035,2*r+.25,.95,.164)
    }else{
      trimStrip(u,top-.035,2*r+.36,.137,.25,trim)
      if(ped)pediment(u,top+.102,2*r+.51,.31,.25,cornice)
      else if(style.classic)solid(u,top-.107,.24,.31,.29,cornice)
    }
    if(deck)balcony(u,bottom+.12,Math.min(pitch*.39,1.28))
    else if(floor!==levels-1&&(j+floor*3+first)%7===2)card('flowers',u,y,.84,.65,.277)
  }
  // Doorway and pilasters continue up through the entablature. Group
  // paired bays on the larger buildings, and emphasize their corners.
  for(let j=0;j<=n;j++){
    const u=j*pitch
    if(j<n){
      shop(u+pitch/2,j)
      for(let k=1;k<levels;k++)window(u+pitch/2,j,k)
    }
    pilaster(u,.23,.42,lobby-.61,.325,trim)
    solid(u,0,.53,.43,.411,cornice)
    // A continuous fascia across two or more bays covers the capitals
    // of the posts in between. Let those stop just behind the lettering.
    const inside=Math.floor((j-1)*shops.length/n)===Math.floor(j*shops.length/n)
    solid(u,lobby-.56,.56,.24,inside?.337:.42,cornice)
    if(!j||j===n||style.order&&j%style.order===0){
      const a=j===0?.13:j===n?w-.13:u,r=style.order===1?.28:.42
      pilaster(a,lobby+.18,r,H-lobby-.65,.265,trim)
      if(style.classic)pilaster(a,lobby+.44,r*.55,H-lobby-1.23,.30,cornice)
      for(let y of [lobby+.15,H-.52]){
        solid(a,y,r+.15,.224,.37,cornice)
        solid(a,y+.14,r+.24,.11,.40,trim)
      }
    }
  }
  if(style.roof){
    const metal=style.roof
    const A=p(0,H+.145,.19),B=p(w,H+.145,.19),C=p(w-1.16,H+2.25,-2.6),D=p(1.16,H+2.25,-2.6)
    m.face('roof',A,B,C,D,metal,0,0,w,3.5)
    m.face('roof',D,C,p(w,H,-5.6),p(0,H,-5.6),metal,0,0,w,3.5)
    m.tri(A,D,p(0,H,-5.6),metal)
    m.tri(C,B,p(w,H,-5.6),metal)
    for(let j=1;j<n;j+=2){
      const u=j*pitch,y=H+.39
      solid(u,y,1.42,1.18,-.155,cornice,-1.72)
      card('w4',u,y+.068,1.12,1.04,-.12)
      solid(u,y+1.18,1.65,.113,.035,0x545764,-1.81)
    }
  }else{
    const high=H+.15
    for(let i=0;i<n;i++)card('baluster',(i+.5)*pitch,high,pitch,.74,.13,trim)
    solid(c,high+.71,w+.3,.134,.30,trim,-.16)
    for(let i=0;i<=n;i+=2){
      solid(pitch*i,high,.39,.84,.31,cornice,-.10)
      solid(pitch*i,high+.84,.53,.087,.36,trim,-.16)
    }
  }
  if(style.clock){
    const span=clamp(w*.42,4.68,6.9)
    solid(c,H,span,2.25,.46,wall,-.35)
    solid(c,H+2.14,span+.38,.17,.65,trim,-.36)
    pediment(c,H+2.31,span+.44,1.01,.38,cornice)
    for(let side of [-1,1])solid(c+side*(span-.46)/2,H+.13,.32,2,.59,trim)
    card('clock',c,H+.20,2.53,1.91,.501)
  }
}
