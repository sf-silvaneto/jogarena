import * as T from 'three'
import {terrain,ways} from '../data/district.js'
import {random,noise} from '../math.js'
import {nearest,ground} from '../ground.js'
import {lane} from './lots.js'
import {shore} from '../coast/shore.js'

const {x0,z0,cols,rows,step}=terrain
const w=(cols-1)*step,h=(rows-1)*step

// Parcel shadows, footways and minor streets sit on the terrain itself.
// This also puts the network under the course where it crosses a street.
function baseMap(parcels){
  const map=document.createElement('canvas')
  const px=1.6
  map.width=w*px;map.height=h*px
  const g=map.getContext('2d',{alpha:false})
  const rng=random(92319)
  g.scale(px,px);g.translate(-x0,-z0)
  g.fillStyle='#95904f';g.fillRect(x0,z0,w,h)
  for(let i=0;i<15800;i++){
    const x=x0+rng()*w,z=z0+rng()*h,r=rng()*20+1
    const residential=z<-220&&x>-870
    g.fillStyle=residential?(rng()<.5?'#b39f88':'#83776b'):['#99815f','#97734c','#727a3f','#ab9061','#68723f','#ac884d'][rng()*6|0]
    g.globalAlpha=.21+rng()*.41
    g.beginPath();g.ellipse(x,z,r,r*.8,0,0,7);g.fill()
  }
  g.globalAlpha=1
  for(let i=0;i<58000;i++){
    const x=x0+rng()*w,z=z0+rng()*h
    const w1=.45+rng()*3.1,h1=.54+rng()*3.7
    g.fillStyle=rng()>.56?'#49392351':'#e4d4923c'
    g.fillRect(x,z,w1,h1)
  }
  g.fillStyle='#82924b'
  g.beginPath()
  for(const [x,z] of [[12,183],[47,234],[125,233],[173,150],[177,110],[84,132]])g.lineTo(x,z)
  g.fill()
  g.lineJoin=g.lineCap='round'
  // Paved aprons and patches of bare earth between the buildings.
  // Extend these under the footways so patios stop at the kerb.
  const yards=['#8b826f','#afa28d','#a08c77','#a19d90','#958877']
  for(const {ring,r,id,ground} of parcels){
    if(!r&&id<0)continue
    g.beginPath()
    for(const [x,z] of ring)g.lineTo(x,z)
    g.closePath()
    g.lineJoin='bevel'
    g.lineWidth=ground<55?7.8:2.76+rng()*3.3
    g.strokeStyle=yards[rng()*yards.length|0]
    g.stroke()
  }
  // Paint through junctions in successive layers. The road width is in
  // metres, even where a flight changes into a pedestrian connection.
  g.lineJoin='round'
  const paving={concrete:'#908980',asphalt:'#656466',paving_stones:'#988c7f',sett:'#8c8079',unpaved:'#997957'}
  for(let pass=0;pass<5;pass++)for(const way of ways){
    const d=lane(way)*2
    const stair=way.kind==='steps',drive=d>=6
    if((pass===1||pass===3)&&!drive||pass===4&&d<7.4&&!stair)continue
    const color=paving[way.surface]||(drive?'#656365':'#958977')
    if(pass===0){
      g.strokeStyle=drive?'#bcb5a7':'#a49a8c'
      g.lineWidth=drive?d+3.26:d+.68
    }else if(pass===1){
      g.strokeStyle='#5b544f'
      g.lineWidth=d+.71
    }else if(pass===2){
      g.strokeStyle=stair?'#aca49a':drive?'#535052':color
      g.lineWidth=d
    }else if(pass===3){
      g.strokeStyle=color
      g.lineWidth=d-.94
    }else{
      g.lineCap='butt'
      g.strokeStyle=stair?'#766f65':'#d9cdac'
      g.setLineDash(stair?[.52,.72]:[3.1,4.8])
      g.lineWidth=stair?d-.41:.42
    }
    g.beginPath()
    for(const [x,,z] of way.pts)g.lineTo(x,z)
    g.stroke()
  }
  g.setLineDash([])
  g.lineCap='round'
  // Contact darkening and compact cast shapes on the plan.
  g.fillStyle='rgba(29,26,36,.57)'
  g.strokeStyle='rgba(47,34,29,.29)';g.lineWidth=2.35
  for(const {ring,ground:y,levels} of parcels){
    const d=levels?levels*1.33:y>100?2.85:3.7
    g.beginPath()
    for(const [x,z] of ring)g.lineTo(x+d*.79,z-d)
    g.closePath();g.fill();g.stroke()
  }
  const tex=new T.CanvasTexture(map)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

// Detail is sampled in ground metres so the same gravel, moss and chips
// run right up to a doorway regardless of the size of its block.
function gravel(){
  const N=384,c=document.createElement('canvas')
  c.width=c.height=N
  const g=c.getContext('2d'),pixels=g.createImageData(N,N)
  const rng=random(4648)
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const x=i/N,z=j/N
    const k=noise(x*14,z*14)*.66+.24*noise(x*47,z*47)+.10*noise(x*87,z*87)
    const v=173+k*74+(rng()-.5)*71
    const u=(i+j*N)*4
    pixels.data[u]=v
    pixels.data[u+1]=v+(k-.5)*24
    pixels.data[u+2]=v+(k-.5)*28
    pixels.data[u+3]=255
  }
  g.putImageData(pixels,0,0)
  for(let i=0;i<3381;i++){
    const x=N*rng(),y=N*rng(),r=.26+1.46*rng(),a=3.142*rng()
    g.fillStyle='rgba(76,61,42,.62)'
    g.beginPath();g.ellipse(x,y,r,.67*r,a,0,6.3);g.fill()
    g.fillStyle='rgba(255,255,255,.77)'
    g.beginPath();g.ellipse(x-.38,y-.62,r*.85,r*.47,a,0,6.3);g.fill()
  }
  const tex=new T.CanvasTexture(c)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=2
  return tex
}

