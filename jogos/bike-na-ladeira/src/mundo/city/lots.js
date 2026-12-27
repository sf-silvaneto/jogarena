import {buildings,terrain,ways} from '../data/district.js'
import {nearest,ground,squareGrid} from '../ground.js'
import {point,width} from '../route.js'
import {occupied,edgeAt} from '../edges.js'
import {shore} from '../coast/shore.js'
import {random} from '../math.js'

const {x0,z0,rows,cols,step}=terrain
const sx=(cols-1)*step,sz=(rows-1)*step
export function lane(w){
  switch(w.kind){
    case 'primary':return 6.1
    case 'primary_link':case 'secondary':return 4.5
    case 'tertiary':case 'living_street':return 3.75
    case 'residential':return 3.15
    case 'service':return 2.55
    case 'funicular':return 2.6
    case 'steps':case 'pedestrian':return 1.56
    default:return 1.09
  }
}

export function streetGraph(){
  const spans=[]
  for(const w of ways){
    const pad=lane(w)
    for(let i=1;i<w.pts.length;i++){
      const [x,y,z]=w.pts[i-1],[u,,v]=w.pts[i]
      const d=Math.hypot(u-x,v-z)
      if(d>.01)spans.push({x,z,d,pad,sn:(u-x)/d,cs:(z-v)/d})
    }
  }
  return spans
}
// One-metre land use mask. Reserve the surveyed roads first, so a
// reconstructed block can't turn a mapped stair into a dead end.
function plan(spans,line){
  const bits=new Uint8Array(sx*sz),index=(x,z)=>(z-z0|0)*sx+(x-x0|0)
  const reserve=(x,z,r)=>{
    const a=Math.max(0,x-x0-r|0),b=Math.min(sx,x-x0+r+1|0)
    for(let j=Math.max(0,z-z0-r|0);j<Math.min(sz,z-z0+r);j++)bits.fill(1,j*sx+a,j*sx+b)
  }
  for(const {x,z,d,pad,sn,cs} of spans)
    for(let i=0;i<d+1;i+=1.25)reserve(x+i*sn,z-i*cs,pad+.2)
  // Public spaces and the cultural park.
  for(let z=80;z<=234;z+=5)for(let x=15;x<=190;x+=5)
    if(x>135-.75*z&&x<213-.205*z&&z>114-.07*x&&z<250-.108*x)reserve(x,z,4)
  reserve(197,163,9)
  reserve(222,-30,13)
  reserve(391,-176,21)
  const mark=(x,z)=>{if(x>=x0&&x<x0+sx&&z>=z0&&z<z0+sz)bits[index(x,z)]=1}
  function block(ring,x,z){
    for(let i=0;i<ring.length;i++){
      const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length]
      const n=Math.ceil(Math.hypot(c-a,d-b)*1.4)
      for(let j=0;j<n;j++)mark(a+(c-a)*j/n,b+(d-b)*j/n)
    }
    mark(x,z)
  }
  function free(x,z){
    if(line===1&&z<-620&&x<145&&x>-96){
      const p=squareGrid(x,z)
      if(p.s>871&&p.s<1042&&p.x>-62&&p.x<7)return false
    }
    return x>x0+1&&x<x0+sx-1&&z>z0+1&&z<z0+sz-1&&!bits[index(x,z)]&&z>shore(x)+3
  }
  function fill(ring,value=1){
    let lo=sz,hi=0
    for(const [x,z] of ring){lo=Math.min(lo,z-z0);hi=Math.max(hi,z-z0)}
    for(let j=Math.max(0,Math.floor(lo));j<Math.min(sz,hi);j++){
      const v=z0+j+.5,cuts=[]
      for(let i=0,k=ring.length-1;i<ring.length;k=i++){
        const [a,b]=ring[k],[c,d]=ring[i]
        if((b>v)!==(d>v))cuts.push(a+(c-a)*(v-b)/(d-b)-x0)
      }
      cuts.sort((a,b)=>a-b)
      for(let i=1;i<cuts.length;i+=2){
        const a=Math.max(0,Math.floor(cuts[i-1])),b=Math.min(sx,Math.ceil(cuts[i]))
        if(b>a)bits.fill(value,j*sx+a,j*sx+b)
      }
    }
  }
  return {free,block,fill,label:(x,z)=>bits[index(x,z)]}
}
export function clearance(line,r){
  if(!r)return 0
  const k=edgeAt(line,r.s,r.side).kind
  if(k==='square')return line&&r.side>0&&r.s<957?4.56:11
  if(k==='home'||k==='hut'||k==='front')return 5.1
  if(k==='rail')return 5.2
  return occupied(k)?3.07:k==='deck'?3.3:1.07
}
export function area(ring){
  let a=0
  for(let i=0,j=ring.length-1;i<ring.length;j=i++)
    a+=ring[j][0]*ring[i][1]-ring[j][1]*ring[i][0]
  return .5*a
}
export function centre(ring){
  let x=0,z=0
  for(const [a,b] of ring){x+=a;z+=b}
  return [x/ring.length,z/ring.length]
}
export function lots(line){
  const rng=random(31526),spans=streetGraph()
  const {free,block,fill,label}=plan(spans,line)
  const parcels=[]
  for(const b of buildings){
    const ring=b.pts.map(p=>p.slice())
    const [x,z]=centre(ring)
    if(z<shore(x)+1)continue
    // Clip back the occasional footprint extending into the safety fencing
    // or a reconstructed crossing. Never displace a building wholesale.
    const r=nearest(line,x,z)
    if(r&&r.edge<clearance(line,r)-.5)continue
    for(const v of ring){
      const a=nearest(line,...v)
      if(!a)continue
      const pad=clearance(line,a)
      if(a.edge>=pad)continue
      const p=point(line,a.s,a.side*(width(line,a.s)*.5+pad+.29))
      v[0]=p.x;v[1]=p.z
    }
    const sq=Math.abs(area(ring))
    if(sq<2)continue
    block(ring,x,z)
    parcels.push({ring,x,z,r,id:b.id,kind:b.kind,sq,levels:b.levels})
  }
  const mapped=parcels.length
  let seed=0
  function insert(x,z,sn,cs,w,d){
    if(!free(x,z))return
    const r=nearest(line,x,z)
    if(r&&r.edge<clearance(line,r)+Math.min(w,d)-.05)return
    const ring=[]
    const u=cs*w,v=sn*w,a=-sn*d,b=cs*d
    // Test every edge against the land use mask and the local route.
    for(let i=0;i<4;i++){
      const dx=(i===1||i===2?1:-1),dz=i<2?1:-1
      const X=x+dx*u+dz*a,Z=z+dx*v+dz*b
      if(!free(X,Z))return
      if(r){
        const near=nearest(line,X,Z)
        if(near&&near.edge<clearance(line,near))return
      }
      ring.push([X,Z])
    }
    for(let i=0;i<4;i++){
      const [X,Z]=ring[i],[U,V]=ring[(i+1)%4]
      for(let t=.2;t<=.81;t+=.2)if(!free(X+(U-X)*t,Z+(V-Z)*t))return
    }
    block(ring,x,z)
    parcels.push({ring,x,z,r,id:-(++seed),sq:4*w*d})
  }
  // Step frontage lots up each side of the mapped roads, then grow a
  // second row behind them. These are half widths and half depths.
  for(let band=0;band<2;band++)for(const {x,z,d,pad,sn,cs} of spans){
    for(const side of [-1,1]){
      for(let i=rng()*4;i<d;i+=6.7+rng()*2.7){
        const w=2.6+rng()*2.2,depth=3+rng()*2.7,dx=side*(pad+depth+1.45+band*10.3+rng()*1.36)
        insert(x+i*sn+dx*cs,z-i*cs+dx*sn,cs,-sn,w,depth)
      }
    }
  }
  // Infill the gaps in the small upper blocks. Preserve open gullies
  // on slopes far from any street.
  for(let i=0;i<37000;i++){
    const {x,z,sn,cs}=spans[(rng()*spans.length)|0]
    insert(x+rng()*80-40,z+rng()*80-40,sn,cs,2.5+rng()*2.7,3+rng()*2.2)
  }
  // A perimeter mask separates adjacent small lots, but can leave
  // room for entire houses inside the larger mapped buildings. Give
  // surveyed footprints priority in a second pass. Candidate IDs stay
  // stable, including the houses with individually fitted terraces.
  for(let i=0;i<mapped;i++)fill(parcels[i].ring,2)
  const kept=parcels.filter(({id,x,z,ring})=>{
    if(id>0)return true
    if(label(x,z)>1||ring.some(([a,b])=>label(a,b)===2))return false
    fill(ring,3)
    return true
  })
  for(const p of kept)p.ground=ground(line,p.x,p.z)
  return {parcels:kept,mapped,free}
}
