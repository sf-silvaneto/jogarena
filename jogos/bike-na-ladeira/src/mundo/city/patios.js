import {bocaccio} from './bocaccio.js'
import {local,tint} from '../mesh.js'
import {ground} from '../ground.js'
import {random,clamp,mix} from '../math.js'
import {person} from './sides.js'
import {panes} from '../plaza/glass.js'
import {district} from './alegre/index.js'

const bone=0xf6edda,iron=0x31404a,ebony=0x242732,blue=0x146798
const linen=[0xfff5d6,0xf25931,0xffcc32,0x1d4963,0x99ddd1,0xebece4,0xbd385e]

// An exposed end may be the most prominent face of a house coming down
// from the hill. Build in a frame on that plane, with depth into the yard.
function end(ctx,s,[x,z],[u,v],y,H){
  const yaw=Math.atan2(v-z,u-x),w=Math.hypot(u-x,v-z)
  const p=local([x,y,z],yaw)
  const m=ctx.walls(s),d=ctx.detail(s),q=ctx.print(s)
  const art=(id,l,h,b,t,f,c=0xffffff)=>q.quad(p(l,h,f),p(l+b,h,f),p(l+b,h+t,f),p(l,h+t,f),c,ctx.art[id])
  const face=(id,l,h,b,t,f,c)=>m.face(id,p(l,h,f),p(l+b,h,f),p(l+b,h+t,f),p(l,h+t,f),c,l,h,l+b,h+t)
  const block=(l,h,b,t,f,c,a=.005)=>m.box(p(l+b*.5,h+t*.5,(a+f)*.5),b,t,f-a,c,yaw)
  const rod=(a,b,r,c=iron)=>d.rod(p(...a),p(...b),r,c,4)
  const fan=(l,h,f,pose)=>person(ctx.stands,p(l,h,f),yaw+Math.PI,s,pose)
  const soil=(l,f)=>{const [x,,z]=p(l,0,f);return ground(ctx.line,x,z)-y}
  return {w,H,m,d,q,p,yaw,art,face,block,rod,fan,soil,ctx}
}

function sash(F,x,y,w,h,idx,trim=bone,grille=false){
  const {art,face,rod,block}=F,l=x-w*.5
  face('plain',l-.11,y-.12,w+.22,h+.26,.027,tint(trim,.64))
  face('plain',l-.083,y-.075,w+.166,h+.16,.038,trim)
  art('w'+(idx&7),l,y,w,h,.055)
  block(l-.16,y-.114,w+.32,.086,.163,trim)
  if(grille){
    for(let i=0;i<=6;i++){
      const u=l+w*i/6
      rod([u,y-.03,.094],[u,y+h+.06,.094],.018)
    }
    for(const v of [y+.19,y+h-.24])rod([l-.044,v,.104],[l+w+.044,v,.104],.025)
  }
}

function drying(F,x,y,w,z,index){
  const {p,rod,d}=F,n=Math.floor(w/.68)
  for(const u of [x,x+w])rod([u,y,0],[u,y,z],.027)
  const at=t=>[x+t*w,y-.19*Math.sin(Math.PI*t),z]
  for(let i=0;i<n;i++){
    rod(at(i/n),at((i+1)/n),.009)
    const k=(i+index)%linen.length,c=linen[k],h=.43+(k%3)*.2
    const a=at((i+.11)/n),b=at((i+.53)/n),e=at((i+.92)/n)
    const l=p(a[0]+.06,a[1]-h,z+.14),r=p(e[0]+.08,e[1]-h-.02,z+.08),mid=p(b[0]-.05,b[1]-h+.022,z+.04)
    d.quad(l,mid,p(...b),p(...a),[c,tint(c,.75),c,c])
    d.quad(mid,r,p(...e),p(...b),[tint(c,.75),c,c,c])
  }
}

function balcony(F,x,y,w,c,people=false){
  const {block,rod,art,fan,q,p,ctx}=F
  block(x,y-.163,w,.163,1.064,bone)
  for(const u of [x+.08,x+w-.08]){
    rod([u,y-.87,.02],[u,y-.13,.89],.058)
    rod([u,y,.99],[u,y+.91,.99],.03,c)
    rod([u,y+.91,.03],[u,y+.91,.99],.03,c)
    q.quad(p(u,y,.03),p(u,y,1),p(u,y+.904,1),p(u,y+.904,.03),0xffffff,ctx.art.rail)
  }
  const n=Math.ceil(w/1.64)
  for(let j=0;j<n;j++)art('rail',x+w*j/n,y,w/n,.9,1)
  rod([x,y+.91,1],[x+w,y+.91,1],.039,c)
  if(people){
    fan(x+.63,y,.54)
    if(w>3.17)fan(x+1.55,y,.59)
  }else{
    block(x+.23,y+.43,1.14,.19,1.17,0xb65a38,.94)
    art('flowers',x+.24,y+.42,1.11,.95,1.18)
  }
}

