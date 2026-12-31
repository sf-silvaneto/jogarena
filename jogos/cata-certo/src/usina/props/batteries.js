import {V,shell,group,block,ball,mat,mesh,cyl,plane,ring,paint,gradient,rounded,rod,pipe} from '../kit.js';
import {brand,barcode,tau,turn,wheel,brass,metal,ink,gap,label,shadowMetal,ribbed} from './common.js';
import {bolt,top} from './graphics.js';
const cell=mat(0x28272a,.35,.22),carbon=mat(0x282e30,.35,.22),copper=mat(0xbc7b38,.3,.51);
const led=mat(0x72fff3,.24,.13,{emissive:0x0ae8fe,emissiveIntensity:.75});
export function aa(variant,display){
 const root=group(),wrapper=label(paint(320,180,(c,w,h)=>{
  c.fillStyle=gradient(c,0,0,0,h,'#202126','#24262d','#16181c');c.fillRect(0,0,w,h);
  c.fillStyle='#d7aa58';c.fillRect(0,9,w,3);c.fillRect(0,h-13,w,3);
  for(const x of [68,222]){
   c.save();c.translate(x,90);c.rotate(-Math.PI/2);
   brand(c,'AA',0,0,69,'#eedec4',95);
   brand(c,'1.5 V',0,36,16,'#edad44',84);c.restore();
   brand(c,'+',x,30,31,'#ffeab9',27);
  }
 }),.37,.35);
 for(const k of [-1,1]){
  const o=group(root,k*(display?-.043:.042),0,k*.089);
  cyl(o,.061,.061,.199,wrapper,0,0,0,24);
  for(const s of [-1,1]){
   cyl(o,.062,.062,.052,brass,0,s*.122,0,24);
   wheel(o,.059,.003,metal,s*.147,24,5);
   cyl(o,.042,.042,.004,ink,0,s*.149,0,24);
   cyl(o,.035,.035,.004,metal,0,s*.15,0,24);
  }
  cyl(o,.021,.024,.013,metal,0,.157,0,20);
  o.rotation.z=-Math.PI/2;
  o.rotation.y=-.09*k;
  o.rotation.x=k*.52;
 }
 if(!display) root.scale.setScalar(1.21);return {obj:root,name:'AA batteries'};
}
function port(o,x,y,z){
 block(o,.092,.029,.007,.003,shadowMetal,x,y,z,2);
 block(o,.084,.024,.008,.002,gap,x,y,z+.001,2);
 block(o,.061,.006,.011,.002,brass,x,y+.004,z+.002,2);
}
export function powerbank(){
 const root=group(),o=group(root);
 block(o,.337,.118,.529,.038,carbon,0,0,0,4);
 block(o,.314,.09,.536,.024,cell,0,.001,0,3);
 mesh(o,shell([[.169,.264,-.024,.038],[.169,.265,-.018,.038]],5),ink);
 for(const x of [-.08,.08])port(o,x,0,.268);
 cyl(o,.043,.043,.004,gap,.061,.059,.14,26);
 cyl(o,.037,.037,.006,shadowMetal,.061,.06,.14,26);
 for(let i=0;i<4;i++)ball(o,.012,.006,.012,i<3?led:ink,-.111+.033*i,.059,.14,9);
 top(o,.22,.276,paint(132,174,c=>bolt(c,66,87,1.9,'#ffdb30')),0,.0605,-.064);
 o.rotation.y=1.08;
 return {obj:root,name:'Power bank'};
}
export function vape(){
 const root=group();
 block(root,.441,.136,.182,.046,ink,.045,0,0,4);
 block(root,.257,.14,.188,.034,copper,-.013,0,0,4);
 block(root,.024,.143,.19,.01,brass,-.125,0,0);
 block(root,.128,.087,.122,.033,carbon,-.206,0,0,3);
 block(root,.006,.026,.061,.003,gap,-.27,0,0);
 block(root,.045,.145,.19,.021,led,.209,0,0);
 block(root,.156,.01,.123,.005,ink,-.014,.069,0);
 top(root,.148,.213,paint(140,200,c=>bolt(c,70,100,2.19,'#fff8d3')),-.014,.075,0,-1.57);
 for(const z of [-1,1])block(root,.081,.026,.009,.004,led,.026,0,z*.094);
 block(root,.012,.033,.053,.005,gap,.262,0,0);
 root.rotation.y=-.31;
 return {obj:root,name:'Disposable vape'};
}