export function districtGround(scene,line,parcels){
  const map=baseMap(parcels)
  const mat=new T.MeshLambertMaterial({map,vertexColors:true})
  const detail=gravel()
  mat.addEventListener('dispose',()=>detail.dispose())
  mat.onBeforeCompile=shader=>{
    shader.uniforms.gravelMap={value:detail}
    shader.fragmentShader='uniform sampler2D gravelMap;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 metres = vMapUv * vec2(${w.toFixed(2)},${h.toFixed(2)});
        vec3 grainNear = texture2D(gravelMap,metres*.183).rgb;
        vec3 grainFar = texture2D(gravelMap,mat2(.046,.021,-.021,.046)*metres).rgb;
        diffuseColor.rgb *= (grainNear*grainNear*1.41)*(.15+1.15*grainFar);
      `)
  }
  const positions=[],uv=[],indices=[],colors=[]
  const x1=cols-1,z1=rows-1
  const dense=new Uint8Array(x1*z1)
  const n=5
  for(let j=0;j<z1;j++)for(let i=0;i<x1;i++){
    const r=nearest(line,x0+(i+.5)*step,z0+(j+.5)*step)
    const civic=line===1&&x0+i*step>-103&&x0+i*step<143&&z0+j*step<-623
    dense[i+j*x1]=civic||r&&r.edge<17?1:0
  }
  // Stitch 2 m terrain in the race corridor to the 10 m district grid.
  const ids=new Map()
  function grid(i,j){
    const id=i+j*4096
    if(ids.has(id))return ids.get(id)
    const x=x0+i*step/n,z=Math.max(z0+j*step/n,shore(x))
    const y=ground(line,x,z)
    const v=positions.length/3
    const light=.73+.15*noise(x*.054,z*.052)
    colors.push(light,light,light)
    positions.push(x,y,z);uv.push((x-x0)/w,1-(z-z0)/h)
    ids.set(id,v)
    return v
  }
  for(let j=0;j<z1;j++)for(let i=0;i<x1;i++){
    const x=i*n,z=j*n,index=i+j*x1
    if(z0+(j+1)*step<shore(x0+i*step))continue
    const a=grid(x,z),b=grid(x+n,z),c=grid(x+n,z+n),d=grid(x,z+n)
    if(dense[index]){
      for(let u=x;u<x+n;u++)for(let v=z;v<z+n;v++){
        const f=grid(u,v),g=grid(u,v+1),h=grid(u+1,v+1),k=grid(u+1,v)
        indices.push(f,g,h,h,k,f)
      }
    }else if(dense[index-1]||dense[index+1]||dense[index-x1]||dense[index+x1]){
      const t=grid(x+n/2,z+n/2)
      for(let k=0;k<n;k++){
        if(dense[index-1])indices.push(t,grid(x,z+k),grid(x,z+k+1))
        else if(!k)indices.push(t,a,d)
        if(dense[index+x1])indices.push(t,grid(x+k,z+n),grid(x+k+1,z+n))
        else if(!k)indices.push(t,d,c)
        if(dense[index+1])indices.push(t,grid(x+n,z+k+1),grid(x+n,z+k))
        else if(!k)indices.push(t,c,b)
        if(dense[index-x1])indices.push(t,grid(x+k+1,z),grid(x+k,z))
        else if(!k)indices.push(t,b,a)
      }
    }else indices.push(a,d,c,c,b,a)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  const m=new T.Mesh(g,mat)
  m.name='Valparaíso • DEM and streets'
  m.receiveShadow=true
  scene.add(m)
  return m
}
