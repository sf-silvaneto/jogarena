import * as T from 'three';
import {V,group,mat,ball,pipe,paint,block,clamp,batch,ring,rng,mix,smooth} from '../kit.js';

import {emblem} from '../hauler.js';
import {patch,TAU,fixedStroke,gauss} from './surfaces.js';

const ivory=mat(0xf7ead4,.249,.055);
const trim=mat(0xe7e3d8,.37,.035),inside=mat(0x977762,.67,.035);
let sticker;
export function helmet(head,L){
 if(!sticker){
  const map=paint(256,256,c=>emblem(c,4,4,248));
  map.name='Capacete da cooperativa';
  sticker=mat(0xffffff,.76,0,{map,transparent:true,alphaTest:.045,depthWrite:false,emissiveMap:map,emissive:0x333333});
 }
 const hat=group(head,0,L?.599:.586,-.061);
 hat.rotation.set(-.097,0,L?.054:-.051);
 const height=1.218,wx=1.149,wz=1.152;
 function crown(a,h,gap=0){
  const r=Math.cos(h),x=wx*r*Math.sin(a),z=wz*r*Math.cos(a),y=height*Math.sin(h);
  const rib=.048*smooth((.516-Math.abs(x))/.057)*smooth((1.248-y)/.07);
  const scale=1+gap+rib;
  return [x*scale,y*(1+gap+rib*.41),z*scale];
 }
 const finish=ivory.clone();finish.vertexColors=true;
 const cap=patch(hat,finish,104,22,(u,v)=>{
  const [x,y,z]=crown((2*u-1)*Math.PI,v*1.570796);
  const rim=smooth((.11-x)/1.14);
  const side=smooth((x+.47)/1.334);
  const light=.792+.236*v+.278*rim;
  return [x,y,z,light+.284*rim,light-.175*side,light-.158*rim-.239*side];
 });
 cap.obj.castShadow=true;
 for(const s of [-1,1]){
  // Twin shallow ribs arch over the hard hat.
  const ridge=[];
  for(let i=0;i<=30;i++){
   const a=mix(.048,Math.PI-.054,i/30);
   const u=s*.494/wx,r=Math.sqrt(1-u*u);
   // Follow the same ellipsoid all the way over the crown.
   ridge.push(crown(Math.atan2(u,r*Math.cos(a)),Math.asin(r*Math.sin(a)),.001));
  }
  pipe(hat,ridge,.025,ivory,7,37);
  for(const a of [.896,1.43,2.35]){
   const o=block(hat,.33,a>1?.2:.16,.098,.035,trim,s*1.117*Math.sin(a),.071,1.14*Math.cos(a),2);
   o.rotation.y=s*a;o.rotation.x=-.064;
  }
 }
 const profile=[
  [.975,-.009],[1.009,-.036],[1.041,-.041],[1.078,-.038],[1.092,-.021],[1.094,.012],[1.079,.03],[1.038,.034],[1,.055],[.993,.081]
 ];
 const brim=patch(hat,ivory,70,profile.length-1,(u,v,i,j)=>{
  const a=TAU*u,[r,y]=profile[j],visor=Math.max(0,Math.cos(a))**3*smooth((r-.993)/.106);
  return [wx*r*Math.sin(a),y-.078*visor,wz*r*Math.cos(a)+.21*visor];
 });
 brim.obj.castShadow=true;
 // A downward-facing, recessed liner and a darker suspension band show
 // under the brim during the recoil.
 patch(hat,inside,64,4,(u,v)=>{
  const a=TAU*u,r=v*.989;
  return [wx*r*Math.sin(a),-.009+.109*(1-v),wz*r*Math.cos(a)];
 });
 const seat=ring(hat,1.082,.039,mat(0x453e37,.842),0,-.013,0,56,6);
 seat.rotation.x=Math.PI*.5;
 patch(hat,sticker,16,11,(u,v)=>{
  const h=.105+v*.517;
  return crown(.583*(u-.478)/Math.cos(h),h,.005);
 });
 batch(hat);return hat;
}

