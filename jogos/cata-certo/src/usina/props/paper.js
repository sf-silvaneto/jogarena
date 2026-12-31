import * as T from 'three';
import {V,mat,flat,group,mesh,block,paint,rng,rounded,gradient,plane,geo,mix,clamp,pipe} from '../kit.js';
import {label,brand,tau,sticker,barcode} from './common.js';

const kraft=mat(0xb87737,.78),inside=mat(0x8a4f1f,.85),crease=mat(0x75401a,.85),fold=mat(0xe0a45d,.73);
function cardColor(base,seed,stamped=false){
 const r=rng(seed);
 return label(paint(stamped?768:384,256,(g,w,h)=>{
  g.fillStyle=base;g.fillRect(0,0,w,h);
  if(stamped){
   g.save();g.scale(1.05,1);
   brand(g,'FRÁGIL',w*.258,h*.574,102,'#673516',w*.346);
   g.restore();
  }
  for(let i=0;i<(stamped?27000:14600);i++){
   g.fillStyle=i%2?'#ffedc02b':'#7a35132c';g.fillRect(w*r(),h*r(),1+4*r(),.5+r());
  }
 }),.75);
}
const boxes=[cardColor('#ca8d4e',17),cardColor('#d59651',2),cardColor('#dda461',9)];
const printed=cardColor("#dc9f57",61,true);
function mark(){
 return paint(256,80,(g,w,h)=>{
  g.fillStyle='#573719';
  for(let x of [47,126]){
   g.save();g.translate(x,12);g.beginPath();g.moveTo(-28,28);g.lineTo(0,0);g.lineTo(28,28);
   g.lineTo(10,28);g.lineTo(10,65);g.lineTo(-10,65);g.lineTo(-10,28);g.fill();g.restore();
  }
 });
}
function shippingTag(){
 return paint(260,144,(c,w,h)=>{
  c.fillStyle='#f2e2be';c.fillRect(0,0,w,h);
  barcode(c,9,10,154,62);
  brand(c,'S F',218,45,34,'#332518',54);
  c.fillStyle='#634f3d';c.fillRect(11,80,220,3);
  for(let i=0;i<4;i++)c.fillRect(10,90+11*i,140-i%2*24,5);
  brand(c,'3',218,113,39,'#332518',39);
 });
}
function flattened(o){
 const corrugated=label(paint(400,24,(g,w,h)=>{
  g.fillStyle='#5f3b1c';g.fillRect(0,0,w,h);
  g.strokeStyle='#ce914d';g.lineWidth=3;
  for(let x=0;x<w;x+=20){g.beginPath();g.moveTo(x,0);g.lineTo(x+10,h);g.lineTo(x+20,0);g.stroke()}
 }),.88);
 function board(p,w,d,x,y,z,i){
  block(p,w,.012,d,.002,boxes[i%3],x,y,z,1);
  plane(p,w,.006,corrugated,x,y,z+d/2+.0002);
  plane(p,d,.006,corrugated,x+w/2+.0002,y,z).rotation.y=Math.PI/2;
 }
 const base=group(o);base.rotation.y=-.11;
 board(base,.68,.447,0,.007,0,0);
 const sheet=group(o,0,.022,0);sheet.rotation.y=.08;
 board(sheet,.419,.284,0,0,0,1);
 for(const s of [-1,1]){
  const long=group(sheet,0,.003,s*.144);long.rotation.x=-s*.086;
  board(long,.41,.15,0,.004,s*.076,2);
  const short=group(sheet,s*.213,.008,0);short.rotation.z=s*.093;
  board(short,.201,.28,s*.101,.0,0,1);
  board(short,.201,.148,s*.101,.001,s*.219,0);
 }
 return {obj:o,name:'Flattened cardboard'};
}
export function box(variant=0){
 const o=group();if(variant===1)return flattened(o);
 const w=variant===2?.636:.843,h=variant===2?.294:.203,d=.459;
 block(o,w,h-.012,d,.012,boxes[0],0,(h-.012)/2,0);
 for(const side of [-1,1]){
  block(o,w-.002,.019,d*.493,.004,side>0?boxes[1]:printed,0,h-.009,side*d*.252,2);
  block(o,.006,h*.86,.008,.002,crease,side*(w*.5-.03),h*.48,d*.5-.003);
  block(o,.009,.018,d-.017,.002,inside,side*(w/2-.003),h-.014,0);
 }
 const tape=mat(0xc18850,.318,.12);
 block(o,w+.003,.004,.087,.001,tape,0,h+.0015,0,1);
 for(const s of [-1,1])block(o,.003,h*.55,.087,.001,tape,s*(w/2+.001),h*.725,0,1);
 sticker(o,.216,.075,mark(),-.268*w,h*.413,d*.5+.001,{alphaTest:.39,alphaToCoverage:true});
 const ship=sticker(o,.162,.085,shippingTag(),w*.336,h+.005,-.076);
 ship.rotation.x=-Math.PI/2;ship.rotation.z=-.08;
 if(!variant){
  const ribbon=label(paint(192,480,(c,w,h)=>{
   const r=rng(1862);
   c.fillStyle='#285327';c.fillRect(0,0,w,h);
   for(let j=0;j<16;j++){
    c.save();c.translate(r()*w,r()*h);c.rotate(r()*6);
    c.fillStyle=j%3?'#b88e2d':'#d9b345';
    c.beginPath();c.moveTo(-17,4);c.lineTo(0,-17);c.lineTo(17,4);c.lineTo(8,4);c.lineTo(8,13);c.lineTo(-9,13);c.lineTo(-9,4);c.fill();
    c.restore();
   }
  }),.43);
  block(o,.224,.005,d+.008,.002,ribbon,.151,h+.005,0);
  for(const s of [-1,1])block(o,.224,h-.004,.007,.002,ribbon,.151,h/2+.004,s*(d*.5+.001));
 }else{
  sticker(o,.19,.088,shippingTag(),.159,.09,d*.5+.001);
 }
 return {obj:o,name:'Shipping box'};
}

