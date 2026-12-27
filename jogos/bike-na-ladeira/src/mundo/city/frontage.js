import {paste} from '../streetwear/afiches.js'
import {edges,occupied} from '../edges.js'
import {person,viewer} from './sides.js'
import {bend,width,height,point,COURSES} from '../route.js'
import {ground,bed} from '../ground.js'
import {tint} from '../mesh.js'
import {random,mix,clamp} from '../math.js'
import {siding,zinc} from './town.js'
import {roomKind} from './rooms.js'

const steel=0x393e3e
const faded=[0xe7dfc6,0xd7d7c3,0xf4ebd1,0xdedbd4,0xf6e9cf,0x819b7c,0xb1b7b4,0x4d828b,0x9b523b]
const fabric=[0x32bfc0,0xefeed9,0xd84740,0xf8c634,0x28395e,0x5a84a5,0xffebdb,0x669f7a,0xcf6285,0xe99273]
const villas=[0x62b7b2,0xd88e76,0x397b97,0xf7ba54,0x749ec0,0xb96149,0xeb9266,0x97b49e,0x295771,0xe2b08c]
const workshops=[0xffb835,0x088c9b,0x257294,0xd53d30,0xd52d61,0x633565,0x288d68,0xe16426,0x4caeaa]

// A local front is viewed from the street. u goes from left to right,
// z comes towards the viewer. A jamb or sill has its own lit returns.
function details(m,P){
  const tile=(kind,u,v,w,h,d,col)=>m.face(kind,P(u,v,d),P(u+w,v,d),P(u+w,v+h,d),P(u,v+h,d),col,u,v,u+w,v+h)
  const quad=(u,v,w,h,d,col,kind)=>m.quad(P(u,v,d),P(u+w,v,d),P(u+w,v+h,d),P(u,v+h,d),col,undefined,kind)
  function ledge(u,v,w,h,d,col,start=.001){
    const a=P(u,v,start),b=P(u+w,v,start),c=P(u+w,v+h,start),e=P(u,v+h,start)
    const f=P(u,v,d),g=P(u+w,v,d),j=P(u+w,v+h,d),k=P(u,v+h,d)
    m.quad(f,g,j,k,col)
    m.quad(k,j,c,e,col)
    m.quad(a,b,g,f,tint(col,.72));m.quad(a,f,k,e,col);m.quad(g,b,c,j,col)
  }
  return {tile,quad,ledge}
}

function balcony(m,P,center,w,y,facade,railColor,rng,stands){
  const {ledge}=details(m,P)
  const l=center-w*.5,r=center+w*.5,front=.84
  ledge(l,y-.14,w,.14,front+.05,tint(facade.trim,.84))
  for(const x of [l+.13,r-.13]){
    m.rod(P(x,y-.76,.035),P(x,y-.11,.76),.052,steel,4)
    m.rod(P(x,y,.02),P(x,y+.92,.02),.023,steel,5)
    m.rod(P(x,y+.91,.02),P(x,y+.91,front),.028,railColor,5)
    m.rod(P(x,y+.11,.02),P(x,y+.11,front),.021,railColor,4)
  }
  const n=Math.ceil(w/.17)
  for(let i=0;i<=n;i++){
    const u=mix(l+.13,r-.13,i/n),thick=!i||i===n
    m.rod(P(u,y,front),P(u,y+.91,front),thick?.026:.016,railColor,4)
  }
  for(const h of [.11,.91])m.rod(P(l+.1,y+h,front),P(r-.1,y+h,front),.031,railColor,6)
  if(rng()<.79){
    const {facing,s}=facade
    const z=.43
    person(stands,P(center-.16,y,z),facing,s)
    if(w>2.8&&rng()<.65)person(stands,P(center+.63,y,z),facing,s)
  }
  if(w>2.6&&rng()<.54){
    const x=center-w*.41
    const color=fabric[rng()*fabric.length|0]
    m.quad(P(x,y+.14,.933),P(x+.46,y+.22,.92),P(x+.51,y+.95,.86),P(x+.02,y+.95,.85),[tint(color,.8),color,color,color])
  }
}

