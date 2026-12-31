import * as T from 'three';
import {group,mat,flat,block,mesh,plane,rod,cyl,ball,paint,gradient,rng,batch,blob,ring} from './kit.js';
import {nameplate} from './title.js';
import {lockup,lineName} from './hauler.js';
import {sortingSign,title} from './lettering.js';

export function hangSign(scene){
 const metal=mat(0x918878,.34,.59),brass=mat(0xe89c2b,.32,.32),iron=mat(0x3b391c,.52,.22);
 const rack=group(scene,1.056,2.43,-2.33);
 for(const x of [-2.12,0,2.12]){
  rod(rack,[x,.42,-.05],[x,3.11,-.05],.024,metal);
  cyl(rack,.036,.036,.083,iron,x,.482,-.05);
  block(rack,.11,.20,.09,.016,brass,x,.391,-.07);
 }
 const sign=group(rack);sign.rotation.x=-.115;
 block(sign,4.49,.95,.112,.035,brass);
 block(sign,4.413,.863,.047,.022,iron,0,0,.048);
 const lesson=sortingSign(),name=nameplate();
 lesson.name=lineName;
 const writing=plane(sign,4.397,.852,flat(0xffffff,{map:lesson,alphaTest:.46,fog:false}),0,0,.072);
 writing.receiveShadow=false;
 for(const x of [-2.14,2.14])for(const y of [-.38,.38]){
  ball(sign,.014,.014,.008,metal,x,y,.073,8);
 }
 batch(rack);
 function titleMode(on){
  rack.position.set(on?.624:1.056,on?2.435:2.43,-2.33);
  rack.scale.set(on?.849:1,on?1.304:1,1);
  writing.material.map=on?name:lesson;
 }
 // Replacement faces include their own suspension rods. The widths
 // adapt to the caption and the available space between coworkers.
 titleMode.covered=on=>rack.visible=!on;
 titleMode.rack=rack;return titleMode;
}
export function windowProps(far){
 const warm=mat(0xc0a28a,.65,.12),post=mat(0x9e9485,.44,.38),trim=mat(0xffbf42,.42,.25),dark=mat(0x1c322d,.47);
 const frame=group(far,-3.32,0,-5.25);
 block(frame,.12,6.3,.34,.012,warm,-.23,3.15,0);
 block(frame,.05,6.3,.23,.01,mat(0x332e25,.52),-.127,3.15,.04);
 block(frame,.16,6.3,.28,.012,trim,.25,3.15,-.067);
 block(frame,.56,1.23,.42,.042,warm,-.322,.61,.25);
 block(frame,.62,.062,.48,.019,post,-.322,1.19,.25);
 block(frame,.59,.4,.47,.016,post,-.322,.21,.25);
 block(frame,.076,.97,.12,.011,post,-.3,.62,.481);
 const sign=group(far,-4.098,.734,-4.72);sign.rotation.y=.037;
 for(const s of [-1,1]){
  cyl(sign,.043,.055,.5,post,s*.632,-.44,.06,10);
  block(sign,.131,.067,.135,.016,warm,s*.632,-.18,.06);
  block(sign,.09,.51,.08,.016,dark,s*.457,-.38,-.075);
 }
 const cover=mat(0xbb8860,.69),edge=mat(0xcf9b73,.68),seam=mat(0x6f4a31,.86);
 block(sign,1.14,.417,.23,.014,seam,0,-.518,-.1);
 for(const [x,w] of [[-.373,.352],[.183,.731]]){
  block(sign,w,.341,.136,.019,cover,x,-.546,.072);
  block(sign,w+.016,.045,.16,.009,edge,x,-.36,.084);
 }
 block(sign,1.14,.705,.096,.033,post);
 const image=paint(420,250,g=>{
  g.fillStyle=gradient(g,0,0,200,250,'#fff4d4','#e7d8ba');g.fillRect(0,0,420,250);
  lockup(g,21,73,378);
  g.fillStyle='#22493e';g.fillRect(0,143,420,107);
  g.letterSpacing='5px';title(g,'GALPÃO 3',210,200,294,74,'#ffe7b3');
  for(const x of [14,406])for(const y of [14,236]){
   g.fillStyle='#876b48';g.beginPath();g.arc(x,y,5,0,7);g.fill();
  }
 });
 image.name='Fogline pier placard';
 plane(sign,1.083,.646,flat(0xffffff,{map:image}),0,0,.049);
 const r=rng(42),trees=group(far);
 const leaves=[0x858f27,0xcfaa47,0x4d6727,0x617523,0xabb025,0x334819].map(c=>mat(c,.89));
 for(let i=0;i<15;i++){
  const x=-12+i*1.01-(i===6?.398:0);const y=-1.86+r()*.27+(i===6?.614:i===4?.146:i===5?-.081:0);
  for(let j=0;j<(i>=3&&i<=7?44:22);j++){
   const a=r()*6.28,b=r()*1.5,d=.464+r()*.321;
   const radius=.068+r()*.122;
   const xx=x+Math.cos(a)*Math.cos(b)*d,yy=y+Math.sin(b)*d,zz=-8.65+Math.sin(a)*d;
   ball(trees,radius,radius*1.29,radius,leaves[Math.floor(r()*6)],xx,yy,zz,8);
   if(j%2===0&&i>=3&&i<=7)ball(trees,.072,.092,.067,leaves[j%5],xx-.07,yy+radius*.755,zz+.074,6);
  }
 }
 batch(trees);
}