// A painted sun and tern above the Jovellanos crossing. Individual wedges
// on the ribbed wall keep the silhouette crisp from the takeoff.
function gull(F){
  const {m,p,w,H,face,block,art}=F
  const ink=0x112e4a,sun=0xff742a,ivory=0xfff4c5,sea=0x0695ac
  const P=(x,y,z)=>p(.28+(w-.56)*x/100,2.69+(H-2.88)*y/137,z)
  const tri=(c,z,a,b,d)=>m.tri(P(...a,z),P(...b,z),P(...d,z),c)
  const kite=(c,z,a,b,d,e)=>m.quad(P(...a,z),P(...b,z),P(...d,z),P(...e,z),c)
  face('sheet',.24,2.61,w-.48,H-2.73,.022,ink)
  for(let i=0;i<32;i++){
    const arc=j=>[53+38*Math.cos(j*Math.PI/16),84+38*Math.sin(j*Math.PI/16)]
    tri(i<16?0xffac24:sun,.04,[53,84],arc(i),arc(i+1))
  }
  for(let j=0;j<3;j++){
    const y=46-j*14
    kite(j===1?ivory:0x40cfbd,.068,[0,y],[37,y-6],[100,y+11],[100,y+14])
    kite(j===2?blue:sea,.07,[0,y-5],[37,y-10],[87,y+4],[0,y-1])
  }
  const body=(x,y,sc,depth,c)=>{
    const a=(u,v)=>[x+u*sc,y+v*sc]
    tri(c,depth,a(-48,30),a(-12,-6),a(-18,22))
    tri(c,depth,a(-18,22),a(-12,-6),a(5,-9))
    tri(c,depth,a(1,-11),a(17,13),a(46,18))
    tri(c,depth,a(1,-11),a(0,-1),a(17,13))
    kite(c,depth,a(-23,-2),a(-4,-15),a(15,0),a(7,5))
    tri(c,depth,a(-22,-2),a(-31,-17),a(3,-8))
  }
  body(49,85,1,.086,ink)
  body(49,88,.95,.104,ivory)
  tri(0xd5dfc9,.113,[14,110],[33,90],[41,83])
  tri(0xc43428,.116,[60,90],[72,85],[61,85])
  tri(ink,.118,[55,89],[57,87],[55,86])
  body(25,65,.25,.114,ivory)
  body(72,30,.31,.115,ink)
  face('block',.25,-3.65,w-.5,6.24,.026,0xcbbaa6)
  const base=.42
  art('tag1',.8,base,w-1.6,2.42-base,.051)
  block(.51,2.38,w-1.02,.18,.33,bone)
  landing(F,.27,base-.08,w-.31,1.83)
  block(.69,base-.11,w-1.38,.11,.51,0xb7a994)
  for(const l of [.68,w-.77])block(l,base,.09,2.41-base,.15,iron)
}

function home(F,id){
  const {w,H,face,block,rod,art,soil}=F,n=Math.round(H/2.91)
  const trim=id===-161||id===266?0xffd261:bone
  face('stone',.24,-3.64,w-.48,3.7,.018,0xc9bba9)
  const a=id>0?w-.31:.31
  rod([a,-.6,.12],[a,H+.38,.12],.062,trim)
  for(let j=0;j<n;j++){
    const y=2.91*j
    block(.28,y,w-.56,.125,.132,trim)
    const deck=j===n-1&&n>1&&w>4.61&&id!==-16
    const cols=w>4.17?2:1
    for(let i=0;i<cols;i++){
      const center=w*(cols===1?.5:.293+i*.414)
      const full=deck&&i===0
      sash(F,center,y+(full?.22:.85),cols===1?1.57:1.26,full?2.07:1.39,id+j*2+i,trim,!j)
    }
    if(deck)balcony(F,.47,y+.11,w-.94,id===-406?blue:iron,true)
    else if(j>0&&w>4)drying(F,.36,y+2.45,w-.72,.96,Math.abs(id))
    else if(j===0&&n>1)art('flowers',w*.5-.74,y+.68,1.5,.83,.21)
  }
  if(soil(w*.5,.55)<-.27)block(.32,-.14,w-.64,.18,.33,0xb2a390)
}

// The frontage batches retain the uphill end planes until flush.
// Signed chainage selects the street side.
function gables(ctx){
  const targets=new Set([16,49,90,-94,-161,161,216,266,396,-406,538,-624,728,1220,1293])
  const batches=new Set()
  for(const id of targets)for(const offset of [2,6])batches.add(ctx.walls(Math.abs(id)+offset))
  for(const batch of batches){
    for(const {s,side,front,back,top} of batch.gables||[]){
      const a=[front[0],front[2]],b=[back[0],back[2]]
      const id=side*Math.round(s)
      if(!targets.has(id)||Math.hypot(a[0]-b[0],a[1]-b[1])<3)continue
      targets.delete(id)
      const F=end(ctx,s,side<0?b:a,side<0?a:b,front[1],top)
      if(id===396)gull(F)
      else home(F,id)
    }
  }
}

// The door landing is level even on the steeper plots. Its stone plinth
// and the steps at the gate run down far enough to meet the shaped ground.
function landing(F,l,y,w,depth,front=0){
  const {m,p,soil}=F,z=front+depth,r=l+w
  const y0=Math.min(soil(l,z),soil(r,z),soil(l,front),soil(r,front),y)-.74
  m.face('tile',p(l,y,z),p(r,y,z),p(r,y,front),p(l,y,front),0xe8dfd5,0,0,w,depth)
  m.face('stone',p(l,y0,z),p(r,y0,z),p(r,y,z),p(l,y,z),0xc5c0ba,0,0,w,y-y0)
  for(const x of [l,r])
    m.face('stone',p(x,y0,z),p(x,y0,front),p(x,y,front),p(x,y,z),0xccc0ad,0,0,depth,y-y0)
}

function stairs(F,l,y,w,z){
  const {soil,block,rod}=F
  const top=y
  let n=0
  while(y>soil(l+w*.5,z)-.08&&n<15){
    y-=.17
    const foot=Math.min(soil(l,z),soil(l+w,z),y-.21)-.39
    block(l,foot,w,y-foot,z+.306,n%2===0?0xb8aba0:0xc5bfb1,z-.018)
    n++
    z+=.29
  }
  if(n>4)for(const x of [l+.05,l+w-.05]){
    rod([x,y,z-.21],[x,y+.93,z-.21],.037,blue)
    rod([x,top,z-.29*n],[x,top+.93,z-.29*n],.037,blue)
    rod([x,y+.93,z-.21],[x,top+.93,z-.29*n],.041,blue)
  }
}

// Sliding panes in the shared stairwells and the workshop clerestory.
function clerestory(F,x,y,w,h,c,z=0){
  const {face,block}=F
  const n=Math.ceil(w/.67)
  face('plain',x-.088,y-.088,w+.176,h+.176,z+.042,c)
  for(let i=0;i<n;i++){
    const shade=i%3===0?0x497684:0x739298
    face('plain',x+i*w/n,y,w/n-.045,h,z+.064,[0x192634,0x242f3d,shade,tint(shade,1.2)])
  }
  block(x-.13,y-.123,w+.26,.122,.162,c)
  for(const k of [.31,.78])face('plain',x,y+h*k,w,.049,z+.074,c)
}