function windowBay(m,P,u,v,w,h,facade,rng,grille=false,occupied=false){
  const {ledge,quad}=details(m,P),{trim,old}=facade
  const l=u-w/2,r=u+w/2
  const jamb=old?.088:.061
  const edge=tint(trim,.57)
  // Recess, putty, glass and a reflection near the skyward edge.
  quad(l-.105,v-.087,w+.19,h+.19,.012,edge)
  const tone=rng()<.54?0x28404c:0x172935
  // One warm room on the downhill end lights the narrow approach to
  // the house, just before the dark doorway comes into view.
  const room=facade.passage&&u>2&&v<1?'copper':roomKind(P(l,v,.022))
  quad(l,v,w,h,.022,[0x111c23,0x12222a,tone,tone],room)
  if(!occupied){
    quad(l,v+h*.51,w,h*.44,.024,[tone,tone,0x608299,0x7792a3],room+'Upper')
    if(rng()<.49){
      const cloth=rng()<.64?0xb8b39e:0xb47964
      const x=l+w*rng()*.68
      m.quad(P(x,v,.027),P(x+.17,v,.027),P(x+.32,v+h,.027),P(x-.12,v+h,.027),[cloth,tint(cloth,.51),cloth,cloth])
    }
  }
  for(const a of [l-jamb,r])ledge(a,v-jamb,jamb,h+2*jamb,.069,trim)
  for(const a of [v-jamb,v+h])ledge(l-jamb,a,w+2*jamb,jamb,.075,trim)
  if(!occupied){
    const n=old||w>1.34?3:2
    for(let i=1;i<n;i++)quad(l+i*w/n-.013,v,.036,h,.055,tint(trim,.85))
    const middle=old?h*.72:h*.48
    quad(l,v+middle,w,.044,.059,trim)
    if(old)quad(l,v+h*.36,w,.03,.058,trim)
  }
  ledge(l-.13,v-.137,w+.26,.077,.14,old?trim:tint(trim,.83))
  if(old)ledge(l-.155,v+h+.062,w+.31,.124,.18,trim)
  if(grille){
    for(let i=0;i<8;i++){
      const x=mix(l-.01,r+.01,i/7)
      m.rod(P(x,v-.05,.102),P(x,v+h+.045,.102),.013,steel,4)
    }
    for(const z of [.14,.78])m.rod(P(l-.05,v+h*z,.103),P(r+.05,v+h*z,.103),.019,steel,4)
  }
}

