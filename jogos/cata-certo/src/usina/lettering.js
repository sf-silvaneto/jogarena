// Packaging illustrations, painted in the same local coordinates for the cart fronts and overhead sign.
import {lockup,lineName} from './hauler.js';
import {paint,rounded,gradient,rng} from './kit.js';
export function icon(c,type,x,y,size,reverse=false){
 c.save();c.translate(x,y);c.scale(size/100,size/100);
 c.lineJoin=c.lineCap='round';
 const oval=(x,y,w,h,f,stroke,l=1)=>{
  c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fillStyle=f;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}
 };
 const path=(d,f,s,l=1)=>{
  const a=new Path2D(d);if(f){c.fillStyle=f;c.fill(a)}if(s){c.strokeStyle=s;c.lineWidth=l;c.stroke(a)}
 };
 const across=(r,...stops)=>gradient(c,-r,0,r,0,...stops);
 oval(6,40,type==='paper'?41:30,6,'#26170944');
 if(type==='can'){
  const sil=across(21,'#403a32','#efe8dd','#998c7d','#ddd2c3','#615446','#362f2b');
  path('M-16 -36 L-16 -34 Q-22 -29 -22 -23 V31 Q-22 36 -18 38 Q-5 45 16 39 Q22 36 22 31 V-23 Q22 -30 16 -34 V-36Z',sil,'#403528',1.6);
  oval(0,-35,17.5,5.5,'#f5eadb','#645549',2);oval(0,-35,13,3.5,'#9e8e79');oval(3,-36,6,2.6,'#352e24');
  path('M-8 -1 Q-1 -11 9 -10 Q4 4 -7 6 Q-10 12 -9 13 M-6 -2 Q-4 -6 1 -8','#423e2f','#423e2f',2);
  path('M-19 33 Q-3 39 19 32 M-14 -26V28',null,'#fffaf1a6',2);
 }else if(type==='plastic'){
  const blue=across(22,'#50657c','#c0d8ee','#e1eaf3','#91a9be','#506376');
  path('M-9 -35 L-9 -28 Q-20 -18 -21 -14 Q-25 -5 -21 2 Q-24 8 -22 15 Q-24 24 -22 30 Q-26 46 -12 44 Q-5 41 1 44 Q21 49 22 37 C21 18 26 5 21 0 Q25 -12 18 -18 L9 -28 V-35Z',blue,'#f8ead8',1.4);
  for(const k of [-9,-2,13,21,30]){
   path('M-21 '+k+' q19 5 42 0',null,'#5c749a',2);
   path('M-21 '+(k+2)+' q19 5 42 0',null,'#f6ecd9',1);
  }
  path('M-11 -17 Q-16 -13 -15 -6 V32',null,'#fffbedae',4);
  rounded(c,-10.5,-42,21,10,2,across(10,'#294469','#6993c4','#2b4058'),'#596376');
 }else if(type==='paper'){
  path('M-42 -25L-5 -40L42 -22L5 -5Z','#f6cb86','#795020');
  path('M-42 -25L5 -5V43L-42 22Z','#cd893e','#845528');
  path('M42 -22L5 -5V43L42 25Z','#ac682d','#784a21');
  path('M-32 -29L13 -10V5L21 2V-13L-23 -33Z','#ffde9d');
  path('M18 -31L-20 -14V-2L-13 1V-11L26 -28Z','#ffedd180');
  path('M-5 29V16M-10 20L-5 15L0 20 M-18 23V10M-23 14L-18 9L-13 14',null,'#744520',2);
 }else if(type==='trash'){
  const g=reverse?across(37,'#ccaa7f','#fff3d5','#f6dcb4','#f4d29e','#d9af87'):across(37,'#211d1b','#6a635c','#45413a','#36322e','#1b1714');
  path('M-5 -23 Q-18 -32 -15 -39 Q-13 -42 -7 -38 L-2 -31 Q-6 -46 0 -45 Q4 -46 4 -35 Q10 -46 14 -40 Q17 -37 6 -23 Q24 -13 34 13 Q44 36 25 39 Q-9 47 -32 38 Q-46 33 -30 5 Q-18 -12 -5 -23Z',g,reverse?'#f7e8cf':'#231f1d',1.4);
  path('M-8 -22L8 -23 M-3 -19Q-23 -3 -25 17 M2 -19L10 -1M-2 -16L-6 4',null,reverse?'#af8b6c':'#bdb09b',2.8);
 }else{
  c.rotate(.18);
  rounded(c,-16,-39,32,80,5,across(16,'#1d1917','#4c4b46','#24201c','#1e1a15'),'#271f16',2);
  const gold=across(16,'#886022','#f8b73e','#ffe391','#ad6914','#66360e');
  rounded(c,-16,-39,32,20,2,gold);oval(0,-39,16,4,gold,'#654d1e',2);oval(0,-42,6,3,'#75634b','#d2b476',2);
  rounded(c,-16,31,32,8,2,gold);
  path('M2 -13 L-6 5 L-1 5 L-4 17 L7 0 H3 L6 -13Z','#ffe58f');
 }
 c.restore();
}
export function title(c,txt,x,y,w,px,ink,font='Arial, sans-serif',weight=900){
 c.save();c.translate(x,y);
 c.font=weight+' '+px+'px '+font;c.textAlign='center';c.textBaseline='middle';
 c.scale(Math.min(w/c.measureText(txt).width,1.13),1);
 c.fillStyle=c.strokeStyle=ink;c.lineWidth=px*.024;c.lineJoin='round';c.strokeText(txt,0,0);c.fillText(txt,0,0);c.restore();
}
export function cartLabel(key,cat,compact=false){
 const spec=[
  ['#a69885','#cfbda4','#282216'],['#3a6088','#5277a0','#fff0d4'],['#dc9e1d','#efc14d','#fff2d2'],
  ['#48403a','#615143','#fff0d6'],['#b73f1d','#dc5329','#ffecd1']
 ][cat.key-1];
 if(compact)return paint(512,410,(c,w,h)=>{
  const [lo,hi,ink]=spec;
  rounded(c,6,6,w-12,h-12,27,gradient(c,0,h,w*.62,0,lo,hi),'#170d0839',4);
  icon(c,key,w*.5,key==='battery'?111:141,key==='battery'?191:239,true);
  const text=key==='paper'?'#4a2a06':ink;
  if(key==='battery'){
   title(c,'PILHAS',w*.5,267,w-27,93,text);
   title(c,'E ELETRÔNICOS',w*.5,354,w-28,79,text);
  }else title(c,cat.label.toUpperCase(),w*.5,321,w-35,122,text);
 });
 return paint(800,240,(c,w,h)=>{
  const [lo,hi,ink]=spec;rounded(c,4,4,w-8,h-8,20,gradient(c,0,h,w*.62,0,lo,hi),'#170d082f',3);
  const random=rng(432);
  for(let i=0;i<8000;i++){
   c.fillStyle=i%2?'#fffade0a':'#130d0a09';c.fillRect(10+random()*(w-20),14+random()*(h-30),random()*2.5,1);
  }
  title(c,key==='battery'?'PILHAS':cat.label.toUpperCase(),290,87,507,96,ink);
  title(c,cat.sub,290,172,514,key==='battery'?63:51,key==='paper'?'#39270d':ink,'Arial, sans-serif',700);
  icon(c,key,667,121,182,true);
 });
}

