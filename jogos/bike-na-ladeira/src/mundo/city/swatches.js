import * as T from 'three'
import {surfaceNormals,highlights} from './relief.js'
import {Batch} from '../mesh.js'
import {N,raster} from './paint.js'
import {clearRooms,irradiance,opening} from './rooms.js'

// Each layer covers a known size in metres and has its own mip chain.
// Repeating UVs on timber or corrugation stay continuous round a bend.
export const scale={
  plain:[1,1],concrete:[4,4],asphalt:[5,5],cobble:[2.4,2.4],
  dirt:[3.2,3.2],wood:[3.1,2],roof:[2.6,3.1],stone:[3.1,2.5],
  sheet:[1.84,3.06],render:[4,4],brick:[2.6,1.6],boards:[3.5,2.6],
  block:[2.8,2.4],tile:[2.1,2.1]
}
const layers=Object.keys(scale)
const ids=Object.fromEntries(layers.map((key,i)=>[key,i]))
// The glass shares the plain daytime layer. Use the remaining indices
// for four interiors and their upper reflections without a second mesh.
const first=layers.length
for(const [i,k] of ['copper','linen','cool','peach'].entries()){
  ids[k]=first+i
  ids[k+'Upper']=first+i+4
}
export class StreetBatch extends Batch{
  constructor(){super();this.layers=[]}
  quad(a,b,c,d,color,uv,kind='plain'){
    super.quad(a,b,c,d,color,uv)
    const index=ids[kind]||0
    if(index>=first&&index<first+4)opening(a,b,c,index===first+3?.4:.76,index===first+2)
    this.layers.push(index,index,index)
    if(d)this.layers.push(index)
  }
  face(kind,a,b,c,d,color,s0=0,t0=0,s1=1,t1=1){
    const [w,h]=scale[kind]
    this.quad(a,b,c,d,color,[s0/w,t0/h,s1/w,t0/h,s1/w,t1/h,s0/w,t1/h],kind)
  }
  geometry(){
    const g=super.geometry()
    g.setAttribute('kind',new T.Uint8BufferAttribute(this.layers,1))
    g.setAttribute('spill',new T.BufferAttribute(irradiance(this),2,true))
    return g
  }
}

// Both hills share one bank. Draw the textures while constructing the
// buildings, then transfer the pixel buffer before the first draw.
const atlas=new T.DataArrayTexture(null,N,N,layers.length)
atlas.wrapS=atlas.wrapT=T.RepeatWrapping
atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter
atlas.generateMipmaps=true;atlas.anisotropy=4;atlas.colorSpace=T.SRGBColorSpace
let pending
export function releasePaint(){atlas.dispose()}
function install(pixels){
  atlas.image.data=pixels||raster(document.createElement('canvas'),layers)
  atlas.needsUpdate=true
}
export function startPaint(serial=false){
  if(pending||atlas.image.data)return pending
  if(serial||!globalThis.Worker||!globalThis.OffscreenCanvas)return install()
  pending=new Promise((resolve,reject)=>{
    let worker,timer,done=false
    function finish(pixels){
      if(done)return
      done=true
      clearTimeout(timer)
      worker?.terminate()
      try{install(pixels);resolve()}catch(e){reject(e)}
    }
    try{
      worker=new Worker(new URL('./paint.worker.js',import.meta.url),{type:'module'})
      worker.onmessage=({data})=>finish(data)
      worker.onerror=e=>{e.preventDefault();finish()}
      worker.onmessageerror=()=>finish()
      timer=setTimeout(()=>finish(),6000)
      worker.postMessage(layers)
    }catch{finish()}
  })
  return pending
}
export function streetMaterial(){
  clearRooms()
  if(!pending&&!atlas.image.data)install()
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  material.addEventListener('dispose',clearRooms)
  material.onBeforeCompile=shader=>{
    shader.uniforms.sheetBank={value:atlas}
    const vary='varying vec3 layerUV; varying vec2 roomGlow;\n'
    shader.vertexShader='attribute float kind; attribute vec2 spill; '+vary+shader.vertexShader.replace(
      '#include <uv_vertex>','#include <uv_vertex>\nlayerUV=vec3(uv,kind); roomGlow=spill*dusk;')
    shader.fragmentShader='uniform highp sampler2DArray sheetBank; '+vary+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float room=floor(layerUV.z+.5)-${first}.;
        vec4 swatch=texture(sheetBank,vec3(layerUV.xy,room<0.?layerUV.z:0.));
        diffuseColor.rgb*=swatch.rgb;`)
      .replace('#include <normal_fragment_maps>',surfaceNormals(ids))
      .replace('#include <aomap_fragment>',highlights(ids))
      .replace('#include <emissivemap_fragment>',`
        if(dusk>.0){
          totalEmissiveRadiance+=diffuseColor.rgb*(roomGlow.x*vec3(1.,.38,.11)+roomGlow.y*vec3(.35,.69,1.));
          if(room>=0.){
            vec2 uv=layerUV.xy;
            if(room>=4.){room-=4.;uv.y=.51+.44*uv.y;}
            vec3 lamp=room==0.?vec3(.87,.315,.06):room==1.?vec3(.83,.55,.29):
              room==2.?vec3(.16,.33,.46):vec3(.37,.13,.073);
            vec2 ctr=room<1.?vec2(.29,.51):room<2.?vec2(.61,.74):room<3.?vec2(.37,.26):vec2(.62,.32);
            vec2 delta=uv-ctr;
            float spread=pow(max(0.,1.-dot(delta,delta)*2.),2.);
            vec2 cut=min(uv,1.-uv);
            totalEmissiveRadiance+=dusk*lamp*(.115+.79*spread)*smoothstep(-.06,.17,min(cut.x,cut.y));
          }
        }`)
  }
  return material
}