function door(m,P,u,v,facade,rng,wide){
  const {quad,tile,ledge}=details(m,P),r=wide?1.32:.49
  const shade=facade.trim
  const color=rng()<.35?0x30576b:rng()<.5?0x843b27:0x305c4c
  // On the downhill end of a stepped house an entrance can be well
  // above the footway. Where stairs won't fit, this bay is a window.
  // Use its own seed so the rest of the block keeps its layout.
  const close=facade.offset<.38
  const room=close?.108:Math.min(facade.offset-.29,1.97)
  const rise=v-facade.grade(u,Math.min(room,.49))
  if(rise<-.49||rise>(close?.43:.55+room*.73)){
    windowBay(m,P,u,v+.76,wide?2.27:1.16,1.39,facade,random(Math.floor(facade.s*1407)),true)
    return
  }
  quad(u-r-.136,v-.04,2*r+.272,2.39,.014,0x292526)
  if(wide){
    tile('sheet',u-r,v,2*r,2.24,.032,color)
    for(let i=0;i<3;i++)quad(u-r,v+.12+i*1.003,2*r,.044,.042,0x303c42)
    quad(u-.025,v,.06,2.23,.056,steel)
  }else{
    tile('boards',u-r,v,2*r,2.17,.032,color)
    for(let i=0;i<3;i++){
      const y=v+.16+i*.61
      quad(u-.364,y,.726,.51,.036,0x152229)
      if(i<2)quad(u-.336,y+.032,.675,.454,.04,tint(color,1.21))
      else for(let j=0;j<4;j++)quad(u-.31+j*.165,y+.01,.016,.5,.045,steel)
    }
    m.rod(P(u+.334,v+1.03,.04),P(u+.334,v+1.03,.101),.037,0xdfb158,6,true)
    quad(u-.43,v+2.04,.86,.155,.042,0x2b383c)
  }
  for(const x of [u-r-.102,u+r])ledge(x,v,.102,2.235,.112,shade)
  ledge(u-r-.14,v+2.215,2*r+.28,.113,.127,shade)
  if(close){
    ledge(u-r-.14,v-.14,2*r+.28,.15,.108,0xa08d7b)
    return
  }
  const n=clamp(Math.ceil(rise/.178),1,1+Math.floor((room-.34)/.25))
  const left=u-r-.14,right=u+r+.14
  const depth=.31+(n-1)*.25
  const foot=Math.min(v-.21*n,facade.grade(left,depth),facade.grade(right,depth))-.43
  const last=v-.17*n
  m.face('block',P(left,foot,depth),P(right,foot,depth),P(right,last,depth),P(left,last,depth),
    0xad9f8a,left,foot,right,last)
  for(const x of [left,right])m.face('block',P(x,foot),P(x,foot,depth),P(x,last,depth),P(x,last),
    0xada18e,0,foot,depth,last)
  for(let i=0;i<n;i++)ledge(left-.025,v-.17*(i+1),right-left+.05,.18,.34+.25*i,i%2?0xa89985:0xb1a491)
}

function awning(m,P,x,v,w,color){
  const n=Math.max(6,Math.floor(w/.235))
  for(let j=0;j<n;j++){
    const l=x-w*.5+w*j/n,r=l+w/n
    const c=j%2===0?color:0xfff0cc
    m.quad(P(l,v-.22,.68),P(r,v-.22,.68),P(r,v,.015),P(l,v,.015),c)
    m.quad(P(l,v-.34,.68),P(r,v-.34,.68),P(r,v-.22,.68),P(l,v-.22,.68),tint(c,.86))
  }
  for(const side of [-1,1])m.rod(P(x+side*(w*.5-.053),v-.58,.015),P(x+side*(w*.5-.053),v-.22,.64),.018,steel)
}

function wash(m,P,w,v,rng){
  const begin=P(-w*.43,v,.036),end=P(w*.43,v-.17,1.28)
  m.rod(P(w*.43,v-.2,.018),end,.021,0x69533c)
  const point=t=>[mix(begin[0],end[0],t),mix(begin[1],end[1],t)-Math.sin(Math.PI*t)*.146,mix(begin[2],end[2],t)]
  const count=Math.min(9,Math.ceil(w/.69))
  const down=(p,h,d)=>[p[0]+d,p[1]-h,p[2]+.03]
  for(let j=0;j<count;j++){
    m.rod(point(j/count),point((j+1)/count),.008,steel,3)
    const a=point((j+.15)/count),b=point((j+.86)/count)
    const c=fabric[rng()*fabric.length|0],h=.36+rng()*.57
    const k=point((j+.49)/count)
    m.quad(down(a,h,.09),down(k,h+.034,-.03),k,a,[tint(c,.82),c,c,c])
    m.quad(down(k,h+.034,-.03),down(b,h*.86,.07),b,k,[c,tint(c,.88),c,c])
    m.box(a,.035,.061,.025,0xdeb074)
    m.box(b,.035,.061,.025,0xdeb074)
  }
}

