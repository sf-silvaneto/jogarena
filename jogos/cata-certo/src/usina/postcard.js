import {lockup} from './hauler.js';
import {letters} from './type.js';
import {rounded,gradient,rng} from './kit.js';

// Local 3:2 postcard. All the artwork, including the original enamel
// sign lettering and hauler emblem, is drawn into the saved PNG itself.
export function postcard(canvas,s){
 canvas.width=1320;canvas.height=880;
 const c=canvas.getContext('2d'),gold='#ffd370',cream='#fff3d2',green='#153f37',rand=rng(91);
 c.lineJoin=c.lineCap='round';
 const text=(txt,x,y,px,max,col=green,align='center',weight=900)=>{
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;
  c.font=weight+' '+px+'px "Trebuchet MS", Arial, sans-serif';
  // Some WebKit canvas backends omit condensed display type. Apply
  // the horizontal fit explicitly on phones, including the saved PNG.
  if(document.documentElement.classList.contains('touch')){
   c.save();c.translate(x,y);c.scale(Math.min(1,max/Math.max(1,c.measureText(txt).width)),1);
   c.fillText(txt,0,0);c.restore();
  }else c.fillText(txt,x,y,max);
 };
 const path=(d,fill,stroke,width=2)=>{
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
 };
 const disc=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 rect(0,0,1320,880,green);
 rounded(c,19,19,1282,842,38,null,gold,4);
 rounded(c,45,44,1230,792,23,cream);
 c.save();c.clip();
 rect(45,44,1230,411,gradient(c,0,50,0,455,'#5099a9','#aed6c8','#ffe1a5','#f3a066'));
 const glow=c.createRadialGradient(996,290,50,996,290,260);
 glow.addColorStop(0,'#ffe79faa');glow.addColorStop(1,'#ffe29000');
 rect(701,44,566,399,glow);disc(996,288,94,'#fff0b0');
 path('M721 294Q730 261 762 264Q785 220 834 260Q882 259 891 294M140 176Q151 145 178 148Q201 101 257 131Q297 124 319 176','#fff6d796');
 path('M46 353Q112 303 172 324Q318 250 454 350Q621 305 759 365Q863 319 938 332Q1011 266 1247 338L1304 445H45Z','#aa9f82');
 path('M648 392Q833 300 893 366L1241 343L1295 444H394Z','#778c7a');
 for(let x=786;x<1274;){
  const w=15+rand()*33,h=45+rand()*75+(x-786)*.081;
  rect(x,422-h,w,h,'#526e67');rect(x,422-h,6,h,'#8ba18a');
  for(let y=432-h;y<415;y+=12)if(rand()>.5)rect(x+6,y,w*.58,4,'#f4cb88');
  x+=w+2;
 }
 path('M1051 413V289L1087 189L1118 306V413M1140 413V275Q1141 201 1168 201Q1194 201 1196 275V413','#375c58');
 path('M1083 208L1076 336M1151 272Q1152 223 1162 211',null,'#dcc88e',5);
 path('M45 388L1280 415V465H45Z','#28787a');
 for(let i=0;i<83;i++){
  const y=416+rand()*47;
  rect(53+rand()*1172,y,12+rand()*73,2+rand()*4,i%3?'#498d88':'#eaba74');
 }
 const bridge='#5f6b74';
 for(const offset of [0,31]){
  const y=117+offset*.28;
  c.save();c.translate(offset,0);
  path('M-14 294 Q104 264 208 '+y+' Q430 428 641 222 Q717 324 881 348',null,bridge,5);
  c.restore();
 }
 for(let i=1;i<21;i++){
  const t=i/21,x=212+432*t,y=117*(1-t)**2+851*(1-t)*t+222*t*t;
  rect(x,y,2.7,313+.104*(x-212)-y,bridge);
 }
 for(const [x,top,w] of [[202,95,57],[635,207,33]]){
  for(const col of [x,x+w]){
   rect(col,top,w*.29,449-top,bridge);
   rect(col,top,w*.072,444-top,'#e38b4d');
  }
  for(let i=1;i<6;i++)rect(x,top+(352-top)*i/5,w,w*.237,bridge);
 }
 path('M1 302L923 366L922 375L1 325Z',bridge);
 path('M18 301L923 366',null,'#f7be77',4);
 path('M880 124q23 -10 34 8q7 -24 32 -19M971 154q15 -8 26 4q6 -17 24 -14',null,'#285a54',5);
 // Enamel nameplate and brass pins.
 rounded(c,345,84,485,142,22,green,'#f6ce78',6);
 for(const x of [366,809])disc(x,155,6,'#d8ad58');
 c.save();c.translate(391,122);c.scale(.474,.478);
 for(const [d,x] of letters){
  c.save();c.translate(x,0);const glyph=new Path2D(d);
  c.fillStyle='#ab6e2e';c.translate(0,7);c.fill(glyph,'evenodd');
  c.fillStyle=cream;c.translate(0,-7);c.fill(glyph,'evenodd');c.restore();
 }
 c.restore();
 rect(45,456,1230,12,'#f3b345');rect(45,468,1230,8,green);
 rounded(c,45,476,1230,258,0,cream);
 text('E N D L E S S    S C O R E',334,538,33,482,'#945521');
 text(Math.max(0,s.score).toLocaleString('en-US'),334,644,139,487);
 c.setLineDash([9,13]);path('M622 518V694',null,'#b58040',4);c.setLineDash([]);
 text(s.result.rank,681,559,56,539,green,'left');
 text('Maior sequência',681,649,46,330,'#79502b','left');
 rounded(c,1023,608,190,80,30,green);
 text(s.bestStreak.toString(),1118,650,52,151,gold);
 rect(79,730,1162,3,'#d0aa72');lockup(c,92,782,276);
 text('GALPÃO 3    •    ESTEIRA 3    /    RIO LIMPO',1228,784,31,819,'#2c5c49','right',850);
 for(let i=0;i<21000;i++){c.fillStyle=i%2?'#fffddd13':'#4226110b';c.fillRect(rand()*1320,rand()*880,rand()*2+1,1+rand()*2)}
 c.restore();
 canvas.setAttribute('aria-label','Modo sem fim: '+s.score+' pontos, '+s.result.rank+', maior sequência '+s.bestStreak+'. Cooperativa Rio Limpo.');
}
export function downloadCard(canvas,score){
 const a=document.createElement('a');
 a.download='cata-certo-'+Math.max(0,score)+'.png';a.href=canvas.toDataURL('image/png');a.click();
}
