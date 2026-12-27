import {COURSES,angle,gapAt,height,width,surface,point} from '../route.js'
import {at,tint} from '../mesh.js'
import {edges} from '../edges.js'
import {bed} from '../ground.js'
import {mix,clamp} from '../math.js'
import {edge,stations} from './sides.js'

const metal=0x627481,slate=0x28353e,pine=0x98603d,yellow=0xffc328
const rust=0xa53120
const level=(a,y)=>[a[0],y,a[2]]
function rail(l,m,side,a,b,style){
  const marks=stations(l,a,b,1.76)
  const h=style==='roof'?.73:style==='flowers'?.8:.96
  const color=style==='roof'?0xd34d32:style==='flowers'?0x196966:metal
  let prev
  for(const [i,s] of marks.entries()){
    const p=(y,z=.041)=>edge(l,s,side,z,y)
    m.rod(p(-.23),p(h),.039,color,7)
    m.box(p(.031),.14,.07,.144,slate,angle(l,s))
    m.rod(p(h-.225),p(h-.169),.041,0xffe7b7,6)
    if(prev){
      m.rod(prev(h),p(h),.047,color,7)
      m.rod(prev(.44*h),p(.44*h),.023,slate,5)
      m.face('boards',prev(.013,.012),p(.013,.012),p(.194,.012),prev(.194,.012),i%2?0x27363e:yellow,0,0,1.7,.181)
      if(style==='bridge'){
        m.rod(prev(.173),p(h),.025,0xb47c52,5)
        m.rod(prev(h),p(.173),.025,0xb47c52,5)
      }
      if(style==='start'||(style==='bus'||l===1&&s>710&&s<755)&&i%2){
        m.quad(prev(.228),p(.228),p(.879),prev(.879),style==='start'?0x142941:0x117f89)
        for(let j=0;j<2;j++){
          const z=mix(marks[i-1],s,.65-.31*j)
          const f=(v,y)=>edge(l,z+v,side,-.014,y)
          const col=i%2?yellow:0xfff5d6
          m.quad(f(-.17,.28),f(-.03,.28),f(.22,.56),f(.052,.56),col)
          m.quad(f(.052,.56),f(.22,.56),f(-.03,.836),f(-.17,.836),col)
        }
      }
    }
    prev=p
  }
}

function scaffold(l,m,a,b,style){
  const n=Math.ceil((b-a)/(style==='bridge'?2.53:3.24))
  const post=style==='bridge'?0xaa9675:metal
  for(let i=0;i<=n;i++){
    const s=mix(a,b,i/n),t=mix(a,b,(i+1)/n)
    const postAt=(station,side,offset=.19)=>at(l,station,side*(width(l,station)*.5-.19),-offset)
    const R=postAt(s,1),L=postAt(s,-1)
    const d=bed(l,s)-.78
    m.rod(L,R,.109,pine,4)
    for(const sign of [-1,1]){
      const p=postAt(s,sign),q=postAt(t,sign)
      const f=level(p,d),g=level(q,bed(l,t)-.78)
      m.rod(f,p,.067,post,7)
      if(s<b){
        m.rod(p,q,.104,pine,4)
        m.rod(p,g,.041,metal,5)
        m.rod(q,f,.036,metal,5)
        const bot=postAt(s,sign,.108),next=postAt(t,sign,.108)
        const center=at(l,s,0,-.108),end=at(l,t,0,-.108)
        m.face('boards',bot,center,end,next,0x996a40,0,s,2,t)
      }
      if(p[1]-d>2.4){
        const end=postAt(s,-sign)
        m.rod(p,level(end,d),.047,metal,5)
        for(let y=d+1;y<p[1];y+=1.43){
          m.rod(level(L,y),level(R,y),.04,post)
          if(s<b&&y<q[1]-.12)m.rod(level(p,y),level(q,y),.037,post)
        }
      }
    }
  }
}
function underpass(l,m,a,b,w){
  const p=(s,x)=>level(at(l,s,x),bed(l,s)-.036)
  for(let s=a;s<b;s++){
    m.face('asphalt',p(s,-w),p(s,w),p(s+1,w),p(s+1,-w),0xdbd6d1,-w,s,w,s+1)
    for(const side of [-1,1]){
      const x=w*side,lane=(w-.136)*side
      const paint=(s,x)=>{const q=p(s,x);q[1]+=.009;return q}
      m.quad(paint(s,x),paint(s,lane),paint(s+1,lane),paint(s+1,x),0xd8ceb0)
      const outside=(l&&a===711?(side>0?9.4:5.6):a===1070?10:a===811?8.24:a<10?9.5:a>=1510?7.2:w+.85)*side
      const kind=l&&a===896||a===1070||a>1643?'tile':'concrete'
      const path=(s,x)=>{const q=p(s,x);q[1]+=.041;return q}
      m.face(kind,path(s,x),path(s+1,x),path(s+1,outside),path(s,outside),0xd9d5c8,s,0,s+1,Math.abs(outside-x))
      m.face('stone',path(s,outside),path(s+1,outside),level(p(s+1,outside),bed(l,s+1)-3.74),level(p(s,outside),bed(l,s)-3.74),0xb1a086,s,0,s+1,3.74)
      m.face('block',p(s,x),p(s+1,x),level(p(s+1,x),bed(l,s+1)-3.52),level(p(s,x),bed(l,s)-3.52),0xc7c0a9,s,0,s+1,3.48)
    }
  }
}
function shipping(l,m,a,b){
  const p=(s,x,y=0)=>at(l,s,x,y)
  for(const d of [-1,1]){
    const x=1.306*d
    m.face('sheet',p(a,x,-2.7),p(b,x,-2.7),p(b,x),p(a,x),0xd4452b,0,0,12,2.7)
    for(const y of [-2.62,-.084])m.rod(p(a,x,y),p(b,x,y),.11,rust,4)
    for(const s of [a,b]){
      m.box(p(s,x,-1.35),.174,2.71,.21,rust,angle(l,s))
      m.box(p(s,x,-.122),.216,.196,.216,0xe5b739,angle(l,s))
    }
    for(let j=0;j<6;j++){
      const x=1.332*d
      m.box(p(a+.41+j*.109,x,-.64),.044,.53-j*.025,.063,j%2===0?yellow:0xf3ecd4,angle(l,a))
    }
  }
  for(const s of [a,b]){
    m.face('sheet',p(s,-1.29,-2.69),p(s,1.29,-2.69),p(s,1.29,-.02),p(s,-1.29,-.02),0xc13d29,0,0,2.58,2.67)
    const u=s+(s===a?-.03:.03)
    for(const x of [-1,-.26,.26,1]){
      m.rod(p(u,x,-2.61),p(u,x,-.11),.037,0xbaa996,6)
      for(const y of [-2.46,-1.62,-.23])
        m.box(p(u,x,y),.133,.084,.081,0x9e9e88,angle(l,s))
    }
  }
  scaffold(l,m,a,b,'frame')
}

