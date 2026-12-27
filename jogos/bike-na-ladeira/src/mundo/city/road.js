import {COURSES,angle,point,height,width,surface,gapAt,kerb,bank,stairRamp} from '../route.js'
import {edges,sideline,occupied,edgeAt} from '../edges.js'
import {bed} from '../ground.js'
import {at,local,tint} from '../mesh.js'
import {mix,clamp,smooth,hash,random} from '../math.js'
import {scale} from './swatches.js'

const up=(a,v)=>[a[0],a[1]+v,a[2]]
const bright=0xfffcf9
const under=0x675a52
const metal=0x444a4d

function trace(l,s,side,v,h=0){
  return at(l,s,side*(width(l,s)*.5+v),h)
}
function pavement(m,l,s,t,kind){
  const f=(s+t)*.5,sidewall=kerb(l,f),ramp=stairRamp(l,f)
  const v=width(l,s)*.5,w=width(l,t)*.5
  const A=[],B=[]
  // Use an identical lateral partition on both ends of each segment.
  // Where a timber lip or the kerb has a narrow transition, sample
  // its actual transverse profile instead of averaging a whole lane.
  for(const side of [-1,1]){
    const xs=sidewall?.side===side?[0,.5,v-1.12,v-.99,v-.84,v-.44,v-.2,v]:
      ramp?.side===side?[0,.08,.24,.41,.47,v-.32,v-.12,v]:
      bank(l,f,v*side)>.001?[0,.38,.65,.87,1.17,1.5,1.8,2.15,2.5,2.8,3.03,3.32,3.5,3.65].filter(x=>x<v-.04).concat(v):
      [0,v*.34,v*.63,v-.43,v-.19,v]
    const road=kind==='concrete'||kind==='asphalt'||kind==='cobble'
    const k=edgeAt(l,f,side).kind
    const enclosed=['front','stone','home','mural'].includes(k)
    const gutter=road&&v>1.84&&s>50&&s<1640&&!sidewall
    const col=kind==='roof'?s<400?0xd9503b:0xd73625:kind==='wood'?0xf5f1eb:bright
    function sample(d,x,half){
      const r=x/v
      const inset=sidewall?.side===side&&x>.7?v-x:null
      const pad=inset===null?r*half:half-inset
      const shift=side*pad
      const a=at(l,d,shift)
      if(gutter&&v-x<.32)a[1]-=.024*(1-smooth(0,.32,v-x))
      // Near-contact darkening in the gutter and at the foot of walls.
      const edge=1-smooth(0,enclosed?.78:.38,v-x)
      const wear=road?.94+.033*Math.sin(d*.34+pad*1.8)+.021*Math.sin(d*.93)-.072*Math.exp(-((pad-1.14)**2)*5):.98
      const color=tint(col,wear*(1-edge*(enclosed?.46:.20)))
      return {a,x:shift,color}
    }
    for(let i=0;i<xs.length;i++){
      A[i]=sample(s,xs[i],v);B[i]=sample(t,xs[i],w)
    }
    for(let i=1;i<xs.length;i++){
      const gutterStone=gutter&&i===xs.length-1
      const inCut=side===sidewall?.side&&v-xs[i]<.94
      const pad=ramp&&side===ramp.side&&xs[i]>.13||bank(l,f,(xs[i-1]+xs[i])*.5*side)>.002?'wood':
        inCut||gutterStone?'concrete':kind
      const [du,dv]=scale[pad]
      const lo=i-(side>0?1:0),hi=i-(side>0?0:1)
      const a=A[lo],b=A[hi],c=B[hi],d=B[lo]
      const ao=gutterStone?.72:inCut?.98:1
      m.quad(a.a,b.a,c.a,d.a,[a,b,c,d].map(q=>tint(q.color,ao)),
        [a.x/du,s/dv,b.x/du,s/dv,c.x/du,t/dv,d.x/du,t/dv],pad)
    }
    const a=A[xs.length-1].a,b=B[xs.length-1].a
    const wood=kind==='wood'||kind==='roof'
    const h=wood?-.23:-2.67
    m.face(wood?'boards':'block',up(a,h),up(b,h),b,a,wood?0x8e684f:0x98928d,s,0,t,-h)
    const home=COURSES[l].house
    if(wood&&!(home&&s>=home.s&&s<home.end)){
      const v=A.at(-2).a,u=B.at(-2).a
      const aa=up(a,.005),bb=up(b,.005),cc=up(v,.005),dd=up(u,.005)
      if(s%2===0||s%2===.5)m.quad(aa,cc,dd,bb,0xf6b431)
      else m.quad(aa,cc,dd,bb,0x22333b)
    }
  }
}