export function facade(m,P,w,H,f,rng,stands){
  const {quad,tile,ledge}=details(m,P)
  const pick=a=>a[rng()*a.length|0]
  const levels=f.levels,trim=f.trim,h=H/levels
  const cols=Math.max(2,Math.round(w/(f.old?2.05:2.32)))
  const step=w/cols,entry=rng()<.5?0:cols-1
  const wide=f.garage&&w>5.6
  for(let j=0;j<levels;j++){
    const base=h*j
    if(j>0)ledge(-w/2,base-.13,w,.125,.12,f.old?trim:tint(f.paint,.82))
    const deck=j>0&&rng()<.36&&w>4.4
    const center=step*(rng()<.5?1:-1)*(cols>2?.5:0)
    const big=deck&&rng()<.51
    for(let i=0;i<cols;i++){
      const x=(i-(cols-1)*.5)*step
      if(!j&&i===entry&&!f.noDoor){
        door(m,P,x+(wide?(entry===0?.4:-.4):0),0,f,rng,wide)
        if(rng()<.35&&f.offset>.5)awning(m,P,x,2.68,wide?3.24:Math.min(step,1.92),pick(fabric))
      }else{
        if(!j&&wide&&Math.abs(i-entry)===1)continue
        const occupied=!deck&&j>0&&rng()<.097
        const pane=Math.min(step*.62,f.old?.95:1.45)
        windowBay(m,P,x,base+(occupied?.67:.84),pane,f.old?1.77:1.23+rng()*.24,f,rng,!j&&rng()<.67,occupied)
        if(occupied)person(stands,P(x,base+.76,.18),f.facing,f.s,'sit')
      }
    }
    if(deck)balcony(m,P,big?0:center,big?w-.52:Math.min(w*.66,3.5),base,f,pick([steel,trim,0x204045]),rng,stands)
    else if(j>=1&&rng()<.21)wash(m,P,w,base+1.72,rng)
  }
  if(w>4.5){
    const x=-w*.5+.124
    m.rod(P(x,-.48,.071),P(x,H,.071),.047,0x636764,6,true)
    for(let y=.51;y<H;y+=1.42)ledge(x-.07,y,.146,.045,.127,0xb5b3a4)
    if(rng()<.58){
      ledge(x+.16,1.18,.33,.48,.136,0x76766a)
      quad(x+.21,1.33,.231,.19,.139,0x232e32)
      quad(x+.27,1.4,.11,.058,.145,0xccc6ae)
      m.rod(P(x+.32,1.66,.06),P(x+.32,H-.02,.06),.02,0x303738,4)
    }
  }
  ledge(-w*.5,H-.14,w,.14,.16,f.old?0xefdfc3:trim)
}

