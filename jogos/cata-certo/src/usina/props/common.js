import * as T from 'three';
import {V,mat,mesh,group,cyl,plane,ring,block,paint,clamp,geo} from '../kit.js';

export const metal=mat(0xd6d3cb,.25,.8),shadowMetal=mat(0x777678,.37,.72),brass=mat(0xe79b2f,.28,.76);
export const ink=mat(0x211e22,.54,.1),gap=mat(0x130e0d,.95),white=mat(0xf5ebda,.34);
export const tau=Math.PI*2;
export function label(map,roughness=.48,metalness=.035,settings={}){
 return mat(0xffffff,roughness,metalness,{map,...settings});
}
export function sticker(p,w,h,map,x,y,z,params={}){
 return plane(p,w,h,label(map,.44,.03,{alphaTest:.52,...params}),x,y,z);
}
export function wheel(p,r,t,m,y,n=32,k=6){
 const o=ring(p,r,t,m,0,y,0,n,k);o.rotation.x=Math.PI/2;return o;
}
// Ring profiles in ascending height. Normals and UVs match front-facing labels.
export function turn(p,points,material,n=32,warp=null){
 const geo=new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),n);
 geo.rotateY(Math.PI);
 if(warp){
  const a=geo.attributes.position;
  const v=V();for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i);
   warp(v,i%points.length,(i/points.length|0)/n);
   a.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeVertexNormals();
  const ns=geo.attributes.normal;
  for(let i=0;i<points.length;i++){
   const end=i+n*points.length;
   v.fromBufferAttribute(ns,i).add(V().fromBufferAttribute(ns,end)).normalize();
   ns.setXYZ(i,v.x,v.y,v.z);ns.setXYZ(end,v.x,v.y,v.z);
  }
 }
 return mesh(p,geo,material);
}
export function shape(p,path,depth,r,m,x=0,y=0,z=0,curves=8){
 const g=new T.ExtrudeGeometry(path,{depth:depth-2*r,bevelThickness:r,bevelSize:r,bevelSegments:3,curveSegments:curves});
 g.translate(0,0,-depth/2+r);
 return mesh(p,g,m,x,y,z);
}
export function oval(rX,rY,offsetX=0,offsetY=0){
 const q=new T.Shape();q.absellipse(offsetX,offsetY,rX,rY,0,tau);return q;
}
export function panel(p,w,h,d,r,m,x,y,z){
 const base=block(p,w,h,d,r,m,x,y,z,2);
 return base;
}
export function ribbed(p,x,y,z,r,h,m,count=36){
 const profile=[[r*.91,0],[r,.002],[r,h*.9],[r*.96,h],[0,h]];
 const cap=turn(p,profile,m,count*2,(v,j,t)=>{
  if(j<4){
   const s=1-(.5-.5*Math.cos(tau*count*t))*.052;
   v.x*=s;v.z*=s;
  }
 });
 cap.position.set(x,y,z);return cap;
}
export function brand(c,s,x,y,px,col,maxW,font='Arial'){
 c.fillStyle=col;c.font='900 '+px+'px '+font;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,maxW);
}
export function barcode(c,x,y,w,h){
 c.fillStyle='#201c15';
 for(let i=0;i<47;i++)if((i*47+3)%11<5||i%6===0)c.fillRect(x+i*w/47,y,w/60,h);
}