function apartment(F){
  const {w,H,m,p,rod,face,art,block,fan}=F
  const span=w/5,coat=0xf0d9b0,tangerine=0xca5e29
  const stair=2.24
  const sill=H-9.18
  block(0,H-.19,w,.21,.317,bone)
  block(0,H-.31,w,.098,.159,tangerine)
  for(let j=0;j<5;j++){
    const l=span*j
    const x=l+span*.5
    const y=[1.4,2.7,3.91,5.19,6.39][j]
    landing(F,l+.014,y,span-.028,2.44)
    stairs(F,l+.71,y,1.66,2.44)
    face('block',l+.02,y-2,span-.04,Math.max(sill-y,0)+1.99,.019,0xbdb3a4)
    if(j<3){
      const h=sill-y-.15
      art('tag'+[0,3,2][j],l+3.66,y,3.35,Math.min(2.67,h),.043)
      art('shop'+j,l+.54,y,2.4,Math.min(2.54,h),.045)
      if(h>3.2)clerestory(F,l+.52,y+2.91,6.64,h-3.15,iron)
      block(l+.34,y+Math.min(2.58,h),2.79,.14,1.41,tangerine)
      for(const u of [l+.5,l+2.92])rod([u,y,.92],[u,y+Math.min(2.59,h),.92],.058,tangerine)
    }
    for(let f=0;f<3;f++){
      const a=sill+f*3.06,entry=!f&&j>=3
      const style=(j*3+f*5)%8
      const deck=!entry&&(j===1||j===4||(f===1&&j===2)||(f===2&&!j))
      block(l,a-.12,span,.15,.157,coat)
      if(entry){
        art('shop'+(j-2),l+.36,y,2.18,2.28,.043)
        block(l+.31,y+2.28,2.4,.116,.76,tangerine)
      }else if(j===2)clerestory(F,l+.34,a+.29,stair,2.38,coat)
      else sash(F,l+1.42,a+.87,1.35,1.47,style+1)
      sash(F,x+.04,a+(deck?.21:.87),1.43,deck?2.11:1.47,style)
      sash(F,x+2.39,a+.87,1.43,1.47,style+4)
      if(deck)balcony(F,x-1.08,a+.08,4.58,iron,(j+f)%3!==1)
      else if(!entry&&(f+j)%2)drying(F,x-1.07,a+2.41,4.3,1.03,j+f)
      else if(j!==2)art('flowers',x+1.69,a+.63,1.44,.89,.21)
    }
    const cornice=l+span-.16
    rod([cornice,y,.18],[cornice,H-.16,.18],.07,coat)
    if(j>0){
      block(l+2.99,y+.01,span-3.15,.137,2.42,bone,2.25)
      for(let k=0;k<3;k++)art('rail',l+3.01+1.58*k,y+.119,1.58,.76,2.35)
    }
    if(j===1||j===3)fan(x+1.3,y,1.65)
    if(j===0||j===4){
      const t=l+1.04+j
      m.rod(p(t,H-.2,-1.25),p(t,H+1.72,-1.25),.68,0x364650,9,true)
      for(const h of [.28,.92,1.55])m.rod(p(t,H+h,-1.25),p(t,H+h+.09,-1.25),.721,0x233039,9,true)
      rod([t,H+1.29,-1.23],[t,H+1.31,.23],.042,0xb5b1a7)
      rod([t,H+1.31,.23],[t,H-.22,.23],.043,0xb5b1a7)
      rod([t,H-.22,.23],[cornice,H-.22,.23],.043,0xb5b1a7)
    }
  }
}

function workshop(F){
  const {w,H,block,art,rod,face,p,m}=F
  const paint=0x24565d,cream=0xf5dfb4
  const span=w/3
  face('brick',0,-.8,w,1.56,.014,0xc9b8a8)
  block(0,H-.169,w,.2,.28,paint)
  block(0,H-.275,w,.104,.185,cream)
  for(let i=0;i<3;i++){
    const l=i*span,y=.55+i*.49
    const v=y+2.73
    landing(F,l+.002,y,span-.004,.56)
    for(let k=0;k<2;k++)block(l+.62,y-.4-.176*k,span-1.24,.22,.84+.238*k,0xc6b8a4,.54+.238*k)
    face('render',l+.01,y-.03,span-.02,v-y+.36,.028,paint)
    art('tag'+(i===2?2:0),l+.32,y,3.07,2.58,.065)
    art('shop'+[0,3,1][i],l+3.46,y,span-3.79,2.57,.062)
    for(let j=0;j<2;j++)clerestory(F,l+.53+j*span*.49,H-2.29,span*.49-.89,1.53,cream)
    block(l+.219,v-.075,span-.44,.151,1.14,iron)
    m.face('roof',p(l+.11,v+.08,1.29),p(l+span-.11,v+.08,1.29),
      p(l+span-.11,v+.41,.015),p(l+.11,v+.41,.015),i===1?0xb78058:0x2d8780,0,0,span,1.29)
    for(const x of [l+.39,l+span-.39])rod([x,v-.68,.08],[x,v,1.06],.041)
    if(i!==2){
      const l0=l+.16
      rod([l0,y,.091],[l0,H-.18,.091],.061,paint)
    }
  }
  const x=w*.5-4.84
  block(x,H-4.352,9.68,1.761,.266,ebony)
  art('name19',x+.12,H-4.23,9.44,1.54,.286)
  for(let i=0;i<3;i++){
    const u=x+1.4+3.44*i
    rod([u,H-2.49,.05],[u,H-2.41,.86],.041)
    m.rod(p(u,H-2.41,.86),p(u,H-2.58,.86),.084,paint,8,true,.233)
    m.rod(p(u,H-2.58,.86),p(u,H-2.61,.86),.17,bone,8,true)
  }
}

