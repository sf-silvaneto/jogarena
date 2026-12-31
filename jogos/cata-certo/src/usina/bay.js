// Golden-hour waterfront. The distant hills and city are a painted cyclorama.
// The span, water and nearer shoreline have separate depths and parallax.
import * as T from 'three';
import {V,plane,block,mat,flat,paint,gradient,rng,clamp,rod,group,cyl,pipe,ball,mix} from './kit.js';

const waterY=-6.16;
function skyline(){
 return paint(3328,960,(g,w,h)=>{
  const r=rng(547),cityX=w/2-14.26*44,sky=gradient(g,0,h-426,0,h,'#4995e1','#70bbfa','#ffe5db');
  g.fillStyle=sky;g.fillRect(0,0,w,h);
  const sunX=cityX-519,sunY=h-151;
  const halo=g.createRadialGradient(sunX,sunY,25,sunX,sunY,629);
  halo.addColorStop(0,'#fff3b9');halo.addColorStop(.25,'#ffda9aae');halo.addColorStop(.69,'#ffeaca1d');halo.addColorStop(1,'#fff4df00');
  g.fillStyle=halo;g.fillRect(0,0,w,h);
  g.beginPath();g.arc(sunX,sunY,31,0,Math.PI*2);g.fillStyle='#fffadc';g.fill();
  for(let i=0;i<50;i++){
   const x=i===0?cityX-155:i===1?cityX+13:r()*w;
   const y=h-(i===0?189:i===1?145:100+r()*480);
   const sx=.35+.85*r();
   g.save();g.translate(x,y);g.scale(sx,sx*.67);
   for(let j=0;j<8;j++){
    const pos=(j-3.5)*12;
    g.fillStyle=gradient(g,-30,-33,-20,6,'#fffaf2','#fff3dfb0','#fff0e524');
    g.beginPath();g.ellipse(pos,0,9+14*r(),(12+26*r())*(1-Math.abs(pos)/65),0,Math.PI,2*Math.PI);g.fill();
   }
   g.restore();
  }
  g.translate(0,h);
  function hill(x,l){
   return -14-l*10-(Math.sin(x/54+l*3)+Math.cos(x/96+l*2))*(6+l*1.6)-Math.cos(x/17)*1.9-Math.abs(Math.sin(x/110))*16;
  }
  for(let j=3;j>=0;j--){
   g.beginPath();g.moveTo(0,2);
   for(let x=0;x<=w;x+=2)g.lineTo(x,hill(x,j)-r()*2);
   g.lineTo(w,2);g.fillStyle=['#736962','#9b887e','#a79bad','#c5acb2'][j];g.fill();
  }
  function tower(x,ht,b,style=0){
   const d=r()*.5+.45;
   const warm=['#f9dfbc','#f3c69a','#fff0c0','#c6a193'],cool=['#726583','#414564','#777d99','#817489','#353850'];
   g.save();g.translate(cityX+x,-7);g.globalAlpha=.7+.25*r();
   if(style===2){
    g.beginPath();g.moveTo(-b*.75,0);g.lineTo(0,-ht);g.lineTo(.75*b,0);g.fillStyle='#555b76';g.fill();
    g.beginPath();g.moveTo(-b*.75,0);g.lineTo(0,-ht);g.lineTo(-.3*b,0);g.fillStyle='#ffe4c6';g.fill();
    g.fillStyle='#545772';g.fillRect(-b*.05,-ht-6,b*.1,7);
   }else{
    if(style===1){g.beginPath();g.moveTo(-b/2,0);g.bezierCurveTo(-b/2,-ht*.95,-b*.45,-ht,0,-ht);g.bezierCurveTo(b*.45,-ht,b/2,-ht*.95,b/2,0);g.closePath();g.clip()}
    const f=cool[Math.floor(r()*cool.length)];
    g.fillStyle=gradient(g,0,-ht,0,0,f,'#8e7e81');g.fillRect(-b/2,-ht,b,ht);
    g.fillStyle=warm[Math.floor(r()*warm.length)];g.fillRect(-b/2,-ht,b*.29,ht);
    g.fillStyle='#fff2dac0';g.fillRect(-b/2,-ht,b,1.3);
    if(style===0&&r()>.7)g.fillRect(-2,-ht-2-r()*6,1,9);
    for(let yy=-ht+2;yy<-3;yy+=3){
     g.fillStyle=r()<.25?'#36365175':'#a8b7ca50';g.fillRect(-b*.18,yy,b*.65,1.4);
     if(r()>.76){g.fillStyle='#ffd882';g.fillRect(-b*.1+r()*b*.45,yy,1.8,1)}
    }
   }
   g.restore();
  }
  for(let i=0;i<150;i++){
   const x=(r()-.5)*875;
   tower(x,10+r()*Math.max(12,67-Math.abs(x)*.28),5+r()*15);
  }
  [[-74,47,21],[-93,32,17],[-51,73,18,2],[-34,61,18],[-16,51,24],[0,94,22,1],[21,58,16],[45,42,16],[57,65,19],[78,53,18],[108,57,16],[128,46,19],[156,36,16],[168,39,22]].forEach(a=>tower(...a));
  for(let i=0;i<4200;i++){
   const x=r()*w,b=1+r()*7,y=hill(x,0)*r();
   g.fillStyle=['#4a5458','#696766','#776361','#a88477','#7f7c70'][i%5];
   g.fillRect(x,y,b,b);
   g.fillStyle=['#ffdfb9','#f2c391','#dfb37e','#d7a794'][i%4];
   g.fillRect(x,y,b*.42,b);
  }
  g.fillStyle=gradient(g,0,-119,0,0,'#d8ebff03','#d8eaff17','#e6dcdf40');g.fillRect(0,-119,w,119);
  g.fillStyle='#6d6875';g.fillRect(0,-4,w,4);
 });
}
function waterTexture(){
 return paint(2048,1024,(c,w,h)=>{
  const r=rng(1938);
  c.fillStyle=gradient(c,0,0,0,h,'#81a5d8','#3783bb','#32769d','#246288');
  c.fillRect(0,0,w,h);
  const sun=gradient(c,0,0,w*.42,0,'#b3b2c905','#ffc97ac3','#ffe3ab31','#ffcb9500');
  c.fillStyle=sun;c.fillRect(0,0,w,h);
  for(let i=0;i<31000;i++){
   const x=r()*w,y=r()*h;const d=y/h;
   c.fillStyle=r()<.5?'#fff2d5':'#446891';c.globalAlpha=r()*.22;
   if(Math.abs(x-w*.175)<r()*r()*200){c.globalAlpha+=.44;c.fillStyle='#fff5d2'}
   c.fillRect(x,y,(1+r()*13)*(1+d),.6+r()*2.2);
  }
  c.globalAlpha=1;
 });
}
import {batch} from './kit.js';
function goldenGate(scene){
 const red=mat(0x858d94,.67),ts=mat(0x9ea7ae,.52),dark=mat(0x565f66,.72),cable=mat(0xb4bcc2,.48),ties=mat(0xc6ccd1,.54); // aço pintado de cinza, como as pontes pênseis daqui
 const bridge=group(scene,-9.241,-1.56,-13);
 bridge.rotation.y=.986;
 const span=15.15,far=8.1,ht=2.18;
 for(const x of [0,-span]){
  const pier=group(bridge,x);
  block(pier,1,1.05,1.03,.1,mat(0x8e8180),0,-4.28,0,1);
  block(pier,.68,3.1,.875,.04,dark,0,-2.29,0,1);
  for(const s of [-1,1]){
   block(pier,.089,3.57,.088,.009,red,0,.46,s*.239,1);
   block(pier,.079,3.61,.022,.005,ts,0,.46,s*.29,1);
   block(pier,.102,.152,.116,.01,ts,0,2.18,s*.239,1);
   block(pier,.073,.11,.109,.012,red,0,2.293,s*.239,1);
   for(let j=0;j<3;j++){
    block(pier,.125,.04,.111,.008,ts,0,1.1*j-.11,s*.239,1);
   }
  }
  for(let k=-2;k<=4;k++){
   block(pier,.085,.106,.493,.009,red,0,.52*k+.036,0,1);
   if(k>=0)for(const side of [-1,1])block(pier,.076,.073,.061,.009,red,0,.52*k-.006,side*.206,1).rotation.x=side*.54;
  }
  for(const dir of [-1,1])rod(pier,[0,-1.19,.222*dir],[0,-.15,-.222*dir],.032,red,5);
 }
 block(bridge,span+2*far,.052,.473,0,dark,-span/2,0,0);
 for(const s of [-1,1]){
  const z=s*.239;
  for(const y of [.029,-.096])block(bridge,span+2*far,.039,.038,0,ts,-span/2,y,z);
  for(let i=0;i<163;i++){
   const x=-span-far+i*.193;
   rod(bridge,[x,-.011,z],[x+.096,-.098,z],.012,red,4);
   rod(bridge,[x+.096,-.098,z],[x+.193,-.011,z],.012,red,4);
  }
  for(const [from,to,y0,y1,sag] of [[-span-far,-span,.08,ht,.7],[-span,0,ht,ht,1.84],[0,far,ht,.045,1.01]]){
   const pts=[],n=Math.round((to-from)/.208);
   for(let i=0;i<=n;i++){
    const t=i/n,x=mix(from,to,t),y=mix(y0,y1,t)-sag*4*t*(1-t);
    pts.push([x,y,z]);if(i>0&&i<n&&y>.07)rod(bridge,[x,.035,z],[x,y,z],.0092,ties,5);
   }
   pipe(bridge,pts,.019,cable,6,n);
  }
 }
 batch(bridge);
 return bridge;
}
export function addBay(scene){
 const city=plane(scene,75.6,21.82,flat(0xffffff,{map:skyline(),fog:false}),0,waterY+10.85,-35);
 // Overscan the waterfront for oblique shots without stretching the landmarks.
 for(const wall of [city]){
  wall.scale.x=3;
  const uv=wall.geometry.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setX(j,3*uv.getX(j)-1);
 }
 const sea=plane(scene,70,41,flat(0xffffff,{map:waterTexture(),fog:false}),0,waterY,-14.45);
 sea.scale.x=3;
 const uv=sea.geometry.attributes.uv;
 for(let j=0;j<uv.count;j++)uv.setX(j,3*uv.getX(j)-1);
 sea.rotation.x=-Math.PI/2;
 goldenGate(scene);
}
