import {width,angle} from '../route.js'
import {at,local} from '../mesh.js'
import {edgeAt,occupied} from '../edges.js'
import {uv,plate} from './ink.js'

// In the tight upper lanes the municipal plates identify actual streets
// intersecting the route. A few share the post with a traffic sign.
const posts=[
  [
    [403,-1,'cross'],[417.5,-1,null,'J. J. PÉREZ'],[476.9,1,'speed'],
    [517,1,null,'CARLOS LYON'],[596.7,-1,'stop'],[619.1,-1,'cross'],
    [634.1,1,null,'AV. ALEMANIA'],[668,1,'parking'],[708.2,1,'speed'],
    [873,1,'cross'],[880.1,-1,null,'CÁRCEL'],[916,1,'parking'],
    [934.5,1,null,'LA LEONA'],[1125,1,'parking'],
    [1496.3,-1,'cross','ATAHUALPA'],[1566,1,'stop','ELÍAS']
  ],
  [
    [34.8,-1,'speed'],[54.4,1,'cross','GALOS'],[123,-1,'stop','SAN ENRIQUE'],
    [169.3,1,'parking'],[195.4,-1,null,'LAUTARO ROSAS'],[282.8,1,'cross','URRIOLA'],
    [317.8,-1,null,'Pº ESMERALDA'],[431.5,-1,null,'PJE. GÁLVEZ'],
    [622.8,1,'speed'],[663.6,1,'stop'],[680.1,-1,null,'PRAT'],
    [770.7,-1,'cross'],[803.4,1,'parking'],[861.4,1,'cross','J. T. RAMOS']
  ]
]
export const streetNames=l=>posts[l].map(p=>p[3]).filter(Boolean)

// Stand the poles at the outer lip of the raised footpath or directly
// behind a rail. The face sits above the spectators and out of the lane.
function sign(m,ink,l,s,side,kind,name){
  const edge=edgeAt(l,s,side).kind
  if(edge!=='rail'&&!occupied(edge))return
  const h=name===undefined?2.82:kind?3.08:2.57
  const R=kind==='cross'?.503:kind==='stop'?.437:.387
  const bearing=angle(l,s)+side*.197
  const p=local(at(l,s,side*(width(l,s)*.5+.172)),bearing)
  const metal=0x636965,back=0x7d8588
  m.rod(p(0,-.17,0),p(0,h+(kind?.28:.16),0),.04,metal,7,true)
  m.rod(p(0,.061,0),p(0,.245,0),.072,0x54596a,6,true,.052)
  m.rod(p(0,.73,0),p(0,.82,0),.044,0xdedabd,7)
  if(name!==undefined){
    const x=.586*side,y=kind?2.323:h,w=.665,v=.171
    m.box(p(x,y,.058),w*2,v*2,.036,back,bearing)
    m.box(p(x,y,.022),w*1.89,.073,.045,metal,bearing)
    const f=(a,b)=>p(x+a*w,y+b*v,.079)
    ink.quad(f(-1,-1),f(1,-1),f(1,1),f(-1,1),0xffffff,plate(name))
  }
  if(!kind)return
  for(const d of [-.16,.16])m.box(p(side*.21,h+d,.011),.56,.051,.069,back,bearing)
  const point=(x,y,z)=>p(x*R+side*(R-.039),h+y*R,z)
  const count=kind==='stop'?8:kind==='cross'?4:20
  let a,b,t
  const [u,v,,,e,f]=uv(kind)
  for(let i=0;i<=count;i++){
    const theta=(i+(kind==='stop'?.5:0))*2*Math.PI/count
    const x=Math.cos(theta),y=Math.sin(theta)
    const c=point(x,y,.049),d=point(x,y,.073)
    const k=[(e+u+x*(e-u))/2,(v+f+y*(f-v))/2]
    if(i){
      m.quad(a,c,d,b,metal)
      m.tri(point(0,0,.049),c,a,back)
      ink.tri(point(0,0,.073),b,d,0xffffff,[(e+u)/2,(v+f)/2,...t,...k])
    }
    a=c;b=d;t=k
  }
}

export function signs(l,batch,marks){
  let row=0
  for(const [s,side,kind,name] of posts[l])sign(batch(s),marks(s),l,s,side,kind,name?row++:undefined)
}