// The little gardens are easiest to see looking down, just after a
// take-off. Keep the tilted umbrellas, washing and awnings below the roof.
function umbrella(F,x,y,z,r,c){
  const {p,d,rod}=F
  rod([x,y,z],[x,y+2.39,z],.033,bone)
  const peak=p(x,y+2.43,z)
  const edge=(i,h=0)=>p(x+r*Math.cos(i*.7854),y+2.04+h,z+r*Math.sin(i*.7854))
  for(let i=0;i<8;i++){
    const fabric=i%2?c:0xfff3cd
    d.tri(edge(i+1),edge(i),peak,fabric)
    d.quad(edge(i,-.12),edge(i+1,-.12),edge(i+1),edge(i),tint(fabric,.87))
  }
  d.rod(p(x,y,z),p(x,y+.72,z),.084,iron,6)
  d.rod(p(x,y+.68,z),p(x,y+.76,z),.49,bone,10,true)
}

function flowers(F,x,y,z,w,c){
  const {p,d,yaw}=F,rng=random(Math.floor(1127*x+43*y+63*w))
  d.box(p(x+w*.5,y+.163,z),w,.33,.38,0xaf4c32,yaw)
  d.box(p(x+w*.5,y+.32,z),w+.064,.075,.42,0xd97342,yaw)
  function cluster(u,v,f,r,k){
    const a=p(u-r,v,f),b=p(u,v-.87*r,f+.17*r),e=p(u+r,v,f),g=p(u,v+.92*r,f-.08*r)
    const t=p(u+.11*r,v+.18*r,f+r*.99)
    d.tri(a,b,t,tint(k,.79));d.tri(b,e,t,tint(k,.81))
    d.tri(e,g,t,k);d.tri(g,a,t,tint(k,1.09))
  }
  for(let j=0;j<w*4.45;j++){
    const a=x+.08+j*.216
    const l=.17+rng()*.16
    cluster(a,y+.37,z+.02,l,rng()>.5?0x61812d:0x32592a)
    const h=.56+rng()*.21
    cluster(a-.058,y+h,z+.09,l*.62,rng()>.46?0x7c9a31:0x659044)
    cluster(a+.092,y+h,z+.14,l*.48,rng()>.39?c:0xf5be48)
    if(j%2===1){
      cluster(a-.08,y+.32,z+.25,l*.76,0x557e42)
      cluster(a,y+.25,z+.34,l*.47,c)
    }
  }
}

// Ground-hugging rosettes seen from above the retaining walls. The long
// leaves have a raised midrib and turn down at the ends.
function agave(F,x,y,z,size){
  const {d,p}=F
  const shade=[0x3b7656,0x5c8338,0x92a636,0x557631,0x7d9f59]
  for(let i=0;i<17;i++){
    const a=i*2.4,k=(i+.5)/17,c=shade[i%5]
    const u=Math.cos(a)*size,v=Math.sin(a)*size
    const leaf=(r,h,w=0)=>p(x+r*u-v*w,y+h*size,z+r*v+u*w)
    const base=leaf(0,-.026)
    const l=leaf(.12+.34*k,.43-k*.064,.107)
    const r=leaf(.12+.34*k,.43-k*.064,-.107)
    const ridge=leaf(.12+.34*k,.537-k*.064)
    const tip=leaf(.23+.72*k,.91-.78*k)
    d.tri(base,l,ridge,[0x35412d,c,tint(c,1.15)])
    d.tri(base,ridge,r,[0x254338,tint(c,1.21),tint(c,.79)])
    d.tri(l,tip,ridge,[c,0xb4bf67,tint(c,1.21)])
    d.tri(ridge,tip,r,[c,0xbdc96f,tint(c,.84)])
  }
}

function garden(F,h,z,w){
  const {m,p,block}=F
  landing(F,.034,h,w-.074,z)
  block(.016,h,w-.044,.14,z+.026,0xae7652,z-.14)
  m.face('dirt',p(.16,h+.094,z-.13),p(w-.16,h+.094,z-.13),p(w-.16,h+.094,.05),p(.16,h+.094,.05),0xaca377,0,0,w,z)
  const n=Math.max(2,Math.floor(w/.92))
  for(let i=0;i<n;i++)agave(F,.49+i*(w-.98)/(n-1),h+.11,z*(i%2?.39:.61),i%2?.75:.94)
}

function wallRail(F,x,y,z,w,c,h=.89){
  const {rod}=F
  const n=Math.ceil(w/1.51)
  for(let j=0;j<=n;j++)rod([x+w*j/n,y,z],[x+w*j/n,y+h,z],.042,c)
  for(const f of [.23,.62,1])rod([x,y+h*f,z],[x+w,y+h*f,z],f===1?.041:.024,c)
}

function shade(F,l,y,w,depth,color){
  const {p,m,rod}=F,z=depth
  for(const x of [l+.12,l+w-.12]){
    rod([x,y,z-.16],[x,y+2.24,z-.16],.057,0xa37a50)
    rod([x,y+1.64,z-.16],[x,y+2.32,z-.71],.039,0x8f6542)
  }
  m.face('roof',p(l,y+2.22,z),p(l+w,y+2.22,z),p(l+w,y+2.57,.022),p(l,y+2.57,.022),color,0,0,w,z)
  m.face('wood',p(l,y+2.09,z),p(l+w,y+2.09,z),p(l+w,y+2.23,z),p(l,y+2.23,z),bone,0,0,w,.15)
}

function violet(F){
  const {H,w,face,block,rod,art}=F
  const aqua=0x45b5b8,trim=0xeed8a7
  const b=H-9.72
  block(.02,H-.13,w-.04,.18,.242,trim)
  block(.02,H-.26,w-.04,.13,.145,aqua)
  for(let j=0;j<3;j++){
    const y=b+j*3.21
    block(.09,y-.14,7.44,.128,.15,trim)
    for(let i=0;i<3;i++){
      const x=1.35+2.48*i
      if(!j&&i===1){
        art('shop2',x-.95,.32,1.93,2.37,.039)
        block(x-1.12,2.7,2.23,.113,.66,aqua)
      }else{
        const tall=(j===2&&i===0)||(j===1&&i===2)
        sash(F,x,y+(tall?.18:.81),1.46,tall?2.36:1.67,j+i*3,trim,!j)
      }
    }
  }
  face('brick',0,-.81,7.6,1.01,.023,0xbd9382)
  landing(F,.1,.31,7.39,1.1)
  stairs(F,2.84,.31,1.99,1.1)
  balcony(F,.41,b+6.44,4.54,aqua,false)
  balcony(F,4.65,b+3.23,2.84,aqua,true)
  drying(F,.38,b+5.6,4.17,1.17,2)
  for(const x of [.19,7.46])rod([x,.02,.19],[x,H,.19],.046,aqua)
  flowers(F,.41,.31,.74,1.88,0xea3863)
  block(5.36,b+6.94,1.74,.1,.649,trim)
  flowers(F,5.48,b+7.03,.38,1.51,0xec4c74)
}

