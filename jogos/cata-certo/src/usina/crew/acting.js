import {clamp,mix,smooth} from '../kit.js';
import {V} from '../kit.js';
import {idle} from './idle.js';

const pulse=(t,start,peak,hold,end)=>smooth((t-start)/(peak-start))*(1-smooth((t-hold)/(end-hold)));
function blend(state,values,weight){
 if(weight<=0)return;
 for(const [key,v] of Object.entries(values)){
  if(typeof v==='object')blend(state[key],v,weight);
  else state[key]=mix(state[key],v,weight);
 }
}
// Wrist marks on each side of the rail leave a readable pointing silhouette.
// Aim at the actual destination, with the gaze leading the arm by ~100 ms.
const marks=[
 [.065,1.569,.635],[-.113,1.535,.618],
 [.105,1.509,.604],[.13,1.495,.609],[.165,1.496,.594]
];
const aim=V(),look=V();
function point(a,action,t,actor){
 const {index,x:targetX}=action.data;
 const [x,y,z]=marks[index],hand=action.data.fingers?(index===0?0:1):index===0?1:0,sign=hand?1:-1;
 const direction=targetX-actor.root.position.x;
 // Preserve the ray through the bin center in the gameplay view,
 // opening the line of the index finger slightly toward the lens.
 const base=actor.root.position,scale=actor.root.scale.x,{eye,depth}=actor.station;
 const wx=base.x+x*scale,wy=base.y+y*scale,wz=base.z+z*scale;
 aim.set(targetX-wx,.934-wy,2.25*depth-wz);
 look.set(wx-eye.x,wy-eye.y,wz-eye.z).normalize();
 // Counter the foreshortening of the near two destinations. Turning
 // the wrist opens the index finger clear of the knuckles in silhouette.
 const openToLens=[.656,.695,.633,.603,.57][index];
 const wrist=[-.18,-.34,-.19,.20,.37][index];
 aim.addScaledVector(look,-aim.dot(look)*openToLens);
 const yaw=Math.atan2(aim.x,aim.z)-sign*.003;
 const pitch=Math.atan2(-aim.y,Math.hypot(aim.x,aim.z))-.028;
 const open=pulse(t,.039,.274,.698,.956);
 const antic=pulse(t,.001,.105,.119,.265);
 const lift=pulse(t,.065,.202,.231,.395);
 const lean=pulse(t,.012,.238,.62,.958);
 const turn=clamp(Math.atan2(direction,3.52),-.57,.849);
 blend(a,{yaw:turn,pitch:.079,tilt:.087-.037*sign,twist:turn*.437-.139*sign,
    lean:-direction*.017,bow:.096,shift:-.098*sign,breath:.017,tailRoll:.212*sign},lean);
 a.bow-=.043*antic;a.lift+=.018*lift;
 blend(a.eyes,{smile:1,open:.627,gazeX:clamp(turn*.792,-.721,.745),gazeY:-.549,blink:0,raise:.456,tilt:-.279,wide:.145},pulse(t,0,.133,.67,.938));
 const h=a.hands[hand];
 blend(h,{x,y,z,pitch,yaw,roll:-sign*wrist,curl:.854,point:1,spread:0,lift:.059,outward:.07},open);
 h.y+=.105*lift+.048*antic;
 h.z-=.057*antic;
 h.x+=sign*(.058*antic+.038*lift);
 h.pitch-=.333*lift;
 h.point=Math.max(h.point,pulse(t,.021,.164,.725,.934));
 blend(a.hands[1-hand],{x:-sign*(index===0?.455:.438),y:1.163,z:.424,yaw:sign*.371,pitch:-.044,roll:-sign*.062,curl:.339,lift:.007},open);
 if(action.data.fingers){
  // One hand still aims through the real cart center. Turn the free
  // palm toward the player, clear of the face and the teaching arc.
  const free=a.hands[1-hand],raise=pulse(t,.031,.23,.731,.938);
  // Clear the dark window upright with the hand on the bay side.
  blend(free,{x:-sign*(index?.942:.746),y:index?1.903:1.758,z:index?.239:.443,pitch:-1.884,yaw:.147,roll:-sign*.023,
   curl:.512,point:0,spread:1,signal:1,lift:.096,outward:.123},raise);
  free.count=action.data.fingers;
 }

}
function brace(a,t,weight){
 const rock=.021*Math.sin(t*9);
 blend(a,{pitch:.114+rock,tilt:-.091,yaw:-.285,bow:.164,breath:-.032,twist:-.065,lean:.016},weight);
 blend(a.eyes,{smile:.158,gazeX:-.512+.177*Math.sin(t*4.6),gazeY:-.719,
  open:.88,raise:.61,tilt:-.788,wide:.749,round:.718},weight);
 for(const i of [0,1]){
  const s=i?1:-1;
  blend(a.hands[i],{x:s*.519,y:1.169,z:.502,yaw:-s*.143,pitch:.064,roll:s*.04,curl:.532,spread:.51,
   lift:.044+rock,outward:.43},weight);
 }
}
function wince(a,action,t){
 const k=pulse(t,.037,.213,.454,.818);
 const crinkle=pulse(t,.092,.207,.313,.557);
 const flinch=pulse(t,0,.18,.257,.571);
 blend(a,{yaw:-.224,pitch:.042+.081*flinch,tilt:-.177,lean:-.116,shift:.042,twist:-.136,
    bow:-.081,breath:-.043,lift:-.019},k);
 blend(a.eyes,{smile:0,open:.146,wince:.565+crinkle*.423,tilt:-.496,raise:-.553,wide:0,blink:0,concern:.57,
    gazeX:-.356,gazeY:-.311},k);
 for(let i=0;i<2;i++){
  const s=i?1:-1,h=a.hands[i];
  blend(h,{x:s*.461,y:1.229+.063*flinch,z:.317,pitch:-.394,roll:s*.372,yaw:-s*.224,curl:.427,spread:.43,lift:.081},k);
 }
}
function nod(a,action,t){
 const k=pulse(t,.006,.106,.374,.613);
 const dip=pulse(t,.093,.239,.259,.454);
 const rise=pulse(t,.009,.091,.099,.203)+.647*pulse(t,.282,.443,.447,.607);
 blend(a,{yaw:.22,pitch:-.186,tilt:.087,bow:.023,shift:.02,breath:.011},k);
 a.pitch+=.363*dip-.084*rise;a.lift+=.01*rise-.026*dip;
 a.tailRoll+=.138*pulse(t,.13,.29,.305,.527);
 blend(a.eyes,{smile:.983,open:.271,gazeX:.072,gazeY:.047,raise:.296,tilt:.139,blink:.993*dip},k);
}
function shimmy(a,action,t){
 const k=pulse(t,.011,.18,.664,.897);
 const rock=Math.sin(18.88*t),bounce=Math.cos(18.88*t),side=Math.sin(18.88*t-.711);
 blend(a,{bow:-.015,lean:.076*rock,twist:.184*bounce+.058,breath:.032+.023*bounce,shift:-.021*rock,
  yaw:.191-.116*side,pitch:-.192+.068*bounce,tilt:.08+.144*side,tailYaw:-.227*rock,tailRoll:-.234*side},k);
 blend(a.eyes,{smile:1,open:.736,raise:.288,wide:.137,blink:1*pulse(t,.142,.226,.47,.649),gazeX:.079,gazeY:.08},k);
 for(let i=0;i<2;i++){
  const s=i?1:-1;
  blend(a.hands[i],{x:s*.314,y:1.316+.058*s*rock,z:.326+.046*s*bounce,pitch:-.388,yaw:-s*.43,roll:-s*.864,
   curl:.827,lift:.047+.05*s*rock,spread:0},k);
 }
}
// Two looks: a quick check, reset, then the large recoil. The pupils
// dart to Lupe before the rest of the head follows.
function doubleTake(a,action,t,actor){
 const first=pulse(t,.003,.086,.126,.252);
 const blink=pulse(t,.119,.192,.212,.274);
 const second=pulse(t,.216,.339,.688,.973);
 const hit=pulse(t,.22,.367,.404,.659);
 const recoil=pulse(t,.271,.414,.439,.725);
 const peer=pulse(t,.559,.712,.791,.971);
 const sideEye=pulse(t,.513,.607,.764,.949);
 const settle=pulse(t,.001,.137,.79,.986);
 const toward=clamp((action.data.x-actor.root.position.x)*.172,-.654,.555);
 blend(a,{yaw:mix(.139,toward,first),pitch:.102*first-.047,tilt:.058,twist:-.058,bow:.024,
  lean:.03*first,shift:0,breath:-.044*blink},settle);
 blend(a,{yaw:toward,pitch:.075-.188*hit,tilt:.25*hit-.108,lean:-.157*recoil+.041,
   shift:.092*recoil,twist:-.143,bow:-.142*recoil,breath:.059*hit,lift:.04*hit},second);
 blend(a,{yaw:-1.14,pitch:-.084,tilt:-.194,twist:-.347,bow:.035,shift:-.033,lean:.071},peer);
 a.capLift+=.119*pulse(t,.31,.449,.469,.616);
 a.capTilt-=.105*second;
 blend(a.eyes,{smile:.534,round:.104,open:.02,gazeX:.029,blink:0,raise:-.042,wide:0},settle);
 blend(a.eyes,{gazeX:toward,gazeY:-.556,raise:.619,wide:.379,tilt:.494},first);
 a.eyes.blink=Math.max(a.eyes.blink,blink);
 blend(a.eyes,{gazeX:clamp(toward*1.048,-.646,.586),gazeY:-.558,smile:0,
  open:.997+.199*hit,wide:1.03+.087*hit,round:.982,raise:.477,tilt:.324},second);
 blend(a.eyes,{gazeX:-.664,gazeY:.117,tilt:-.849,wide:.679,open:.671,round:.946,smile:.11,raise:.518},sideEye);
 for(let i=0;i<2;i++){
  const h=a.hands[i],s=i?1:-1;
  blend(h,{x:s*(.442+.112*recoil),y:1.161+.23*recoil+(i?.063:0),z:.444-.124*recoil,
   yaw:-s*.116,pitch:-.094-.785*recoil,roll:s*.214,curl:.307-.204*recoil,spread:.99*recoil,
   outward:.326,lift:.027*recoil},second);
 }
}
function cheer(a,action,t){
 const ready=pulse(t,0,.124,.145,.278);
 const arms=pulse(t,.105,.337,.506,.892);
 const party=pulse(t,.014,.292,.624,.927);
 const air=pulse(t,.116,.284,.338,.541);
 const rebound=pulse(t,.449,.587,.601,.791);
 blend(a,{twist:-.166,tilt:-.121-.114*air,yaw:-.38,pitch:-.184-.116*air,
   bow:-.032,lean:-.042,breath:.103*air+.061*rebound},party);
 a.capLift+=.071*pulse(t,.241,.373,.385,.565);a.breath-=.052*ready;
 blend(a.eyes,{blink:pulse(t,.184,.258,.487,.552),wide:.054,smile:.98,raise:.379,open:.983,round:.024,gazeX:-.36,gazeY:.024},party);
 for(let i=0;i<2;i++){
  const h=a.hands[i],s=i?1:-1;
  blend(h,{x:s*(.567+.048*air),y:1.254+.018*s+.633*arms-.111*rebound,
   z:.379-.154*arms,yaw:-s*.189,roll:-s*.99,pitch:-.329-1.086*arms,
   curl:.923,lift:.093*arms,spread:0,outward:.696},pulse(t,.028,.24,.645,.92));
 }
}
const beats={
 'double-take':{apply:doubleTake,duration:.989},cheer:{apply:cheer,duration:.933},
 point:{apply:point,duration:.961,lupe:true},
 signal:{apply:(a,b,t,c)=>point(a,b,t/1.51,c),duration:1.451,lupe:true},
 wince:{apply:wince,duration:.824},nod:{apply:nod,duration:.618,lupe:true},
 shimmy:{apply:shimmy,duration:.901,lupe:true}
};
export function react(actors,type,data={}){
 if(type==='celebrate'){
  for(const actor of actors)actor.action={type:'cheer',data,spec:beats.cheer,elapsed:0,from:actor.pose};
  return;
 }
 const spec=beats[data.fingers?'signal':type];
 if(!spec)return;
 const actor=actors[spec.lupe?0:1];
 if(actor.action?.type==='double-take'&&type==='double-take'&&actor.action.elapsed<.72)return;
 if(actor.action?.type==='point'&&type!=='point'&&actor.action.elapsed<.61)return;
 if(actor.action?.type==='shimmy'&&type==='nod'&&actor.action.elapsed<.637)return;
 actor.action={type,data,spec,elapsed:0,from:actor.pose};
}
export function animate(actor,t,dt){
 const pose=idle(actor.lupe,t),action=actor.action;
 if(!actor.lupe){
  actor.brace=mix(actor.brace||0,actor.bracing?1:0,1-Math.exp(-dt*11));
  if(actor.brace>.001)brace(pose,t,actor.brace);
 }
 if(action){
  action.elapsed+=dt;
  if(action.elapsed>=action.spec.duration)actor.action=null;
  else{
   action.spec.apply(pose,action,action.elapsed,actor);
   if(action.elapsed<.109)blend(pose,action.from,1-smooth(action.elapsed/.109));
  }
 }
 actor.pose=pose;actor.dirty=true;
}
