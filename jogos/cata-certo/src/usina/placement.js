import {Box3} from 'three';
import {V,clamp} from './kit.js';
import {BELT_Y} from './line.js';
import {CW,CZ0,CZ1,CY,BIN_D} from './carts.js';
import {ENTER} from './pick-zone.js';

// Half-extents of the rotated footprint. Leave enough space on both
// sides to avoid clipping the stainless steel rails.
export function footprint(it){
 const a=it.obj.rotation.y,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),size=it.size;
 it.rx=(c*size.x+s*size.z)*.5;
 it.rz=(s*size.x+c*size.z)*.5;
}
// Pick a slot in the feed before it enters the picture. The phone uses
// a deeper belt and larger props. Measure the box on that actual belt,
// then check its silhouette when it reaches Lupe and at mid-line.
export function lane(it,items,start,hint,queue=true,view,eye){
 const depth=view.z,size=view.size,high=eye.y-BELT_Y,d=Math.hypot(high,eye.z);
 const pitch=high/d,flat=eye.z/d;
 function body(q,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  const u=q.size.x*.5*size,v=q.size.z*.5*size,h=q.size.y*.5*size;
  const rx=Math.abs(c)*u+Math.abs(s)*v,rz=Math.abs(s)*u+Math.abs(c)*v;
  return {c,s,u,v,h,rx,rz};
 }
 function screen(a,z){
  const k=d/(d-z*flat-a.h*pitch);
  a.k=k;a.sy=(a.h*flat-z*pitch)*k;
  a.w=a.rx*k;a.r=(a.rz*pitch+a.h*flat)*k;
 }
 const near=[];
 const first=queue&&it.teach&&!items.some(q=>q.type===it.type&&q.state==='belt');
 for(const q of items){
  if(q===it||q.state!=='belt'||Math.abs(q.obj.position.x-start)>2.79)continue;
  const b=body(q,q.obj.rotation.y);
  b.x=q.obj.position.x;b.z=q.obj.position.z*depth;
  b.lesson=queue&&it.teach&&q.teach&&b.x<ENTER&&q.type!==it.type;
  b.same=queue&&it.teach&&q.type===it.type;
  screen(b,b.z);near.push(b);
 }
 const original=it.obj.rotation.y,angles=[original];
 if(queue&&near.length)angles.push(original*.4,-original*.72,0);
 let best=Infinity,angle=original;
 const pos={x:start,z:0};
 for(const heading of angles){
  const a=body(it,heading),change=Math.abs(heading-original)*.96;
  if(change>=best)continue;
  const edge=Math.min(.714,.947-a.rz/depth),front=Math.min(.66,.893-a.rz/depth);
  const z0=first?front-.071*(1-hint):clamp(hint,-edge,front);
  if(!near.length)return {x:start,z:z0};
  for(const b of near){
   const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.s*b.c-a.c*b.s);
   b.au=a.u+c*b.u+s*b.v;b.av=a.v+s*b.u+c*b.v;
   b.bu=b.u+c*a.u+s*a.v;b.bv=b.v+s*a.u+c*a.v;
  }
  for(let j=0;j<=(queue?12:0);j++){
   const x=start-j*.1;
   let timeCost=change+j*.215;
   if(timeCost>=best)break;
   // Don't announce two different new arrivals at once. Even at top
   // speed .16 belt units gives Lupe her gesture during slow motion.
   for(const b of near){
    if(b.lesson)timeCost+=8.8*clamp(1-Math.abs(b.x-x)/.167);
    if(b.same&&b.x<x)timeCost+=2.7;
   }
   for(let i=-1;i<=17;i++){
    const z=i<0?z0:-edge+(front+edge)*i/17;
    let cost=timeCost+Math.abs(z-z0)*(first?2.4:.225);
    if(cost>=best)continue;
    screen(a,z*depth);
    for(const b of near){
     const dx=b.x-x,dz=b.z-z*depth;
     if(Math.abs(dx)>a.rx+b.rx+.67)continue;
     // Separating axes of the two rotated footprints.
     const overlap=Math.min(b.au-Math.abs(a.c*dx-a.s*dz),b.av-Math.abs(a.s*dx+a.c*dz),
       b.bu-Math.abs(b.c*dx-b.s*dz),b.bv-Math.abs(b.s*dx+b.c*dz));
     if(overlap>0)cost+=12+overlap*69;
     else cost+=.54*clamp(1+overlap/.049);
     if(cost>=best)break;
     const y=(b.sy-a.sy)/(a.r+b.r),r=1/(a.w+b.w);
     const x0=dx*b.k,shift=b.k-a.k;
     const first=(x0+(queue?ENTER-.55:x-.55)*shift)*r,mid=x0*r,last=(x0+2.69*shift)*r;
     cost+=9*Math.max(0,.887-first*first-y*y)**2+
       3.5*Math.max(0,.799-mid*mid-y*y)**2+1.73*Math.max(0,.748-last*last-y*y)**2;
     if(cost>=best)break;
    }
    if(cost<best){best=cost;pos.x=x;pos.z=z;angle=heading}
   }
  }
 }
 if(angle!==original){it.obj.rotation.y=angle;footprint(it)}
 return pos;
}
// A cart always has room. Two alternating, non-intersecting resting spots
// leave the opening clear even after an entire shift.
export function binPlace(c,it){
 const slot=c.nextSlot||0;c.nextSlot=1-slot;
 const angle={can:.683,plastic:-.43,paper:1.853,trash:.27,battery:-.623}[c.cat]+(slot?-.28:0);
 const cs=Math.abs(Math.cos(angle)),sn=Math.abs(Math.sin(angle));
 const d=it.size.z*cs+it.size.x*sn,w=it.size.x*cs+it.size.z*sn;
 const scale=Math.min(.94,.87/d,1.04/w);
 const margin=(CW-scale*w)*.5-.14;
 const offset=slot?-.20:{can:-.11,plastic:-.07,paper:.154,trash:-.075,battery:.049}[c.cat];
 const x=c.x+clamp(offset,-margin,margin);
 const z=slot?CZ1-.72:CZ0+(c.cat==='battery'?.851:.968)-d*scale*.5;
 return {point:V(x,CY-BIN_D+.004+it.size.y*scale*.5,z),angle,scale,slot};
}

