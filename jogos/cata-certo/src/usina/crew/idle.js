import {clamp,mix,smooth} from '../kit.js';

const wave=(t,start,rise,hold,fall)=>smooth((t-start)/rise)*(1-smooth((t-start-rise-hold)/fall));
const cycle=(t,p)=>(t%p+p)%p;
function blink(t,L){
 const u=cycle(t+(L?.104:.341),L?12.835:11.493);
 const b=L?[1.293,4.708,9.021,9.343]:[.943,4.915,5.227,8.893];
 let f=0;
 for(const mark of b)f+=wave(u,mark,.061,.028,.106);
 return Math.min(f,1);
}
// A reach arcs over the guard, follows the line briefly, then
// withdraws on a slightly higher path. The other hand stays planted.
function sweep(t,period,offset,side,L){
 const u=cycle(t+offset,period);
 const active=wave(u,.173,.533,.39,.688),grip=wave(u,.582,.31,.19,.31);
 const lift=wave(u,.059,.31,.071,.312)+wave(u,.941,.333,.082,.51);
 const drift=-.131+.284*smooth((u-.415)/.771);
 return {
  x:side*(L?.338:.489)+active*(drift-side*.138)+.006*lift,
  y:1.152-(L?.0105:.0055)*(1-active)+.082*lift-.012*active+.036*grip,
  z:.409+(side+1)*.008+active*(L?.22:.222)-grip*.044,
  yaw:-side*(side>0?.566:.46)+active*(.64*drift+side*.198),
  pitch:-.064+.104*active+.103*grip+.078*lift,roll:side*(.116+.253*lift+.087*grip),
  curl:.345-.247*active+.383*grip,spread:.34*active-.201*grip,point:0,signal:0,count:0,
  lift:.029*active,outward:.188*lift-.08*active-(L?.269:.188)*(1-active),active
 };
}
export function idle(L,t){
 const phase=L?.184:2.14,s=Math.sin(t*1.63+phase),b=Math.sin(t*2.4+phase);
 const hands=[-1,1].map(side=>sweep(t,L?6.184:5.259,side<0?(L?-1.13:-2.816):(L?-4.518:-.308),side,L));
 const left=hands[0].active,right=hands[1].active;
 const reach=left+right,turn=right-left;
 const cycleTime=cycle(t,L?6.184:5.259);
 const watch=L?wave(cycleTime,.971,.385,1.2,.502)+wave(cycleTime,4.273,.402,.924,.533):
  wave(cycleTime,.285,.389,1.038,.474)+wave(cycleTime,3.733,.317,.671,.537);
 const peer=L?1:-1;
 const intent=clamp(watch*.776+.211*reach);
 const follow=clamp(watch*1.04);
 const glance=.141*Math.sin(t*3.23+phase)+.066*Math.sin(5.46*t-phase);
 const eyes={
  smile:(L?.946:.811)-.296*intent,
  open:mix(L?.383:.023,L?.071:.014,intent),
  gazeX:mix(peer*(L?.635:.518),.49*turn+.17*Math.sin(t*2.26+phase),follow)+glance*.138,
  gazeY:mix(L?.014:.042,-.645,follow)+.035*b,
  tilt:L?.34:-.28,wide:L?-.055:.006,blink:blink(t,L),
  raise:-watch*.214+.051*s,wince:0,concern:0,round:0
 };
 return {
  eyes,hands,
  lean:(L?.002:-.026)+.016*s-.039*turn,
  bow:.005+.012*b+.061*reach,
  shift:.009*s+.047*turn,breath:.008*b-.011*reach,
  twist:peer*(L?.117:.201)*(1-.693*intent)+.064*turn,
  yaw:mix(L?.51:-.64,turn*.253+glance*.254,intent)+.018*s,
  pitch:mix(L?-.118:-.135,.212,intent)+.019*b,
  tilt:(L?.105:-.136)*(1-.741*intent)+.022*s+.029*turn,
  lift:0,capLift:0,capTilt:0,tailYaw:-.054*b-.108*reach,tailRoll:.057*s+.153*turn
 };
}
