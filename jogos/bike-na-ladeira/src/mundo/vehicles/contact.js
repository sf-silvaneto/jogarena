import * as T from 'three'
import {Batch} from '../mesh.js'
import {point,width} from '../route.js'
import {smooth} from '../math.js'

class Shadow extends Batch{
  geometry(){
    const g=super.geometry()
    const rgba=new T.Float32BufferAttribute(this.count*4,4)
    for(let i=0;i<this.count;i++)rgba.setXYZW(i,.004,.003,.007,this.uvs[i*2])
    g.setAttribute('color',rgba)
    return g
  }
}

// The occlusion under a vehicle follows the street's actual crossfall.
// Unlike the shadow cast by the sun, it stays beneath the tyres in shade.
export function contact(collect,line){
  const mat=new T.MeshBasicMaterial({
    transparent:true,opacity:.81,vertexColors:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide
  })
  mat.forceSinglePass=true
  const shade=collect(mat,'Vehicle contact',168,203,Shadow,false)
  function add(o){
    const m=shade(o.s)
    let last
    const span=o.end-o.s
    for(let i=0;i<=Math.ceil(span*2)+1;i++){
      const s=o.s-.195+(span+.39)*i/(Math.ceil(span*2)+1)
      const k=smooth(o.s-.195,o.s+.423,s)*smooth(o.end+.195,o.end-.423,s)
      const row=[[0,.15],[.19,.86],[.43,1],[o.depth-.279,1],[o.depth-.087,.91],[o.depth+.17,0]].map(([d,v])=>{
        const p=point(line,s,o.side*(width(line,s)*.5-d))
        return [[p.x,p.y+.009-.024*(1-smooth(0,.32,d)),p.z],v*k]
      })
      if(last)for(let j=1;j<row.length;j++){
        const [a,b,c,d]=[row[j-1],row[j],last[j],last[j-1]]
        m.quad(a[0],b[0],c[0],d[0],0,[a[1],0,b[1],0,c[1],0,d[1],0])
      }
      last=row
    }
  }
  return {add,flush:shade.flush}
}
