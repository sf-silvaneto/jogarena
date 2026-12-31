import * as T from 'three';
import {group,mat,mesh,block,cyl,ring,pipe,rod,ball,paint,rounded,gradient} from '../kit.js';
import {turn,wheel,ink,white,metal,brass,gap,tau,sticker,brand} from './common.js';
import {circle,top,star,badge,path} from './graphics.js';

const mint=mat(0x52bcb7,.321),scarlet=mat(0xca2724,.371);
const gold=mat(0xffb525,.316),walnut=mat(0x744126,.711),navy=mat(0x203140,.73);
export function goggles(){
 const o=group(),rose=mat(0xb13f58,.292),band=mat(0x513765,.7);
 const strap=pipe(o,Array.from({length:28},(_,i)=>{
  const a=i/28*tau;return [.329*Math.cos(a),.006*Math.cos(4*a),.179*Math.sin(a)];
 }),.022,band,7,39,true);
 strap.position.y=.101;strap.scale.y=2.4;
 block(o,.11,.073,.07,.025,rose,0,.136,.168);
 for(const s of [-1,1]){
  const lens=group(o,s*.163,.141,.154);lens.rotation.y=s*.204;lens.rotation.x=-.289;
  const rim=ring(lens,.127,.031,rose,0,0,0,24,7);rim.scale.y=.796;
  ring(lens,.121,.012,gold,0,0,.024,24,6).scale.y=.814;
  ball(lens,.122,.102,.043,mat(0x1ca3bd,.128,.458),0,0,.011,24);
  pipe(lens,[[-.075,.038,.04],[-.043,.062,.04],[-.009,.069,.04]],.006,white,6,9);
  const clasp=block(o,.064,.077,.066,.012,gold,s*.315,.104,.063);
  clasp.rotation.y=s*.236;
 }
 return o;
}
export function hoodie(){
 const o=group(),heather=mat(0x4e3f7d,.887),rib=mat(0x372d65,.864);
 const piping=mat(0xd8b65d,.815);
 const main=block(o,.508,.225,.407,.109,heather,0,.123,0,5);
 main.scale.z=1.12;
 const hood=group(o,0,.189,-.146);
 ball(hood,.219,.112,.159,heather,0,.003,-.019,25);
 const edge=ring(hood,.134,.041,rib,0,.071,0,27,8);edge.scale.x=1.297;edge.scale.y=.663;edge.rotation.x=-1.319;
 ball(hood,.165,.049,.077,navy,0,.059,.025,17);
 for(const s of [-1,1]){
  const sleeve=pipe(o,[[s*.157,.151,-.126],[s*.261,.113,-.064],[s*.262,.112,.105],
   [s*.193,.103,.184],[s*.115,.11,.19]],.072,heather,11,18);
  sleeve.scale.y=1.144;
  cyl(o,.071,.068,.084,rib,s*.104,.131,.205,16).rotation.z=Math.PI/2;
  for(const x of [.076,.095])cyl(o,.071,.071,.008,piping,s*x,.131,.205,16).rotation.z=Math.PI/2;
  pipe(o,[[s*.047,.279,-.075],[s*.076,.255,-.035],[s*.124,.235,.061],[s*.128,.223,.118]],.007,white,6,10);
  ball(o,.011,.012,.021,metal,s*.128,.222,.117,9);
 }
 top(o,.231,.162,paint(236,160,c=>{
  brand(c,'404',118,61,122,'#ffdf91',230);
  brand(c,'S A N   F R A N C I S C O',118,134,22,'#fff0c2',227);
 }),0,.237,.054);
 return o;
}
export function pitch(){
 const o=group(),sleeve=mat(0x1a5b6e,.618),pages=mat(0xfdedcf,.77);
 block(o,.565,.018,.449,.007,sleeve,0,.011,0);
 for(let i=0;i<5;i++)block(o,.532,.017,.426,.006,i%2?white:pages,.007,.027+i*.017,.004*i);
 block(o,.568,.021,.441,.007,sleeve,0,.112,0);
 block(o,.042,.126,.452,.017,mint,-.267,.064,0);
 top(o,.443,.359,paint(360,280,(c,w,h)=>{
  rounded(c,0,0,w,h,16,'#fdf0d7');
  brand(c,'PLANO B',180,68,63,'#1e4251',304);
  for(let i=0;i<5;i++){
   const h=18+4*i*i;
   rounded(c,37+47*i,242-h,33,h,3,'#58b7a1');
  }
  path(c,'M48 193L152 158L189 169L302 112M252 111L304 110L288 151',null,'#ee6636',12);
 }),.012,.124,0);
 o.rotation.y=-.18;
 return o;
}
export function horn(){
 const o=group();
 const body=group(o,.152,.152,0);
 body.rotation.z=Math.PI/2;
 turn(body,[[0,-.202],[.049,-.202],[.063,-.18],[.059,-.127],[.047,-.103],[.046,.203],
  [.061,.255],[.088,.29],[.151,.341],[.195,.35],[.207,.365],[.202,.378],
  [.168,.365],[.091,.323],[.057,.282],[.033,.233],[.027,.211],[0,.21]],brass);
 wheel(body,.201,.011,metal,.37);
 cyl(body,.033,.033,.006,ink,0,.211,0,21);
 ball(o,.164,.142,.143,scarlet,.273,.152,0,25);
 for(let i=0;i<4;i++){
  ring(o,.137,.005,scarlet,.213+i*.032,.152,0,26,5).rotation.y=Math.PI/2;
 }
 ring(o,.053,.015,metal,.053,.058,0,22,6);
 block(o,.106,.044,.09,.012,metal,.053,.106,0);
 o.rotation.y=.486;return o;
}
export function cableCar(){
 const o=group(),forest=mat(0x1a6750,.555),ivory=mat(0xf3cc88,.53);
 for(const s of [-1,1])for(const x of [-.22,.22]){
  cyl(o,.064,.064,.048,ink,x,.066,s*.115,16).rotation.x=Math.PI/2;
  cyl(o,.031,.031,.051,metal,x,.066,s*.115,14).rotation.x=Math.PI/2;
 }
 block(o,.707,.055,.304,.014,walnut,0,.119,0);
 block(o,.653,.106,.26,.012,scarlet,0,.185,0);
 block(o,.667,.024,.264,.006,ivory,0,.243,0);
 block(o,.681,.032,.279,.009,ivory,0,.381,0);
 for(const s of [-1,1]){
  for(let j=0;j<5;j++)block(o,.021,.147,.022,.004,ivory,(j-2)*.15,.316,s*.117);
  block(o,.31,.024,.04,.005,forest,0,.195,s*.13);
  block(o,.621,.012,.044,.004,gold,0,.103,s*.147);
  block(o,.027,.021,.289,.006,gold,s*.344,.139,0);
 }
 block(o,.723,.046,.333,.016,forest,0,.407,0);
 block(o,.43,.064,.226,.019,forest,0,.443,0);
 block(o,.433,.021,.231,.007,ivory,0,.468,0);
 sticker(o,.259,.105,badge('LAPA','#1e4d39','#f5df9b'),0,.187,.154);
 sticker(o,.175,.09,badge('49','#89241b','#ffe58c'),-.33,.184,0).rotation.y=-Math.PI/2;
 cyl(o,.039,.041,.019,brass,.272,.439,0,14);
 o.rotation.y=.255;
 return o;
}
export function seal(){
 const o=group(),fur=mat(0x8a5843,.819),sand=mat(0xd8a875,.884),button=mat(0x191621,.19);
 ball(o,.241,.122,.148,fur,-.039,.13,0,22);
 ball(o,.154,.221,.151,fur,.109,.208,0,22).rotation.z=-.297;
 ball(o,.161,.137,.156,fur,.147,.371,0,24);
 const face=group(o,.17,.363,.029);face.rotation.y=.588;
 ball(face,.102,.073,.055,sand,0,-.023,.111,17);
 for(const side of [-1,1]){
  ball(face,.032,.035,.025,button,.076*side,.027,.096,14);
  ball(face,.009,.011,.007,white,.076*side-.007,.039,.118,8);
  for(let i=0;i<2;i++)rod(face,[side*.038,-.023-i*.017,.152],[side*.136,-.005-i*.045,.133],.0034,white,6);
  const flipper=ball(o,.084,.039,.117,fur,.114,.047,side*.154,16);
  flipper.rotation.y=side*.54;
  const tail=ball(o,.11,.035,.058,fur,-.263,.068,side*.04,14);
  tail.rotation.y=side*.53;tail.rotation.z=-.176;
 }
 ball(face,.036,.024,.026,button,0,.004,.166,13);
 wheel(o,.14,.029,mint,.263,24,8).position.x=.124;
 const ribbon=block(o,.069,.158,.028,.013,mint,.116,.193,.166);ribbon.rotation.z=-.321;
 block(o,.067,.026,.017,.007,white,.098,.147,.179).rotation.z=-.321;
 return o;
}
