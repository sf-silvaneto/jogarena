import {terrain} from '../data/district.js'
import {COURSES} from '../route.js'
import {ground,nearest} from '../ground.js'
import {streetGraph} from '../city/lots.js'
import {clamp,random} from '../math.js'

// The district ground is a stitched mesh. Test against the same triangles
// the player will see, including the fans between the 2 m and 10 m grids.
function surface(line,mesh,spots){
  if(!mesh)return (x,z)=>ground(line,x,z)
  const {x0,z0,cols,step}=terrain
  const key=(x,z)=>Math.floor((x-x0)/step)+cols*Math.floor((z-z0)/step)
  const cells=new Map()
  for(const {x,z} of spots)for(const i of [-3,3])for(const j of [-3,3])cells.set(key(x+i,z+j),[])
  const id=mesh.geometry.index.array,p=mesh.geometry.attributes.position.array
  for(let i=0;i<id.length;i+=3){
    const a=id[i]*3,b=id[i+1]*3,c=id[i+2]*3
    const x=(p[a]+p[b]+p[c])/3,z=(p[a+2]+p[b+2]+p[c+2])/3
    cells.get(key(x,z))?.push(a,b,c)
  }
  return (x,z)=>{
    const row=cells.get(key(x,z))
    if(row)for(let i=0;i<row.length;i+=3){
      const a=row[i],b=row[i+1],c=row[i+2]
      const u=p[b]-p[a],v=p[b+2]-p[a+2],s=p[c]-p[a],t=p[c+2]-p[a+2]
      const d=u*t-s*v
      if(Math.abs(d)<1e-5)continue
      const X=x-p[a],Z=z-p[a+2]
      const f=(X*t-Z*s)/d,g=(Z*u-X*v)/d
      if(f>=-.0001&&g>=-.0001&&f+g<1.0001)return p[a+1]*(1-f-g)+p[b+1]*f+p[c+1]*g
    }
    return ground(line,x,z)
  }
}

function buildings(parcels){
  const bounds=parcels.map(({ring})=>{
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
    for(const [x,z] of ring){
      x0=Math.min(x0,x);x1=Math.max(x1,x)
      z0=Math.min(z0,z);z1=Math.max(z1,z)
    }
    return {x0,x1,z0,z1,ring}
  })
  return (X,Z,sn,cs,L)=>{
    for(const b of bounds){
      if(b.x0>X+3||b.x1<X-3||b.z0>Z+3||b.z1<Z-3)continue
      let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
      for(const [x,z] of b.ring){
        const u=(x-X)*cs+(z-Z)*sn,v=(x-X)*sn-(z-Z)*cs
        x0=Math.min(x0,u);x1=Math.max(x1,u)
        z0=Math.min(z0,v);z1=Math.max(z1,v)
      }
      if(x0<1&&x1>-1&&z0<L*.5+.1&&z1>-L*.5-.1)return true
    }
    return false
  }
}

export function parking(line,parcels,mesh){
  const blocked=buildings(parcels)
  const finish=COURSES[line].finish
  const rng=random(87343),spots=[]
  const streets=streetGraph().filter(q=>q.pad>=2.55)
  function junction(x,z,sn,cs,L){
    for(const q of streets){
      if(Math.abs(q.sn*sn+q.cs*cs)>.898)continue
      const u=x-q.x,v=z-q.z
      if(Math.abs(u)>q.d+11||Math.abs(v)>q.d+11)continue
      // Clear both ends of the car from a crossing street, including
      // truncated segments meeting in a curved Y-junction.
      const reach=q.pad+.846
      for(const s of [0,-L*.5,L*.5]){
        const X=u+sn*s,Z=v-cs*s
        const t=clamp(X*q.sn-Z*q.cs,0,q.d)
        if((X-q.sn*t)**2+(Z+q.cs*t)**2<reach*reach)return true
      }
    }
    return false
  }
  for(const {x:X,z:Z,d,pad,sn,cs} of streets){
    if(d<6.3||pad<3.15)continue
    const n=Math.floor((d+.6)/7.05)
    for(let i=0;i<n;i++)for(const side of [-1,1]){
      const t=(i+.5)*d/n
      const x=X+sn*t+side*cs*(pad-1.33),z=Z-cs*t+side*sn*(pad-1.33)
      const r=nearest(line,x,z)
      if(!r||r.edge<8||r.edge>26||r.s>finish-48)continue
      if(line===1&&r.s>875)continue
      if(line===0&&(r.s>810&&r.s<855||r.s>1510&&r.s<1680))continue
      const L=3.89+rng()*.71
      if(!junction(x,z,sn,cs,L)&&!blocked(x,z,sn,cs,L))spots.push({x,z,s:r.s,sn:sn*side,cs:cs*side,L})
    }
  }
  const sample=surface(line,mesh,spots),result=[]
  for(const {x,z,s,sn,cs,L} of spots){
    if(result.some(q=>(x-q.x)**2+(z-q.z)**2<32))continue
    const y=(a,b)=>sample(x+cs*a+sn*b,z+sn*a-cs*b)
    const k=L*.30
    const A=y(-.73,-k),B=y(.73,-k),C=y(.73,k),D=y(-.73,k)
    const slope=(C+D-A-B)/(4*k),bank=(B+C-A-D)/2.92,twist=Math.abs(A+C-B-D)/4
    if(Math.abs(slope)>.22||Math.abs(bank)>.149||twist>.041)continue
    const middle=(A+B+C+D)*.25
    if(Math.abs(y(0,0)-middle)>.11)continue
    // Construct a rigid frame normal to the plane through the axles.
    const n=Math.hypot(1,slope,bank)
    const a=1/Math.hypot(1,slope)
    const u=(sn*slope+cs*bank)/n,v=(-cs*slope+sn*bank)/n
    const rx=(cs/n-v*slope)*a,rz=(sn/n+u*slope)*a
    const p=(X,Y,Z)=>[
      x+rx*X-u*Y-sn*a*Z,
      middle-.018+bank*a/n*X+Y/n-slope*a*Z,
      z+rz*X-v*Y+cs*a*Z
    ]
    result.push({x,z,s,L,p})
  }
  return result
}
