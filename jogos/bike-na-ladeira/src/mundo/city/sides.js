import {paste} from '../streetwear/afiches.js'
import {edges,occupied,sideline} from '../edges.js'
import {tint} from '../mesh.js'
import {angle,height,width,point,COURSES} from '../route.js'
import {random,mix} from '../math.js'

const railBlue=0x1e619d
const steel=0x596167
const gold=0xe9b247

// Street-facing point, local offset measured from the strip that the bars
// can touch. A positive inset is outside the riding lane.
export function edge(l,s,side,inset=0,h=0){
  const x=width(l,s)*.5*side
  const p=point(l,s,x+inset*side)
  return [p.x,height(l,s,x)+h,p.z]
}
export function viewer(l,s,side){
  return angle(l,s)-side*Math.PI/2
}
export function person(stands,pos,angle,s,pose='stand'){
  const [x,y,z]=pos
  stands.push({x,y,z,angle,s,pose})
}
export function stations(l,a,b,spacing){
  const out=[a]
  let last=a
  function add(s){
    const n=Math.ceil((s-last)/spacing)
    for(let j=1;j<=n;j++)out.push(mix(last,s,j/n))
    last=s
  }
  for(const [s] of COURSES[l].widths)if(s>a&&s<b)add(s)
  add(b)
  return out
}
function rail(m,l,side,start,end){
  const mesh=l?start===222||start===531:start===32||start===242||start===186||start===1220
  const paint=mesh?railBlue:l?0x176263:start===986?0x368270:0x305d74
  const marks=stations(l,start,end,1.8)
  let prev
  for(const [i,s] of marks.entries()){
    const p=(h,v=.047)=>edge(l,s,side,v,h)
    m.rod(p(-.025),p(1.02),.046,paint,7,true)
    m.box(p(.128),.137,.055,.12,steel,angle(l,s))
    if(i%4===0)m.rod(p(.84),p(.94),.05,gold,7)
    if(prev){
      m.rod(prev(1.026),p(1.026),.049,paint,8)
      m.rod(prev(.164),p(.164),.029,paint,5)
      m.face('concrete',prev(-4.84,.013),p(-4.84,.013),p(.116,.013),prev(.116,.013),0xe4dbd0,0,0,1.82,1.5)
      m.quad(prev(.116,.013),p(.116,.013),p(.116,.26),prev(.116,.26),0x9e9687)
      if(mesh){
        for(let j=1;j<7;j++){
          const y=.166+j*.124
          m.rod(prev(y),p(y),.005,0x737978,3)
        }
        const a=marks[i-1]
        for(let j=1;j<9;j++){
          const t=mix(a,s,j/9)
          m.rod(edge(l,t,side,.05,.16),edge(l,t,side,.05,1.025),.006,0x545756,3)
        }
      }else{
        m.rod(prev(.58),p(.58),.023,paint,5)
        m.rod(prev(.166),p(.98),.019,steel,4)
        m.rod(p(.166),prev(.98),.019,steel,4)
      }
    }
    prev=p
  }
}
const boards={
  30:[8,12,10],49:[5,1,13],94:[0],102:[13,16,19],161:[3,11],
  239:[17,6,14],338:[4],442:[4,14,11],474:[12,7,18],563:[10,15],
  650:[6,3,12],746:[7,17,18],930:[4,9,12],1220:[15,1,3],1289:[13,18],
  1308:[11,2,16,3,5],1366:[6,18,15],1385:[8,12,0],1510:[14]
}
const gallery={
  72:[10,3,7],124:[2,13],172:[9,18],210:[5],241:[11,4,12],253:[19,1],
  313:[17,0],339:[8],418:[14,10,3],443:[5,6],460:['peacock',16],476:[2,19],508:[7,'boats',1],
  544:[0,17],571:[11,5,16,2,8,14],618:[12,9,18,4],665:[10,16],766:[0,13],865:[3,15]
}
function panel(q,murals,id,a,b,c,d,col,l,r,s){
  if(typeof id==='string'){
    // Glazed panels use the smaller, course-specific texture built in
    // the patio pass. Retain the same vertices and orientation as paint.
    const row=q.glaze??=[]
    row.push([s,id,a,b,c,d,col,l,0,r,1])
  }else q.quad(a,b,c,d,col,murals.uv(id,l,0,r,1))
}
function masonry(l,side,e,m,q,murals,stands,marks){
  const art=(l?gallery:boards)[e.s],bank=e.kind==='bank'
  const rng=random(33017+e.s)
  const n=art?.length||Math.ceil((e.end-e.s)/9)
  for(let j=0;j<n;j++){
    const a=mix(e.s,e.end,j/n),b=mix(e.s,e.end,(j+1)/n)
    const top=bank?2.1:art?(e.s===102?3.9:Math.min(4.85,Math.max(3,(b-a)*.438))):1.48+rng()*2.19
    const face=art?'render':rng()<.64?'stone':rng()<.47?'brick':'block'
    const large=!art||art[j]<12||typeof art[j]==='string'
    const base=art?.[j]===18?.05:.15
    const panelHeight=large?top-.23-base:Math.min(top-.2,(b-a)*.44)
    const thick=.41
    const count=Math.ceil((b-a)*1.4)
    if(!art&&marks){
      const r=random(29857+e.s*137+j*9)
      if(r()<.69){
        const len=Math.min(b-a-.3,1.67+r()*1.81)
        const h=Math.min(len*.48,top-.54)
        const base=.28+r()*(top-.53-h)
        const p=(u,y)=>edge(l,side>0?b-u:a+u,side,.103,y)
        paste(marks,(a+b)*.5,p,count,b-a,Math.floor(r()*4),.14+(b-a-len-.29)*r(),len,base,h)
      }
    }
    const dark=tint(0xeee8df,.62)
    const finish=art?.[j]===16?0x73b9bf:art?.[j]===15?0xfdd362:0xefe9dd
    let last
    // Keep the paint approximately level even on a staircase by shearing
    // it half the grade and starting a new composition at each terrace.
    const slope=(sideline(l,b,side)-sideline(l,a,side))/(b-a)
    const lean=bank?0:Math.min(.52,Math.abs(slope)*(b-a)*.21)
    for(let i=0;i<=count;i++){
      const s=mix(a,b,i/count),u=i/count
      const p=(h,d=0)=>edge(l,s,side,d+.114,h)
      const cornice=top+lean*(u*2-1)
      const low=base+lean*2*u
      const high=low+panelHeight-lean
      if(last){
        const {p:P,s:S,top:T,low:L,high:H}=last
        const rise=sideline(l,s,side)-sideline(l,a,side)
        m.face(face,P(-1.38),p(-1.38),p(cornice),P(T),[dark,dark,finish,finish],S,rise-1.38,s,rise+cornice)
        m.face('stone',P(-.35,-.01),p(-.35,-.01),p(base,-.01),P(base,-.01),0xb6a99b,S,0,s,base+.35)
        m.face('render',P(T,-.036),p(cornice,-.036),p(cornice,thick+.05),P(T,thick+.05),0xa99a87,S,0,s,.54)
        m.quad(P(T-.115,-.038),p(cornice-.115,-.038),p(cornice,-.036),P(T,-.036),0x948979)
        m.face('block',P(-.39,thick),p(-.39,thick),p(cornice,thick),P(T,thick),0xc0bdb2,S,0,s,T+.39)
        if(art){
          const pa=P(L,-.019),pb=p(low,-.019),pc=p(high,-.019),pd=P(H,-.019)
          const x=(i-1)/count
          if(side<0)panel(q,murals,art[j],pa,pb,pc,pd,[0xbcbbb4,0xbcbbb4,0xffffff,0xffffff],x,u,s)
          else panel(q,murals,art[j],pb,pa,pd,pc,[0xbbbcb8,0xbbbcb8,0xffffff,0xffffff],1-u,1-x,s)
        }
      }
      if(i===0||i===count){
        m.face('render',p(-.7),p(-.7,thick),p(cornice,thick),p(cornice),0xaaa293,0,0,thick,cornice+.7)
        if(i===0&&j>0){
          m.rod(p(-.05,-.038),p(cornice,-.038),.044,steel,7)
          for(const v of [.41,1.9])m.box(p(v,-.045),.092,.052,.096,0xb5b0a7,angle(l,s))
        }
      }
      if(i===count-3&&rng()<.42&&s>120){
        person(stands,p(cornice+.1,.14),viewer(l,s,side),s,'sit')
        if(rng()<.71){
          const prev=mix(a,b,(i-1)/count)
          person(stands,edge(l,prev,side,.254,cornice+.1),viewer(l,prev,side),prev,'sit')
        }
      }
      last={p,s,top:cornice,low,high}
    }
  }
}
export function sides(l,batch,paint,murals,stands,marks){
  for(const side of [-1,1])for(const e of edges(l,side)){
    if(occupied(e.kind))continue
    const m=batch(e.s)
    if(e.kind==='rail')rail(m,l,side,e.s,e.end)
    if(e.kind==='stone'||e.kind==='mural'||e.kind==='bank')
      masonry(l,side,e,m,paint(e.s),murals,stands,marks)
  }
}
