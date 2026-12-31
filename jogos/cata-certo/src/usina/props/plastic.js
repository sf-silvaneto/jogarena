import * as T from 'three';
import {V,shell,group,mat,flat,paint,gradient,rounded,clamp,mix,rng,ball,cyl,block,ring,pipe,mesh,plane} from '../kit.js';
import {turn,wheel,label,brand,barcode,tau,shape,ribbed,sticker} from './common.js';

const blue=mat(0x235891,.35),ivory=mat(0xf6eddb,.38),pearl=mat(0xc9c5b7,.46);
function band(variant){
 return paint(512,124,(c,w,h)=>{
  const [a,b]=[['#6c309e','#aa63cc'],['#1859af','#3997d1'],['#148570','#42b9ac']][variant];
  c.fillStyle=gradient(c,0,0,0,h,b,a);c.fillRect(0,0,w,h);
  for(let i=0;i<5;i++){
   c.beginPath();c.moveTo(0,116-i*6);c.bezierCurveTo(222,75-i*7,300,177-i*8,512,66-i*5);c.strokeStyle='#ffffff48';c.lineWidth=1.6;c.stroke();
  }
  c.strokeStyle='#fff8';c.lineWidth=2;c.strokeRect(-3,1,520,122);
  for(const x of [80,258,423]){
   c.save();c.translate(x,57);
   c.fillStyle=gradient(c,-10,-22,23,28,'#e9f4ff','#91c9e8');
   c.beginPath();c.moveTo(0,-37);c.bezierCurveTo(4,-28,27,-9,27,9);c.bezierCurveTo(27,45,-28,45,-28,9);c.bezierCurveTo(-28,-9,-6,-26,0,-37);c.fill();
   c.strokeStyle='#ffffff';c.lineWidth=3;c.beginPath();c.arc(0,8,20,.45,2.2);c.stroke();c.restore();
  }
  c.fillStyle='#dddff2';c.fillRect(10,32,23,50);barcode(c,13,38,16,38);
  for(let i=0;i<10;i++)c.fillRect(136,32+i*5,48-i%4*3,2);
 });
}
export function petBottle(variant=0,display=false){
 const root=group(),b=group(root);
 const glass=mat(0xc4e9ff,.125,.17,{transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide});
 // A thin shell with increased opacity at grazing angles. The empty far
 // surface remains visible without a full scene refraction pass.
 glass.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float angle=clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.);
   float edge=angle*angle;
   // Long warm sky reflections in the lobed base and around the label.
   vec3 ray=reflect(-normalize(vViewPosition),normal);
   float strip=exp(-61.*pow(abs(ray.y-.59),2.))*smoothstep(-.48,.57,-ray.x);
   float gold=.09+.23*edge+.43*strip;
   float sparkle=max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
   diffuseColor.a=clamp(.155+.611*edge+.319*max(0.,sparkle-.71)+.294*strip,.105,.85);
   outgoingLight+=vec3(.21,.29,.40)*edge+vec3(1.,.68,.37)*gold;
   #include <opaque_fragment>
  `);
 };
 const profile=[[0,.064],[.051,.046],[.074,.015],[.082,.013],[.106,.018],[.128,.036],[.136,.067],[.136,.094],
  [.13,.11],[.133,.119],[.137,.129],[.136,.165],[.131,.174],[.130,.228],[.131,.365],[.129,.389],[.136,.401],
  [.135,.414],[.126,.425],[.132,.441],[.128,.471],[.113,.51],[.102,.532],[.077,.553],[.056,.568],[.051,.581],[.051,.627],[.042,.627],[.041,.58]];
 turn(b,profile,glass,35,(p,j,t)=>{
  const ang=t*tau;
  if(j<7){
   const f=Math.sin(ang*5);
   p.y+=(1+f)*.019*Math.sin(j/7*Math.PI);
   const radial=1+.107*Math.cos(ang*5+1.57)*Math.sin(j/7*Math.PI);
   p.x*=radial;p.z*=radial;
  }
  if(j>6&&j<23){p.y+=Math.cos(ang*3+j*.4)*.0043;p.x+=Math.sin(ang*5-j*.23)*.0021}
 });
 const bright=mat(0xe8edef,.17,.18,{transparent:true,opacity:.44,depthWrite:false});
 for(const [R,y] of [[.131,.108],[.133,.165],[.132,.4],[.132,.431],[.054,.579]])wheel(b,R,.0025,bright,y,32,5);
 turn(b,[[.134,.177],[.134,.383]],label(band(variant),.33,.15,{side:T.FrontSide}),32);
 const capMat=variant===2?mat(0x2aa582,.33):mat(0x216eb9,.34);
 ribbed(b,0,.605,0,.061,.056,capMat,32);
 wheel(b,.057,.005,pearl,.597);wheel(b,.058,.003,capMat,.601);
 if(!display){b.rotation.z=Math.PI/2;b.rotation.y=.04;b.scale.set(1.025,1.08,1.025)}
 else b.rotation.z=.13;
 return {obj:root,name:'Plastic bottle'};
}
export function jug(){
 const o=group();
 const levels=[
  [.001,.001,.002,.001,0],[.152,.104,.003,.035,0],[.19,.145,.011,.073,0],
  [.205,.158,.03,.074,0],[.21,.166,.058,.075,0],[.21,.166,.154,.068,0],
  [.207,.163,.186,.074,0],[.198,.152,.211,.065,-.007],
  [.172,.145,.225,.062,-.031],[.142,.14,.24,.062,-.06],
  [.133,.137,.26,.061,-.067],[.128,.135,.302,.061,-.072],
  [.126,.13,.372,.066,-.072],[.122,.126,.421,.071,-.071],
  [.112,.12,.447,.084,-.064],[.095,.098,.468,.082,-.057],
  [.073,.073,.495,.072,-.058],[.06,.06,.51,.059,-.058],[.001,.001,.515,.001,-.058]
 ];
 const body=shell(levels,9),pos=body.attributes.position;
 for(let i=0;i<pos.count;i++){
  const j=Math.floor(i/40);
  pos.setX(i,pos.getX(i)+levels[j][4]);
  if(j>=8&&j<15)pos.setZ(i,pos.getZ(i)*(1-.19*clamp((pos.getX(i)+.126)*7)*Math.sin((j-8)/7*Math.PI)));
 }
 body.computeVertexNormals();mesh(o,body,ivory);
 const handle=pipe(o,[[-.052,.466,0],[.02,.465,0],[.142,.452,0],[.204,.42,0],[.224,.36,0],[.222,.263,0],[.193,.212,0],[.13,.183,0]],.039,ivory,14,34);
 handle.scale.z=1.6;
 cyl(o,.061,.071,.034,ivory,-.058,.504,0);
 wheel(o,.068,.006,pearl,.521).position.x=-.058;
 ribbed(o,-.058,.522,0,.09,.069,mat(0x0f4bb3,.245));
 const labelMap=paint(256,150,c=>{
  rounded(c,0,0,256,150,28,gradient(c,0,0,0,160,'#39639c','#214771'));
  brand(c,'LEITE',128,72,73,'#f6edd4',212);brand(c,'G O L D E N   B A Y',128,118,15,'#faf5dc',176);
  c.fillStyle='#f6edd4';c.beginPath();c.arc(128,24,8,0,tau);c.fill();
 });
 sticker(o,.243,.143,labelMap,-.01,.116,.1666);
 return {obj:o,name:'Milk jug'};
}
export function tub(variant=0){
 const o=group(),lid=variant?mat(0x227b78,.39):blue;
 const wrap=label(paint(720,248,(c,w,h)=>{
  c.fillStyle='#f5ecd8';c.fillRect(0,0,w,h);
  for(const x of [0,360,720]){
   brand(c,'IOGURTE',x,76,54,variant?'#156a63':'#174574',169);
   c.save();c.translate(x,152);
   c.fillStyle='#d44228';c.beginPath();c.moveTo(0,40);c.bezierCurveTo(-84,-7,-19,-52,0,-21);c.bezierCurveTo(19,-52,84,-7,0,40);c.fill();
   c.fillStyle='#447134';c.beginPath();c.ellipse(8,-39,15,6,-.4,0,7);c.fill();c.restore();
  }
  barcode(c,135,91,80,82);
  c.fillStyle='#46484e';for(let i=0;i<13;i++)c.fillRect(509,71+i*8,65-i%3*9,3);
  c.fillStyle='#3874a1';c.fillRect(0,230,w,4);
 }),.5);
 turn(o,[[0,0],[.119,0],[.13,.009],[.135,.042]],ivory,32);
 turn(o,[[.13,.009],[.16,.291]],wrap,32);
 turn(o,[[.159,.277],[.166,.291],[.166,.314],[.155,.319]],ivory);
 turn(o,[[.16,.31],[.177,.313],[.181,.319],[.18,.339],[.17,.347],[.17,.36],[.162,.364],[.143,.364],[.139,.356],[0,.356]],lid,40);
 wheel(o,.14,.003,lid,.358);
 return {obj:o,name:'Yogurt tub'};
}
