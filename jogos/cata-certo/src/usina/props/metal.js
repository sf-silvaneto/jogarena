import * as T from 'three';
import {group,mesh,mat,cyl,block,ring,pipe,ball,rng,V,paint} from '../kit.js';
import {turn,wheel,metal,shadowMetal,ink,white,gap,brass,brand,tau} from './common.js';
import {can} from './cans.js';
import {printWrap,top,circle,star} from './graphics.js';

const chrome=mat(0xf9f0e2,.235,.714),aluminum=mat(0xe8e9ea,.345,.654);
const inside=mat(0x94989b,.44,.51);
const teal=mat(0x266775,.33,.22);
export function seltzer(){return can(3,true).obj}
export function tallboy(){
 const o=can(2,true).obj;
 o.scale.set(.993,1.334,.993);return o;
}
export function crushed(){return can(1,false).obj}
function slim(long){
 const root=group(),o=group(root),r=long?.128:.156,h=long?.634:.469;
 const decal=long?printWrap('ZAP','E N E R G Y','#242135','#f5660e','#fff47e',.43):
  printWrap('MIST','B A Y    F I Z Z','#dde4e5','#76c6ce','#20679a',.58);
 wheel(o,r*.802,.009,chrome,.007);
 turn(o,[[0,.025],[r*.79,.007],[r*.876,.011],[r,.046]],metal);
 turn(o,[[r,.045],[r,h-.051]],decal,36);
 turn(o,[[r,h-.052],[r*.965,h-.039],[r*.83,h-.019],[r*.836,h-.004],
  [r*.79,h],[r*.759,h-.012],[0,h-.012]],metal);
 wheel(o,r*.818,long?.008:.014,chrome,h-.002);
 wheel(o,r*.701,long?.004:.007,shadowMetal,h-.012);
 cyl(o,.04,.04,.004,gap,0,h-.01,.047,16).scale.x=.77;
 const tab=group(o,0,h-.004,-.019);
 wheel(tab,.019,.01,long?brass:teal,0,18).scale.y=1.54;
 cyl(tab,.013,.012,.009,chrome,0,.002,.032,12);
 if(!long){
  wheel(o,r*.843,.013,chrome,.011);
  tab.scale.setScalar(1.44);
  o.rotation.z=-Math.PI/2;o.rotation.y=-.53;
 }
 return root;
}
export function energy(){return slim(true)}
export function silverCan(){return slim(false)}

