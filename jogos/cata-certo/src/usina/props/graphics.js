// Painted foil, printed paper and molded marks. Keep large shapes legible
// from the belt. Finer print only becomes visible in the book.
import {paint,gradient,rng,rounded} from '../kit.js';
import {brand,barcode,label,tau,sticker} from './common.js';

export function path(c,d,fill,stroke,w=2){
 const p=new Path2D(d);
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.lineJoin=c.lineCap='round';c.stroke(p)}
}
export function star(c,x,y,r,color,n=5,inside=.52){
 c.save();c.translate(x,y);c.beginPath();
 for(let i=0;i<2*n;i++){
  const a=Math.PI*i/n,t=i%2?inside*r:r;
  c.lineTo(t*Math.sin(a),-t*Math.cos(a));
 }
 c.closePath();c.fillStyle=color;c.fill();c.restore();
}
export function circle(c,x,y,r,col){
 c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
export function top(p,w,d,map,x,y,z,angle=0){
 const o=sticker(p,w,d,map,x,y,z);o.rotation.x=-Math.PI/2;o.rotation.z=angle;
 return o;
}
export function printWrap(text,sub,color,accent,ink='#fff1c8',finish=.2){
 const map=paint(512,256,(c,w,h)=>{
  const rnd=rng(text.length*7319);
  c.fillStyle=gradient(c,0,0,0,h,color,color,accent);c.fillRect(0,0,w,h);
  if(text==='ZAP'){
   for(let x=0;x<=w;x+=128){
    c.save();c.translate(x-46,4);
    path(c,'M53 0H133L61 113H103L-12 249L32 133H-16Z',accent);c.restore();
   }
   c.save();c.translate(256,129);c.transform(1,-.12,-.14,1,0,0);
   rounded(c,-91,-42,182,84,13,'#201e24','#ffef7e',5);
   brand(c,text,0,2,80,ink,156);c.restore();
  }else if(text==='MIST'){
   for(let i=0;i<10;i++){
    c.lineWidth=3+i*.4;c.strokeStyle=i%3===1?ink:accent;
    c.beginPath();c.moveTo(0,109+i*10);
    c.bezierCurveTo(106,-112+i*19,329,357-i*23,w,43+i*16);c.stroke();
   }
   rounded(c,161,73,190,111,22,'#fdf6e8');
   brand(c,text,256,130,71,ink,171);
  }else{
   c.fillStyle=accent;c.fillRect(0,12,w,20);c.fillRect(0,209,w,38);
   for(const x of [0,256,512]){
    if(text==='PAINT'){
     c.fillStyle='#fff3df';c.fillRect(x-54,43,108,44);
     path(c,'M'+(x+52)+' 63h17v28h-69v17',null,ink,8);
    }else star(c,x,66,25,ink,6);
    brand(c,text,x,137,67,ink,201);
    brand(c,sub,x,191,19,ink,185);
   }
  }
  if(text==='MIST'||text==='ZAP')brand(c,sub,258,221,18,ink,164);
  c.fillStyle='#fff4d8';c.fillRect(18,75,45,92);barcode(c,20,85,40,73);
  c.fillStyle=ink;
  for(let i=0;i<12;i++)c.fillRect(425,79+8*i,34+rnd()*36,3);
 });
 return label(map,.308,finish);
}
export function badge(text,color,ink='#fff7d1',sub='',symbol=false){
 return paint(256,144,(c,w,h)=>{
  rounded(c,1,1,w-2,h-2,23,color,ink,5);
  if(symbol)star(c,128,27,16,ink);
  brand(c,text,128,sub?61:symbol?86:76,sub?65:74,ink,225);
  if(sub)brand(c,sub,128,111,24,ink,201);
 });
}
export function bolt(c,x,y,scale,col){
 c.save();c.translate(x,y);c.scale(scale,scale);
 path(c,'M-9 -45H24L4 -9H26L-15 45L-4 8H-27Z',col);c.restore();
}
