import {DAYS} from './shifts.js';
import {truck} from './queue.js';

const WINDOW=15;
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const lerp=([a,b],p)=>a+(b-a)*p;
export function pacing(s,types,enter,exit){
 const events=[];
 // Phone play trades some of the keyboard ramp for time to reach across
 // the screen. Stars, the delivery order and rush start times are shared.
 const spacing=[1.14,1.14,1.13,1.12,1.105,1.09,1.08,1.06];
 const travelFactor=()=>.81+.013*s.shiftN;
 let source,spec,interval=3,latest=0,sent=0,load=0,slowing=false,rate=0,accuracy=1,mean=0;
 let drag=false,minimum=0,nextRush=0,burst=0,gripAt=-Infinity;
 function reset(random=Math.random){
  spec=DAYS[s.shiftN-1];
  source=truck(s.shiftN,types,random);
  s.avail=new Set(source.pool);
  events.length=0;
  interval=spec.rate[0];
  latest=load=rate=mean=0;sent=1;accuracy=1;slowing=drag=false;gripAt=-Infinity;
  minimum=s.shiftN===7?.45:spec.rushFloor??spec.rate[1]/(s.endless?2:1);
  s.freeMisses=0;s.speed=spec.speed[0];
  if(s.touch){
   interval*=spacing[s.shiftN-1];
   minimum=spec.rushFloor?Math.max(.72,.96-s.shiftN*.036):minimum*spacing[s.shiftN-1];
   s.speed*=travelFactor();
  }
  s.spawnT=s.shiftN===1?.76:interval;
  burst=0;s.rushLeft=s.rushCount=0;nextRush=spec.rush[0]??(s.endless?22:Infinity);
  return source.next().keys[0];
 }
 function record(success,item,method='miss'){
  const wait=item.readyAt==null?0:s.t-item.readyAt;
  events.push({when:s.t,success,wait,method});
 }
 function observe(dt){
  load=0;
  for(const it of s.items){
   if(it.state==='held'){load++;gripAt=s.t;continue}
   if(it.state!=='belt'||it.skipped)continue;
   if(it.obj.position.x<enter||it.obj.position.x>exit)continue;
   it.readyAt??=s.t;load++;
  }
  while(events.length&&events[0].when<=s.t-WINDOW)events.shift();
  let good=0,sum=0,grabs=0,instant=0;
  for(const e of events){
   if(e.success){good++;sum+=e.wait}
   if(e.method==='place')grabs++;
   if(e.method==='tap'||e.method==='keys'||e.method==='swipe')instant++;
  }
  drag=grabs>instant*2||(!instant&&s.t-gripAt<2.5);
  rate=good/Math.min(WINDOW,Math.max(1,s.t));
  accuracy=events.length?good/events.length:1;
  mean=good?sum/good:0;
  // Help recedes as the career advances. A physical grip always has time
  // to reach the cart. The difficulty of a rush survives the adaptation.
  const friendly=s.shiftN<=3;
  // Raise the queue limit one item at a time when batteries and
  // paired deliveries arrive, then again for the first pile-ups.
  const threshold=drag?3:s.touch&&!s.endless?(friendly?3:s.shiftN<=5?4:5):
   friendly?4:s.shiftN===4?5:s.shiftN===5?6:Infinity;
  if(load>threshold)slowing=true;
  if(load<=threshold-1)slowing=false;
  const progress=clamp(s.t/(s.endless?175:s.dur-5));
  const base=lerp(spec.rate,progress)*(s.touch?spacing[s.shiftN-1]:1);
  const help=clamp((.91-accuracy)*2.2)*[.4,.29,.2,.18,.1,0,0,0][s.shiftN-1];
  const hand=drag?Math.max(base,Math.max(1.67,2.04-s.shiftN*.055)):base;
  const rush=s.rushLeft>0;
  interval=hand*(1+help)*(rush?(drag?.71:.5):1);
  // A whole rush at .45 s would outrun the pick zone at the new speed.
  // Limit the sustained cadence and peak at the end of the final rush.
  if(rush&&!drag&&spec.rushFloor){
   interval=Math.max(interval,s.touch?minimum:spec.rushFloor);
   if(!s.touch&&s.shiftN===7&&burst>1&&s.rushLeft<2)interval=.45;
  }
  const cruise=lerp(spec.speed,progress)*(s.touch?travelFactor():1);
  // A pointer has to travel both to the object and to the cart. Keep
  // that reach time even as the normal keyboard line gets faster.
  const travel=drag?Math.min(cruise*(s.touch?.87:.73),.82+.04*s.shiftN+.17*progress):cruise;
  const target=travel*(1-help*.48)*(slowing?.44:1);
  s.speed+=(target-s.speed)*(1-Math.exp(-dt*(slowing?6:2.65)));
 }
 function feed(dt,moving,spawn){
  if(!moving)return;
  s.rushLeft=Math.max(0,s.rushLeft-dt);
  if(s.t>=nextRush-1e-7){
   burst++;s.rushCount=burst;s.rushLeft=spec.rushLength;
   nextRush=s.endless?s.t+34:spec.rush[burst]??Infinity;
   s.spawnT=Math.min(s.spawnT,interval*.5);
  }
  observe(dt);
  if(slowing){s.spawnT=Math.max(s.spawnT,.32);return}
  // Stop loading with time to see and sort the last delivery.
  if(!s.endless&&s.dur-s.t<2.57/s.speed+(drag?2.3:1.39))return;
  s.spawnT-=dt;
  if(s.spawnT>1e-7)return;
  const order=source.next();
  spawn(order);sent+=order.keys.length;latest=s.t;
  s.spawnT+=interval*order.keys.length;
 }
 function grace(){return !s.endless&&s.shiftN===1&&s.t+1e-7<30}
 function status(){
  return {interval,minimum,window:WINDOW,rate,accuracy,meanResponse:mean,drag,
   recent:events.length,inReach:load,slowing,delivered:sent,lastFeed:latest,
   grace:grace(),freeMisses:s.freeMisses||0};
 }
 return {reset,record,feed,grace,status,get slowing(){return slowing}};
}