function stairs(l,m,paint,murals,f,index){
  const run=(f.end-f.s)/f.count
  const design=[20,21,20,22,23,20,23,21][index%8]
  const slices=Math.max(1,Math.round(f.count/13))
  const rng=random(f.s+11)
  const colors=[0xf5ede7,0xe9e1d7,0xf7ece1,0xece2ce,0xcad0c6,0xeae9eb,0xf4e7d9,0xf0e4ca]
  const tintBase=colors[index%colors.length]
  for(let i=0;i<f.count;i++){
    const s=f.s+i*run,t=s+run,w=width(l,s)*.5,v=width(l,t)*.5
    const y=height(l,s),h=height(l,t)
    const coat=tint(tintBase,.89+rng()*.11)
    const p=(s,x,Y)=>{
      const a=at(l,s,x)
      a[1]=Y+bank(l,s,x)*2.5
      return a
    }
    const start=Math.round(Math.floor(i*slices/f.count)*f.count/slices)
    const stop=Math.round((Math.floor(i*slices/f.count)+1)*f.count/slices)
    const columns=bank(l,t,-v)>.001?[-1,-.88,-.72,-.56,-.37,-.19,.19,.56,.88,1]:[-1,-.88,-.56,-.19,.19,.56,.88,1]
    for(let j=1;j<columns.length;j++){
      const left=columns[j-1],right=columns[j]
      const x=w*left,z=w*right
      const a=p(s,x,y),b=p(s,z,y),c=p(t,v*right,y),d=p(t,v*left,y)
      const e=p(t,v*left,h),k=p(t,v*right,h)
      const wood=bank(l,t,v*(left+right)*.5)>.003
      const edge=col=>Math.abs(col)>.94?.59:Math.abs(col)>.81?.85:1
      const near=wood?0xddc8a2:coat
      const A=tint(near,edge(left)),B=tint(near,edge(right))
      const key=wood?'wood':'concrete'
      const [u,r]=scale[key]
      m.quad(a,b,c,d,[tint(A,.86),tint(B,.86),B,A],[x/u,s/r,z/u,s/r,v*right/u,t/r,v*left/u,t/r],key)
      const nose=(x,r,t)=>p(t-.033,mix(x,r,.96),y+.003)
      const line=i%13===0||i===f.count-1
      const color=line?index%2?0x4f99be:0xe6bb48:tint(near,.78)
      m.quad(nose(x,v*left,t),nose(z,v*right,t),up(c,.003),up(d,.003),tint(color,edge(left)))
      if(wood)m.face('wood',k,e,d,c,0x916240,v*right,0,v*left,y-h)
      else paint.quad(k,e,d,c,[0xb1aca8,0xb1aca8,bright,bright],murals.uv(design,(1-right)*.5,
        1-(i-start+1)/(stop-start),(1-left)*.5,1-(i-start)/(stop-start)))
    }
    for(const side of [-1,1]){
      const a=p(s,w*side,y),b=p(t,v*side,y)
      m.face('concrete',up(a,-2.98),up(b,-2.98),b,a,0x988c81,s,0,t,.92)
    }
  }
}

function sidewalk(m,l,s,side,kind){
  const square=kind==='square',crowd=occupied(kind)
  const wide=square?14.5:crowd?3.52:2.34
  const p=(s,x,h=0)=>trace(l,s,side,x,h)
  const start=width(l,s)*.5
  const v=kind==='rail'?.34:wide
  const a=p(s,-.015,-.034),b=p(s+1,-.015,-.034)
  const c=p(s+1,v,-.064),d=p(s,v,-.064)
  const h=2.81
  const color=square?0xf7f0e8:0xd1c9c5
  if(square){
    // The grid of tiles in the square runs through the bend without
    // fanning out to follow the street or pushing into the shop fronts.
    const tile=(a,b,c,d,tone)=>m.quad(a,b,c,d,tone,[a,b,c,d].flatMap(([x,y,z])=>[x/2.1,-z/2.1]),'tile')
    const strip=(u,v,c)=>tile(p(s,u,-.015),p(s+1,u,-.015),p(s+1,v,-.025),p(s,v,-.025),c)
    strip(-.015,1.2,color);strip(1.2,1.56,0x8b877d)
    strip(1.56,7.5,color);strip(7.5,7.93,0xb89b91)
    strip(7.93,wide,color)
  }else m.face('concrete',a,b,c,d,color,s,0,s+1,v)
  m.face('block',up(d,-h),up(c,-h),c,d,0xac9b89,s,0,s+1,h)
  if(square||kind==='rail')return
  // Drains and a line of raised pavers behind the safety barriers.
  if(crowd&&!['dirt','stairs'].includes(surface(l,s+.5))&&s>32){
    const e=p(s,.12,.073),f=p(s+1,.12,.073)
    m.quad(up(e,-.14),up(f,-.14),f,e,0x80766c)
    m.face('concrete',e,f,p(s+1,v-.31,.054),p(s,v-.31,.054),0xdbcfbf,s,0,s+1,v)
    m.quad(e,f,p(s+1,.34,.078),p(s,.34,.078),s%9<4?0xddb332:0xb0a696)
  }
}

export function road(l,batch,decals,murals){
  const c=COURSES[l]
  for(let s=-6;s<c.finish+36;s+=.5){
    if(gapAt(l,s+.25))continue
    const kind=surface(l,s+.25)
    if(kind!=='stairs')pavement(batch(s),l,s,s+.5,kind)
  }
  for(const [i,f] of c.stairs.entries())stairs(l,batch(f.s),decals(f.s),murals,f,i)
  for(const side of [-1,1])for(const e of edges(l,side)){
    if(e.kind==='home'||e.kind==='deck'||e.kind==='hut')continue
    for(let s=e.s;s<e.end;s++)sidewalk(batch(s),l,s,side,e.kind)
  }
  // End grain of a lip. This is also the front face if a jump comes up short.
  for(const f of c.jumps){
    for(const s of f.side?[f.s]:[f.s,f.s+f.span]){
      const w=width(l,s)*.5,m=batch(s)
      const x=f.side===1?.1:-w,y=f.side===-1?-.1:w
      const a=at(l,s,x),b=at(l,s,y)
      if(f.side)m.quad([a[0],height(l,s),a[2]],[b[0],height(l,s),b[2]],b,a,0xbd824e)
      else m.face('boards',up(a,-.38),up(b,-.38),b,a,0x94633e,0,0,w*2,.38)
    }
  }
}
