import {group,block,mat,paint,flat,plane,rounded,gradient,cyl,batch,rng,blob} from './kit.js';

// The wider devices see past the bins on either side of the workstation,
// and the taller ones see the anti-slip sill just under the cart wheels.
export function apron(bank){
 const frame=group(bank);
 const metal=mat(0x756a62,.5,.52), rim=mat(0xb2a695,.35,.44),base=mat(0x283b3f,.43,.36);
 const dark=mat(0x26211e,.7,.2),sun=mat(0xe2ab4a,.4,.3);
 block(frame,14,.23,2.51,.035,dark,.55,-.11,2.2,1);
 block(frame,11,.78,.094,.006,mat(0x201715),.55,.39,3.271,1);
 const r=rng(669);
 const tex=paint(512,512,(c,w,h)=>{
  const cell=64;
  c.fillStyle=gradient(c,0,0,w,h,'#35322e','#494542','#353330');c.fillRect(0,0,w,h);
  for(let i=-1;i<10;i++)for(let j=-1;j<9;j++){
    c.save();c.translate(i*cell+(j%2)*32,j*cell);
    c.rotate((i+j)%2?.785:-.785);
    for(const [y,col] of [[-2,'#211d1b'],[2,'#746f64'],[0,'#433f3c']])rounded(c,-23,y-6,46,12,6,col);
    c.restore();
  }
  for(let i=0;i<14000;i++){
    c.fillStyle=r()>.5?'#100e0d1a':'#b8ab8d16';c.fillRect(r()*w,r()*h,2,2);
  }
 },true);
 tex.repeat.set(10,3);
 const step=plane(frame,14,4.2,mat(0xaaa5a3,.69,.13,{map:tex,bumpMap:tex,bumpScale:.007}),.55,-.026,5.59);
 step.rotation.x=-Math.PI/2;
 block(frame,14,.139,.116,.021,metal,.55,-.056,3.459);
 block(frame,14,.026,.064,.009,sun,.55,-.014,3.577);
 block(frame,14,.018,.025,.005,dark,.55,-.016,3.66,1);
 for(const s of [-1,1]){
  const x=.55+s*5.51;
  block(frame,3.794,.862,2.33,.056,base,x,.387,2.27);
  block(frame,3.773,.043,2.244,.019,metal,x,.817,2.26);
  block(frame,3.764,.021,.058,.008,rim,x,.825,3.356,1);
  block(frame,3.77,.036,.094,.014,dark,x,.702,3.422);
  block(frame,3.6,.385,.103,.046,dark,x,.395,3.405);
  for(let k=0;k<3;k++)block(frame,3.59,.046,.126,.02,base,x,.5-.1*k,3.398,1);
  for(let j=0;j<3;j++){
   const q=.55+s*(3.824+j*1.172);
   block(frame,.017,.015,2.2,.006,dark,q,.837,2.26,1);
   block(frame,.013,.015,2.2,.006,rim,q+s*.017,.837,2.26,1);
   for(const z of [1.29,3.202]){
    cyl(frame,.048,.05,.01,dark,q+s*.104,.84,z,12);
    cyl(frame,.036,.035,.018,rim,q+s*.104,.844,z,6);
   }
   // Recessed grips in the removable end panels.
   for(let k=0;k<5;k++){
    const gx=q+s*(.263+k*.112);
    block(frame,.063,.025,.51,.012,dark,gx,.827,2.317,1);
    block(frame,.051,.025,.496,.012,metal,gx+s*.003,.834,2.311,1);
   }
  }
  const edge=blob(frame,.552,3.92,.55+s*3.666,.845,2.276,.511);
  edge.renderOrder=1;
 }
 batch(frame);
}
