import {COURSES,angle,point,width,height} from '../route.js'
import {edgeAt,occupied} from '../edges.js'
import {mix,random} from '../math.js'
import {local,tint} from '../mesh.js'
import {bed} from '../ground.js'

const wire=0x151b23,steel=0x59616a,cement=0x9c9587,tape=0xf4ad26
const wood=[0x705744,0x4d4035,0x8f7256,0x756354]

function cable(m,p,q,slack,r,twist=0,c=wire){
  const n=slack>.56?11:6
  let a=p
  for(let j=1;j<=n;j++){
    const t=j/n,sag=t*(1-t)*4
    const b=[mix(p[0],q[0],t)+twist*sag,mix(p[1],q[1],t)-slack*sag,mix(p[2],q[2],t)-twist*sag*.56]
    m.rod(a,b,r,c,3)
    a=b
  }
}
function porcelain(m,p,y,x){
  m.rod(p(x,y-.04),p(x,y+.21),.038,wire)
  for(let d=0;d<3;d++)m.rod(p(x,y+.05+d*.06),p(x,y+.086+d*.06),.071,0xbbd6c6,6,true,.054)
}
function luminaire(m,p,h,side,bearing){
  const d=-side
  m.rod(p(.06*d,h),p(1.13*d,h+.66),.045,steel,6)
  m.rod(p(1.13*d,h+.66),p(2*d,h+.74),.039,steel,6)
  m.rod(p(.06*d,h-.35),p(.89*d,h+.5),.028,steel,4)
  m.box(p(d*2.14,h+.687),.75,.125,.35,0x66717a,bearing)
  const bulb=p(d*2.14,h+.611)
  m.box(bulb,.59,.046,.293,0xdde1d9,bearing)
  return {bulb,bearing}
}

function pole(m,l,s,side,R,inset,rng,hazard=false){
  const bearing=angle(l,s)
  const dir=point(l,s,side*(width(l,s)*.5+inset))
  const road=height(l,s)
  const base=hazard?road:bed(l,s)
  const timber=rng()<.74&&s<(l?676:1450)
  const color=timber?wood[rng()*4|0]:cement
  const {jumps,wall,sections}=COURSES[l]
  const high=jumps.some(j=>s>=j.s-14&&s<=j.landing+1)
  // Keep the lower telephone bundles above the taller timing beam
  // where the start of a wall ride shares a split with the street.
  const raised=wall&&sections.some(g=>g.s>=wall.s&&g.s<=wall.end&&Math.abs(g.s-s)<16)
  const H=7.1+rng()*1.96+road-base+(high?3.03:raised?1.42:0)
  const lean=(hazard?0:-side)*(.015+rng()*.038),tip=(hazard?0:rng()-.5)*.048
  const transform=local([dir.x,base,dir.z],bearing)
  const p=(x,y,z=0)=>transform(x+y*lean,y,z+y*tip)
  m.rod(p(0,-2),p(0,H),R,color,10,true,R*.72)
  m.rod(p(0,-.27),p(0,.89),R*1.06,tint(color,.52),10,true)
  m.rod(p(0,1.65),p(0,1.71),R*.99,steel,9,true)
  m.rod(p(0,H-1.53),p(0,H-1.31),R*.91,wire,8,true)
  if(hazard){
    m.rod(p(0,.05),p(0,1.4),R*1.054,0x242a30,9,true)
    for(let i=0;i<5;i++)
      m.rod(p(0,.13+i*.26),p(0,.26+i*.26),R*1.065,tape,9)
    // The pad closes the unrideable slit behind the pole.
    m.box(transform(side*(-inset+R)*.5,.48,0),-inset+R,.96,.21,0x303a43,bearing)
    m.box(transform(side*(-inset+R)*.5,.84,0),-inset+R,.13,.218,tape,bearing)
  }else{
    m.rod(p(0,.7),p(0,.86),R*1.08,tape,9,true)
    m.rod(p(0,1.11),p(0,1.17),R*1.0,0xe9e5d7,9,true)
  }
  m.box(p(0,H-.34),2.03,.105,.114,timber?color:steel,bearing)
  for(const x of [-.89,-.47,.56,.9])porcelain(m,p,H-.32,x)
  for(const d of [-1,1])m.rod(p(d*.73,H-.38),p(0,H-1.01),.027,steel)
  if(rng()<.35){
    const x=.26*side
    m.rod(p(x,H-2.37),p(x,H-1.51),.229,0x7b8587,9,true)
    for(const a of [-2.2,-1.57,-2.14])m.rod(p(x,H+a),p(x,H+a+.06),.249,steel,9,true)
    for(const d of [-1,1])porcelain(m,p,H-1.5,x+d*.11)
  }
  if(rng()<.68){
    m.box(p(-side*.147,H-2.37),.21,.45,.27,0x363940,bearing)
    // Loops of spare drop cable left by the lineman.
    let prev
    for(let i=0;i<=15;i++){
      const a=i*Math.PI*2/15
      const now=p(-side*.157,H-1.79+.29*Math.sin(a),.24*Math.cos(a))
      if(i)m.rod(prev,now,.021,wire,4)
      prev=now
    }
  }
  const lamp=s>82&&rng()<.56?luminaire(m,p,H-2.41,side,bearing):null
  return {s,H,p,side,lamp}
}

