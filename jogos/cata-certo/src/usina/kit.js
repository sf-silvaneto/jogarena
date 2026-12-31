// Small reusable modeling primitives. All dimensions in station units.
import * as T from 'three';
export const V=(...a)=>new T.Vector3(...a);
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>clamp(t)**2*(3-2*clamp(t));
export function rng(seed=42){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296}
export function group(parent,x=0,y=0,z=0){
 const root=new T.Group();root.position.set(x,y,z);if(parent)parent.add(root);return root;
}
export const mat=(color,roughness=.52,metalness=0,params={})=>new T.MeshStandardMaterial({color,roughness,metalness,...params});
export const flat=(color,o={})=>new T.MeshBasicMaterial({color,toneMapped:false,...o});
export function mesh(parent,geo,material,x=0,y=0,z=0,cast=false){
 const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=cast;
 if(parent)parent.add(o);return o;
}
const cache=new Map();
export function geometry(key,make){
 if(!cache.has(key))cache.set(key,make());
 return cache.get(key);
}
export function plane(p,w,h,m,x,y,z){
 return mesh(p,geometry('p'+[w,h],()=>new T.PlaneGeometry(w,h)),m,x,y,z);
}
export function ball(p,rx,ry,rz,m,x,y,z,n=16,cast=false){
 const o=mesh(p,geometry('s'+n,()=>new T.SphereGeometry(1,n,Math.max(6,Math.ceil(n*.65)))),m,x,y,z,cast);
 o.scale.set(rx,ry,rz);return o;
}
export function cyl(p,r1,r2,h,m,x,y,z,n=20,cast=false){
 return mesh(p,geometry('c'+[r1,r2,h,n],()=>new T.CylinderGeometry(r1,r2,h,n)),m,x,y,z,cast);
}
export function ring(p,r,t,m,x,y,z,n=24,k=8){
 return mesh(p,geometry('t'+[r,t,n,k],()=>new T.TorusGeometry(r,t,k,n)),m,x,y,z);
}
const up=V(0,1,0);
export function rod(p,a,b,r,m,n=10,rEnd=r){
 const start=V(...a),end=V(...b),mid=start.clone().lerp(end,.5);
 const o=cyl(p,rEnd,r,start.distanceTo(end),m,mid.x,mid.y,mid.z,n);
 o.quaternion.setFromUnitVectors(up,end.sub(start).normalize());return o;
}
export function pipe(p,pts,r,m,n=8,segs=pts.length*3,loop=false){
 const path=new T.CatmullRomCurve3(pts.map(v=>V(...v)),loop);
 return mesh(p,new T.TubeGeometry(path,segs,r,n,loop),m);
}
// Cluster samples at bevels so the flat faces stay planar at low resolution.
export function bevelGeo(w,h,d,r,n=2){
 r=Math.min(r,w/2,h/2,d/2);
 if(r<.00001)return new T.BoxGeometry(w,h,d);
 const steps=2*n+1,g=new T.BoxGeometry(1,1,1,steps,steps,steps);
 const {position:pos,normal:norm,uv}=g.attributes;
 const half=V(w/2-r,h/2-r,d/2-r),p=V(),a=V(),b=V(),normal=V(),face=V();
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i);face.fromBufferAttribute(norm,i);
  a.copy(p).multiplyScalar(2).roundToZero();
  for(const k of ['x','y','z']){
   a[k]=Math.sign(p[k])*half[k];
   normal[k]=Math.sign(p[k])*Math.max(0,(Math.abs(p[k])*steps-.5)/n);
  }
  normal.normalize();b.copy(a).addScaledVector(normal,r);
  pos.setXYZ(i,b.x,b.y,b.z);norm.setXYZ(i,normal.x,normal.y,normal.z);
  const u=face.x?-face.x*b.z/d:face.z?face.z*b.x/w:b.x/w;
  const v=face.y?-face.y*b.z/d:b.y/h;uv.setXY(i,u+.5,v+.5);
 }
 return g;
}
export function block(p,w,h,d,r,m,x=0,y=0,z=0,n=2,cast=false){
 // One bevel interval is enough where the entire roll is a pixel wide.
 if(n===2&&r<=.015)n=1;
 return mesh(p,geometry('b'+[w,h,d,r,n],()=>bevelGeo(w,h,d,r,n)),m,x,y,z,cast);
}
// Close a section round a rounded-rectangle perimeter. Layers are [halfX, halfZ, height, cornerRadius, light].
// Ordered from the lower outside wall, over the lip, down to the floor.
export function shell(layers,steps=5,shade=null){
 const v=[],cols=[],uv=[],ids=[];
 const stride=4*(steps+1);
 layers.forEach(([x,z,y,r,b=1],j)=>{
  for(let k=0;k<4;k++)for(let i=0;i<=steps;i++){
   const t=(k+i/steps)*Math.PI/2;
   const px=(k===0||k===3?1:-1)*(x-r)+r*Math.cos(t);
   const pz=(k<2?1:-1)*(z-r)+r*Math.sin(t);
   v.push(px,y,pz);
   const c=shade?shade(px,y,pz,j,b,i,k):b;
   if(Array.isArray(c))cols.push(...c);else cols.push(c,c,c);
   uv.push(px+pz+y*.11, y+px*.16-pz*.08);
   if(j>0){
    const a=(j-1)*stride+k*(steps+1)+i,d=(j-1)*stride+(k*(steps+1)+i+1)%stride;
    ids.push(a,a+stride,d,d,a+stride,d+stride);
   }
  }
 });
 const g=geo(v,ids,uv);g.setAttribute('color',new T.Float32BufferAttribute(cols,3));return g;
}
export function geo(pos,indices,uv,normals){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);
 if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(normals)g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));else g.computeVertexNormals();
 return g;
}
export function paint(w,h,draw,wrap=false,read=false){
 // The texture and its canvas both stay resident. Draw the panorama and
 // large prints at phone size from the start, in the same art coordinates.
 // Small details and surfaces that edit pixels keep their native grid.
 const compact=!read&&document.documentElement.classList.contains('touch');
 const scale=compact&&w*h>=150000?(w*h>=2000000?.5:.75):1;
 const c=document.createElement('canvas');
 c.width=Math.round(w*scale);c.height=Math.round(h*scale);
 // These static maps are read out for WebGL uploads. Let mobile browsers
 // rasterize them off the GPU while the station prepares its shaders.
 const ctx=c.getContext('2d',read||compact?{willReadFrequently:true}:{});
 if(scale!==1)ctx.scale(c.width/w,c.height/h);
 draw(ctx,w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping;
 return t;
}
export function gradient(c,x,y,x1,y1,...stops){
 const g=c.createLinearGradient(x,y,x1,y1);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;
}
export function rounded(c,x,y,w,h,r,fill,stroke,line=1){
 c.beginPath();c.roundRect(x,y,w,h,r);
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.lineWidth=line;c.strokeStyle=stroke;c.stroke()}
}
let shadowTex;
export function blob(p,w,d,x,y,z,opacity=.55,color=0x160f17){
 shadowTex??=paint(96,96,c=>{
  const g=c.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'#fff');g.addColorStop(.32,'#ffffffbe');g.addColorStop(.72,'#ffffff2a');g.addColorStop(1,'#ffffff00');
  c.fillStyle=g;c.fillRect(0,0,96,96);
 });
 const o=plane(p,w,d,flat(color,{map:shadowTex,opacity,transparent:true,depthWrite:false}),x,y,z);
 o.rotation.x=-Math.PI/2;o.receiveShadow=false;return o;
}

