import * as T from 'three'
import {Batch} from '../mesh.js'
import {hash} from '../math.js'

// Only used while building the district. Each bright pane puts a faint
// coloured patch on nearby sills, pavement and grilles. Index the sources
// by XZ cell, bake two bytes per street vertex, and fade with the hour.
const tiles=new Map()
const cell=2.5
const key=(i,j)=>i*16384+j
const threshold=[1,.22,.71,.45,1,.59,.34,1]
export function clearRooms(){tiles.clear()}

function roomSeed([x,y,z]){
  return hash(Math.round(x*16),Math.round(z*16)+Math.round(y*64)*8192)
}

// Select the filled and reflected portions together so there is no
// discontinuity where the upper half reflects the sky.
export function roomKind(lowerLeft){
  const t=roomSeed(lowerLeft)
  return t<.61?'plain':t<.76?'copper':t<.85?'linen':t<.91?'cool':'peach'
}

export function opening(a,b,c,energy,cool=false,shop=false){
  const x=(a[0]+c[0])*.5,z=(a[2]+c[2])*.5
  const y=a[1]+(c[1]-a[1])*(shop?.317:.457)
  const dx=b[0]-a[0],dz=b[2]-a[2],w=Math.hypot(dx,dz)
  if(w<.03||energy<.035)return
  const reach=shop?2.65:1.77,r=shop?3.2:2.84
  const light={x,z,y,nx:-dz/w,nz:dx/w,w:w*.5,inv:1/(reach*reach),
    strength:energy*(shop?.54:.37),cool}
  for(let i=Math.floor((x-r)/cell);i<=(x+r)/cell;i++){
    for(let j=Math.floor((z-r)/cell);j<=(z+r)/cell;j++){
      const id=key(i,j)
      if(!tiles.has(id))tiles.set(id,[])
      tiles.get(id).push(light)
    }
  }
}

export function irradiance(batch){
  const p=batch.positions
  const normals=batch.normals
  const output=new Uint8Array(batch.count*2)
  if(!tiles.size)return output
  let id,group
  for(let i=0,offset=0;i<p.length;i+=3,offset+=2){
    const x=p[i],y=p[i+1],z=p[i+2]
    const k=key(Math.floor(x/cell),Math.floor(z/cell))
    if(id!==k){group=tiles.get(k);id=k}
    if(!group)continue
    const ground=Math.abs(normals[i+1])>.82
    let warm=0,cool=0
    for(let j=0;j<group.length;j++){
      const l=group[j]
      const dx=x-l.x,dz=z-l.z,dy=y-l.y
      const fall=1-(dx*dx+dy*dy+dz*dz)*l.inv
      if(fall<=0&&(!ground||dy>-.42||dy<-3.6))continue
      const across=dx*l.nx+dz*l.nz
      if(across<-.145)continue
      let g=fall>0?fall*fall*l.strength*Math.min(1,.53+across*2.4):0
      // A longer, soft-edged pool on stair treads and thresholds. Keep
      // the footprint tied to the width and outward normal of the pane.
      if(ground&&dy<-.42&&dy>-3.6&&across>.09&&across<2.6){
        const along=Math.abs(dz*l.nx-dx*l.nz)
        const u=along/(l.w+across*.25+.03),v=(across+.43*dy)*.77
        const focus=1-u*u*u*u-v*v
        if(focus>0)g+=focus*l.strength*(1+dy/3.6)*Math.min(1,.42+along*3)
      }
      if(l.cool)cool+=g
      else warm+=g
    }
    output[offset]=Math.min(warm*255,255)
    output[offset+1]=Math.min(cool*255,255)
  }
  return output
}

// A single byte controls the light behind each window, irrespective of
// how many facets the steep curved frontage needed for its panes. In the
// atlas the two highest rows are apartments and shop windows respectively.
export class Glass extends Batch{
  constructor(){super();this.gains=[]}
  quad(a,b,c,d,color,uv,anchor=a,studio=false){
    super.quad(a,b,c,d,color,uv)
    const r=roomSeed(anchor)
    // Full-resolution atlas coordinates in glass.js, inset two pixels.
    const top=uv?Math.round((1-uv[5])*1920)-2:-1
    const left=uv?uv[0]*1536:0
    let strength=1
    if(top===0){
      const id=Math.floor(left/192)
      const cutoff=threshold[id]
      strength=r<cutoff?0:.15+.83*(r-cutoff)/(1-cutoff)
      // A curved pane may consist of several strips. Each strip only
      // contributes the fraction of the light that it covers.
      const area=(uv[2]-uv[0])*1536/188
      opening(a,b,c,strength*area,id===3)
    }else if(top===288){
      const id=Math.floor(left/256)
      // The small studios on Gálvez stay open for the evening race.
      strength=studio?.39+.34*r:id===2||r<.097?0:.101+.83*r*r
      const area=(uv[2]-uv[0])*1536/252
      opening(a,b,c,strength*area,id===5,true)
    }else if(top===832&&left>512&&left<768){
      strength=r<.64?0:.12+.52*r
    }
    const gain=Math.round(255*strength)
    this.gains.push(gain,gain,gain)
    if(d)this.gains.push(gain)
  }
  geometry(){
    const g=super.geometry()
    g.setAttribute('roomGain',new T.Uint8BufferAttribute(this.gains,1,true))
    return g
  }
}
