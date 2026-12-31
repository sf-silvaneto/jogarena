import * as T from 'three';
import {V,mesh,mat,flat,paint,gradient,block,group,rng,clamp,plane,blob,batch,rounded} from './kit.js';

import {lockup} from './hauler.js';

function strapTag(){
 const map=paint(448,190,(c,w,h)=>{
  rounded(c,4,12,w-12,h-15,9,'#301c16');
  rounded(c,2,1,w-12,h-15,9,'#fff4d7','#ab835e',3);
  c.fillStyle='#a67848';c.beginPath();c.arc(38,84,17,0,7);c.fill();
  c.fillStyle='#513b34';c.beginPath();c.arc(38,84,10,0,7);c.fill();
  c.fillStyle='#7b7660';c.fillRect(32,0,12,84);
  c.fillStyle='#d5ceb4';c.fillRect(33,0,4,84);
  lockup(c,74,74,330);
  c.fillStyle='#474336';
  for(let x=88;x<393;x+=7)c.fillRect(x,119,1+((x*13)%5),32);
 });
 map.name='Etiqueta do fardo';
 return flat(0xe9d7ba,{map,alphaTest:.4});
}

const palettes={
 pet:['#114196','#3d64b4','#254eac','#407fc9','#78a5e3','#6ea6dc','#254889','#b8d3fa','#3e64b0','#276cbe','#b84127','#f4d4c7'],
 can:['#cb221d','#b41d0d','#93251d','#df5042','#ed3b33','#b2afa8','#9b9081','#e8e3c9','#e6cdbe','#e2c8bd','#f3dbb8'],
 glassy:['#218349','#2c7f47','#296b42','#33935e','#2f7d52','#4a935e','#709272','#85af84','#b9bc8f','#ebe2cc','#9c8842'],
 kraft:['#b5793b','#b57940','#e7ac68','#c1935a','#bd803b','#af782c','#dfa34b','#aa702b','#d0a171','#ce985e','#d69259','#ffe2b4'],
};
function pressed(kind){
 const colors=palettes[kind],paper=kind==='kraft',seed=kind.charCodeAt(0)*92,r=rng(seed);
 return paint(480,400,(g,w,h)=>{
  g.fillStyle=paper?'#5b3319':'#362c31';g.fillRect(0,0,w,h);
  const col=()=>colors[Math.floor(r()*colors.length)];
  const rows=paper?20:kind==='can'?14:16;
  const dy=400/rows,metal=kind==='can';
  for(let j=0;j<=rows;j++){
   for(let x=-14;x<w+15;x+=(metal?23:18)+r()*21){
    const y=j*dy+r()*(metal?5:8);
    g.save();g.translate(x,y);g.rotate((r()-.5)*(paper?.34:metal?.412:.87));
    const a=(metal?19:17)+r()*19,b=dy*(.41+r()*.406);
    const color=col();
    if(paper){
     g.scale(1.15,.88);
     rounded(g,-a,-b+5,a*2,2*b,2,'#422312','#481e19',2);
     rounded(g,-a,-b,a*2,2*b,2,color);
     rounded(g,-a,-b,a*2,2*b,2,gradient(g,0,-b,0,b,'#fff4c068','#bc884311','#45221191'));
     g.fillStyle='#ffe2b0a3';g.fillRect(-a,-b,a*2,1.9);
     if(r()<.35){
      g.fillStyle=r()<.44?'#ffedc7bb':'#6f391a75';
      g.fillRect(-10,-b,8+r()*15,b*2);
     }
     g.fillStyle='#5e2a1995';g.fillRect(-a,b-3,a*1.75,1);
    }else{
     rounded(g,-a,-b+4,2*a,2*b,b*.74,'#221d21','#241e1c',1.5);
     rounded(g,-a,-b,2*a,2*b,b*.62,color);
     rounded(g,-a,-b,2*a,2*b,b*.62,gradient(g,0,-b,0,b,'#f8f7fb70','#dbc4ac10','#12112586'));
     if(r()<(metal?.657:.48)){
      const end=r()<.5?1:-1;
      g.beginPath();g.ellipse(end*(a-b*.53),.3,b*.64,b*.82,0,0,7);g.fillStyle=r()<.26?col():metal?'#ebd2af':'#8d908f';g.fill();
      g.strokeStyle='#e6ddd1';g.lineWidth=2;g.stroke();
      g.beginPath();g.ellipse(end*(a-b*.62),.4,b*.4,b*.55,0,0,7);g.fillStyle=metal?'#3a171929':'#2319196d';g.fill();
     }
     if(r()<.572){g.fillStyle='#fff4d59e';g.fillRect(4,-b+1,6,b*1.55)}
     g.fillStyle='#fff6dfc8';g.fillRect(-a*.69,-b*.73,5+r()*13,3.4);
     if(metal){
      g.fillStyle='#310c114d';g.fillRect(-a*.789,b*.764,a*1.48,3);
     }
     if(r()<.4){g.fillStyle='#1b18193e';g.beginPath();g.moveTo(0,-b);g.lineTo(-10,b);g.lineTo(16,b);g.fill()}
    }
    g.restore();
   }
  }
  // Self-shadow on the edges and pressed seams.
  g.fillStyle=gradient(g,0,0,0,h,'#39201838','#33212408','#27181a04','#110d111a','#1d121587');g.fillRect(0,0,w,h);
  for(const x of [87,238,393]){
   g.fillStyle='#2019197a';g.fillRect(x,0,6,h);
   g.fillStyle='#e9d5ca9e';g.fillRect(x,0,1.5,h);
  }
  for(const y of [74,183,282,358]){
   g.fillStyle='#150f178c';g.fillRect(0,y,w,7);
   g.fillStyle='#e4d9c880';g.fillRect(0,y,w,1.5);
  }
 });
}
function baleGeometry(seed){
 const r=rng(seed),g=new T.BoxGeometry(1.41,1.23,1.32,20,16,15);
 const {position:p}=g.attributes,cols=[],q=V(),center=V();
 for(let i=0;i<p.count;i++){
  q.fromBufferAttribute(p,i);
  center.copy(q);center.clamp(V(-.62,-.53,-.58),V(.62,.53,.58));
  const noise=Math.sin(q.x*59.2+q.y*244.3+q.z*83.8+seed)*.018+Math.cos(q.x*129.42+q.y*12.8+q.z*63.9)*.012;
  q.sub(center).normalize().multiplyScalar(.087+noise).add(center);
  p.setXYZ(i,q.x,q.y,q.z);
  const edge=clamp((-q.x-.47)*4.2),sun=clamp((q.y-.48)*6);
  // Light reaches the rolled left edge. A much larger, cooler shadow
  // runs down the compressed face and gathers at the wire seams.
  const bevel=edge*1.235+sun*.67;
  const contact=.48+.52*clamp((q.y+.61)*4.93);
  const factor=(.602+r()*.571)*(.584+bevel+q.y*.237+noise*5.1)*contact;
  cols.push(factor*(1.08+.24*edge),factor*(.985+.083*edge),factor*(.93-.04*edge));
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();return g;
}
function deckTexture(){
 const r=rng(80);
 return paint(1280,768,(g,w,h)=>{
  g.fillStyle=gradient(g,0,0,0,h,'#896855','#a0806a','#875c48','#d49d78','#795545','#735646');
  g.fillRect(0,0,w,h);
  g.save();g.filter='blur(12px)';
  for(let i=0;i<7;i++){
   g.fillStyle=i%2?'#ffd29187':'#ffe4b8ae';g.beginPath();
   const x=i*245-490;
   g.moveTo(x,0);g.lineTo(x+202,0);g.lineTo(x+1245,h);g.lineTo(x+1000,h);g.fill();
  }
  g.fillStyle='#422e345b';g.beginPath();g.moveTo(292,147);g.lineTo(1280,230);g.lineTo(1280,456);g.lineTo(440,312);g.fill();g.restore();
  g.save();g.fillStyle=gradient(g,0,280,0,500,'#ffe59d00','#ffe5af7b','#ffecb000');g.fillRect(0,280,910,224);g.restore();g.fillStyle='#53343248';
  // Widening trapezoid of low sunlight through the leftmost bay.
  // Bake the penumbra into the static deck, including a little bounced gold.
  g.save();
  g.beginPath();g.moveTo(134,147);g.lineTo(1201,147);g.lineTo(1201,598);g.lineTo(517,598);g.closePath();
  g.clip();
  const pool=g.createLinearGradient(600,248,572,362);
  pool.addColorStop(0,'#ffb66500');pool.addColorStop(.24,'#f68b4526');
  pool.addColorStop(.431,'#ffbb74a1');pool.addColorStop(.55,'#ffddaeee');
  pool.addColorStop(.815,'#ffdfb1f2');pool.addColorStop(1,'#ffd8a790');
  g.fillStyle=pool;g.fillRect(0,0,w,h);g.restore();
  g.fillStyle='#53343233';
  for(let x=0;x<w;x+=240)g.fillRect(x,0,1.6,h);
  for(let i=0;i<87000;i++){
   g.fillStyle=i%2?'#ffe6b31d':'#32171214';g.fillRect(r()*w,r()*h,1+r()*4,1+r());
  }
 });
}
export function bales(far){
 const r=rng(683);
 const surfaces={};
 for(const k in palettes)surfaces[k]=flat(({pet:0xb6c1d9,glassy:0xbfb886,kraft:0xedc798,can:0xffedda})[k],{vertexColors:true,map:pressed(k),fog:false});
 const geos=[baleGeometry(111),baleGeometry(301),baleGeometry(39)];
 const root=group(far),tag=strapTag();
 for(const [x,z,types,height=1,light=1] of [
  [-2.22,-7.43,['pet','pet','can']],
  [-.98,-7.31,['glassy','kraft']],
  [.48,-7.29,['kraft','kraft','pet']],
  [2.15,-7.4,['can','pet','can']],
  [3.64,-7.65,['pet','kraft','glassy']],
  [5.682,-6.56,['kraft'],.971],
  [7.16,-6.655,['pet','pet'],.944],
  [5.91,-8.16,['kraft','kraft'],.797,2.287],
  [7.32,-8.15,['kraft','pet'],.839,1.91],
  [8.59,-6.8,['glassy','can','pet']],
  [10.3,-8.11,['kraft','pet','can']],
  [-3.14,-8.92,['pet','pet','pet']]
 ]){
  const width=x<-.4?.91:1;
  types.forEach((kind,j)=>{
   let geo=geos[Math.floor(r()*3)];
   if(light!==1){
    geo=geo.clone();
    const color=geo.attributes.color;
    for(let i=0;i<color.count;i++)color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light);
   }
   const m=mesh(root,geo,surfaces[kind],x+.055*(r()-.5),height*(.612+j*1.226),z+.045*(r()-.5));
   m.scale.y=height;
   m.scale.x=width;m.rotation.y=(r()-.5)*.18;m.rotation.z=(r()-.5)*.026;
   // One waybill per stack, tied through the front wire. Keep the
   // faces behind the crew quiet and vary the pitch with the bale.
   if(j===0){
    const ticket=plane(m,.426,.181,tag,-.274,.082,.705);
    ticket.rotation.z=-.072+.143*Math.sin(13*x);
   }
  });
  blob(far,3.65,2.8,x+.23,.012,z+.15,.82);
 }
 batch(root);
 const floorMap=deckTexture();
 const patch=(x1,x2,z1,z2)=>{
  const g=new T.PlaneGeometry(x2-x1,z2-z1);
  const uv=g.attributes.uv;
  for(let i=0;i<4;i++){
   uv.setXY(i,(x1+uv.getX(i)*(x2-x1)+7)/16,(.05-z2+uv.getY(i)*(z2-z1))/9.6);
  }
  mesh(far,g,flat(0xffffff,{map:floorMap,fog:false}),(x1+x2)/2,.003,(z1+z2)/2).rotation.x=-Math.PI*.5;
 };
 patch(-7,9,-5.34,.05);patch(-3.54,9,-9.55,-5.34);
}
