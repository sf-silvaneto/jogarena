import * as T from 'three';
import {rng,clamp} from './kit.js';

// Thin strips cut from the printed stock. Two little fans from behind
// the rail rise beside the helmets, spread and flutter onto the line.
export function paperRain(scene){
 const n=134,rand=rng(9643),dummy=new T.Object3D();
 const strips=new T.InstancedMesh(new T.PlaneGeometry(1,1,2,1),
  new T.MeshStandardMaterial({roughness:.82,side:T.DoubleSide,transparent:true,depthWrite:false}),n);
 const position=strips.geometry.attributes.position;
 for(let i=0;i<position.count;i++)position.setZ(i,Math.abs(position.getX(i))*.133);
 strips.geometry.computeVertexNormals();
 strips.frustumCulled=false;strips.visible=false;
 const tones=[0xffefca,0xefc390,0xfdf4db,0xffbf45,0x77c9ae,0xd4eadd,0xf2b457];
 const paper=Array.from({length:n},(_,i)=>{
  strips.setColorAt(i,new T.Color(tones[i%tones.length]));
  const side=i%2?1:-1;
  return {side,lag:.13*rand(),rise:4.21+rand()*3.51,drift:rand()*5-3.86,
    depth:rand()*1.09-.72,spin:5+rand()*12,phase:rand()*6.28,size:.72+rand()*.71};
 });
 function play(phone=false){
  strips.count=phone?72:n;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  scene.add(strips);strips.visible=true;step(0);
 }
 function clear(){strips.visible=false;strips.removeFromParent()}
 function step(t){
  if(!strips.visible)return;
  if(t>1.65){clear();return}
  strips.material.opacity=clamp((1.65-t)*3.7);
  for(let i=0;i<strips.count;i++){
   const p=paper[i];
   const k=Math.max(0,t-p.lag),spin=p.phase+p.spin*k;
   const y=1.04+p.rise*k-4.91*k*k;
   dummy.position.set(.55+p.side*(2.88+p.drift*k+.09*Math.sin(spin)),y,p.depth-.344+.091*Math.cos(spin));
   dummy.rotation.set(spin*.54,p.phase+k*3.2,p.side*spin);
   const size=y>.961?p.size:0;
   dummy.scale.set(.112*size,.028*size,.048*size);
   dummy.updateMatrix();strips.setMatrixAt(i,dummy.matrix);
  }
  strips.instanceMatrix.needsUpdate=true;
 }
 return {play,step,clear};
}
