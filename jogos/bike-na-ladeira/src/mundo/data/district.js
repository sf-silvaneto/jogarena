// Street and building data © OpenStreetMap contributors (ODbL).
// Terrain from Mapzen/AWS Terrain Tiles (SRTM and other public sources).
// Source geometry and attribution in reference/valparaiso/DATA.md.
import {blocks,grid,tags} from './blocks.js'

function decode(){
  const data=atob(blocks)
  let offset=0
  function read(){
    let v=0,scale=1,b
    do{
      b=data.charCodeAt(offset++)
      v+=(b&127)*scale
      scale*=128
    }while(b>=128)
    return v
  }
  function delta(){
    const n=read()
    return n%2?-(n+1)/2:n/2
  }
  function record(id){
    const r={id}
    for(let n=read();n>0;n--){
      const [k,v]=tags[read()]
      r[k]=v
    }
    return r
  }

  const ways=[],buildings=[],points=new Map()
  let id=0,node=0
  for(let count=read();count>0;count--){
    const w=record(id+=delta())
    w.nodes=[]
    w.pts=[]
    let p=[0,0,0]
    for(let n=read();n>0;n--){
      node+=delta()
      w.nodes.push(node)
      if(points.has(node))p=points.get(node)
      else{
        p=[p[0]+delta(),p[1]+delta(),p[2]+delta()]
        points.set(node,p)
      }
      w.pts.push([p[0]/10,p[1]/10,p[2]/10])
    }
    ways.push(w)
  }
  id=0
  for(let count=read();count>0;count--){
    const b=record(id+=delta())
    b.ground=read()/10
    b.pts=[]
    let x=0,z=0
    for(let n=read();n>0;n--){
      x+=delta()
      z+=delta()
      b.pts.push([x/10,z/10])
    }
    buildings.push(b)
  }

  const heights=[],above=new Int32Array(grid.cols)
  for(let row=0;row<grid.rows;row++){
    let west=0
    const line=[]
    for(let col=0;col<grid.cols;col++){
      west+=delta()
      above[col]+=west
      line.push(above[col]/10)
    }
    heights.push(line)
  }
  if(offset!==data.length)throw Error('District map length mismatch')
  return {ways,buildings,terrain:{...grid,heights}}
}
export const {ways,buildings,terrain}=decode()
