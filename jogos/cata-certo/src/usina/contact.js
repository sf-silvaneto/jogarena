// The height of each point on the underside determines how much of the
// room it occludes. Bake this once per item variant in its own coordinates.
// It rides the belt with the item, including the open handles and gaps.
import * as T from 'three';
import {flat,plane,V} from './kit.js';
const sheets=new Map(),N=72;

function underside(obj,size,w,d){
 const floor=new Float32Array(N*N).fill(Infinity);
 const a=V(),b=V(),c=V();
 obj.updateWorldMatrix(true,true);
 function triangle(){
  const bx=b.x-a.x,by=b.y-a.y,bz=b.z-a.z,cx=c.x-a.x,cy=c.y-a.y,cz=c.z-a.z;
  const det=bx*cz-cx*bz;
  if(Math.abs(det)<.00001)return;
  const x0=Math.ceil(Math.min(a.x,b.x,c.x)),x1=Math.floor(Math.max(a.x,b.x,c.x));
  const z0=Math.ceil(Math.min(a.z,b.z,c.z)),z1=Math.floor(Math.max(a.z,b.z,c.z));
  for(let z=z0;z<=z1;z++){
   for(let x=x0,i=z*N+x0;x<=x1;x++,i++){
    const u=((x-a.x)*cz-(z-a.z)*cx)/det;
    const v=((z-a.z)*bx-(x-a.x)*bz)/det;
    if(u<0||v<0||u+v>1)continue;
    floor[i]=Math.min(floor[i],a.y+u*by+v*cy);
   }
  }
 }
 obj.traverseVisible(o=>{
  if(!o.isMesh)return;
  const g=o.geometry,pts=g.attributes.position,idx=g.index?.array;
  function read(q,i){
   q.fromBufferAttribute(pts,idx?idx[i]:i).applyMatrix4(o.matrixWorld);
   q.x=(q.x/w+.5)*N-.5;q.z=(q.z/d+.5)*N-.5;q.y+=size.y*.5;
  }
  for(let i=0,n=idx?.length||pts.count;i<n;i+=3){
   read(a,i);read(b,i+1);read(c,i+2);triangle();
  }
 });
 return floor;
}

// Two separable box passes approximate the penumbra. The narrow band
// meets the rubber at a sharp edge, the higher ones spread out.
function soften(src,dst,r){
 const f=1/(2*r+1);
 for(let y=0;y<N;y++){
  let v=0;
  for(let x=-r;x<N;x++){
   if(x+r<N)v+=src[y*N+x+r];
   if(x>r)v-=src[y*N+x-r-1];
   if(x>=0)dst[x*N+y]=v*f;
  }
 }
}
export function contact(item){
 const key=item.type+'-'+item.variant;
 if(sheets.has(key))return sheets.get(key);
 const {size,obj}=item,w=size.x+.46,d=size.z+.46;
 const height=underside(obj,size,w,d),v=new Float32Array(N*N),tmp=new Float32Array(N*N),alpha=new Float32Array(N*N);
 for(const [band,power,r] of [[5.6,.425,.087],[17,.695,.039],[48,.587,.016]]){
  for(let i=0;i<v.length;i++)v[i]=power*Math.exp(-band*height[i]);
  for(let n=0;n<2;n++){
   soften(v,tmp,Math.round(r*N/w));soften(tmp,v,Math.round(r*N/d));
  }
  for(let i=0;i<v.length;i++)alpha[i]+=v[i];
 }
 const pixels=new Uint8Array(N*N*4).fill(255);
 for(let i=0;i<alpha.length;i++)pixels[i*4+3]=Math.min(255,Math.round(alpha[i]*255));
 const map=new T.DataTexture(pixels,N,N);
 map.flipY=true;map.needsUpdate=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
 const sheet={map,w,d};sheets.set(key,sheet);
 return sheet;
}
export function footprintShade(parent,item){
 const {map,w,d}=item.contact;
 const material=flat(0x090402,{map,transparent:true,depthWrite:false,fog:false});
 const shade=plane(parent,1,1,material,0,0,0);
 shade.scale.set(w,d,1);
 shade.rotation.set(-Math.PI/2,item.obj.rotation.y,0,'YXZ');
 shade.receiveShadow=false;
 return shade;
}
