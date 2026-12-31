// Shared procedural models for the conveyor, example bins and ticket.
import * as THREE from 'three';
import {batch,group} from './kit.js';
import {contact} from './contact.js';
import {TYPES,variants} from './catalog.js';
export {TYPES,variants};
export const CATS = {
  can: { label: 'Metal', sub: 'latas e tampas', col: '#ffd23f', key: 1, ex: ['can'] },
  plastic: { label: 'Plástico', sub: 'garrafas e potes', col: '#ff6a5c', key: 2, ex: ['pet', 'jug', 'tub'] },
  paper: { label: 'Papel', sub: 'e papelão', col: '#5aa9ff', key: 3, ex: ['paper', 'box'] },
  trash: { label: 'Rejeito', sub: 'todo o resto', col: '#9aa0a6', key: 4, ex: ['bag', 'mug', 'bowling'] },
  battery: { label: 'Pilhas e eletrônicos', sub: 'e eletrônicos', col: '#ff9a2e', key: 5, ex: ['aa', 'powerbank', 'vape'] },
};
export const stationDepth={value:1};
const library=new Map(),stationMaterials=new WeakMap();
// Indirect light in the cart. The prop crosses the shadow smoothly as it
// drops. Keep the actor and studio materials shared by the model kit intact.
function stationSurface(source){
 if(stationMaterials.has(source))return stationMaterials.get(source);
 const material=source.clone(),custom=source.onBeforeCompile;
 const base=source.customProgramCacheKey();
 material.customProgramCacheKey=()=>base+'-well';
 material.onBeforeCompile=function(shader,renderer){
  custom.call(this,shader,renderer);
  shader.uniforms.depthScale=stationDepth;
  shader.vertexShader='varying vec2 vStation;\nuniform float depthScale;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   vStation=(modelMatrix*vec4(transformed,1.)).yz;
   vStation.y/=depthScale;
   #include <project_vertex>
  `);
  shader.fragmentShader='varying vec2 vStation;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float sky=smoothstep(.055,.952,vStation.x);
   float ground=(1.-smoothstep(.896,1.017,vStation.x))*(1.-smoothstep(.978,1.145,vStation.y));
   #ifdef STANDARD
    float west=max(-normal.x,0.);
    outgoingLight+=vec3(.159,.096,.052)*west*west*(diffuseColor.rgb+vec3(.17))*sky;
   #endif
   outgoingLight*=mix(vec3(.543,.449,.379),vec3(1.),sky);
   outgoingLight*=vec3(1.)-vec3(.495,.611,.695)*ground;
   #include <opaque_fragment>
  `);
 };
 stationMaterials.set(source,material);
 return material;
}
export function makeItem(type,choice,display=false){
 const T=TYPES[type];
 if(!T)throw new RangeError('Item desconhecido '+type);
 const count=variants[type]||1;
 const index=choice??Math.floor(Math.random()*count);
 const k=type+'-'+index+'-'+display;
 if(!library.has(k)){
  const {obj,name}=T.make(index,display);
  const b=new THREE.Box3().setFromObject(obj,true);
  const base=group();base.add(obj);
  obj.position.sub(b.getCenter(new THREE.Vector3()));
  batch(base);
  const size=b.getSize(new THREE.Vector3());
  library.set(k,{obj:base,name,size});
 }
 const item=library.get(k);
 return {obj:item.obj.clone(),name:item.name,cat:T.cat,type,variant:index,size:item.size,scale:1};
}

export function stationItem(type,choice){
 const item=makeItem(type,choice);
 item.contact=contact(item);
 item.obj.traverse(o=>{if(o.isMesh)o.material=stationSurface(o.material)});
 return item;
}

// Build upcoming stock one template at a time, after the first station
// frame. Ordering follows the shift. No objects enter the playable scene.
export function warmStock(renderer,scene,camera,order,busy){
 const queue=[],seen=new Set();
 for(const type of order)for(let i=0;i<variants[type];i++){
  if(!library.has(type+'-'+i+'-false'))queue.push([type,i]);
 }
 const tick=deadline=>{
  if(busy()||deadline&&!deadline.didTimeout&&deadline.timeRemaining()<4){
   schedule(114);return;
  }
  const next=queue.shift();
  if(next){
   const {obj,contact}=stationItem(...next);
   renderer.initTexture(contact.map);
   renderer.compile(obj,camera,scene);
   obj.traverse(o=>{
    const map=o.material?.map;
    if(map&&!seen.has(map)){seen.add(map);renderer.initTexture(map)}
   });
  }
  if(queue.length)schedule(87);
  else performance.mark('stock-ready');
 };
 function schedule(delay){
  setTimeout(()=>{
   if(window.requestIdleCallback)requestIdleCallback(tick,{timeout:320});
   else requestAnimationFrame(()=>setTimeout(tick,0));
  },delay);
 }
 schedule(207);
}