// Rest a light bag or sleeve against the front of its neighbor. Z is in
// station units, so account for both the stretched phone belt and larger
// phone props. The earlier piece must remain visible from entry to exit.
export function pileTogether(lead,cover,view){
 const phone=view.amount,bag=cover.type==='bag',chips=cover.type==='chips',mail=cover.type==='mail';
 const pitch=chips?.133:bag?.427+.08*phone:.506+(mail?.268:.168)*phone;
 const roll=chips?.085:bag?.073:.041;
 const separation=(chips?.491:bag?.42:.396)+phone*(mail?-.042:.048);
 const depth=(lead.rz+cover.rz*(chips?.853:mail?.633-.14*phone:.633))*view.size/view.z;
 const a=lead.obj,b=cover.obj;
 a.position.z=-depth*.44;
 b.position.z=depth*.56;
 b.position.x=a.position.x-(lead.rx+cover.rx)*separation;
 b.rotation.order='YXZ';b.rotation.x=pitch;b.rotation.z=roll;
 const lift=BELT_Y+.002-new Box3().setFromObject(b,true).min.y;
 b.position.y+=lift;
 cover.support={lead,pitch,roll,lift,t:0};
 lead.pile=cover.pile=true;
}
// A covering object slides and flattens as the supporting piece is picked
// up. The lift is calculated from its actual mesh, including bag wrinkles.
export function settleCover(item,dt){
 const a=item.support;
 if(!a)return;
 const o=item.obj;
 if(item.state==='belt'&&a.lead.state==='belt'&&!a.t)return;
 a.t=item.state==='belt'?Math.min(1,a.t+dt/.208):1;
 const f=1-a.t*a.t;
 o.rotation.x=a.pitch*f;o.rotation.z=a.roll*f;
 if(item.state==='belt')o.position.y=item.restY+a.lift*f;
 if(!f){o.rotation.order='XYZ';item.support=null}
}