function frontPage(edition){
 return paint(768,616,(g,w,h)=>{
  const rand=rng(35);g.fillStyle='#ebdec2';g.fillRect(0,0,w,h);
  const print='#372f27';
  const lines=(x,y,cols,count,span)=>{
   for(let col=0;col<cols;col++)for(let j=0;j<count;j++){
    g.fillStyle=j%3?'#514538':'#483729';g.fillRect(x+col*(span+12),y+8*j,span*(.67+rand()*.33),3.3);
   }
  };
  brand(g,edition?'FOLHA DO PORTO':'DIÁRIO',384,73,99,print,684,'Georgia, serif');
  g.fillStyle=print;g.fillRect(31,127,706,4);g.fillRect(31,135,706,2);
  brand(g,'CIDADE',175,179,43,print,277);
  lines(325,157,1,5,75);lines(39,216,3,21,111);
  g.fillStyle='#807663';g.fillRect(419,154,305,194);
  g.fillStyle='#c8b89b';g.beginPath();g.arc(651,213,29,0,tau);g.fill();
  g.beginPath();g.moveTo(419,305);g.lineTo(512,236);g.lineTo(534,244);g.lineTo(578,196);g.lineTo(665,292);g.lineTo(724,281);g.lineTo(724,348);g.lineTo(419,348);g.fillStyle='#51493f';g.fill();
  g.fillStyle='#e7d4b4';g.beginPath();g.moveTo(578,196);g.lineTo(618,240);g.lineTo(588,230);g.lineTo(569,240);g.lineTo(565,229);g.lineTo(540,240);g.fill();
  lines(419,360,2,3,137);
  g.fillStyle=print;g.fillRect(36,401,690,3);lines(38,424,5,24,128);
  for(let i=0;i<22000;i++){
   g.fillStyle=i%2?'#ffeac014':'#57402712';g.fillRect(rand()*w,rand()*h,rand()*5,1.3);
  }
 });
}
// Nested folded sheets. Each line of the print follows the roll of the fold.
export function paper(variant=0){
 const o=group(),inner=mat(0xb4a790,.82,0,{side:T.DoubleSide}),edge=mat(0xeee2c9,.84,0,{side:T.DoubleSide});
 for(let i=0;i<7;i++){
  const r=.025+.0065*i,b=.234-.001*i;
  const path=[];
  for(let j=0;j<=7;j++)path.push([mix(-.247+i*.002,b,j/7),.083+r+(.007+.0047*i)*(1-j/7)**2]);
  for(let j=1;j<=15;j++){
   const a=Math.PI*j/15;
   path.push([b+r*Math.sin(a),.083+r*Math.cos(a)]);
  }
  for(let j=1;j<=6;j++)path.push([mix(b,-.24+j*.001,j/6),.083-r+.025*Math.sin(j/3)]);
  const v=[],uv=[],idx=[];
  path.forEach(([z,y],j)=>{
   const half=.363+.002*i;
   v.push(-half,y,z,half,y,z);
   const t=j<=7?1-j/10:j<=22?.3-(j-7)/50:0;
   uv.push(0,t,1,t);
   if(j){const a=(j-1)*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}
  });
  const m=i===6?label(frontPage(variant),.82,0,{side:T.DoubleSide}):i%2?inner:edge;
  const page=mesh(o,geo(v,idx,uv),m,0,0,-.016);
  page.rotation.y=(i%3-1)*.008;
  if(i%2===0)for(const s of [-1,1])pipe(o,path.map(([z,y])=>[s*(.363+.002*i),y,z-.016]),.0019,edge,4,path.length);
 }
 return {obj:o,name:'Newspaper'};
}