// Stone landings, with a return flight beside the lower terrace. Two
// families share a view across the roofs from this side of the ravine.
function court(F,upper,lower,depth,side){
  const {w,block,rod,fan,art}=F
  const a=w*.37,z=depth-.092,n=6,run=.264,h=(upper-lower)/n
  const b=a+run*n
  const paint=side?0x00958a:blue
  landing(F,.04,upper,a-.04,depth)
  landing(F,a+.018,lower,w-a-.08,depth-.023)
  for(let j=0;j<n;j++){
    const l=a+run*j,y=upper-(j+1)*h
    block(l,lower-.11,run,y-lower+.11,depth-.094,j%2?0xe3c7a7:0xc7ac88,.63)
  }
  rod([a,upper+.89,z],[b,lower+.89,z],.043,paint)
  wallRail(F,.09,upper,z,a-.09,paint)
  wallRail(F,b,lower,z,w-.13-b,paint)
  for(const [x,y] of [[.09,upper],[w-.13,lower]]){
    rod([x,y+.89,.03],[x,y+.89,z],.041,paint)
    rod([x,y+.37,.03],[x,y+.37,z],.031,paint)
  }
  const end=w-b
  if(side){
    shade(F,.15,upper,a-.21,depth-.11,0xc34127)
    flowers(F,.58,upper,z-.31,a-.85,0xea336d)
    umbrella(F,b+end*.55,lower,depth*.43,1.26,0x1c7c8e)
    fan(w-.66,lower,z-.38)
  }else{
    drying(F,.25,upper+2.16,a-.39,depth-.32,3)
    flowers(F,b+.16,lower,z-.33,end-.57,0xe82154)
    shade(F,b+.04,lower,end-.16,depth-.26,0x4fa3af)
    fan(1.11,upper,z-.39)
  }
  art('flowers',b+.61,lower+.33,z*.49,.87,z+.043)
}

function stepsAcross(F,turn=false,y=.96,tin=0xc86938){
  const {w,block,rod,p,m,fan}=F
  const z=turn?3.44:4.3
  landing(F,.05,y,w-.11,z)
  for(let i=0;i<6;i++){
    const a=.46+i*1.13
    rod([a,y+2.35,.04],[a,y+2.09,2.63],.038,0x965525)
  }
  m.face('roof',p(.22,y+2.11,2.78),p(w-.29,y+2.11,2.78),p(w-.29,y+2.41,.024),p(.22,y+2.41,.024),tin,0,0,w,2.78)
  for(const a of [.44,w-.63]){
    block(a,y,.125,2.24,2.6,bone,2.47)
    rod([a+.06,y+1.51,2.53],[a+.06,y+2.27,1.85],.036,iron)
  }
  if(turn){
    landing(F,.15,y,1.54,1.31,z)
    for(let i=0;i<9;i++)block(1.69+i*.27,-2.57,.271,2.57+y-(i+1)*.171,z+1.31,0xdcd4bd,z)
    wallRail(F,.18,y,z+1.26,1.51,blue)
    rod([1.69,y+.88,z+1.26],[4.14,y-.67,z+1.26],.043,blue)
    rod([4.14,y-1.68,z+1.26],[4.14,y-.67,z+1.26],.036,blue)
  }else stairs(F,.19,y,1.5,z)
  wallRail(F,1.78,y,z-.08,w-1.92,bone)
  flowers(F,2.15,y,z-.42,w-2.65,0xeb3e66)
  drying(F,1,y+2.05,w-2,2.93,3)
  fan(.91,y,z-.73)
}

function heladeria(F){
  const {w,H,p,m,face,art,rod,block,fan}=F
  const y=1.72,berry=0xb92451
  landing(F,.018,y,w-.034,.88)
  face('boards',.003,y,w-.006,H-y+.2,.04,0x3e9699)
  block(.03,y+2.16,w-.06,.24,.18,bone)
  for(let i=0;i<3;i++){
    const l=.29+i*2.77
    art('shop'+[1,3,2][i],l,y,2.55,2.23,.068)
    block(l-.13,y,.128,2.23,.158,bone)
  }
  block(.16,y+2.39,w-.32,1.19,.29,berry)
  art('name11',.42,y+2.49,w-.84,.99,.316)
  for(let i=0;i<18;i++){
    const l=w*i/18,r=l+w/18,c=i%2?berry:bone
    m.quad(p(l,y+2.16,1.21),p(r,y+2.16,1.21),p(r,y+2.41,.03),p(l,y+2.41,.03),c)
    m.quad(p(l,y+1.98,1.21),p(r,y+1.98,1.21),p(r,y+2.16,1.21),p(l,y+2.16,1.21),c)
  }
  for(const u of [.09,w-.09])rod([u,y,.79],[u,y+2.29,.79],.044,bone)
  fan(w-1.42,y,.57)
}
function counter(F){
  const {w,p,m,rod,face,block,fan,art}=F
  const y=.49,paint=0x20a296
  landing(F,.006,y,5.12,1.39)
  face('boards',.016,.02,w-.03,.81,.046,paint)
  block(.22,y+.38,4.88,.48,.44,paint)
  block(.12,y+.86,5.08,.081,.54,bone)
  face('sheet',.13,y+.95,4.96,1.32,.028,ebony)
  for(let j=0;j<3;j++){
    art('shop'+j,.28+j*1.63,y+.95,1.5,1.19,.064)
    rod([.24+j*1.63,y+.92,.47],[.24+j*1.63,y+2.21,.47],.034,bone)
  }
  m.face('roof',p(.03,y+2.06,1.36),p(5.26,y+2.06,1.36),p(5.26,y+2.33,.004),p(.03,y+2.33,.004),0xd53658,0,0,5.23,1.36)
  block(.03,y+1.91,5.23,.17,1.36,bone,1.27)
  fan(3.78,y,1.13)
  block(.11,y+1.99,1.17,1.6,.24,ebony)
  art('blade5',.16,y+2.04,1.07,1.5,.261)
  umbrella(F,1.56,y,.87,.92,0xfcc648)
  for(const x of [5.56,8.05,10.31])flowers(F,x,F.soil(x,.24)+.03,.24,1.086,0xf83d50)
}