function house(l,side,a,b,offset,base,depth,rng,stands,m,trimBatch,style,marks){
  const w=b-a,s=(a+b)*.5
  const pick=a=>a[rng()*a.length|0]
  const close=offset<.2
  const upper=l&&(close||s<173||s>274&&s<327||s>398&&s<509||s>575)
  const old=style==='plaza'||s>1430||upper&&s>575
  const paint=old?pick([0xc79864,0xe0d3ae,0xe0b376,0xc78269,0x7db4af,0xb6a392,0xd5ad64]):
    upper?pick(s>320&&s<532?workshops:villas):pick(siding)
  const H=old?3.58:upper?3.22:2.91
  const levels=old?(s>1668||l&&s>666?3:2)+(rng()<.28):
    upper?(s>187&&s<210||s>412&&s<477&&rng()<.44?1:2)+(rng()<.19):rng()<.39?1:2+(rng()<.28)
  const top=H*levels
  const trim=old?0xf4e1bd:upper?0xffefd7:pick(faded)
  const facing=viewer(l,s,side)
  const uToS=u=>s-side*u
  const p=(u,y,d=0)=>{
    const station=uToS(u)
    const x=side*(width(l,station)*.5+offset-d)
    const k=point(l,station,x)
    return [k.x,base+y,k.z]
  }
  const mat=old?'render':upper?rng()<.63?'boards':'sheet':s>101&&s<122?'sheet':rng()<.61?'sheet':pick(['boards','render','sheet'])
  const roof=pick(zinc)
  const n=Math.ceil(w/(Math.abs(bend(l,s,3))>.025?.51:1.1))
  const girder=old?.17:.11
  for(let i=0;i<n;i++){
    const x=w*(i/n-.5),r=x+w/n
    const A=p(x,-3.71),B=p(r,-3.71),C=p(r,-.1),D=p(x,-.1)
    m.face(style==='step'?'stone':'block',A,B,C,D,0xaaa39a,x,0,r,3.61)
    m.face(mat,D,C,p(r,top),p(x,top),[tint(paint,.81),tint(paint,.81),paint,paint],x,0,r,top+.1)
    m.face(mat,p(x,-3.7,-depth),p(r,-3.7,-depth),p(r,top,-depth),p(x,top,-depth),
      tint(paint,.84),x,0,r,top+3.7)
    const high=top+(old?.04:.75)
    m.face('roof',p(x,top,girder),p(r,top,girder),p(r,high,-depth),p(x,high,-depth),roof,x,0,r,depth)
    m.face('sheet',p(x,top-.3,-depth),p(r,top-.3,-depth),p(r,high,-depth),p(x,high,-depth),paint,x,0,r,1)
    m.quad(p(x,top-.14),p(r,top-.14),p(r,top+girder,girder),p(x,top+girder,girder),trim)
    m.rod(p(x,top+.035,girder),p(r,top+.035,girder),.041,0x554b3f,5)
    if(i===0||i===n-1)trimBatch.rod(p(i===0?x:r,-.29,.012),p(i===0?x:r,top,.012),.055,trim,4)
  }
  for(const u of [-w/2,w/2]){
    const h=top+(old?.04:.75)
    m.face(mat,p(u,-3.7,0),p(u,-3.7,-depth),p(u,h,-depth),p(u,top),[tint(paint,.6),tint(paint,.6),paint,paint],0,0,depth,top+3.7)
    m.rod(p(u,top,girder),p(u,h,-depth),.062,trim,4)
  }
  if(!old&&m.positions){
    const gables=m.gables??=[]
    const u=side*w/2
    gables.push({s:a,side,front:p(u,0),back:p(u,0,-depth),top})
  }
  const grade=(u,d)=>{
    if(close)return height(l,uToS(u))-base
    const [x,,z]=p(u,0,d)
    return ground(l,x,z)-base
  }
  if(close&&marks){
    // Partial basements are common on cross-slopes. Check the uphill
    // edge first so a descending walkway never cuts through the paint.
    const r=random(Math.round(s*7419))
    const reach=(w*.5-.19),len=Math.min(w*.58,1.34+r()*2.31)
    const end=side>0?-reach:reach,start=side>0?end:end-len
    const h=Math.min(len*.52,-grade(end+side*len,0)-.282)
    if(h>.45&&r()<.83){
      const P=(u,y)=>p(u-w*.5,y,.008)
      paste(marks,s,P,n,w,Math.floor(r()*4),w*.5+start,len,-.167-h,h)
    }
  }
  if(upper){
    // The shared glass atlas belongs to the later patios pass. Keep
    // these local frames on their batches only until it can fill them.
    const row=m.alegre??=[]
    const key=Math.floor(s*6833)+side,stepped=style==='step'
    // Most of these façades are planar. Only subdivide their fascia and
    // glazing where a bend or a taper in the street would cut the wall.
    let segment=w
    const L=p(-w*.5,0),R=p(w*.5,0)
    for(let i=1;i<n;i++){
      const a=p(w*(i/n-.5),0)
      if(Math.hypot(a[0]-mix(L[0],R[0],i/n),a[2]-mix(L[2],R[2],i/n))<.002)continue
      segment=Math.abs(bend(l,s,4))>.013?.48:1.08
      break
    }
    row.push({side,s,p,w,H:top,paint,levels,facing,grade,offset,stepped,key,
      segment,shop:old&&!stepped})
  }else{
    const f={s,offset,paint,old,trim,levels,facing,grade,garage:rng()<.29,noDoor:style==='step'&&rng()<.57}
    const entrance=COURSES[l].house.s
    f.passage=close&&side<0&&a<entrance-10&&b>entrance-10
    facade(trimBatch,p,w,top,f,rng,stands)
  }
  if(!close&&rng()<.27&&depth>2.9){
    const u=w*.2
    const color=pick([0x444848,0x23426b,0x98a3a1,0x323b3d])
    const y=top+.24
    m.rod(p(u,y-.24,-2),p(u,y+1.36,-2),.62,color,10,true,.59)
    for(const v of [.42,.83,1.25])m.rod(p(u,y+v,-2),p(u,y+v+.08,-2),.646,tint(color,.79),10,true)
    m.rod(p(u,y+1.33,-2),p(u,y+1.47,-2),.3,0x343434,9,true)
    m.rod(p(u+.62,y+.14,-2),p(u+.62,y+1.45,-2),.035,0xb9b8a5,5)
  }
  if(rng()<.32&&depth>1.8){
    const h=top+2.9,x=w*.32
    m.rod(p(x,top,-1.14),p(x,h+.49,-1.14),.024,steel)
    m.rod(p(x-.72,h,-1.14),p(x+.72,h,-1.14),.018,0x666564)
    for(let j=-3;j<=3;j++)m.rod(p(x+j*.2,h,-.86),p(x+j*.2,h,-1.42),.016,0x535757,4)
  }
}

