import * as T from 'three';
import {group,mesh,mat,paint,block,ball,cyl,pipe,rod,gradient,geo,clamp,ring,rng} from '../kit.js';
import {wheel,turn,tau,ink,metal,white,brass,label,brand,barcode} from './common.js';
import {star,badge,top,circle,path} from './graphics.js';

const cream=mat(0xfffcf1,.76),blue=mat(0x1f508e,.283),red=mat(0xcc192b,.38);
export function chips(){
 const o=group();
 const map=paint(320,426,(c,w,h)=>{
  c.fillStyle=gradient(c,0,0,w,h,'#ffae17','#f3421e','#d91831');c.fillRect(0,0,w,h);
  star(c,160,188,169,'#ffd74f',11,.587);
  circle(c,160,188,89,'#fff1c3');
  c.save();c.translate(161,188);c.rotate(-.165);brand(c,'CHIPS',0,0,79,'#8f2016',259);c.restore();
  brand(c,'P I E R   9 6',161,344,21,'#fff0cf',167);
  for(const y of [0,h-38]){
   c.fillStyle='#ffcd44';c.fillRect(0,y,w,38);
   c.fillStyle='#da6122';for(let k=0;k<w;k+=10)c.fillRect(k,y,2,38);
   c.fillStyle='#fff179';for(let k=2;k<w;k+=10)c.fillRect(k,y,2,38);
  }
 });
 // The seams pinch the foil at both ends. Leave a little rolled silver
 // lip on one side and vary the folds through the crimped edges.
 for(const side of [1,-1]){
  const g=new T.PlaneGeometry(.372,.464,28,24),{position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
   const u=uv.getX(i),v=uv.getY(i),x=u-.5;
   const f=clamp(Math.min(9*(v-.079),9*(.921-v)));
   const body=(Math.sin(tau*.5*u)*Math.sin(tau*.5*v))**.671;
   const tooth=(v===0||v===1)?.006*Math.cos(tau*u*14):0;
   p.setXYZ(i,x*(.51-.146*f+.037*body*f)+.025*Math.sin(v*4),
    v*.538+.025*Math.cos(u*6+1)*v+tooth,
    .01*Math.sin(u*52-v*4)+.016*Math.cos(u*19+v*3)+side*(.005+.143*body*f));
  }
  g.computeVertexNormals();
  mesh(o,g,side===1?label(map,.231,.381,{side:T.DoubleSide}):
   mat(0xe29951,.24,.48,{side:T.DoubleSide}));
 }
 o.rotation.x=-.197;
 return o;
}
export function film(){
 const root=group();
 const g=new T.PlaneGeometry(.687,.437,64,40);
 const {position:p,uv}=g.attributes;
 for(let i=0;i<p.count;i++){
  const u=uv.getX(i),v=uv.getY(i);
  const x=(u*8)%1-.5,y=(v*5)%1-.5;
  const dome=.039*Math.sqrt(clamp(1-5.1*(x*x+y*y)));
  p.setZ(i,dome+.085*u**6+.038*(1-v)**4+.012*Math.cos(v*6-u*9));
 }
 g.computeVertexNormals();
 const bubbles=mat(0x94dcfc,.172,.1,{transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide});
 mesh(root,g,bubbles,0,.028,0).rotation.x=-Math.PI/2;
 // A coiled edge high enough to read from the pick line, with the open
 // spiral facing the player. Each row continues over the rolled end.
 const roll=group(root,-.241,.139,-.231);
 const rim=mat(0xb6efff,.231,.09);
 turn(roll,[[.065,0],[.135,0],[.135,.463],[.065,.463]],mat(0x79cced,.23,.07));
 turn(roll,[[.065,.463],[.065,0]],mat(0x265575,.48));
 roll.rotation.x=Math.PI/2;
 for(const k of [0,.463]){
  wheel(roll,.076,.012,rim,k);wheel(roll,.123,.013,rim,k);
  wheel(roll,.102,.005,blue,k);
 }
 for(let i=0;i<5;i++)for(let j=0;j<6;j++){
  const a=j*.52-1.295;
  ball(roll,.041,.038,.039,rim,.129*Math.sin(a),.049+i*.09,-.129*Math.cos(a),8);
 }
 root.rotation.y=.24;
 return root;
}
export function foamCup(){
 const root=group(),o=group(root);
 // Fused beads, a thick white rolled lip and two oversized stacking
 // ribs. The broad side stays visible when the rim faces the camera.
 const beads=paint(640,256,(c,w,h)=>{
  const rand=rng(803);c.fillStyle='#a0b1cf';c.fillRect(0,0,w,h);
  for(let j=0;j<17;j++)for(let i=0;i<=40;i++){
   const x=(i-(j%2)*.5)*16+rand()*3,y=j*16+rand()*3,r=7.9+rand()*3;
   circle(c,x,y,r,'#b4c5dc');
   circle(c,x,y-1,r*.9,rand()<.57?'#f7fbff':'#e2ebfd');
   circle(c,x-1,y-2,r*.59,'#ffffff8a');
  }
 });
 const foam=mat(0xffffff,.98,0,{map:beads,bumpMap:beads,bumpScale:.006});
 const rim=mat(0xf5faff,.97);
 turn(o,[[0,.005],[.117,.004],[.123,.013],[.123,.023]],rim);
 turn(o,[[.123,.021],[.183,.427]],foam,40);
 turn(o,[[.182,.418],[.188,.445],[.16,.458],[.149,.433],[.105,.035],[0,.035]],mat(0xe0e8f7,.98),40);
 wheel(o,.173,.028,rim,.439,40,10);
 for(const y of [.087,.126,.33])wheel(o,.121+y*.15,y===.33?.014:.011,rim,y,36);
 o.rotation.z=-1.397;o.rotation.y=-.45;return root;
}
export function pen(){
 const o=group();
 rod(o,[-.339,.044,0],[.294,.044,0],.042,red,17,.036);
 rod(o,[.268,.044,0],[.385,.044,0],.043,metal,16,.013);
 rod(o,[.37,.044,0],[.404,.044,0],.011,ink);
 rod(o,[.106,.044,0],[.228,.044,0],.043,ink,16);
 for(let j=0;j<4;j++){
  const x=.112+j*.03;
  rod(o,[x,.044,0],[x+.013,.044,0],.045,red,16);
 }
 rod(o,[-.392,.044,0],[-.321,.044,0],.027,metal,16);
 rod(o,[-.331,.044,0],[-.174,.044,0],.054,red,16);
 rod(o,[-.189,.044,0],[-.164,.044,0],.055,metal,16);
 pipe(o,[[-.307,.081,0],[-.284,.128,0],[-.171,.132,0],[-.089,.129,0],[-.062,.092,0]],.019,metal,9);
 o.scale.set(1.05,1.21,1.21);
 o.rotation.y=.439;return o;
}
export function bands(){
 const o=group();
 const colors=[0xdd4232,0xd59925,0x4d9b68,0xe86730,0x842f77];
 for(const [i,color] of colors.entries()){
  const band=group(o,(i-2)*.048,.016+i*.014,Math.sin(2*i)*.083);
  band.rotation.y=i*.893;
  const pts=Array.from({length:16},(_,j)=>{
   const a=tau*j/16;
   return [.214*Math.cos(a),.008*Math.cos(a*3+i),.105*Math.sin(a)*(1+.21*Math.cos(3*a+i))];
  });
  pipe(band,pts,.012,mat(color,.56),7,34,true);
 }
 return o;
}
export function fork(){
 const o=group(),wheat=mat(0xf3cf8b,.67),leaf=mat(0x73b51f,.56);
 block(o,.471,.043,.09,.02,wheat,-.121,.02,0);
 block(o,.159,.042,.192,.019,wheat,.126,.031,0);
 for(let i=0;i<4;i++){
  block(o,.204,.029,.03,.012,wheat,.274,.057,(i-1.5)*.054).rotation.z=.205;
 }
 // Single straw-colored fork with a die-cut sprout seal. The blue pair
 // crosses into an X. Neither silhouette depends on reading the print.
 const mark=group(o,-.24,.046,0);mark.rotation.y=.137;
 for(const z of [-1,1]){
  const pad=ball(mark,.15,.018,.07,leaf,-.003,0,z*.05,16);
  pad.rotation.y=z*.39;
 }
 top(mark,.359,.281,paint(312,232,c=>{
  path(c,'M271 116Q226 12 28 12Q98 137 271 116M271 116Q226 220 28 220Q98 96 271 116','#77ba27');
  path(c,'M85 41Q205 118 261 116Q205 114 85 191',null,'#fffcdd',12);
 }),0,.019,0);
 top(o,.185,.07,badge('COMPOSTABLE','#407533','#fff6de'),.008,.054,0);
 o.rotation.y=-.31;return o;
}
export function umbrella(){
 const root=group(),o=group(root);
 const plum=mat(0x692495,.331),violet=mat(0xac6bbe,.435),gold=mat(0xffb829,.29);
 rod(o,[0,-.044,0],[0,.65,0],.021,metal);
 for(let i=0;i<9;i++){
  const a=i*tau/9;
  const fold=group(o);fold.rotation.y=a;
  const pts=[[.00,.01,.016],[.01,.225,.054],[.011,.399,.053],[.004,.534,i===3?.177:.102]];
  pipe(fold,pts,.041,i%2?plum:violet,8,10);
  rod(fold,[.001,.51,pts[3][2]],[.001,.567+i%3*.012,pts[3][2]+.01],.01,brass);
 }
 cyl(o,.099,.098,.063,plum,0,.291,0,24);
 ball(o,.024,.024,.011,gold,0,.295,.095,12);
 cyl(o,.04,.025,.061,ink,0,-.032,0);
 pipe(o,[[0,.611,0],[0,.704,0],[.035,.755,0],[.105,.766,0],[.148,.72,0],[.137,.658,0]],.03,gold,10,25);
 o.rotation.z=1.506;o.rotation.y=.19;return root;
}
export function bow(){
 const o=group();
 // Folded shiny gift ribbon with a tucked center and two swallow tails.
 for(let k=0;k<2;k++){
  const n=k?5:8;
  for(let j=0;j<n;j++){
   const loop=group(o,0,.079+k*.062,0);
   loop.rotation.y=(j+.32*k)*tau/n;
   const g=new T.PlaneGeometry(.11,.125,2,19),{position:p,uv}=g.attributes;
   for(let i=0;i<p.count;i++){
    const u=uv.getX(i)-.5,a=uv.getY(i)*tau;
    const spread=(1-Math.cos(a))*.5;
    const width=.124*(.41+spread);
    p.setXYZ(i,u*width,.082*Math.sin(a)+.059*spread+u*.038*Math.cos(a),
     .021+spread*(k?.135:.26)+.034*u*Math.sin(a));
   }
   g.computeVertexNormals();
   mesh(loop,g,mat(j%2?0xdb1a35:0xf33a4e,.254,.231,{side:T.DoubleSide}));
  }
 }
 const tie=ring(o,.057,.021,red,0,.21,0,19,7);tie.rotation.y=.17;
 ball(o,.04,.034,.049,brass,0,.183,0,12);
 return o;
}
