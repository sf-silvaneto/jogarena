import * as T from 'three';
import {TYPES,makeItem} from './items.js';
import {group,V} from './kit.js';

export const findKeys=Object.keys(TYPES).filter(k=>TYPES[k].cap);
export const portraits={},findNames=Object.fromEntries(Object.keys(TYPES).map(k=>[k,TYPES[k].name]));
const painting=new Set();
const idle=()=>new Promise(done=>{
 if(window.requestIdleCallback)requestIdleCallback(done,{timeout:440});
 else setTimeout(done,56);
});
// Only photograph models that will be seen. A shelf of fifteen fits in
// 1200 × 720. The missed-item ticket uses at most three extra portraits.
export function drawPortraits(renderer,source,background=false,requested=findKeys){
 const keys=[...new Set(requested)].filter(k=>TYPES[k]&&!portraits[k]&&!painting.has(k));
 if(!keys.length)return;
 keys.forEach(k=>painting.add(k));
 atlas(renderer,source,background,keys).catch(err=>{
  for(const k of keys)painting.delete(k);
  if(background)return drawPortraits(renderer,source,false,keys);
  console.error(err);
 });
}
export function ensurePortraits(renderer,source){
 const nodes=document.querySelectorAll('[data-portrait]:not([src])');
 if(!nodes.length)return;
 const missing=[];
 for(const node of nodes){
  const key=node.dataset.portrait;
  if(portraits[key])node.src=portraits[key];
  else missing.push(key);
 }
 drawPortraits(renderer,source,false,missing);
}
async function atlas(renderer,source,background,keys){
 // Keep the largest mobile readback below half a million pixels.
 const size=document.documentElement.classList.contains('touch')?156:240;
 const scene=new T.Scene(),nx=Math.min(5,keys.length),ny=Math.ceil(keys.length/nx);
 const w=size*nx,h=size*ny;
 scene.environment=source.environment;scene.environmentIntensity=.6;
 for(const light of source.children)if(light.isLight&&!light.isPointLight){
  const clone=light.clone();clone.castShadow=false;clone.intensity*=.8;scene.add(clone);
 }
 const camera=new T.OrthographicCamera(-nx/2,nx/2,ny/2,-ny/2,.1,8);camera.position.z=4;
 for(const [i,key] of keys.entries()){
  if(background)await idle();
  const {obj}=makeItem(key,0);
  const g=group(scene);
  g.add(obj);g.rotation.x=key==='lanyards'?.63:TYPES[key].flat?.671:.352;
  obj.rotation.y=key==='duck'?-.37:key==='keyboard'?.09:key==='phone'?.23:-.24;
  const b=new T.Box3().setFromObject(g,true),sz=b.getSize(V()),mid=b.getCenter(V());
  const scale=.858/Math.max(sz.x,sz.y);
  g.scale.setScalar(scale);
  g.position.set(i%nx+.5-nx/2-mid.x*scale,ny/2-.5-Math.floor(i/nx)-mid.y*scale,0);
 }
 if(background)await idle();
 const target=new T.WebGLRenderTarget(w,h,{samples:2});target.texture.colorSpace=T.SRGBColorSpace;
 const prev=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
 renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.render(scene,camera);
 const rgba=new Uint8Array(w*h*4);
 renderer.setRenderTarget(prev);renderer.setClearColor(clear,alpha);
 try{
  if(background)await renderer.readRenderTargetPixelsAsync(target,0,0,w,h,rgba);
  else renderer.readRenderTargetPixels(target,0,0,w,h,rgba);
 }finally{target.dispose()}
 const c=document.createElement('canvas');c.width=c.height=size;
 const ctx=c.getContext('2d',{willReadFrequently:true}),img=ctx.createImageData(size,size);
 for(const [i,key] of keys.entries()){
  if(background)await idle();
  for(let y=0;y<size;y++){
   const start=((h-1-y-Math.floor(i/nx)*size)*w+i%nx*size)*4;
   img.data.set(rgba.subarray(start,start+size*4),y*size*4);
  }
  ctx.putImageData(img,0,0);
  portraits[key]=c.toDataURL();painting.delete(key);
  for(const el of document.querySelectorAll('[data-portrait="'+key+'"]'))el.src=portraits[key];
 }
 if(findKeys.every(k=>portraits[k]))performance.mark('portraits-ready');
}
export function caption(key){return TYPES[key].cap}