// A frontage in a surveyed block should decorate the existing building.
// Here we only add the buildings which are missing right at the road.
const open=[[0,15],[71,90],[117,159],[278,289],[341,407],[480,503],[517,527],[587,613],
  [622,663],[796,864],[941,965],[990,1013],[1030,1118],[1180,1221],[1242,1261],[1312,1356],
  [1446,1486],[1491,1651],[1660,1750]]
function empty(l,s,side){
  if(l)return s<47||side===1&&s<82||s>168&&s<219||s>322&&s<402||s>500&&s<572||
    s>705&&s<769||s>864
  if(open.some(([a,b])=>s>a&&s<b))return true
  return side<0&&s>868&&s<1040
}
export function frontages(l,core,detail,stands,marks){
  // Independent sides preserve the opposite frontage when a block changes.
  for(const side of [-1,1]){
    const sideRng=random(side===-1?57123:4012660379)
    for(const e of edges(l,side)){
      if(['home','hut','square','rail'].includes(e.kind))continue
      const rng=l?random(Math.floor(127*e.s)+side*75691+146188):sideRng
      const close=e.kind==='front',stepped=['stone','mural','bank'].includes(e.kind)
      const n=Math.max(1,Math.round((e.end-e.s)/(6.45+rng()*2.7)))
      for(let j=0;j<n;j++){
        const a=mix(e.s,e.end,j/n),b=mix(e.s,e.end,(j+1)/n),s=(a+b)*.5
        if(!close&&(empty(l,s,side)||rng()<(occupied(e.kind)?.15:.23)))continue
        const off=close?(l?.186:.138):stepped?.9+rng()*1.61:e.kind==='deck'?4.21+rng():3.36+rng()*1.17
        let radius=1e4
        for(let i=a;i<b;i+=.45){
          const k=bend(l,i,1)*side
          if(k>0)radius=Math.min(radius,1/k-width(l,i)*.5-off)
        }
        if(!close&&radius<2)continue
        const depth=clamp(radius*.81,.48,3.14+rng()*3.3)
        const p=point(l,s,side*(width(l,s)*.5+off))
        const y=ground(l,p.x,p.z)
        const base=close?Math.max(height(l,a),height(l,b))+.09:
          Math.max(y,bed(l,s))+(stepped?1.83+.92*rng():.11)
        house(l,side,a,b,off,base,depth,rng,stands,core(s),detail(s),stepped?'step':'street',marks)
      }
    }
  }
}