function perezWindows(F){
  const {w,H,block}=F
  block(.04,H-.126,w-.08,.14,.21,0x2d7a86)
  for(let i=0;i<4;i++)sash(F,1.14+i*1.93,H-2.07,1.27,1.35,i*3,bone)
  drying(F,.57,H-.42,w*.61,.92,4)
}

function flight(F){
  const {w,p,block,rod,m,fan}=F
  const l=.064
  const n=18,step=.294,h=.187,b=1.73
  // One end opens onto the footpath beside the road.
  landing(F,.01,0,b,1.92,-.31)
  for(let j=0;j<n;j++){
    const y=-h*(j+1),x=b+j*step
    block(x,-5.82,step+.001,5.82+y,1.62,0xbbafa0)
    m.face('stone',p(x,-5.82,1.638),p(x+step,-5.82,1.638),p(x+step,y-.128,1.638),p(x,y-.128,1.638),
      0xcbbbaa,x,-5.82,x+step,y-.128)
    m.face('concrete',p(x,y+.009,1.62),p(x+step,y+.009,1.62),p(x+step,y+.009,.01),p(x,y+.009,.01),0xe3d7c4,x,0,x+step,1.62)
    if(j%4===0)rod([x+.025,y,1.58],[x+.025,y+1.12,1.58],.039,blue)
  }
  rod([l,.93,1.58],[b,.93,1.58],.043,blue)
  rod([b,.93,1.58],[w-.04,.93-n*h,1.58],.043,blue)
  rod([b,.59,1.58],[w-.04,.59-n*h,1.58],.023,blue)
  rod([l,0,1.58],[l,.93,1.58],.042,blue)
  landing(F,w-.03,-n*h,2.41,2.63)
  flowers(F,w+.11,-n*h,2.36,2.17,0xe73f68)
  rod([w,-n*h,1.58],[w,.93-n*h,1.58],.037,blue)
  fan(.93,0,1.09)
}

// Pérez crosses the lip of a steep cut beside the landing. The raw DEM
// drops several metres between the two kerbs. Keep the uphill grade,
// hold the downhill pavement on a stone wall and turn it into Jovellanos.
function crossStreet(ctx){
  const m=ctx.walls(390),d=ctx.detail(390)
  const base=local([-349.1,0,443.3],.7426)
  const P=(s,u,z=0)=>{
    // The uphill leg meets two parking bays. Blend into the local
    // crossfall there, under the wheels of the cars on the survey grid.
    const turn=144.357-.121*s+Math.max(0,u-2.6)*.072
    const park=145.469-.131*(s+10.9)+.054*(u-2.56)+Math.max(0,-s-13)*.035
    const y=mix(turn,park,clamp((-s-4)/4))
    return base(u,y+z-Math.max(0,u-20)*.061-Math.max(0,-s-22)*.148,-s)
  }
  const left=s=>s<0?-3.05-s*.054+Math.max(0,-s-13)*.12:s<5?-3.05:Math.min(-1.65,-3.05+(s-5)*.31)
  const right=s=>s<-3?2.6+Math.min(1.38,(-s-3)*.162)+Math.max(0,-s-13)*.17:2.6
  const wall=(s,u,t,v)=>{
    const A=P(s,u,.178),B=P(t,v,.178)
    const foot=p=>[p[0],Math.min(p[1]-.89,ground(ctx.line,p[0],p[2])-1.5),p[2]]
    m.face('stone',foot(A),foot(B),B,A,0xb5aa94,0,0,Math.hypot(s-t,u-v),Math.max(A[1]-foot(A)[1],B[1]-foot(B)[1]))
  }
  const white=0xe8dfc9
  for(let s=-24;s<16;s++){
    const l=left(s),r=left(s+1),a=right(s),b=right(s+1)
    m.quad(P(s,l),P(s,a),P(s+1,b),P(s+1,r),0xd5d2cf,
      [l/5,s/5,a/5,s/5,b/5,(s+1)/5,r/5,(s+1)/5],'asphalt')
    m.face('concrete',P(s,l,.167),P(s,l+.69,.167),P(s+1,r+.69,.167),P(s+1,r,.167),bone,0,s,.69,s+1)
    m.quad(P(s,l+.69),P(s,l+.69,.167),P(s+1,r+.69,.167),P(s+1,r),0xa39686)
    wall(s,l,s+1,r)
    if(s<5){
      m.rod(P(s,l+.09,.955),P(s+1,r+.09,.955),.042,blue,5)
      m.rod(P(s,l+.09,.561),P(s+1,r+.09,.561),.024,blue,4)
      if(s%2===0)m.rod(P(s,l+.09,.08),P(s,l+.09,.97),.043,blue,5)
    }
    if(s<-2||s>=4){
      const w=s<0?.99:.87
      m.face('tile',P(s,a,.172),P(s,a+w,.172),P(s+1,b+w,.172),P(s+1,b,.172),0xe7ddd6,0,s,w,s+1)
      m.quad(P(s,a),P(s+1,b),P(s+1,b,.172),P(s,a,.172),0xded6c3)
      wall(s,a+w,s+1,b+w)
      m.quad(P(s,a-.26,.014),P(s,a-.18,.014),P(s+1,b-.18,.014),P(s+1,b-.26,.014),0xddac3a)
    }
    if(s>4||s<-6){
      const x=(l+a+.48)*.5,y=(r+b+.48)*.5
      if(s%4<1&&s%4>=-1)m.quad(P(s,x,.018),P(s,x+.079,.018),P(s+1,y+.079,.018),P(s+1,y,.018),white)
    }
  }
  for(let k=0;k<8;k++){
    const x=-1.84+k*.52
    m.quad(P(-4.11,x,.016),P(-4.11,x+.313,.016),P(-2.57,x+.313,.016),P(-2.57,x,.016),white)
  }
  const lower=u=>Math.min(2.39,-2+(u-2.6)*.245)
  for(let j=0;j<22;j++){
    const u=2.6+j,v=u+1,a=lower(u),b=lower(v)
    const e=Math.max(4,a+5.26),f=Math.max(4,b+5.26)
    m.face('asphalt',P(a,u),P(b,v),P(f,v),P(e,u),0xc7c5be,j,0,j+1,e-a)
    if(j>1)for(const s of [a,e-.17]){
      const h=s===a?b:f-.17
      m.quad(P(s,u,.017),P(h,v,.017),P(h+.105,v,.017),P(s+.105,u,.017),white)
    }
    m.face('concrete',P(a-1.41,u,.146),P(b-1.41,v,.146),P(b,v,.146),P(a,u,.146),0xe7e3df,j,0,j+1,1.41)
    m.quad(P(a,u),P(b,v),P(b,v,.146),P(a,u,.146),0xa5998e)
    wall(a-1.41,u,b-1.41,v)
    if(j>3&&j%5===0)m.quad(P(a,u,.018),P(a+.019,u+.084,.018),P(a+1.79,u+.084,.018),P(a+1.79,u,.018),white)
  }
  for(const [s,u] of [[-5,3.19],[-2.33,3.19],[4.22,3.11],[5.24,3.11]]){
    d.rod(P(s,u,.146),P(s,u,.94),.069,ebony,7,true)
    d.rod(P(s,u,.71),P(s,u,.86),.075,0xffce25,7)
  }
  const s=-3.45,u=6.39
  m.rod(P(s,u,-1.32),P(s,u,4.61),.072,iron,7,true,.054)
  m.rod(P(s,u,4.55),P(s,u-1.14,4.93),.058,iron,6)
  d.box(P(s,u-1.21,4.88),.66,.143,.34,0x435964,.7426)
  d.box(P(s,u-1.21,4.8),.59,.053,.28,bone,.7426)
  const at=(s,x)=>{const [u,,v]=P(s,x);return [u,v]}
  flight(end(ctx,389,at(6.75,-2.76),at(-.31,-2.76),143.88,0))
  for(let j=0;j<3;j++){
    const u=-2.76-j*.073,v=-2.72-j*3.04
    const gardenWall=end(ctx,382,at(v,u),at(v-3,u),143.64+j*.718,0)
    garden(gardenWall,0,2.33,3)
  }
}

