import * as T from 'three';
import {V,group,geo,mesh,mat,flat,paint,gradient,rounded,clamp,mix,rng,ball,cyl,ring,rod,pipe,block,batch} from '../kit.js';
import {turn,wheel,label,brand,barcode,tau,shape,metal,brass,ink,gap} from './common.js';

function softFold(g,colors){
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 // Retain the facets on the fold ridges, smoothing across the main panels.
 const f=g.index?g.toNonIndexed():g;
 const a=f.attributes.normal,corner=a.clone();
 f.computeVertexNormals();const v=V(),u=V();
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i);u.fromBufferAttribute(corner,i);
  v.lerp(u,.57).normalize();a.setXYZ(i,v.x,v.y,v.z);
 }
 return f;
}
// An empty bag flattened by the baler feed. Two uneven layers meet
// in a folded seam. The carrying loops lie down on opposite sides.
function flatBag(){
 const root=group(),r=rng(9227),n=13;
 const film=mat(0xe5d1bd,.32,.03,{vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.697});
 const hem=flat(0xffefd6,{transparent:true,opacity:.472,depthWrite:false});
 const pos=[],idx=[],color=[],border=[];
 function vertex(x,y,z,v){
  const k=pos.length/3;
  pos.push(x,y,z);color.push(v,v*.976,v*.958);return k;
 }
 const square=(a,b,c,d)=>idx.push(a,c,b,b,c,d);
 // A regular rim with displaced internal vertices lets the larger triangles
 // catch highlights without the regular creases of a woven texture.
 const grid=[];
 for(let j=0;j<=n;j++){
  for(let i=0;i<=n;i++){
   const u=2*(i+(i&&i<n?(r()-.5)*.74:0))/n-1;
   const v=2*(j+(j&&j<n?(r()-.5)*.67:0))/n-1;
   const edge=Math.max(Math.abs(u),Math.abs(v));
   const x=(.324-.02*v*v)*u+.011*v+.012*Math.sin(v*6.1+u*4)+(r()-.5)*.011;
   const z=(.329-.01*u*u)*v+.025*u+.024*Math.sin(2.77*u-4*v)+(r()-.5)*.016;
   const ridges=.017*Math.sin(8*u+7*v)+.019*Math.cos(11*u-3*v);
   const crease=.071*Math.exp(-39*(u+.26*v-.718)**2);
   const fall=.03*Math.sin(2.5*v+u)-.018*u;
   const y=(.102+fall*.593+ridges+crease*.732+(r()-.5)*.057)*(1-.54*edge**5);
   const tone=.862+r()*.26+1.93*(y-.106);
   grid.push({x,z,y:Math.max(.034,y),tone,base:.011+.009*Math.sin(v*5.6+3*u)+.012*r()});
  }
 }
 const stride=n+1,start=grid.length;
 for(let i=0;i<n;i++)border.push(i);
 for(let j=0;j<n;j++)border.push(n+j*stride);
 for(let i=n;i>0;i--)border.push(n*stride+i);
 for(let j=n;j>0;j--)border.push(j*stride);
 for(const p of grid)vertex(.998*p.x,p.base,p.z,.437);
 for(const p of grid)vertex(p.x,p.y,p.z,p.tone);
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const k=i+j*stride,m=k+start;
  square(k,k+stride,k+1,k+stride+1);
  if(r()<.52)square(m,m+1,m+stride,m+stride+1);
  else square(m+1,m+stride+1,m,m+stride);
 }
 const rim=[],base=pos.length/3;
 for(const k of border){
   const p=grid[k],round=1.024+r()*.058;
   vertex(p.x*round,.59*p.y,p.z*round,.64+.25*r());
   rim.push([p.x,p.y+.001,p.z]);
 }
 for(let i=0;i<border.length;i++){
  const j=(i+1)%border.length,a=border[i],b=border[j];
  square(a,b,base+i,base+j);square(base+i,base+j,a+start,b+start);
 }
 // Flattened handles with a rolled edge and a little twist near each root.
 for(const s of [-1,1]){
  const count=24,row=10;
  for(let i=0;i<=count;i++){
   const a=i/count*Math.PI,h=Math.sin(a),across=.115*Math.cos(a);
   for(let j=0;j<=row;j++){
    const u=Math.cos(j*tau/row),v=Math.sin(j*tau/row);
    const x=s*(.235+h*(.227+u*.031)+.008*Math.sin(3*a));
    const z=s*(.042+across*(1+.34*u)+.03*h+.01*Math.sin(a*3));
    const y=.046+.012*Math.cos(2*a)+.01*Math.sin(3*a+s)+u*.008*Math.sin(a+1.5)+v*.014+.002*r();
    const k=vertex(x,y,z,.84+.13*Math.cos(a*3+u)+.084*v);
    if(i&&j)square(k,k-row-1,k-1,k-row-2);
   }
  }
 }
 mesh(root,softFold(geo(pos,idx),color),film);
 pipe(root,rim,.0017,hem,5,131,true);
 return {obj:root,name:'Plastic bag'};
}
export function bag(variant=0,display=false){
 if(!display)return flatBag();
 const root=group(),o=group(root);
 const r=rng(743),n=48,rows=9;
 const film=mat(0xead4bb,.26,.04,{vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.87,depthWrite:true});
 const highlight=mat(0xffefdf,.26,.07,{side:T.DoubleSide,transparent:true,opacity:.87});
 const points=[],indices=[],col=[],rim=[];
 const supercurve=(a,d=.55)=>Math.sign(a)*Math.abs(a)**d;
 for(let j=0;j<=rows;j++){
  const t=j/rows;
  for(let i=0;i<n;i++){
   const a=i/n*tau,cs=Math.cos(a),sn=Math.sin(a);
   const wave=Math.cos(a*9+t*3);
   const cao=Math.sin(a*11-5*t)*.016+(r()-.5)*.031;
   const rad=(j===0?.028:j===1?.78:j===2?.97:1-.04*t);
   const top=.214+Math.abs(cs)**5*.026+wave*.009-.028*Math.abs(sn);
   const x=(.338*supercurve(cs)+cao)*rad+t*t*.013*Math.sin(3*a)+.012*Math.sin(t*7);
   const y=top*(j<2?0:(j-1)/(rows-1))+(.014*Math.sin(a*5+t*7)+(r()-.5)*.024)*Math.sin(Math.PI*t)+.016;
   const z=rad*(.149*supercurve(sn)+.94*cao+(t>.5?.016*wave:0))*(1-.14*t);
   const pt=[x,y,z];points.push(...pt);
   const light=(.84+r()*.16+1.9*cao)*(j<2?.71:1);
   col.push(light,light,light);
   if(j===rows)rim.push(pt);
   if(j){
    const u=(j-1)*n+i,v=(j-1)*n+(i+1)%n;
    indices.push(u,u+n,v,v,u+n,v+n);
   }
  }
 }
 mesh(o,softFold(geo(points,indices),col),film);
 pipe(o,rim,.004,highlight,5,96,true);
 for(const s of [-1,1]){
  const points=[],idx=[],colors=[],edge=[],inner=[];
  for(let i=0;i<=22;i++){
   const a=Math.PI*i/22;
   for(let j=0;j<5;j++){
    const u=j/4-.5,pull=Math.sin(a),f=.14-.016*pull;
    const x=s*(.254+pull*.052+.087*u+.01*Math.sin(2*a));
    const y=.123+.277*pull+.046*u*Math.sin(a)+.006*Math.sin(a*6+j)*pull;
    const z=Math.cos(a)*(f-.080+.08*pull-u*.019)+s*.014*Math.sin(a)+.007*Math.sin(a*6+j);
    const pt=[x,y,z];points.push(...pt);
    if(!j)inner.push(pt);if(j===4)edge.push(pt);
    const v=.85+r()*.14;colors.push(v,v,v);
    if(i&&j){const k=i*5+j;idx.push(k,k-1,k-6,k-6,k-5,k)}
   }
  }
  mesh(o,softFold(geo(points,idx),colors),film);
  for(const edgeLine of [edge,inner])pipe(o,edgeLine,.0032,highlight,4,36);
 }
 return {obj:root,name:'Plastic bag'};
}
export function brassSocket(parent,from,to,r){
 const a=V(...from),b=V(...to),axis=b.clone().sub(a).normalize();
 rod(parent,from,to,r,brass,20);
 for(const t of [.1,.27,.78,.95]){
  const pos=a.clone().lerp(b,t);
  const band=ring(parent,r,.0035,brass,pos.x,pos.y,pos.z,16,4);
  band.quaternion.setFromUnitVectors(V(0,0,1),axis);
 }
 const end=b.clone().addScaledVector(axis,.002);
 rod(parent,to,end.toArray(),r*.74,gap,20);
}
export function hose(){
 const o=group(),pts=[];
 for(let i=0;i<=120;i++){
  const t=i/120,a=t*tau*3.12+.02,R=.249+.018*Math.sin(t*tau*1.1)+.005*t;
  const x=Math.sin(a)*R+.018*Math.cos(2.25*a),y=.037+.162*t;
  pts.push([x,y,Math.cos(a)*R]);
 }
 const hose=mat(0x376750,.47,.13),stripe=mat(0x476f47,.48,.14);
 pts.push([.25,.193,.138],[.30,.167,.062],[.336,.101,.043],[.345,.061,.078],[.342,.045,.149]);
 pipe(o,pts,.033,hose,10,225);
 pipe(o,pts.map(([x,y,z])=>[x,y+.031,z]),.0031,stripe,4,146);
 brassSocket(o,[.342,.045,.14],[.322,.045,.233],.042);
 brassSocket(o,pts[0],[pts[0][0]-.086,.039,pts[0][2]-.018],.04);
 o.rotation.y=-.30;
 return {obj:o,name:'Garden hose'};
}
export function hanger(variant,display){
 const o=group(),p=group(o);
 const enamel=mat(0x78abc4,.34,.45),curve=[[-.011,.094,0],[-.064,.093,0],[-.25,.026,0],[-.386,-.046,0],[-.417,-.079,0],[-.391,-.106,0],[-.24,-.11,0],[.24,-.11,0],[.391,-.106,0],[.417,-.079,0],[.386,-.046,0],[.25,.026,0],[.064,.093,0],[.01,.1,0]];
 pipe(p,curve,.016,enamel,8,65);
 pipe(p,[[0,.096,0],[0,.146,0],[.042,.19,0],[.051,.235,0],[.018,.269,0],[-.031,.26,0],[-.058,.223,0]],.013,metal,8,31);
 for(let i=0;i<4;i++)wheel(p,.019,.006,enamel,.097+.011*i,14,5);
 p.rotation.x=-Math.PI/2+(display?.47:0);
 return {obj:o,name:'Wire hanger'};
}
export function lights(variant,display){
 const o=group(),cord=mat(0x275335,.52),black=mat(0x1c392b,.54);
 const pts=[[-.4,.023,.095],[-.29,.022,.183],[-.084,.034,.152],[.071,.019,.012],[.067,.027,-.138],[-.099,.018,-.188],[-.329,.021,-.117],[-.38,.033,.013],[-.26,.051,.073],[-.117,.038,.008],[.104,.05,-.068],[.299,.025,-.073],[.363,.023,.018],[.308,.022,.13],[.21,.028,.18]];
 pipe(o,pts,.011,cord,7,80);
 pipe(o,pts.map(([x,y,z],i)=>[x+.018,y+.007*Math.sin(i),z+.019*Math.cos(i)]),.0095,black,6,72);
 const colors=[0xe72316,0x118963,0xf99d13,0x295cb2,0xe6402e,0x17975a,0xffaa15];
 [2,4,6,8,10,11,13].forEach((ix,i)=>{
  const holder=group(o,...pts[ix]);
  const color=colors[i],bulb=mat(color,.17,.065,{emissive:color,emissiveIntensity:.2});
  holder.rotation.z=[.52,-.55,.86,.5,-.32,-.83,-.91][i];
  holder.rotation.x=[.9,-.48,.12,-.22,.64,-.33,.5][i];
  cyl(holder,.027,.021,.061,black,0,.025,0,12);wheel(holder,.027,.004,cord,.05,14,5);
  turn(holder,[[.02,.051],[.028,.059],[.033,.083],[.029,.102],[.021,.119],[.008,.135],[0,.138]],bulb,14);
 });
 block(o,.072,.045,.049,.009,cord,-.417,.028,.087);
 for(const s of [-1,1])block(o,.039,.015,.004,.001,brass,-.46,.028,.087+s*.011);
 block(o,.071,.036,.042,.012,cord,.204,.026,.179);
 if(display)o.rotation.x=.24;return {obj:o,name:'String of lights'};
}
