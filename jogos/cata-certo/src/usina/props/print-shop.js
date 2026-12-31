import * as T from 'three';
import {group,mat,mesh,paint,rng,gradient,rounded,geo,plane,block,cyl,pipe,ball,rod,shell} from '../kit.js';
import {turn,wheel,brand,barcode,label,sticker,tau,white,ribbed} from './common.js';
import {top,badge,path,circle,star} from './graphics.js';
import {box} from './paper.js';

const stock=mat(0xffeed0,.754),corrugated=mat(0xbe7838,.744),raw=mat(0x8e4f20,.821),tape=mat(0xe6b972,.39);
const kraft=mat(0xd19650,.748),cream=mat(0xf5e9c8,.71),red=mat(0xb82a21,.66),ink=mat(0x44352a,.73),blue=mat(0x275494,.47);
export function parcel(){return box(2).obj}
export function cardboard(){return box(1).obj}
export function movingBox(){
 const o=group();
 block(o,.771,.479,.523,.025,corrugated,0,.24,0);
 for(const side of [-1,1]){
  block(o,.775,.023,.26,.006,kraft,0,.478,side*.132);
  const handle=group(o,.386*side,.332,0);
  handle.rotation.y=side*Math.PI/2;
  block(handle,.188,.047,.012,.006,raw,0,.01,0);
  block(handle,.179,.037,.012,.006,ink,0,.012,.004);
 }
 for(const x of [-.23,.23]){
  block(o,.081,.008,.532,.003,tape,x,.494,0);
  for(const z of [-.263,.263])block(o,.081,.112,.006,.003,tape,x,.439,z);
 }
 const tag=paint(340,175,c=>{
  rounded(c,0,0,340,175,12,'#ffefd1','#862e10',8);
  c.fillStyle='#91361d';c.fillRect(5,5,330,44);
  brand(c,'M O V I N G    D A Y',170,29,27,'#fff3d4',280);
  brand(c,'Lapa',170,106,71,'#53321b',263,'Georgia');
  c.fillStyle='#a06743';c.fillRect(28,145,282,3);
 });
 sticker(o,.361,.184,tag,-.008,.229,.263).rotation.z=-.07;
 return o;
}
function cover(){
 return paint(384,480,(c,w,h)=>{
  c.fillStyle=gradient(c,0,0,0,h,'#096084','#90ced8','#fdeac3');c.fillRect(0,0,w,h);
  circle(c,270,215,87,'#ffb344');
  path(c,'M0 278L61 244L163 271L317 253L384 232V480H0Z','#145260');
  path(c,'M0 327L384 298V480H0Z','#2b909c');
  for(const [x,y,w] of [[113,139,51],[327,215,24]]){
   const h=361-y;
   c.fillStyle='#b7291d';c.fillRect(x,y,w*.206,h);c.fillRect(x+.8*w,y,w*.206,h);
   for(let j=1;j<5;j++)c.fillRect(x,y+h*j/5,w,12);
  }
  path(c,'M-10 312Q82 245 116 139Q214 350 330 215L385 273M-10 317L384 283',null,'#de4025',10);
  c.fillStyle='#073745';c.fillRect(0,0,w,84);
  brand(c,'O PORTO',192,50,80,'#fff4c4',352,'Georgia');
  brand(c,'G O L D E N   H O U R',193,420,25,'#fff7ce',336);
  c.fillStyle='#f5d5a6';c.fillRect(265,439,109,36);barcode(c,270,443,94,27);
 });
}
export function magazine(){
 const o=group();
 const book=group(o);book.rotation.y=-.81;
 for(let i=0;i<4;i++)block(book,.424,.017,.577,.006,i%2?stock:cream,.008*i,.009+i*.016,0);
 block(book,.028,.072,.583,.012,blue,-.208,.038,0);
 const page=new T.PlaneGeometry(.456,.585,18,4),v=page.attributes.position;
 for(let i=0;i<v.count;i++){
  const x=v.getX(i);
  v.setZ(i,.017*Math.cos(5*x+.45)+.041*Math.max(0,(x-.164)/.064)**1.25);
 }
 page.computeVertexNormals();
 mesh(book,page,label(cover(),.412,0,{side:T.DoubleSide}),.009,.069,0).rotation.x=-Math.PI/2;
 return o;
}
export function mail(){
 const o=group();
 const post=paint(464,248,c=>{
  c.fillStyle='#fff4d8';c.fillRect(0,0,464,248);
  for(let x=8;x<464;x+=34){
   c.fillStyle=x%68===8?'#bc3c30':'#375998';
   for(const y of [0,235]){c.save();c.translate(x,y);c.transform(1,0,-.43,1,0,0);c.fillRect(0,0,22,14);c.restore()}
  }
  rounded(c,363,26,76,84,4,'#296d9a');
  star(c,401,61,25,'#ffe1a2');brand(c,'SF',401,94,18,'#fff5db',37);
  circle(c,337,72,36,'#5e585438');c.strokeStyle='#524e45';c.lineWidth=4;c.stroke();
  for(let i=0;i<4;i++)c.fillRect(38,39+12*i,109-i*7,4);
  for(let i=0;i<3;i++){
   c.fillStyle='#514c47';c.fillRect(126,123+i*24,172-i*13,6);
  }
  barcode(c,263,197,147,18);
 });
 for(let i=0;i<4;i++){
  const e=group(o,(i-1)*.023,.008+i*.018,0);
  e.rotation.y=[.23,-.239,.07,-.077][i];
  block(e,.607,.019,.318,.005,[blue,tape,red,cream][i]);
  if(i===3)top(e,.604,.316,post,0,.01,0);
 }
 return o;
}
export function cereal(){
 const o=group(),side=mat(0x6d2289,.543);
 block(o,.391,.547,.158,.009,side,0,.275,0);
 block(o,.385,.018,.155,.004,tape,0,.544,0);
 sticker(o,.386,.536,paint(296,384,(c,w,h)=>{
  c.fillStyle='#792e98';c.fillRect(0,0,w,h);
  star(c,147,202,234,'#e7467f',14,.50);
  for(let i=0;i<7;i++){
   c.save();c.translate(146,201);c.rotate(i*tau/7);
   circle(c,0,105,18,'#ffcc43');circle(c,0,105,8,'#e7467f');c.restore();
  }
  star(c,147,192,78,'#ffdd4e');
  brand(c,'LOOPS',148,59,78,'#fff3c4',268);
  brand(c,'C E R E A L',148,344,26,'#fff6de',206);
 }),0,.274,.08);
 sticker(o,.136,.366,paint(96,266,(c,w,h)=>{
  c.fillStyle='#f7edc9';c.fillRect(0,0,w,h);barcode(c,8,212,78,42);
  c.fillStyle='#512f28';for(let i=0;i<20;i++)c.fillRect(7,8+i*10,74-i%5*4,i%4===0?6:2);
 }),.196,.256,0).rotation.y=Math.PI/2;
 return o;
}
export function eggCarton(){
 const o=group(),pulp=mat(0x82cda3,.89),olive=mat(0x4c8872,.871);
 for(let k=0;k<5;k++)for(const s of [-1,1]){
  const x=(k-2)*.143,z=s*.076;
  cyl(o,.081,.042,.161,pulp,x,.034,z,10);
  cyl(o,.046,.042,.019,olive,x,-.046,z,10);
 }
 block(o,.739,.043,.329,.021,olive,0,.116,0);
 block(o,.747,.032,.331,.014,pulp,0,.14,0);
 block(o,.713,.116,.308,.056,pulp,0,.198,0,3);
 for(let i=0;i<4;i++)for(const s of [-1,1])block(o,.047,.064,.031,.012,olive,(i-1.5)*.144,.179,s*.144);
 block(o,.363,.006,.306,.002,cream,0,.258,0);
 top(o,.331,.226,badge('OVOS','#376c52','#fff6cb','P A P E R    C A R T O N'),0,.262,0);
 return o;
}
function shopping(sealed){
 const o=group();
 const layers=sealed?[[.203,.135,.011],[.23,.142,.06],[.229,.136,.296],[.21,.027,.362],[.205,.013,.399]]:
  [[.18,.106,.003],[.205,.127,.021],[.212,.123,.34],[.226,.13,.435]];
 const geom=shell(layers.map(([w,d,h])=>[w,d,h,.018]),5);
 const p=geom.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(!sealed)p.setY(i,y+.011*Math.sin(x*81+z*23)*Math.min(1,y/.4));
 }
 geom.computeVertexNormals();
 mesh(o,geom,mat(sealed?0xd6a362:0xcd8947,.832,0,{side:T.DoubleSide}));
 block(o,.367,.018,.224,.006,raw,0,.016,0);
 if(sealed){
  block(o,.413,.055,.05,.011,kraft,0,.409,0);
  block(o,.105,.124,.045,.009,tape,0,.386,.017);
  sticker(o,.386,.196,paint(362,187,(c,w,h)=>{
   rounded(c,0,0,w,h,16,'#ffefd2','#633a23',8);
   brand(c,'PICADO',181,57,54,'#392316',323);
   brand(c,'PAPEL',181,132,69,'#392316',272);
  }),0,.16,.145);
 }else{
  for(const s of [-1,1]){
   pipe(o,[[-.111,.385,s*.124],[-.106,.504,s*.124],[-.078,.555,s*.121],[0,.572,s*.119],[.08,.55,s*.121],[.107,.50,s*.124],[.109,.393,s*.124]],.012,kraft,8,19);
   for(const a of [-1,1])rod(o,[a*.196,.013,s*.11],[a*.216,.439,s*.118],.0047,raw,7);
  }
  sticker(o,.283,.165,badge('FEIRA','#286046','#ffe6b5','S A N    F R A N C I S C O'),0,.182,.13);
 }
 return o;
}
export function paperBag(){return shopping(false)}
export function shredded(){return shopping(true)}
export function shoeBox(){
 const o=group();
 block(o,.653,.213,.371,.019,red,0,.11,0);
 block(o,.688,.063,.401,.012,stock,0,.21,0);
 for(const x of [-.11,0,.11])block(o,.071,.01,.368,.004,red,x,.242,0).rotation.y=.27;
 sticker(o,.157,.105,badge('9½','#fff8db','#432915'),-.197,.095,.187);
 cyl(o,.031,.031,.008,ink,.326,.13,0,20).rotation.z=Math.PI/2;
 return o;
}
export function tube(){
 const root=group(),o=group(root);
 turn(o,[[.106,0],[.117,0],[.117,.631],[.106,.631]],kraft,32);
 turn(o,[[.106,.631],[.105,0]],raw,32);
 for(const y of [.002,.63])wheel(o,.11,.005,tape,y);
 pipe(o,Array.from({length:40},(_,i)=>{
  const a=i/39;
  return [.117*Math.sin(a*tau*2.52),a*.63,.117*Math.cos(a*tau*2.52)];
 }),.0028,corrugated,5,45);
 o.rotation.z=1.571;o.rotation.y=.378;
 return root;
}
function carton(style){
 const o=group(),gable=style===1,small=style===0;
 const w=small?.301:gable?.303:.373,d=small?.236:gable?.283:.224,h=small?.432:gable?.458:.452;
 const [name,col,accent]=[['JUICE','#00885c','#ffa622'],['MILK','#1160ac','#509ac9'],['SOUP','#a42b1e','#fb9149']][style];
 const base=mat(col,.521);
 block(o,w,h,d,.012,base,0,h/2,0);
 const map=paint(256,358,(c,w,h)=>{
  c.fillStyle=col;c.fillRect(0,0,w,h);
  if(gable){
   path(c,'M0 0H256V157C174 196 56 134 0 187Z','#fff2ce');
   for(const [x,y] of [[55,263],[185,239],[140,325]])circle(c,x,y,46,accent);
   brand(c,name,w/2,99,84,col,230);
  }else if(small){
   c.fillStyle='#fff6cb';c.fillRect(0,0,w,36);
   path(c,'M145 136Q0 65 63 42Q115 39 145 136','#97d357');
   path(c,'M113 136Q177 7 215 68Q183 127 113 136','#a9df58');
   circle(c,128,181,99,'#ffefb6');circle(c,128,181,88,accent);
   for(let i=0;i<8;i++){
    c.save();c.translate(128,181);c.rotate(tau*i/8+.06);
    path(c,'M0 0L0 86',null,'#fff1ac',6);c.restore();
   }
   rounded(c,19,143,218,78,29,'#fef7cc');
   brand(c,name,128,186,61,'#086347',198);
  }else{
   c.fillStyle=accent;c.fillRect(0,36,w,14);
   path(c,'M0 70H256V225C187 254 72 200 0 229Z','#fff2ce');
   brand(c,name,128,151,74,col,226,'Georgia');
   path(c,'M73 249Q128 271 183 249Q139 326 73 249','#ffb832');
  }
  brand(c,gable?'P A C I F I C':'B A Y    D A Y',128,303,21,'#fff7dc',188);
  c.fillStyle='#fff6d1';c.fillRect(0,335,w,9);
 });
 sticker(o,w-.009,h-.008,map,0,h*.5,d*.5+.001);
 const side=paint(140,261,(c,w,h)=>{
  c.fillStyle='#fff2c5';c.fillRect(0,0,w,h);
  c.fillStyle=col;for(let i=0;i<15;i++)c.fillRect(9,9+i*11,109-i%3*12,i%3?3:6);
  barcode(c,11,185,119,62);
 });
 sticker(o,d*.689,h*.67,side,w*.5+.001,h*.491,0).rotation.y=Math.PI/2;
 if(gable){
  mesh(o,shell([[w/2,d/2,h-.02,.012],[w/2,d/2,h+.002,.008],[w/2,.018,h+.116,.006]],3),stock);
  block(o,w,.073,.032,.006,blue,0,h+.145,0);
  for(const s of [-1,1])rod(o,[-w*.48,h+.011,s*d*.469],[w*.48,h+.011,s*d*.469],.005,blue);
 }else{
  block(o,w+.009,.018,d+.01,.007,stock,0,h,0);
  block(o,w,.017,.048,.006,base,0,h+.01,0);
  if(small){
   for(const x of [-1,1])for(const z of [-1,1]){
    rod(o,[w*.49*x,h+.009,d*.416*z],[w*.27*x,h+.018,0],.005,cream);
   }
   top(o,.089,.089,paint(96,96,c=>{
    circle(c,48,48,47,'#555d62');circle(c,48,48,35,'#a6b6cd');circle(c,36,37,13,'#fdf7ed');
   }),-.042,h+.011,.067);
  }
  else ribbed(o,.074,h+.016,0,.071,.043,white,25);
 }
 return o;
}
export function juice(){return carton(0)}
export function milkCarton(){return carton(1)}
export function soupCarton(){return carton(2)}
export function coffeeCup(){
 const o=group();
 // Two tapered shells. Even the lower edge of the sleeve has clearance
 // from the paper, so its print stays solid at oblique angles.
 turn(o,[[.116,.018],[.12,0],[.132,.001],[.194,.486],[.188,.488]],stock,40);
 turn(o,[[.188,.488],[.123,.035],[.114,.025],[0,.025]],mat(0xd8b88e,.84),40);
 wheel(o,.192,.012,stock,.488,40);wheel(o,.128,.006,cream,.008);
 const print=paint(768,192,(c,w,h)=>{
  const rand=rng(195);
  c.fillStyle=gradient(c,0,0,0,h,'#cb8342','#e5a65f','#c17a3d');c.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=8){
   c.fillStyle='#6d341224';c.fillRect(x,0,2,h);
   c.fillStyle='#fff2c82a';c.fillRect(x+2,0,1,h);
  }
  for(let j=0;j<1800;j++){
   c.fillStyle=j%2?'#ffe5b244':'#8d501b38';c.fillRect(rand()*w,rand()*h,1+4*rand(),1);
  }
  for(const x of [128,384,640]){
   circle(c,x,96,77,'#fff1ba');circle(c,x,96,70,'#17493d');
   c.save();c.translate(x,96);c.rotate(.54);
   c.fillStyle='#fff1ba';c.beginPath();c.ellipse(0,0,34,54,0,0,tau);c.fill();
   path(c,'M4 -54C-25 -9 27 3 -4 54',null,'#17493d',9);c.restore();
  }
  for(const y of [4,184]){c.fillStyle='#8b4d21';c.fillRect(0,y,w,4)}
  c.fillStyle='#81401d';c.fillRect(479,0,5,h);
  c.fillStyle='#f6c27e';c.fillRect(484,0,5,h);
 });
 turn(o,[[.155,.091],[.191,.374]],label(print,.79,0),48);
 turn(o,[[.142,.093],[.155,.091]],raw,48);
 turn(o,[[.191,.374],[.178,.374]],kraft,48);
 // Raised fold of the outer paper and the overlap inside the cup.
 for(const a of [.85,3.86]){
  const edge=group(o);edge.rotation.y=a;
  rod(edge,[0,.012,.133],[0,.485,.194],.0036,mat(0xe2bf91,.78),6);
  rod(edge,[0,.035,.123],[0,.481,.187],.003,cream,6);
 }
 return o;
}
export function sticky(){
 const o=group();
 const colors=[0xff8f8e,0x60c4b5,0xffce28,0xffde52].map(v=>mat(v,.713));
 for(let i=0;i<4;i++)block(o,.37,.031,.362,.006,colors[i],0,.016+.03*i,0);
 const map=paint(224,224,(c,w,h)=>{
  c.fillStyle='#ffe260';c.fillRect(0,0,w,h);
  c.lineWidth=8;c.strokeStyle='#523967';c.beginPath();c.arc(112,112,76,0,tau);c.stroke();
  for(const x of [83,139])circle(c,x,96,9,'#523967');
  path(c,'M76 130Q112 169 150 130',null,'#523967',8);
 });
 const page=new T.PlaneGeometry(.371,.365,8,8),p=page.attributes.position;
 for(let i=0;i<p.count;i++)p.setZ(i,.107*Math.max(0,(p.getX(i)-p.getY(i)-.16)/.21)**2);
 page.computeVertexNormals();
 mesh(o,page,label(map,.78,0,{side:T.DoubleSide}),0,.123,0).rotation.x=-Math.PI/2;
 return o;
}
export function wrapping(){
 const o=group(),roll=group(o,-.404,.1,-.116);
 const print=label(paint(384,384,(c,w,h)=>{
  c.fillStyle='#b7223b';c.fillRect(0,0,w,h);
  for(let j=0;j<5;j++)for(let i=0;i<5;i++){
   star(c,34+i*77,38+j*76,24,(i+j)%3?'#fff3cf':'#f3ba4c',6,.451);
  }
 }),.784,0,{side:T.DoubleSide});
 turn(roll,[[.101,0],[.101,.808]],print,28);
 turn(roll,[[.097,.809],[.097,0]],raw,28);
 for(const y of [0,.81])wheel(roll,.094,.009,cream,y);
 roll.rotation.z=-Math.PI/2;
 const g=new T.PlaneGeometry(.804,.377,3,14),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const f=.5-p.getY(i)/.377;
  p.setZ(i,.064*f**4);
 }
 g.computeVertexNormals();
 mesh(o,g,print,0,.006,.07).rotation.x=-Math.PI/2;
 block(o,.074,.211,.213,.061,cream,.234,.105,-.117,3);
 return o;
}