export function sortingSign(){
 return paint(1696,340,(c,w,h)=>{
  const r=rng(4892);
  const ink='#fce6c8';
  rounded(c,0,0,w,h,12,gradient(c,0,0,w,h,'#34401e','#3c441f','#343d1c','#313a22','#48451d'));
  for(let i=0;i<44000;i++){
   c.fillStyle=r()<.5?'#f4b7600c':'#191c1511';
   c.fillRect(r()*w,r()*h,r()*5,2);
  }
  // One light band carries the location. Keep the original five
  // illustrations and the two short reminders below it.
  rounded(c,30,16,1636,108,16,gradient(c,0,11,0,124,'#fff6dc','#f7e3be'));
  lockup(c,55,71,387);
  const suffix=lineName.slice(lineName.indexOf('·'));
  title(c,suffix,1045,74,1174,64,'#153e36','Arial, sans-serif',800);
  c.textAlign='left';c.lineJoin='round';c.shadowBlur=4;c.shadowColor='#1b0c03c8';c.shadowOffsetY=3;
  for(const [y,s,px,color,width] of [[204,'Tudo vai para uma caçamba.',58,ink,615],[287,'O que passa vai para o aterro',54,'#ffbf26',564]]){
   c.save();c.translate(47,y);c.font='900 '+px+'px Arial, sans-serif';c.scale(width/c.measureText(s).width,1);
   c.strokeStyle=c.fillStyle=color;c.lineWidth=2.1;c.strokeText(s,0,0);c.fillText(s,0,0);c.restore();
  }
  c.strokeStyle='#ffbd1b';c.lineWidth=9;c.lineCap='round';c.beginPath();
  c.moveTo(631,267);c.lineTo(681,267);c.moveTo(664,251);c.lineTo(681,267);c.lineTo(664,283);c.stroke();
  const cats=['can','plastic','paper','trash','battery'];
  cats.forEach((k,i)=>{
   const x=789+i*164;
   c.shadowColor='#1b0c0399';
   rounded(c,x-73,144,146,173,24,gradient(c,x,142,x+10,317,'#e4c8aa','#f8e0c4','#edd0ae'),'#4b3419',2);
   c.shadowColor='transparent';
   c.save();c.translate(x,231);
   if(k==='battery')c.rotate(-1.66);
   icon(c,k,0,0,i===1?141:124);
   c.restore();
  });
 });
}