// Open, clean cans have a rolled upper edge, darkened interior and an
// embossed base. The corrugations catch the same sidelight as the cart.
function openCan(r,h){
 const o=group();
 turn(o,[[0,.014],[r-.022,.014],[r-.016,.002],[r,.011],[r,.023],
  [r,h-.018],[r-.008,h-.003],[r-.016,h-.005]],aluminum,36);
 turn(o,[[r-.016,h-.005],[r-.012,h-.022],[r-.014,.038],[r-.027,.028],[0,.028]],inside,36);
 wheel(o,r-.008,.011,chrome,h-.008,36);
 wheel(o,r-.007,.009,chrome,.012,36);
 wheel(o,r*.677,.004,metal,.03);
 return o;
}
export function tin(){
 const r=.179,h=.424,o=openCan(r,h);
 for(let j=0;j<9;j++)wheel(o,r,.0054,metal,.043+j*.042,36,5);
 turn(o,[[r+.006,.163],[r+.006,.328]],printWrap('SOUP','B A Y   •   S F','#b92b1d','#ec9d57','#fff2c9',.04));
 return o;
}
export function tuna(){
 const o=openCan(.248,.174);
 turn(o,[[.252,.022],[.252,.151]],printWrap('TUNA','P A C I F I C','#142b72','#1a84bb','#fff1b1',.18));
 wheel(o,.181,.008,metal,.029);wheel(o,.242,.014,chrome,.166,42);
 return o;
}
export function paintCan(){
 const o=openCan(.241,.448);
 turn(o,[[.243,.049],[.243,.381]],printWrap('PAINT','F O G    B L U E','#127791','#a1cabe','#fff1d1',.09));
 wheel(o,.216,.012,metal,.437);
 for(const x of [-.247,.247]){
  cyl(o,.036,.036,.027,chrome,x,.333,0,14).rotation.z=Math.PI/2;
  ball(o,.02,.02,.02,shadowMetal,x*1.066,.333,0,9);
 }
 pipe(o,Array.from({length:19},(_,i)=>{
  const a=Math.PI*i/18;
  return [.265*Math.cos(a),.334-.224*Math.sin(a),.272*Math.sin(a)];
 }),.009,chrome,7,32);
 block(o,.168,.034,.032,.015,ink,0,.108,.271);
 return o;
}
export function aerosol(){
 const o=group();
 turn(o,[[0,.019],[.118,0],[.144,.024],[.144,.042]],chrome);
 turn(o,[[.144,.038],[.144,.506]],printWrap('PUFF','D U S T E R','#ea9e07','#cf3937','#fff6b6',.22));
 turn(o,[[.144,.502],[.139,.524],[.119,.544],[.083,.557],[.063,.569],[.059,.576],[0,.576]],metal);
 wheel(o,.135,.012,chrome,.507);wheel(o,.134,.009,metal,.016);
 wheel(o,.068,.009,chrome,.575);
 cyl(o,.052,.059,.071,white,0,.61,0);
 cyl(o,.021,.021,.02,ink,0,.618,.05,15).rotation.x=Math.PI/2;
 cyl(o,.011,.012,.012,shadowMetal,0,.618,.061,12).rotation.x=Math.PI/2;
 return o;
}
export function pieTin(){
 const o=group();
 turn(o,[[0,.001],[.239,.001],[.262,.006],[.283,.021],[.316,.11],[.341,.121],
  [.352,.126],[.343,.135],[.316,.135],[.303,.127],[.271,.027],[.253,.023],[0,.023]],aluminum,96,
  (p,j,t)=>{if(j>2&&j<11){const k=1+.021*Math.sin(24*tau*t);p.x*=k;p.z*=k}});
 wheel(o,.344,.009,chrome,.13,60);
 for(const r of [.063,.152,.204,.227])wheel(o,r,.004,metal,.023,36,5);
 return o;
}
export function foil(){
 const o=group(),g=new T.IcosahedronGeometry(.225,6),p=g.attributes.position;
 const v=V(),colors=[],random=rng(143);
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).normalize();
  const {x,y,z}=v;
  const kink=.213+.011*Math.sin(24*x+3*z)+.014*Math.sin(y*17-z*12)+.012*Math.cos(x*10-y*15);
  p.setXYZ(i,x*kink*1.061,Math.max(-.186,y*kink),z*kink);
  const shade=.62+random()*.436;colors.push(shade*.972,shade,shade);
 }
 g.computeVertexNormals();
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 mesh(o,g,mat(0xe3edf2,.24,.621,{vertexColors:true}));
 return o;
}
export function lid(){
 const o=group(),lacquer=mat(0x961f1d,.301,.46);
 turn(o,[[0,0],[.179,0],[.192,.014],[.197,.059],[.191,.076],[.176,.078],[.171,.065],[0,.065]],lacquer,80,
  (v,j,t)=>{if(j===2||j===3){const k=1+.046*Math.cos(t*tau*40);v.x*=k;v.z*=k}});
 wheel(o,.19,.011,chrome,.011,36);wheel(o,.172,.011,brass,.074);
 top(o,.314,.314,paint(256,256,c=>{
  circle(c,128,128,127,'#ffdf9e');circle(c,128,128,115,'#9a2526');
  star(c,128,113,85,'#ffe283');brand(c,'SEAL',128,195,35,'#ffdf95',114);
 }),0,.066,0);
 o.scale.setScalar(1.11);
 return o;
}
