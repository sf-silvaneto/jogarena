import {group,mat,block,paint,rounded,gradient,cyl,ring,ball,pipe,rod} from '../kit.js';
import {turn,wheel,metal,shadowMetal,ink,white,brass,brand,gap,barcode,sticker,tau} from './common.js';
import {top,badge,bolt,circle,path} from './graphics.js';

const navy=mat(0x25314a,.368,.219),graphite=mat(0x41464c,.31,.17);
const aqua=mat(0x1ac8bd,.25,.21),copper=mat(0xef7923,.28,.563),ceramic=mat(0xefede2,.265);
const visor=mat(0x193344,.16,.396),stripe=mat(0x2566cb,.312,.161);
const lamp=mat(0x6effce,.153,.232,{emissive:0x19e2ba,emissiveIntensity:.66});
export function nineVolt(){
 const o=group();
 block(o,.261,.342,.178,.027,navy,0,.174,0,3);
 block(o,.264,.134,.182,.023,copper,0,.333,0,3);
 block(o,.256,.024,.173,.011,ink,0,.404,0);
 for(const [x,r,n] of [[-.064,.033,22],[.054,.047,6]]){
  cyl(o,r*.9,r*.91,.047,shadowMetal,x,.434,0,n);
  cyl(o,r*1.15,r*1.15,.02,metal,x,.457,0,n);
  cyl(o,r*.632,r*.61,.005,x<0?ink:shadowMetal,x,.468,0,n);
  wheel(o,r*1.02,.007,metal,.467,n,5).position.x=x;
 }
 sticker(o,.23,.163,badge('9V','#252c3a','#fff5c8','P O W E R'),0,.147,.09);
 sticker(o,.217,.109,paint(220,88,c=>{
  path(c,'M28 8H48V32H72V52H48V76H28V52H4V32H28Z M144 32H214V52H144Z','#fff9cd');
 }),0,.33,.092);
 o.scale.setScalar(1.13);
 return o;
}
export function coinCell(){
 const o=group();
 const stamp=paint(192,192,c=>{
  circle(c,96,96,96,'#202c39');circle(c,96,96,87,'#ffe7b1');
  // Leave sufficient space around the polarity mark at 1×.
  path(c,'M81 38H111V79H154V109H111V152H81V109H38V79H81Z','#18202e');
  brand(c,'3V',96,166,22,'#223342',40);
 });
 for(let i=0;i<2;i++){
  const a=group(o,i?.139:-.139,i?.055:0,i?.062:-.062);
  cyl(a,.173,.176,.045,metal,0,.024,0,32);
  wheel(a,.169,.009,graphite,.018,34);
  wheel(a,.164,.012,copper,.04,34);
  wheel(a,.15,.006,metal,.05,34);
  top(a,.288,.288,stamp,0,.05,0,i?-.012:.224);
 }
 return o;
}
export function phone(){
 const root=group(),o=group(root);
 block(o,.336,.071,.589,.035,stripe,0,.037,0,4);
 block(o,.327,.055,.584,.027,ink,0,.049,0,4);
 top(o,.293,.46,paint(224,380,(c,w,h)=>{
  rounded(c,0,0,w,h,14,gradient(c,0,0,126,h,'#131536','#147594','#39a2b9'));
  path(c,'M0 0H214L0 260Z','#82bae41e');
  rounded(c,78,94,68,16,6,'#fff3cc');
  rounded(c,52,110,120,177,19,null,'#fff3cc',9);
  rounded(c,61,238,102,39,9,'#ff4426');
  bolt(c,112,175,1.13,'#ffebae');
 }),0,.077,0,0);
 block(o,.074,.007,.011,.003,shadowMetal,0,.079,-.257);
 cyl(o,.025,.025,.004,graphite,0,.077,.26,18);
 block(o,.014,.025,.069,.005,metal,-.168,.048,-.123);
 block(o,.063,.019,.01,.004,gap,0,.035,.293);
 o.rotation.y=-.61;
 return root;
}
export function laptopBattery(){
 const o=group();
 block(o,.743,.101,.235,.033,graphite,0,.056,0,3);
 block(o,.724,.031,.238,.011,ink,0,.058,0);
 rod(o,[-.361,.083,-.108],[.361,.083,-.108],.079,ink,22);
 for(let i=0;i<5;i++){
  block(o,.024,.059,.064,.004,brass,(i-2)*.04,.073,.122);
 }
 for(const x of [-.256,.256]){
  block(o,.097,.034,.061,.007,ink,x,.058,.129);
  for(let i=0;i<3;i++)block(o,.062,.012,.009,.004,shadowMetal,x,.107,i*.029-.018);
 }
 top(o,.41,.119,paint(340,104,(c,w,h)=>{
  rounded(c,0,0,w,h,7,'#ffc236');
  bolt(c,41,52,1.06,'#211b20');
  brand(c,'Li-ion',137,46,49,'#25272a',129);barcode(c,226,21,98,54);
  c.fillStyle='#323033';c.fillRect(79,81,111,7);
 }),0,.11,.044);
 for(let j=0;j<4;j++)ball(o,.008,.008,.014,j===0?lamp:shadowMetal,.13+.018*j,.105,.077,9);
 return o;
}
// Use a continuous padded headband and an enclosed visor. The three
// forward tracking lenses distinguish it from the two playa goggles.
export function headset(){
 const o=group();
 const band=group(o,0,.146,-.094);
 const points=Array.from({length:24},(_,i)=>[.307*Math.cos(i*tau/24),.022*Math.sin(i*tau/24),.251*Math.sin(i*tau/24)]);
 pipe(band,points,.029,graphite,9,36,true).scale.y=1.81;
 pipe(o,[[0,.174,-.349],[0,.267,-.29],[0,.323,-.138],[0,.319,.078],[0,.263,.14]],.029,ink,10,22).scale.x=1.61;
 block(o,.581,.287,.169,.079,ink,0,.158,.064,4);
 block(o,.612,.286,.216,.077,ceramic,0,.161,.173,4);
 block(o,.519,.199,.096,.047,visor,0,.164,.245,5);
 for(let i=-1;i<=1;i++){
  const x=i*.17;
  cyl(o,.039,.037,.021,graphite,x,.166,.293,20).rotation.x=Math.PI/2;
  cyl(o,.029,.031,.015,gap,x,.166,.304,20).rotation.x=Math.PI/2;
  ball(o,.018,.018,.011,i===0?lamp:stripe,x-.009,.176,.313,10);
 }
 for(const sign of [-1,1]){
  block(o,.077,.107,.274,.038,ceramic,sign*.287,.148,.051,3);
  block(o,.014,.023,.091,.007,ink,sign*.325,.153,.069);
 }
 return o;
}
export function wheelUnit(){
 const o=group(),hub=group(o,0,.289,0);
 ring(hub,.217,.071,ink,0,0,0,36,12).scale.z=1.62;
 for(const z of [-.061,.061])ring(hub,.221,.047,graphite,0,0,z,34,7);
 cyl(hub,.191,.191,.219,stripe,0,0,0,28).rotation.x=Math.PI/2;
 for(const s of [-1,1]){
  const z=s*.113;
  cyl(hub,.153,.153,.018,metal,0,0,z,26).rotation.x=Math.PI/2;
  cyl(hub,.133,.133,.032,navy,0,0,z,26).rotation.x=Math.PI/2;
  ring(hub,.109,.009,aqua,0,0,z+s*.016,27,6);
  cyl(hub,.058,.058,.061,graphite,0,0,z,10).rotation.x=Math.PI/2;
  for(let j=0;j<6;j++){
   const a=j*tau/6;ball(hub,.009,.009,.008,metal,.082*Math.cos(a),.082*Math.sin(a),z+s*.019,9);
  }
 }
 pipe(hub,[[0,0,-.133],[-.16,-.056,-.159],[-.275,-.131,-.099],[-.342,-.074,.022]],.016,ink,7);
 block(hub,.061,.051,.074,.009,copper,-.351,-.068,.037).rotation.y=.3;
 hub.rotation.y=-.36;
 return o;
}
export function pin(){
 const o=group(),peach=mat(0xef714b,.4);
 block(o,.377,.094,.36,.045,peach,0,.052,0,4);
 block(o,.378,.103,.368,.045,ceramic,0,.113,0,4);
 const sensor=group(o,-.006,.167,-.119);
 block(sensor,.349,.081,.131,.035,ink,0,0,0,4);
 for(const x of [-.104,-.059,.098]){
  cyl(sensor,.023,.023,.009,x===.098?lamp:stripe,x,.041,0,16);
  wheel(sensor,.025,.004,graphite,.043,16,5).position.x=x;
 }
 top(o,.277,.184,paint(140,120,c=>{
  for(let i=0;i<5;i++){
   const r=[19,28,47,29,18][i];
   rounded(c,10+25*i,60-r,20,2*r,9,i===2?'#ff4c13':'#134659');
  }
 }),0,.165,.057);
 block(o,.013,.033,.09,.006,shadowMetal,.19,.103,.019);
 o.rotation.y=.34;return o;
}
