import {width,bend,kerb,bounds,angle} from '../route.js'
import {at,local,tint} from '../mesh.js'
import {mix,random} from '../math.js'
import {seat,paved,strip} from './ground.js'
import {uv} from './ink.js'

// The lid follows the grade but stays round in plan. A rough old patch
// of asphalt under the casting breaks up the surrounding paving.
function lid(m,ink,line,s,x,scale,angle,dark){
  const n=20,R=.443*scale
  const f=1/(1-x*bend(line,s))
  const at=(i,r,h)=>{
    const a=i*Math.PI*2/n
    return seat(line,s+f*r*Math.sin(a),x+r*Math.cos(a),h)
  }
  strip(ink,line,'patch',s-R*1.7,s+R*1.7,()=>[x-R*1.7,x+R*1.7],0xeee6d7)
  const fill=seat(line,s,x,.009)
  const colors=dark?[0x433e35,0x957158,0x694c3e,0x352c2b]:[0x49423d,0x948b7e,0x635b4d,0x2d2928]
  const rings=[[1,.003],[.959,.013],[.917,.017],[.86,.017],[.847,.009]]
  const [u,v,,,a,b]=uv(dark?'iron2':'iron')
  const tex=i=>{
    const d=i*Math.PI*2/n+angle
    return [mix(u,a,.5+.477*Math.cos(d)),mix(v,b,.5+.477*Math.sin(d))]
  }
  let prev
  for(let i=0;i<=n;i++){
    const rim=rings.map(([r,h])=>at(i,r*R,h))
    if(i){
      for(let j=0;j<4;j++)m.quad(prev[j],rim[j],rim[j+1],prev[j+1],tint(colors[j],.94+.08*Math.sin(i*1.32)))
      m.tri(fill,prev[4],rim[4],0x423732)
      ink.tri(fill,prev[4],rim[4],0xffffff,[(u+a)/2,(v+b)/2,...tex(i-1),...tex(i)])
    }
    prev=rim
  }
}

function grate(m,line,s,side,rand){
  const w=.403+rand()*.068,d=.81+rand()*.13
  // A drain is rectangular even where the two gutters are converging.
  // Fit it inside the narrowest part of its footprint.
  const narrow=Math.min(width(line,s-.56),width(line,s),width(line,s+.56))
  const centre=side*(narrow*.5-w*.5-.093)
  const f=1/(1-centre*bend(line,s))
  // Use one rigid casting plane. Sampling the grade separately under
  // each bar can bow the grate into its own recess at stair landings.
  const X=w/2,Y=d/2
  const base=at(line,s,centre),frame=local(base,angle(line,s))
  const level=(x,y)=>seat(line,s+y*f,centre+x,0)[1]-base[1]
  const dx=(level(X,0)-level(-X,0))/w,dy=(level(0,Y)-level(0,-Y))/d
  let lift=-Infinity
  for(const x of [-X,0,X])for(const y of [-Y,-Y*.5,0,Y*.5,Y])
    lift=Math.max(lift,level(x,y)-dx*x-dy*y)
  const p=(x,y,h)=>frame(x,lift+dx*x+dy*y+h,-y)
  function band(x,y,u,v,height,col){
    m.quad(p(x,y,height),p(u,y,height),p(u,v,height),p(x,v,height),col)
  }
  band(-X-.029,-Y-.025,X+.029,Y+.025,.006,0x302723)
  band(-X,-Y,X,Y,.009,0x191b1d)
  const rust=rand()<.71?0x6d4d39:0x524e45
  for(const k of [-1,1]){
    const a=X+.029,b=Y+.025
    m.quad(p(a*k,-b,-.052),p(a*k,b,-.052),p(a*k,b,.006),p(a*k,-b,.006),0x302723)
    m.quad(p(-a,b*k,-.052),p(a,b*k,-.052),p(a,b*k,.006),p(-a,b*k,.006),0x302723)
    band(k*(X-.03),-Y,k*X,Y,.018,rust)
    band(-X+.03,k*(Y-.04),X-.03,k*Y,.018,rust)
  }
  for(let i=1;i<11;i++){
    const y=mix(.024-Y,Y-.024,i/11),color=tint(rust,.83+rand()*.51)
    band(.025-X,y-.017,X-.025,y+.017,.021,color)
    band(.025-X,y-.017,X-.025,y-.009,.022,tint(color,1.72))
    m.quad(p(.025-X,y-.017,.009),p(X-.025,y-.017,.009),
      p(X-.025,y-.017,.021),p(.025-X,y-.017,.021),0x492d22)
  }
  band(-.014,.033-Y,.014,Y-.033,.024,tint(rust,1.24))
}

export function ironwork(l,detail,marks,c){
  const rng=random(41517+l)
  const good=s=>paved(l,s-.83)&&paved(l,s+.83)&&width(l,s)>3.45&&
    !kerb(l,s-1)&&!kerb(l,s+1)&&Math.abs(bend(l,s))<.076&&
    !c.sections.some(g=>Math.abs(s-g.s)<2)&&!bounds(l,s).obstacle
  // Stagger the inlets between opposite gutters. Keep each grate out
  // from underneath parked vehicles, including the full front overhang.
  for(let s=84;s<c.finish;s+=25+Math.floor(rng()*12)){
    let t=s
    while(t<c.finish&&!good(t))t++
    if(t>=c.finish)break
    s=t
    if(bounds(l,s-.65).obstacle&&good(s+1))t++
    if(bounds(l,s+.65).obstacle&&good(s-1))t--
    const side=rng()<.5?1:-1
    grate(detail(t),l,t,side,rng)
    if(rng()<.27)grate(detail(t),l,t,-side,rng)
  }
  const covers=l?
    [30,67,104,134,170,300,434,563,639,704,783,811,843,890,975]:
    [86,174,300,340,405,463,507,538,567,622,677,718,754,789,866,913,953,986,1047,1125,1162,1270,1363,1392,1433,1503,1564,1690]
  for(const t of covers){
    let s=t
    while(s<t+8&&!good(s))s++
    if(s>=c.finish||s>=t+8)continue
    const x=(rng()<.5?-1:1)*Math.min(width(l,s)*.5-1.08,.42+rng()*.84)
    lid(detail(s),marks(s),l,s,x,.89+rng()*.24,rng()-.5,rng()<.44)
  }
}