function garage(l,m,a,b,col){
  const p=(s,x,y)=>at(l,s,x,y)
  const w=3.39
  // Keep the building skin beneath the riding deck. A single chord
  // between the gables crosses the sag and bend of the upper roof.
  const bays=8
  for(const d of [-1,1]){
    const x=w*d
    for(let i=0;i<bays;i++){
      const s=mix(a,b,i/bays),t=mix(a,b,(i+1)/bays)
      m.face('sheet',p(s,x,-5),p(t,x,-5),p(t,x,-.26),p(s,x,-.26),col,s-a,0,t-a,4.84)
      m.face('roof',p(s,x,-.26),p(s,0,-.26),p(t,0,-.26),p(t,x,-.26),0xa43f2f,x,s-a,0,t-a)
      m.rod(p(s,x,-.245),p(t,x,-.245),.08,0x752c28,5)
    }
    for(let s=a;s<=b;s+=(b-a)/4)m.rod(p(s,x,-5),p(s,x,-.18),.11,0x584535,4)
  }
  for(const s of [a,b]){
    m.face('block',p(s,-w,-5.4),p(s,w,-5.4),p(s,w,-.26),p(s,-w,-.26),0xb7a192,0,0,w*2,5.14)
    const u=s+(s===a?-.03:.03)
    m.face('sheet',p(u,-2.51,-4.57),p(u,2.51,-4.57),p(u,2.51,-.72),p(u,-2.51,-.72),col,0,0,5.02,3.85)
    for(const v of [-1,-.4])m.rod(p(u,-2.78,v),p(u,2.78,v),.078,0x644d3d,4)
    m.rod(p(u,0,-4.9),p(u,0,-.51),.065,metal,4)
  }
}

export function decks(l,core){
  const c=COURSES[l]
  for(const a of edges(l,-1).filter(e=>e.kind==='deck')){
    let s=a.s
    const style=s<10?'start':s===1185?'bridge':s===811?'bus':s>1650?'flowers':'plain'
    const piece=(s,t)=>{
      if(t<=s)return
      const m=core((s+t)*.5)
      for(const d of [-1,1])rail(l,m,d,s,t,s>=1527&&s<=1539?'roof':style)
      if(s===1527)shipping(l,m,s,t)
      else if(s===346)garage(l,m,s,t,0x4c8681)
      else if(s===382)garage(l,m,s,t,0xba7c3c)
      else scaffold(l,m,s,t,style)
    }
    for(const f of c.jumps)if(!f.side&&f.s>=a.s&&f.s<a.end){
      piece(s,f.s);s=f.s+f.span
    }
    piece(s,a.end)
    const width=style==='bus'?5.67:style==='flowers'?4.52:4.12
    underpass(l,core(a.s),a.s,a.end,width)
  }
  scaffold(l,core(0),-6,7,'start')
  underpass(l,core(0),-10,7,4.12)
}