const carcel=[
 [12,-1],[26,1],[47,1],[70,-1],[85,-1],[98,1],[119,-1],[143,1],[160,1],[178,-1],
 [199,1],[216,-1],[238,-1],[258,1],[278,1],[291,-1],[327,-1],[343,1],[365,1],
 [397,-1],[415,1],[433,-1],[455,-1],[482,1],[503,1],[523,1],[541,-1],[566,-1],
 [585,1],[602,1],[643,1],[662,-1],[688,1],[711,-1],[738,-1],[760,1],[785,-1],
 [804,1],[823,-1],[843,1],[862,1],[882,1],[901,-1],[922,1],[945,1],[963,-1],
 [983,1],[1004,-1],[1015,1],[1059,-1],[1081,1],[1105,-1],[1122,1],[1162,-1],
 [1182,1],[1203,-1],[1221,1],[1238,-1],[1254,1],[1272,-1],[1291,1],[1311,1],
 [1328,1],[1343,-1],[1365,-1],[1386,1],[1406,1],[1446,-1],[1466,-1],[1484,1],
 [1501,1],[1522,-1],[1547,1],[1571,-1],[1589,1],[1614,1],[1641,-1],[1660,1]
]
// On Alegre the line follows both landings at Templeman, spans the
// gallery, doubles back at the Fischer stair and keeps the Sotomayor
// skyline open. The collision poles are inserted from the race survey.
const alegre=[
 [14,1],[29,-1],[46,-1],[79,1],[99,-1],[121,1],[139,-1],[174,1],[191,-1],
 [211,-1],[228,1],[251,-1],[269,-1],[289,1],[311,-1],[328,1],[345,-1],
 [387,-1],[402,1],[421,1],[438,-1],[461,1],[481,1],[517,-1],[534,1],[549,-1],
 [567,-1],[588,1],[608,1],[626,-1],[646,1],[666,1],[681,-1],[701,1],
 [722,-1],[742,1],[760,1],[776,-1],[799,1],[819,1],[862,-1],[882,-1]
]
const feeds=[
  [[0,104],[145,335],[392,802],[860,1058],[1099,1502],[1559,1591]],
  [[0,179],[209,335],[401,515],[548,562],[613,710],[770,856]]
]
export function power(l,bin,lights=[]){
  const rng=random(218723+l)
  const points=(l?alegre:carcel).slice()
  for(const o of COURSES[l].obstacles)if(o.kind==='pole')points.push([(o.s+o.end)/2,o.side,o])
  points.sort((a,b)=>a[0]-b[0])
  let prev
  for(const [s,side,hit] of points){
    const m=bin(s)
    const k=edgeAt(l,s,side).kind
    const R=hit?(hit.end-hit.s)*.478:.114+rng()*.052
    const setback=hit?R-hit.depth:!l&&s===365?1.9:occupied(k)?2.34:k==='deck'?1.29:k==='rail'?.42:.214
    const site=pole(m,l,s,side,R,setback,rng,!!hit)
    if(site.lamp)lights.push(site.lamp)
    if(prev){
      const {p,H}=site
      for(const x of [-.89,-.47,.56,.9])
        cable(m,prev.p(x,prev.H-.12),p(x,H-.12),.48+rng()*.39,.018,rng()*.04)
      for(let j=0;j<6;j++){
        const off=(j-2.5)*.033,d=j*.115+1
        cable(m,prev.p(off,prev.H-d),p(off,H-d),.57+rng()*1.25,j===3?.037:.021,(rng()-.5)*.31)
      }
      // One short service feed crosses to the nearest facade on the
      // opposite side of the street, sometimes with a second thin drop.
      if(feeds[l].some(([a,b])=>s>a&&s<b)){
        const t=s+rng()*5-2.5,a=point(l,t,-side*(width(l,t)*.5+2.45))
        const h=a.y+5.47+rng()*1.46
        // Brace even a low roof with a receiving service mast.
        m.rod([a.x,a.y-2,a.z],[a.x,h+.29,a.z],.067,0x5a5751,7,true)
        m.rod([a.x,h-.52,a.z],[a.x,h+.16,a.z],.098,steel,7,true)
        for(let j=0;j<3;j++)cable(m,p(0,H-1.74+j*.08),[a.x,h+j*.07,a.z],.49+rng()*.53,.017,.051)
      }
    }
    prev=site
  }
}
