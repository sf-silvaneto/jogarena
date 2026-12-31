import * as T from 'three';
import {V,mat,flat,mesh,ball,cyl,block,group,ring,pipe,paint,clamp,rng,geo,gradient} from '../kit.js';
import {turn,wheel,tau,shape,metal,gap,ink} from './common.js';

export function mug(){
 const o=group(),ceramic=mat(0x3859a2,.245,.018);
 const body=turn(o,[[0,.013],[.106,.01],[.116,0],[.124,0],[.125,.009],[.132,.014],[.147,.045],[.153,.084],[.154,.267],[.156,.319],[.153,.327],[.146,.33],[.139,.329],[.135,.322],[.135,.106],[.125,.056],[.114,.034],[.097,.03],[.001,.03]],ceramic,36);
 const cols=[];
 for(let i=0;i<body.geometry.attributes.position.count;i++){
  const j=i%19,t=j>13?.72-.41*(j-14)/4:j<=4?.62:1;
  cols.push(t,t,t);
 }
 ceramic.vertexColors=true;body.geometry.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 pipe(o,[[.143,.275,0],[.232,.28,0],[.291,.235,0],[.292,.128,0],[.237,.075,0],[.143,.061,0]],.032,mat(0x3859a2,.24),12,28);
 const glaze=mat(0xffead2,.27);
 wheel(o,.146,.013,glaze,.325,40);wheel(o,.154,.006,glaze,.286);
 wheel(o,.122,.006,glaze,.009);
 o.scale.setScalar(1.09);
 return {obj:o,name:'Ceramic mug'};
}
export function foam(){
 const o=group(),r=rng(432);
 const tex=paint(192,192,(g,w,h)=>{
  g.fillStyle='#d5d2c9';g.fillRect(0,0,w,h);
  for(let i=0;i<1900;i++){
   g.fillStyle=i%2?'#fffef7':'#efefe8';g.beginPath();g.arc(r()*w,r()*h,1+4*r(),0,tau);g.fill();
  }
 });
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,2);
 const m=mat(0xf7f6f2,.88,0,{map:tex,bumpMap:tex,bumpScale:.004});
 const bracket=new T.Shape();
 bracket.moveTo(-.327,-.072);bracket.lineTo(.327,-.072);bracket.lineTo(.327,.155);bracket.lineTo(.218,.155);bracket.lineTo(.218,.045);
 bracket.lineTo(.152,.045);bracket.lineTo(.152,-.006);bracket.lineTo(-.152,-.006);bracket.lineTo(-.152,.045);
 bracket.lineTo(-.218,.045);bracket.lineTo(-.218,.155);bracket.lineTo(-.327,.155);bracket.closePath();
 const guard=shape(o,bracket,.27,.009,m,0,.087,0);
 const {position,normal,uv}=guard.geometry.attributes;
 for(let i=0;i<position.count;i++){
  const u=Math.abs(normal.getX(i))>.6?position.getZ(i):position.getX(i);
  const v=Math.abs(normal.getY(i))>.6?position.getZ(i):position.getY(i);
  uv.setXY(i,u+.5,v+.5);
 }
 for(const s of [-1,1])block(o,.49,.052,.036,.006,m,0,.11,.109*s);
 block(o,.058,.205,.167,.011,m,.283,.121,0);
 return {obj:o,name:'Packing foam'};
}
// Molded garden clog with a raised toe, perforated vamp and heel strap.
export function clog(variant,display){
 const root=group(),o=group(root);
 const body=mat(0x338e9b,.54),sole=mat(0x247785,.63),trim=mat(0x68c2bf,.54),hole=mat(0x13363a,.9);
 const width=t=>.163*Math.sqrt(Math.max(.0001,1-Math.pow(Math.abs(t),3.2)))*(1-t*.18);
 const upper=(t,u)=>.072+(.137-.019*t)*Math.sqrt(Math.max(.0,1-u*u))*(.37+.63*clamp((t+1)*4.2))*(1-.15*Math.abs(t));
 const outsole=new T.Shape();
 for(const dir of [-1,1]){
  for(let i=0;i<=24;i++){
   const t=dir*(1-i/12),x=.318*t,z=dir*width(t);
   if(!i&&dir===-1)outsole.moveTo(x,z);else outsole.lineTo(x,z);
  }
 }
 outsole.closePath();
 shape(o,outsole,.072,.012,sole,0,.039,0).rotation.x=-Math.PI/2;
 shape(o,outsole,.021,.007,trim,0,.073,0).rotation.x=-Math.PI/2;
 const footbed=shape(o,outsole,.008,.003,body,0,.088,0);footbed.rotation.x=-Math.PI/2;footbed.scale.set(.93,.92,1);
 for(let i=0;i<6;i++){
  block(o,.011,.006,.18-i*.014,.003,sole,.11+i*.028,.092,0,1).rotation.y=-.07;
 }
 const v=[],ix=[],steps=24;
 for(let i=0;i<=16;i++){
  const a=i/16;
  for(let j=0;j<=steps;j++){
   const theta=j/steps*Math.PI,u=Math.cos(theta),t=-1+(1+.16+.08*Math.cos(2*theta))*a;
   const x=.318*t,z=width(t)*u,y=upper(t,u);
   v.push(x,y,z);
   if(j&&i){
    const b=(steps+1)*i+j;
    ix.push(b-steps-2,b-1,b,b-steps-2,b,b-steps-1);
   }
  }
 }
 body.side=T.DoubleSide;
 mesh(o,geo(v,ix),body);
 for(const t of [-.74,-.51,-.28,-.05])for(const u of [-.52,0,.52]){
  const x=.318*t,y=upper(t,u),z=width(t)*u;
  const normal=V(0,1,0);
  const d=(upper(t+.001,u)-y)/.000318,tilt=(upper(t,u+.001)-y)/(.001*width(t));
  normal.set(-d,1,-tilt).normalize();
  const recess=ball(o,.016,.005,.016,hole,x,y+.0005,z,10);
  recess.quaternion.setFromUnitVectors(V(0,1,0),normal);
  const edge=ring(o,.016,.0026,trim,x,y+.0009,z,13,4);
  edge.quaternion.setFromUnitVectors(V(0,0,1),normal);
 }
 const rim=[];
 for(let j=0;j<=steps;j++){
  const theta=Math.PI*j/steps,u=Math.cos(theta),t=.16+.08*Math.cos(2*theta);
  rim.push([.318*t,upper(t,u),u*width(t)]);
 }
 pipe(o,rim,.012,body,7,24);
 pipe(o,[[.051,.109,.159],[.172,.111,.146],[.294,.136,.09],[.319,.14,0],[.294,.136,-.09],[.172,.111,-.146],[.051,.109,-.159]],.023,body,10,36);
 for(const s of [-1,1]){
  ball(o,.027,.027,.024,trim,.049,.11,s*.159,14);
  ball(o,.016,.016,.008,metal,.049,.11,s*.173,12);
 }
 o.rotation.y=.06;
 return {obj:root,name:'Foam clog'};
}
