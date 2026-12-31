import * as T from 'three';
import {V,rng,group,pipe,mat,flat,ball,paint,clamp,batch,geo,mesh,smooth} from './kit.js';
import {brassSocket} from './props/wraps.js';
import {BELT_Y} from './line.js';

export function discEffects(scene,shafts){
 const wraps=[],sparks=[],random=rng(8907),identity=new T.Object3D();
 const glint=flat(0xffffff,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const streaks=new T.InstancedMesh(new T.SphereGeometry(1,6,4),glint,64);
 streaks.frustumCulled=false;streaks.visible=false;scene.add(streaks);
 const halo=new T.Sprite(new T.SpriteMaterial({map:paint(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#ffffff');g.addColorStop(.11,'#ffec84e5');g.addColorStop(.28,'#ff843674');g.addColorStop(1,'#fe541400');
  c.fillStyle=g;c.fillRect(0,0,128,128);
 }),opacity:.8,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
 scene.add(halo);halo.visible=false;
 // A bag flattens and pleats across neighboring discs. The long cords
 // have a narrower pitch. Build both meshes in the order they feed in.
 function foldedFilm(parent){
  const pos=[],indices=[],rows=66,cols=10;
  for(let i=0;i<=rows;i++){
   const t=i/rows,a=t*8.92,edge=smooth((t-.83)/.17);
   for(let j=0;j<=cols;j++){
    const u=j/cols-.5,v=5*a+u*8;
    const crease=Math.sin(31*u+1.71*a)+.58*Math.sin(13*u-v);
    const r=.149+.009*crease+.007*Math.cos(3*a+u*8)+edge*(.037+.024*Math.cos(14*u));
    const z=.334*(t-.5)+(.254+.022*Math.cos(a*3.66)+.044*edge)*u+.016*Math.cos(1.2*a)+.007*Math.sin(v);
    const angle=a+.12*Math.sin(7*u+a*1.7)+edge*.13*Math.cos(18*u);
    pos.push(r*Math.cos(angle),r*Math.sin(angle),z);
    if(i&&j){
     const b=i*(cols+1)+j,c=b-cols-1;
     indices.push(c-1,b-1,b,c-1,b,c);
    }
   }
  }
  return mesh(parent,geo(pos,indices),mat(0xffefdb,.46,.035,{side:T.DoubleSide}));
 }
 const pool=new Map();
 function wrapModel(type,slot){
  const key=type+'-'+slot;
  if(pool.has(key))return pool.get(key);
  const root=group(),details=[];
  let strand,rows;
  if(type==='bag'){
   strand=foldedFilm(root);rows=66;
  }else{
   const hose=type==='hose',string=type==='lights';
   const cord=mat(hose?0x387958:string?0x2a6141:0x82b2cb,.46,string?.05:.19);
   const pts=[],turn=hose?18.82:string?13.8:11.05;
   rows=72;
   for(let i=0;i<=rows;i++){
    const t=i/rows,a=t*turn;
    const r=.151+.015*Math.cos(a*1.44)+smooth((t-.85)/.15)*.048;
    pts.push([r*Math.cos(a),r*Math.sin(a),.47*(t-.5)+.025*Math.cos(a*2)]);
   }
   strand=pipe(root,pts,hose?.032:string?.014:.017,cord,8,rows);
   if(hose){
    for(const [j,k] of [[0,1],[rows,rows-1]]){
     const cap=group(root),tip=V(...pts[j]),dir=V(...pts[j]).sub(V(...pts[k])).normalize();
     brassSocket(cap,pts[j],tip.addScaledVector(dir,.081).toArray(),.042);
     batch(cap);details.push({obj:cap,at:j/rows});
    }
   }
   if(string){
    const colors=[0xf74934,0x4ad193,0xffb623,0x3591ff,0xfb3731,0x4ace93,0xffb837];
    colors.forEach((color,i)=>{
     const row=4+i*11,b=group(root,...pts[row]);
     b.rotation.z=turn*row/rows-Math.PI*.5;
     b.rotation.x=.41*Math.sin(i*2);
     ball(b,.024,.028,.022,cord,0,.015,0,8);
     ball(b,.034,.052,.034,mat(color,.23,.1,{emissive:color,emissiveIntensity:.35}),0,.063,0,10);
     details.push({obj:b,at:row/rows});
    });
   }
  }
  const wrap={root,details,rows,mesh:strand,perRow:strand.geometry.index.count/rows};
  pool.set(key,wrap);
  return wrap;
 }
 function wind(w,dt){
  w.age+=dt;
  const f=clamp(w.age/.308);
  const n=Math.floor((1-(1-f)**1.58)*w.rows);
  w.mesh.geometry.setDrawRange(0,n*w.perRow);
  for(const {obj,at} of w.details)obj.visible=n>0&&n>=at*w.rows;
 }
 function catchWrap(type,z){
  const index=wraps.length%3,shaft=shafts[[0,2,1][index]];
  const w=wrapModel(type,wraps.length);
  // The pickup point is always on top of this shaft, regardless of its phase.
  w.age=0;wind(w,0);w.root.rotation.z=1.82-shaft.rotation.z;
  w.root.position.z=clamp(z,-.62,.62);
  shaft.add(w.root);wraps.push(w);
  return {x:shaft.position.x,z:w.root.position.z};
 }
 function clearWraps(){for(const w of wraps)w.root.removeFromParent();wraps.length=0}
 function arcFlash(z){
  for(let i=0;i<36&&sparks.length<64;i++){
   const p=V(4.55+random()*.1,BELT_Y+.12,z+(random()-.5)*.27);
   const v=V((random()-.6)*3.65,1.66+random()*3.7,(random()-.5)*3);
   const life=.24+random()*.54;
   sparks.push({p,v,life,ttl:life,s:.005+.007*random(),color:new T.Color(i%3?0xffac3e:0xfff6cb)});
  }
  halo.position.set(4.55,BELT_Y+.18,z);halo.userData.ttl=.51;
 }
 const up=V(0,1,0),direction=V(),color=new T.Color();
 function step(dt){
  for(const w of wraps)if(w.age<.308)wind(w,dt);
  for(let i=sparks.length-1;i>=0;i--){
   const q=sparks[i];
   q.ttl-=dt;q.v.y-=10.5*dt;q.p.addScaledVector(q.v,dt);
   if(q.ttl<=0||q.p.y<.83){sparks.splice(i,1);continue}
  }
  sparks.forEach(({p,v,life,ttl,s,color:base},i)=>{
   const amt=clamp(ttl/life);
   identity.position.copy(p);
   identity.quaternion.setFromUnitVectors(up,direction.copy(v).normalize());
   identity.scale.set(s,v.length()*.019+.008,s).multiplyScalar(Math.sqrt(amt));
   identity.updateMatrix();
   streaks.setMatrixAt(i,identity.matrix);streaks.setColorAt(i,color.copy(base).multiplyScalar(.9+amt*4));
  });
  streaks.count=sparks.length;streaks.visible=sparks.length>0;
  if(streaks.visible){streaks.instanceMatrix.needsUpdate=true;streaks.instanceColor.needsUpdate=true}
  if(halo.userData.ttl>0){
   const f=halo.userData.ttl/.51;
   halo.visible=true;halo.scale.setScalar(1.31*(.49+f*.64));
   halo.material.opacity=f*(.83+.17*Math.sin(f*41));halo.userData.ttl-=dt;
  }else halo.visible=false;
 }
 function reset(){clearWraps();sparks.length=0;halo.userData.ttl=0;step(0)}
 return {step,catchWrap,arcFlash,clearWraps,reset,wraps,sparks};
}