// Preserve material differences across a rigid model in a single draw.
// The texture coordinates of untextured pieces carry roughness and metalness.
const packedSurfaces=new Map();
function rigidSurface(m){
 if(m.type!=='MeshStandardMaterial'||m.flatShading||!m.fog||m.opacity!==1||m.alphaTest>0||
   m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||m.emissive.getHex()||
   m.map||m.bumpMap||m.normalMap||m.envMap||m.roughnessMap||m.metalnessMap||
   m.lightMap||m.aoMap||m.alphaMap||m.displacementMap||m.polygonOffset)return null;
 if(!packedSurfaces.has(m.side)){
  const material=mat(0xffffff,1,0,{vertexColors:true,side:m.side});
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 surfaceProperties;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsurfaceProperties=uv;');
    s.fragmentShader='varying vec2 surfaceProperties;\n'+s.fragmentShader
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=surfaceProperties.x;')
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=surfaceProperties.y;');
  };
  packedSurfaces.set(m.side,material);
 }
 return packedSurfaces.get(m.side);
}

// Batch rigid geometry once in parent coordinates. Keep articulated parts separate.
export function batch(parent){
 parent.updateWorldMatrix(true,true);
 const inverse=parent.matrixWorld.clone().invert(),batches=new Map();
 parent.traverse(o=>{
  if(!o.isMesh||!o.visible||Array.isArray(o.material)||o.material.transparent||o.userData.dynamic)return;
  if(o.morphTargetInfluences||o.isInstancedMesh||o.isSkinnedMesh)return;
  const packed=rigidSurface(o.material);
  const key=(packed||o.material).uuid+'-'+o.castShadow+'-'+o.receiveShadow;
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push(o);
 });
 for(const members of batches.values()){
  if(members.length<2)continue;
  const first=members[0],pos=[],norm=[],uv=[],idx=[],colors=[];
  const use=rigidSurface(first.material);
  const rot=new T.Matrix3(),M=new T.Matrix4(),q=V();
  for(const m of members){
   M.multiplyMatrices(inverse,m.matrixWorld);rot.getNormalMatrix(M);
   const g=m.geometry,{position:p,normal:n,uv:u,color:c}=g.attributes,off=pos.length/3;
   const {roughness,metalness,color,vertexColors}=m.material;
   for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i).applyMatrix4(M);pos.push(q.x,q.y,q.z);
    q.fromBufferAttribute(n,i).applyNormalMatrix(rot);norm.push(q.x,q.y,q.z);
    if(use){
     uv.push(roughness,metalness);
     if(vertexColors&&c)colors.push(c.getX(i)*color.r,c.getY(i)*color.g,c.getZ(i)*color.b);
     else colors.push(color.r,color.g,color.b);
    }else{
     if(u)uv.push(u.getX(i),u.getY(i));else uv.push(0,0);
     if(c)colors.push(c.getX(i),c.getY(i),c.getZ(i));
    }
   }
   if(g.index)for(const ix of g.index.array)idx.push(ix+off);
   else for(let i=0;i<p.count;i++)idx.push(off+i);
   m.removeFromParent();
  }
  const g=geo(pos,idx,uv,norm);
  if(colors.length===pos.length)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  mesh(parent,g,use||first.material,0,0,0,first.castShadow).receiveShadow=first.receiveShadow;
 }
 return parent;
}
