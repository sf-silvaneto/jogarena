import * as T from 'three';
import {group,V,batch} from '../kit.js';
import {makePalette} from './surfaces.js';
import {sculptHead} from './sculpt.js';
import {hair,helmet} from './headgear.js';
import {expression} from './expression.js';
import {arm} from './arms.js';
import {workwear} from './workwear.js';
import {animate,react} from './acting.js';
import {idle} from './idle.js';

function character(scene,L){
 const p=makePalette(L);
 const root=group(scene,L?-1.745:3.07,0,-1.659);
 const pivot=group(root,0,.975,0);
 pivot.rotation.order='YXZ';
 const body=group(pivot,0,-.975,0),arms=[];
 const clothing=workwear(body,L,p);
 clothing.position.y=.022;
 for(const s of [-1,1])arms.push(arm(body,L,p,s,root));
 const head=group(body,0,L?1.915:1.91,.097);
 head.scale.setScalar(L?.288:.309);head.scale.y*=.954;head.rotation.order='YXZ';
 const skull=group(head);
 const {depth,contour,mouthShape,detail}=sculptHead(skull,L,p);
 batch(skull);
 const tail=hair(head,L,p,depth);
 const cap=helmet(head,L);
 const face=expression(head,L,p,contour);
 const world=V(),inverse=new T.Quaternion(),q=new T.Quaternion(),rot=new T.Euler(0,0,0,"YXZ");
 const actor={root,pivot,body,arms,head,cap,tail,face,detail,lupe:L,pose:idle(L,0),present,dirty:true};
 // Keep the wrists in station space while the actor leans and shifts weight.
 function present(){
  if(!actor.dirty)return;
  actor.dirty=false;
  const a=actor.pose;
  pivot.position.set(a.shift,.975+a.breath,0);
  pivot.rotation.set(a.bow,a.twist,a.lean);
  inverse.copy(pivot.quaternion).invert();
  for(const [i,arm] of arms.entries()){
   const h=a.hands[i];
   world.set(h.x,h.y,h.z).sub(pivot.position).applyQuaternion(inverse).sub(body.position);
   rot.set(h.pitch,h.yaw,h.roll);
   q.setFromEuler(rot).premultiply(inverse);
   rot.setFromQuaternion(q);
   arm.solve({...h,x:world.x,y:world.y,z:world.z,pitch:rot.x,yaw:rot.y,roll:rot.z});
  }
  head.position.y=(L?1.915:1.91)+a.lift;
  head.rotation.set(a.pitch-a.bow-(actor.viewTilt||0),a.yaw-a.twist,a.tilt-a.lean);
  cap.position.y=(L?.599:.586)+a.capLift;cap.rotation.x=-.097+a.capTilt;
  mouthShape(a.eyes);face(a.eyes);
  if(tail)tail.rotation.set(0,a.tailYaw,a.tailRoll);
 }
 present();return actor;
}

export function buildCrew(scene){
 const lupe=character(scene,true),marco=character(scene,false),actors=[lupe,marco];
 function step(t,dt){
  for(const a of actors)animate(a,t,dt);
 }
 function present(){for(const a of actors)a.present()}
 function reset(){for(const a of actors)a.action=null;marco.bracing=false;marco.brace=0}
 function state(){
  return actors.map(({lupe,action,pose})=>({
   name:lupe?'Lupe':'Marco',action:action?.type||'idle',t:action?.elapsed||0,
   bin:action?.data?.cat||null,fingers:action?.data?.fingers||0,bracing:!lupe&&marco.brace>.5,yaw:pose.yaw,wide:pose.eyes.wide,smile:pose.eyes.smile,gaze:[pose.eyes.gazeX,pose.eyes.gazeY],point:Math.max(...pose.hands.map(h=>h.point))
  }));
 }
 return {lupe,marco,step,present,reset,state,react:(type,data)=>react(actors,type,data)};
}