// Hairpieces are layered over a continuous scalp. The temple curls taper
// before the ears and the ponytail rotates about the elastic at the nape.
export function hair(head,L,p,depth){
 const base=group(head);
 patch(base,p.hair,62,14,(u,v)=>{
  const a=(2*u-1)*Math.PI,d=Math.abs(a);
  const bottom=.618-.55*smooth((d-.47)/.806)-.707*smooth((d-1.445)/.62)-.015*Math.sin(6*a);
  const y=mix(bottom,1.22,v);
  const r=(1.014-.046*Math.pow(Math.max(0,-y),2))*(1-.844*smooth((y-.71)/.587));
  return [r*Math.sin(a),y,r*Math.cos(a)-.025];
 });
 for(const s of [-1,1]){
  ball(base,.189,.348,.253,p.hair,.842*s,.276,.328,18).rotation.z=-s*.295;
  for(let i=0;i<3;i++){
   const m=i===1?p.lock:p.hair;
   fixedStroke(base,m,t=>{
    const x=(.388+i*.153+(.479-i*.137)*Math.sin(Math.PI*.5*t))*s;
    const y=.807-(.884-.095*i)*t;
    const radius=(.133-.019*i)*Math.sin(Math.PI*t)**.66;
    return [x,y,depth(x,y)+.032,radius,radius*.91];
   },19,8);
  }
  fixedStroke(base,p.hair,t=>{
   const x=s*(.848+.037*Math.sin(Math.PI*t)-.022*t),y=.405-.599*t;
   const radius=.095*Math.sin(Math.PI*(.23+t*.77))**.59;
   return [x,y,depth(x,y)+.018,radius,radius*.78];
  },15,7);
  for(let i=0;i<3;i++){
   const lock=ball(base,.097,.114,.18,i===1?p.lock:p.hair,s*(.937+.016*i),.088+.099*i,.146-.029*i,14);
   lock.rotation.z=s*.36;
  }
 }
 if(!L){
  for(let i=0;i<3;i++)fixedStroke(base,i===1?p.lock:p.hair,t=>{
   const x=mix(.312+i*.062,-.824+i*.059,t),y=.827-.135*Math.sin(Math.PI*.845*t)+.081*i;
   const radius=(.091-.008*i)*Math.sin(Math.PI*t)**.72;
   return [x,y,depth(x,y)+.032,radius,radius];
  });
  ball(base,.55,.24,.28,p.hair,0,-.5,-.515,17);
 }
 batch(base);
 if(!L)return null;
 const tie=group(head,-.416,-.174,-.692);
 const tail=group(tie);
 ball(tie,.281,.244,.217,p.hair,0,0,0);
 const band=ring(tie,.235,.048,mat(0x752019,.48),-.122,-.054,-.041);
 band.rotation.y=.83;
 // A soft central volume supports overlapping S-shaped ringlets.
 // Parallel frames keep the stripes running along the curl at each bend.
 ball(tail,.459,.607,.413,p.hair,-.49,-.39,-.182,22).rotation.z=-.501;
 const rand=rng(127),brown=mat(0x301d18,.639,.014,{vertexColors:true});
 function ringlet(path,size,shade,thin=false){
  const curve=new T.CatmullRomCurve3(path);
  const n=thin?29:32,frames=curve.computeFrenetFrames(n,false),pts=curve.getSpacedPoints(n),q=V();
  const phase=rand()*TAU;
  patch(tail,brown,thin?5:12,n,(u,t,i,j)=>{
   const a=TAU*u+t*1.2+phase,crimp=Math.sin(a*3+t*4);
   const taper=smooth((1-t)/(thin?.314:.225))**.275*smooth((t+.013)/.12)**.28;
   const r=size*(.855+.153*Math.sin(Math.PI*t))*(1+.076*crimp)*taper;
   const x=r*Math.cos(a),z=r*(thin?.892:.818)*Math.sin(a);
   q.copy(pts[j]).addScaledVector(frames.normals[j],x).addScaledVector(frames.binormals[j],z);
   const strand=.917+.154*crimp+.119*Math.sin(TAU*u*5);
   const lift=smooth((-q.x-.362)/.665)*smooth((q.y+1.211)/.793);
   const k=shade*strand*(.737+.291*lift-.181*t);
   return [q.x,q.y,q.z,k+lift*.571,k+lift*.409,k+lift*.244];
  });
 }
 const curls=[
  [[-.09,.01,.02],[-.44,.143,.097],[-.711,.118,.159],[-.826,-.072,.169],[-.76,-.296,.149],[-.944,-.464,.137],[-.998,-.667,.106],[-.869,-.866,.029],[-.666,-.769,.017]],
  [[-.09,0,.02],[-.424,-.074,.211],[-.574,-.255,.253],[-.516,-.456,.273],[-.642,-.602,.224],[-.736,-.792,.147],[-.622,-.965,.097],[-.46,-.894,.025]],
  [[-.042,0,-.013],[-.33,.108,-.141],[-.686,.027,-.257],[-.799,-.125,-.277],[-.815,-.343,-.244],[-1.002,-.49,-.192],[-1.038,-.693,-.144],[-.881,-.778,-.071],[-.745,-.672,-.038]],
  [[-.08,-.09,.006],[-.276,-.265,.216],[-.264,-.449,.313],[-.37,-.653,.283],[-.46,-.787,.2],[-.357,-.944,.055],[-.236,-.76,-.096]]
 ];
 for(let i=0;i<8;i++){
  const path=curls[i%4].map(([x,y,z])=>i>3?V(x+.089,y-.044,-.34-z):V(x,y,z));
  ringlet(path,[.178,.141,.172,.128][i%4],.815+.311*rand());
  if(i<4){
   for(const j of [-1,1]){
    const off=i%2?.137:.168;
    const strand=path.map((pt,t)=>pt.clone().add(V(off*.74*j,.057*j*Math.cos(t),off*.657)));
    ringlet(strand,.018+.009*rand(),1.31,true);
   }
  }
 }
 for(const s of [-1,1]){
  const path=curls[0].map(([x,y,z],i)=>V(x-.187+.046*Math.cos(i*2),y+.08*s,z+.064*s));
  ringlet(path,.009,1.541,true);
 }
 batch(tail);return tail;
}