// The display bikes against the repair shop have actual spoked rims
// and handlebar silhouettes, but no moving parts.
function cycle(F,x,y,z,c,scale=1){
  const {p,d}=F
  const P=(a,b,h=0)=>p(x+a*scale,y+b*scale,z+h*scale)
  const tube=(A,B,t=.027,k=c)=>d.rod(P(...A),P(...B),t*scale,k,4)
  for(const u of [0,1.21]){
    const at=(i,r)=>[u+r*Math.cos(i*Math.PI*.1),.36+r*Math.sin(i*Math.PI*.1)]
    for(let i=0;i<20;i++){
      d.quad(P(...at(i,.309)),P(...at(i,.36)),P(...at(i+1,.36)),P(...at(i+1,.309)),0x151c22)
      if(i%2===0)tube([u,.36],at(i,.312),.006,bone)
    }
  }
  tube([0,.36],[.4,.314]);tube([0,.36],[.29,.74])
  tube([.4,.314],[.964,.78],.043);tube([.4,.314],[.25,.87])
  tube([.29,.74],[.946,.839]);tube([.914,.95],[1.21,.36],.039,0x212934)
  tube([.91,.93],[1.02,.94]);tube([1.02,.94,-.34],[1.02,.94,.34],.028,ebony)
  tube([.137,.894],[.39,.88],.052,ebony)
  tube([.4,.29,-.13],[.4,.29,.13],.069,iron)
}

function repair(F){
  const {w,block,rod,art,face,fan,p,q,ctx}=F,y=.258
  landing(F,.018,y,w-.04,3.18)
  const navy=0x15517a
  face('sheet',.012,-.28,w-.024,3.18,.041,navy)
  for(let j=0;j<4;j++){
    const x=.31+2.91*j
    art(j===3?'tag3':'shop'+(j+1),x,y,2.66,2.116,.074)
    block(x-.13,y,.142,2.25,.146,bone)
  }
  block(.037,y+2.14,w-.074,.19,.68,0xe6602a)
  block(1.61,y+2.34,7.73,1.14,.223,iron)
  art('name28',1.68,y+2.38,7.59,1.06,.247)
  for(const x of [.25,9.6]){
    block(x,y+2.28,.089,1.33,1.89,iron)
    for(const k of [-1,1]){
      const u=k===1?x+.101:x-.014,a=k>0?1.85:.88,b=k>0?.88:1.85
      q.quad(p(u,y+2.31,a),p(u,y+2.31,b),p(u,y+3.57,b),p(u,y+3.57,a),0xffffff,ctx.art.blade2)
    }
  }
  for(let j=0;j<7;j++)block(w-2.64,-2.13,2.35,y+2.13-.188*(j+1),3.42+j*.237,0xc6b7a3,3.16+j*.237)
  wallRail(F,.18,y,3.07,w-3.02,navy)
  for(let j=0;j<3;j++){
    const x=.69+j*2.46
    cycle(F,x,y,2.8,[0xffba27,0x3ecfc2,0xe75226][j],1.09)
    rod([x-.12,y,2.79],[x-.12,y+.46,2.79],.018,iron)
    rod([x-.12,y+.46,2.79],[x+.14,y+.46,2.79],.018,iron)
  }
  for(const x of [3.77,4.42,8.41])fan(x,y,1.65)
}

