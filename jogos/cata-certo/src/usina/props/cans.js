import * as T from 'three';
import {V,group,block,plane,mesh,mat,flat,paint,gradient,clamp,mix,rng,ball,cyl,ring,pipe,batch} from '../kit.js';
import {turn,metal,shadowMetal,brass,wheel,label,brand,barcode,tau,gap,shape,oval} from './common.js';

function wrap(variant){
 return paint(512,256,(c,w,h)=>{
  const r=rng(31+variant);
  const colors=['#b81319','#8949a4','#194c43','#198c87','#225899'];
  c.fillStyle=colors[variant];c.fillRect(0,0,w,h);
  if(variant===0){
   c.fillStyle='#ef392c';c.beginPath();
   c.moveTo(0,135);c.bezierCurveTo(178,244,201,-12,512,127);c.lineTo(512,164);c.bezierCurveTo(216,65,179,281,0,153);c.closePath();c.fill();
   c.save();c.translate(265,124);c.rotate(-.24);
   c.font='italic 900 90px Georgia, serif';c.fillStyle='#fff0ce';c.textAlign='center';c.fillText('Pop!',0,0);c.restore();
   c.strokeStyle='#f5bc97';c.lineWidth=3;c.beginPath();c.moveTo(92,159);c.bezierCurveTo(253,218,325,8,412,91);c.stroke();
   brand(c,'B A Y   C O L A',234,190,14,'#ffddc0',145);
  }else if(variant===2){
   c.strokeStyle=c.fillStyle='#eec377';c.lineWidth=3;
   for(const R of [90,95]){
    c.beginPath();c.arc(256,128,R,0,tau);c.stroke();
   }
   c.fillRect(0,6,w,3);c.fillRect(0,246,w,3);
   c.fillStyle=colors[variant];c.fillRect(145,94,223,68);
   brand(c,'HOPPY',256,129,62,'#f4ddad',201);
   brand(c,'L A G E R',256,179,17,'#f6d68f',140);
   for(let i=0;i<5;i++){
    c.save();c.translate(256,85);c.rotate((i-2)*.65);
    c.fillStyle='#efb660';c.beginPath();c.ellipse(0,-14,3,13,0,0,tau);c.fill();c.restore();
   }
  }else{
   const colors=variant===1?['#6dc3bb','#ded8df','#9462ae','#b688d1','#e7cdd6']:['#fff1df','#ffba47','#2283a9','#e0796a','#77d3bf'];
   c.save();c.translate(256,130);c.rotate(-.36);
   for(let i=-7;i<=7;i++){
    c.fillStyle=colors[(i+10)%colors.length];
    c.globalAlpha=variant===1?.86:.48;
    c.fillRect(i*62,-210,52,420);
   }
   c.restore();
   for(let j=0;j<34;j++){
    c.beginPath();c.fillStyle=colors[j%5];c.arc(r()*w,r()*h,2+r()*12,0,tau);c.fill();
   }
   brand(c,'Fizz',256,122,81,'#fff8d4',185,'Georgia, serif');
   brand(c,'S E L T Z E R',256,173,14,'#fff8e7',155);
  }
  c.fillStyle='#fdefdfce';c.fillRect(16,96,64,81);barcode(c,20,108,56,57);
  for(let i=0;i<10;i++){c.fillStyle='#f9e7c693';c.fillRect(432,84+i*8,54-15*r(),3)}
  brand(c,'355 mL   •   12 FL OZ',259,229,9,'#ebdec4',99);
 });
}
export function can(variant=0,display=false){
 const root=group(),o=group(root),crush=variant===1;
 const h=crush?.292:.487,R=.147;
 // Drawn aluminum bottoms return inward from a rolled foot into a low dome.
 const rolled=mat(0xfff4db,.218,.676);
 turn(o,[[0,.039],[.035,.038],[.069,.031],[.084,.024],[.094,.014],
   [.098,.005],[.103,-.001],[.108,-.004],[.114,-.002],[.122,.008],[.128,.019],[.14,.032],[R,.044]],metal,32);
 wheel(o,.095,.0036,shadowMetal,.011,30,6);
 wheel(o,.107,.0047,rolled,-.0012,32,6);
 const body=label(wrap(variant),.257,.416);
 const steps=crush?9:11;
 const prof=[];
 for(let i=0;i<=steps;i++)prof.push([R,mix(.043,h-.049,i/steps)]);
 turn(o,prof,body,36,(p,i,u)=>{
  const t=i/steps,a=tau*(u-.5),f=Math.sin(t*Math.PI)**.8;
  if(crush){
   const k=1+f*(.15*Math.cos(3*a-4*t)-.31*Math.cos(a*2+1.38)+.10*Math.sin(a*5+4*t)+.076*Math.sin(a*9-7*t)*Math.cos(t*9));
   p.x=p.x*k+f*.042-.034*t;p.z=p.z*k+f*.011;
   p.y+=f*(.022*Math.sin(3*a+1)+.013*Math.cos(6*a+2*t));
  }else{
   const ix=Math.abs(a-(display?-.53:.46))*.85+Math.abs(t-.61)*3.2;
   const dent=Math.max(0,1-ix);
   const k=1-(variant===0?.46:.045)*dent+.052*f*Math.cos(8*a)*Math.pow(dent,.4)+.045*Math.max(0,1-Math.abs(ix-.96)*6);
   p.x*=k;p.z*=k;p.y+=dent*.022;
  }
 });
 const end=group(o,crush?-.034:0,h,0);
 turn(end,[[R,-.05],[.146,-.041],[.127,-.016],[.127,-.004],[.117,-.001],[.111,-.012],[.107,-.015],[.091,-.012],[0,-.012]],variant===2?mat(0x286b52,.29,.39):metal,36);
 if(variant===2)cyl(end,.115,.112,.003,metal,0,-.012,.0,36);
 wheel(end,.122,.0075,rolled,-.003,36);
 wheel(end,.104,.0032,shadowMetal,-.012,32);
 cyl(end,.042,.041,.002,gap,0,-.0105,.05,18).scale.x=.78;
 cyl(end,.031,.031,.001,shadowMetal,0,-.0112,-.019,20).scale.z=1.642;
 const tab=oval(.027,.051);tab.holes.push(oval(.014,.016,0,-.02),oval(.014,.009,0,.019));
 shape(end,tab,.006,.0025,rolled,0,-.002,-.019,8).rotation.x=Math.PI/2;
 cyl(end,.008,.009,.006,shadowMetal,0,.0003,0,12);
 if(variant===2) o.rotation.y=.36;
 if(!display&&!crush||display&&variant===0)o.rotation.z=(display?-1:1)*Math.PI/2;
 if(!display)o.rotation.y=variant===0?.32:variant===3?-.2:.17;
 return {obj:root,name:crush?'Crushed can':'Aluminum can'};
}
