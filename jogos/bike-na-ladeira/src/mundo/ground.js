import {clamp,mix,smooth} from './math.js'
import {COURSES,width,height,point} from './route.js'
import {elevation} from './path.js'

// Nearest part of the race corridor, including both sides of every hairpin.
// Each cell stores segments overlapping it within reach, in world metres.
const tile=24,reach=32
const key=(x,z)=>(Math.floor(x/tile)+4096)*8192+Math.floor(z/tile)
export function indexRoute(line){
  const c=COURSES[line],cells=new Map()
  let a=point(line,-15)
  for(let s=-14;s<c.finish+65;s++){
    const b=point(line,s),dx=b.x-a.x,dz=b.z-a.z
    const seg={s:s-1,x:a.x,z:a.z,dx,dz,inv:1/(dx*dx+dz*dz)}
    const minX=Math.floor((Math.min(a.x,b.x)-reach)/tile),maxX=Math.floor((Math.max(a.x,b.x)+reach)/tile)
    const minZ=Math.floor((Math.min(a.z,b.z)-reach)/tile),maxZ=Math.floor((Math.max(a.z,b.z)+reach)/tile)
    for(let i=minX;i<=maxX;i++)for(let j=minZ;j<=maxZ;j++){
      const k=key(i*tile,j*tile)
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(seg)
    }
    a=b
  }
  return function nearest(x,z){
    let best=reach*reach,out
    const cell=cells.get(key(x,z))
    if(!cell)return null
    for(const q of cell){
      const u=x-q.x,v=z-q.z
      const t=clamp((u*q.dx+v*q.dz)*q.inv)
      const d=(u-t*q.dx)**2+(v-t*q.dz)**2
      if(d<best){
        best=d;out={s:q.s+t,side:q.dx*v-q.dz*u<0?-1:1}
      }
    }
    if(!out)return null
    out.distance=Math.sqrt(best)
    out.x=out.distance*out.side
    out.edge=out.distance-width(line,out.s)*.5
    return out
  }
}
const index=COURSES.map(c=>indexRoute(c.id))
export const nearest=(line,x,z)=>index[line](x,z)

// Street cut and fill. A short level shoulder meets the foundations. Where
// the road is elevated, keep the hillside below the timber and the roof deck.
const beneath=[
  [[-16,228],[-5,225],[13,224.15],[17,223.7]],
  [[127,197.5],[134,195],[140,193.4],[159,189],[163,188.2]],
  [[343,149.4],[352,145.4],[368,144.5],[382,142.3],[396,141.5],[410,140.65]],
  [[809,95],[821,93.3],[836,91.5],[853,90],[865,88.15]],
  [[1074,69.85],[1093,67.67],[1111,67.3]],
  [[1185,64.36],[1193,61.1],[1210,61.8],[1221,65.36]],
  [[1510,43.2],[1524,40.4],[1540,38.2],[1561,35.9]],
  [[1596,32.79],[1617,30.4],[1627,29.93],[1643,30.2]],
  [[1652,30.5],[1665,29],[1680,29]]
]
const slopes=[
  [[-16,103.2],[-6,102],[11,101.5],[24,101.35]],
  [[371,62.3],[379,59.5],[395,58.4],[401,57.95]],
  [[711,34.6],[734,28.3],[746,25.6],[766,25.25]],
  [[896,21.26],[912,18],[935,17.5],[952,17.43]]
]
export function bed(line,s){
  const c=COURSES[line],y=height(line,s)
  if(s>c.finish-36)return height(line,c.finish)
  for(const p of line?slopes:beneath){
    if(s<=p[0][0]||s>=p.at(-1)[0])continue
    for(let i=1;i<p.length;i++){
      const [a,h]=p[i-1],[b,k]=p[i]
      if(s<=b)return Math.min(y,mix(h,k,(s-a)/(b-a)))
    }
  }
  return y
}
// The flat iron roofs met at the sides of the stairways sit two or
// three metres down the cross slope, on narrow terraces cut in the bank.
export const terraces=[
  [32,49,1],[138,159,-1],[140,159,1],[186,216,1],[188,214,-1],
  [242,266,1],[342,403,-1],[346,393,1],[1187,1244,-1],[1267,1293,1]
]
const balconies=[[187,218,-1],[222,252,1],[264,278,-1],[518,543,-1],[532,554,1]]
export const terraceRanges=line=>line?balconies:terraces

// Ground coordinates for the three blocks of Plaza Sotomayor. The time
// trial follows the southeast edge of the real square. Its paving extends
// another fifty metres left of the course, across the Cochrane crossing.
const plaza=point(1,938)
const sn=Math.sin(plaza.angle),cs=Math.cos(plaza.angle)
export function squareGrid(x,z){
  const a=x-plaza.x,b=z-plaza.z
  return {s:938+sn*a-cs*b,x:cs*a+sn*b}
}
export function ground(line,x,z){
  let h=elevation(x,z)
  if(line===1&&z<-624&&x<151&&x>-95){
    const r=squareGrid(x,z)
    const inside=smooth(864,877,r.s)*smooth(1048,1030,r.s)*smooth(-73,-58,r.x)*smooth(-1,-5,r.x)
    if(inside)h=mix(h,bed(line,r.s)-.69,inside)
  }
  const near=nearest(line,x,z)
  if(!near)return h
  const {s,edge,distance}=near,c=COURSES[line]
  let cut=bed(line,s)
  if(line===1&&near.x<-4&&s>877)cut-=.48*smooth(-4,-7,near.x)
  for(const [a,b,side] of terraceRanges(line)){
    if(side!==near.side||s<a-2||s>b+2)continue
    cut-=3.48*smooth(a-2,a+2,s)*smooth(b+2,b-2,s)*smooth(-.7,1.87,edge)
  }
  // Lower the DEM under pavement, including the sides of the street
  // beneath the raised ramps. Concrete, the square and the carriageway
  // supply the final textured surface.
  const square=smooth(c.finish-58,c.finish-30,s)
  const park=smooth(1059,1069,s)*smooth(1121,1111,s)
  const start=smooth(22,15,s)
  const underpass=line?Math.max(start,smooth(702,711,s)*smooth(773,766,s),
    smooth(887,896,s)*smooth(960,953,s)):Math.max(park,start,smooth(805,811,s)*smooth(862,854,s),
    smooth(1504,1510,s)*smooth(1565,1559,s),smooth(1590,1596,s)*smooth(1649,1643,s))
  const apron=mix(2.7+underpass*6.1,21.4,square),outer=mix(14+underpass*6,32,square)
  const floor=mix(cut,h,smooth(apron,outer,distance-(distance-edge)*smooth(outer,apron,distance)))
  return floor-.31*Math.max(1-smooth(1.1,3.4,edge),underpass*(1-smooth(6.9,8.9,edge)),square*(1-smooth(14,18,edge)))
}