function redRow(F){
  const {w,H,block,rod,face,art}=F
  const step=w/3
  for(let i=0;i<3;i++){
    const x=i*step,y=.058-i*.779
    landing(F,x+.025,y,step-.05,1.63)
    for(let k=0;k<3;k++)block(x+step*.45,y-.19*(k+1),step*.45,.19,1.91+.28*k,0xb5a491,1.615+.28*k)
    face('boards',x+.03,y,step-.06,H-y-.053,.026,[0xa53929,0x90361e,0xcb4e32,0xc64a29])
    art('shop'+(i+2),x+.22,y,1.24,2.06,.081)
    for(let k=0;k<2;k++)sash(F,x+2.54+1.86*k,y+.79,1.33,1.21,3*i+k,0xf9dab1,i<2)
    if(i){
      face('sheet',x+.01,y+2.34,step-.02,H-y-2.36,.064,0xe0aa60)
      block(x+.05,y+2.25,step-.1,.15,.37,0x973425)
      if(i===2)clerestory(F,x+.37,H-1.32,step-.74,1.04,iron,.058)
    }
    flowers(F,x+1.72,y,1.33,.82,0xdc3c75)
    rod([x+.12,y,.165],[x+.12,H,.165],.042,bone)
  }
  block(.016,H-.142,w-.032,.121,.19,bone)
}

function lookout(F){
  const {w,H,face,art,block}=F
  const y=.069
  landing(F,.023,y,3.72,1.74)
  landing(F,3.75,y-1.26,w-3.77,1.69)
  for(let i=0;i<7;i++)block(3.75+i*.261,-2.87,.262,2.87+y-.18*(i+1),1.71,0xcdbda7,.22)
  wallRail(F,.31,y,1.66,3.26,0xf38432)
  wallRail(F,5.61,y-1.26,1.6,1.08,0xf38432)
  face('block',.015,-2.51,w-.03,2.57,.021,0xbbb6a0)
  face('boards',.015,y,w-.03,H-y-.01,.026,0x138e84)
  art('shop1',.37,y,1.53,2.25,.065)
  for(let i=0;i<2;i++)sash(F,3.14+2.174*i,y+.89,1.45,1.49,i+4,bone,true)
  block(.043,H-.15,w-.086,.134,.253,0xffbe4e)
  flowers(F,2.06,y,1.12,1.46,0xe34260)
  drying(F,2.61,y+2.55,3.94,1.21,4)
  F.rod([3.57,y+.89,1.66],[5.61,y-1.26+.89,1.66],.041,0xf38432)
}

function hillSteps(F){
  const {m,p,rod,block,fan}=F
  const t=16,h=.185,r=.297,start=.66,base=.19
  const rainbow=[0x1c73a6,0xf2483b,0xffc745,0x23baac,0xf05546]
  landing(F,.009,base,start,2.16)
  for(let i=0;i<t;i++){
    const x=start+i*r,y=base+(i+1)*h
    block(x,-1.1,r+.005,y+1.1,2.16,0xb9afa3)
    m.quad(p(x-.006,y-h,.06),p(x-.006,y-h,2.14),p(x-.006,y,2.14),p(x-.006,y,.06),rainbow[i%5])
    m.face('stone',p(x,-1,2.173),p(x+r,-1,2.173),p(x+r,y-.11,2.173),p(x,y-.11,2.173),
      0xd8beac,x,-1,x+r,y-.11)
    if(i%3===0)rod([x+.078,y,2.06],[x+.078,y+.88,2.06],.047,blue)
  }
  const top=base+t*h,b=start+t*r
  landing(F,b,top,1.61,2.17)
  wallRail(F,b,top,2.06,1.54,blue)
  rod([start,base+.94,2.06],[b,top+.94,2.06],.045,blue)
  rod([start,base+.52,2.06],[b,top+.52,2.06],.031,blue)
  fan(b+.46,top,1.52)
  landing(F,3.11,top+.056,3.88,2.37,2.19)
  wallRail(F,3.17,top+.056,4.47,3.73,blue)
  flowers(F,3.43,top+.056,4.21,3.14,0xfe336b)
  umbrella(F,5.3,top+.056,3.21,1.04,0xd83737)
}

function streets(ctx,parcels){
  const jobs=new Map([
    ...bocaccio(ctx,{sash,drying,landing,flowers,umbrella,agave,wallRail}),
    [-7084,[[13,3,violet]]],
    [-5100,[[51,2,F=>stepsAcross(F,false,1.98,0x568297)]]],
    [-5372,[[148,3,F=>court(F,.11,-.91,2.34,false)]]],
    [-5371,[[157,3,F=>court(F,-.16,-1.18,3.43,true)]]],
    [-5362,[[155,1,stepsAcross]]],
    [-6172,[[211,3,F=>stepsAcross(F,true)]]],
    [-5094,[[366,1,F=>court(F,.27,-.75,3.61,true)]]],
    [-5095,[[381,1,F=>court(F,.35,-.67,4.45,false)]]],
    [-5004,[[399,0,perezWindows]]],
    [906403742,[[397,0,heladeria],[398,3,counter]]],
    [274667865,[[644,0,apartment]]],
    [1363586537,[[662,0,workshop]]],
    [1363570975,[[709,4,F=>court(F,.17,-.85,2.31,false)]]],
    [1363577424,[[798,7,repair]]],
    [1363577408,[[815,4,redRow]]],
    [-2926,[[1215,3,lookout],[1212,2,hillSteps]]]
  ])
  for(const {id,ring,eave} of parcels){
    const jobsHere=jobs.get(id)
    if(!jobsHere||!eave)continue
    for(const [s,k,build] of jobsHere){
      const a=ring[k],b=ring[(k+ring.length-1)%ring.length]
      const y=ground(ctx.line,...a)
      build(end(ctx,s,a,b,y,eave-y))
    }
  }
}

export function patios(line,walls,detail,stands,collect,parcels,paint,murals){
  const {material,art,Glass}=panes()
  const print=collect(material,'Windows on the hill',118,212,Glass,false)
  const ctx={line,walls,detail,stands,print,art,paint,murals}
  if(line){
    district(ctx,parcels,collect,material,{end,sash,balcony,landing,stairs,umbrella,flowers,
      agave,wallRail,cycle,shade,drying})
  }else{
    gables(ctx)
    streets(ctx,parcels)
    crossStreet(ctx)
  }
  print.flush()
}
