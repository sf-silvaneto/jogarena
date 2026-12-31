import {paint,gradient,rounded,rng} from './kit.js';
import {locationPlate} from './hauler.js';

import {letters} from './type.js';

export function nameplate(){
 return paint(1800,555,(c,w,h)=>{
  const r=rng(12053);
  c.fillStyle=gradient(c,0,0,w*.79,h,'#233e34','#325947','#23473f','#1f3931');c.fillRect(0,0,w,h);
  const highlight=c.createRadialGradient(w*.332,-142,0,w*.332,-142,w*.584);
  highlight.addColorStop(0,'#ffef9b40');highlight.addColorStop(.55,'#fff09c09');highlight.addColorStop(1,'#543a1b00');
  c.fillStyle=highlight;c.fillRect(0,0,w,h);
  rounded(c,17,17,w-34,h-34,16,null,'#ffde8ba8',4);
  rounded(c,8,8,w-16,h-16,18,null,'#0c291677',7);
  c.save();c.translate(94,45);
  c.scale(1.946,1.816);
  const word=new Path2D();
  for(const [path,x] of letters){
   word.addPath(new Path2D(path),new DOMMatrix().translate(x,0));
  }
  c.lineJoin='round';c.lineCap='round';
  c.shadowColor='#04180b99';c.shadowBlur=14;c.shadowOffsetY=12;
  c.strokeStyle='#162f24';c.lineWidth=15;c.stroke(word);
  c.shadowBlur=c.shadowOffsetY=0;c.shadowColor='transparent';
  const layer=(y,fill,border,width)=>{
   c.save();c.translate(0,y);
   c.fillStyle=fill;c.strokeStyle=border;c.lineWidth=width;
   c.stroke(word);c.fill(word,'evenodd');c.restore();
  };
  layer(7,'#ad6422','#4b331b',4.8);
  layer(6,'#d48e36','#bb7b28',2);
  layer(3,'#ffe6a3','#94591f',2.2);
  layer(0,gradient(c,0,-3,0,141,'#ffffed','#fff4cc','#ffe291'),'#fff3d0',2.2);
  c.restore();
  c.save();c.translate(70,320);locationPlate(c);c.restore();
  for(let i=0;i<12000;i++){
   c.fillStyle=i%2?'#fff7990d':'#0b140c0c';c.fillRect(r()*w,r()*h,r()*2+1,r()*3+1);
  }
 });
}
