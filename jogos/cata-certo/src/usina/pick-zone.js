import * as T from 'three';
import {plane,flat,paint,group,V} from './kit.js';
import {BELT_Y} from './line.js';
import {CZ1} from './carts.js';

// Pointer and keyboard acquisition use the same painted stretch of rubber.
export const ENTER=-3.46,EXIT=3.10;
export function inReach(it){
 return it?.state==='belt'&&it.obj.position.x>=ENTER&&it.obj.position.x<=EXIT;
}
export function nextPick(items){
 let choice=null;
 for(const it of items){
  if(!inReach(it)||it.skipped)continue;
  if(!choice||it.obj.position.x>choice.obj.position.x)choice=it;
 }
 return choice;
}
export function pickZone(belt,boxes,project,trigger,touch){
 const g=group(belt);g.visible=false;
 const zone=paint(1152,512,(c,w,h)=>{
  c.fillStyle='#ffdd630e';c.fillRect(12,14,w-24,h-28);
  c.shadowColor='#ffbf37';c.shadowBlur=16;c.strokeStyle='#ffe590';
  c.lineWidth=6;c.lineJoin='round';c.lineCap='round';
  // Soft corners and short terminal arrows leave the rubber visible.
  for(let i=0;i<2;i++){
   c.save();
   if(i){c.translate(w,0);c.scale(-1,1)}
   c.beginPath();c.moveTo(128,23);c.lineTo(22,23);c.lineTo(22,111);
   c.moveTo(22,h-111);c.lineTo(22,h-23);c.lineTo(128,h-23);c.stroke();
   c.lineWidth=4;c.setLineDash([14,21]);c.beginPath();c.moveTo(22,126);c.lineTo(22,h-126);c.stroke();
   c.setLineDash([]);c.lineWidth=4;
   c.beginPath();c.moveTo(128,23);c.lineTo(w*.5,23);c.moveTo(128,h-23);c.lineTo(w*.5,h-23);c.stroke();
   c.restore();
  }
 });
 const label=paint(512,88,(c,w,h)=>{
  c.fillStyle='#583c23';c.beginPath();c.roundRect(0,0,w,h,22);c.fill();
  c.fillStyle='#ffe599';c.beginPath();c.roundRect(5,5,w-10,h-10,18);c.fill();
  c.font='900 55px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#362e22';c.fillText('ALCANCE',w*.5,48);
  c.fillStyle='#88613a';for(const x of [36,w-36]){c.beginPath();c.arc(x,44,6,0,7);c.fill()}
 });
 const badge=plane(g,1.26,.216,flat(0xffffee,{map:label,alphaTest:.29}),(ENTER+EXIT)/2,1.018,-.968);
 badge.rotation.x=-.219;
 const spotlight=paint(256,256,(c,w,h)=>{
  const r=c.createRadialGradient(128,128,20,128,128,128);
  r.addColorStop(0,'#fffacaac');r.addColorStop(.46,'#ffe67a71');r.addColorStop(.72,'#ffca431c');r.addColorStop(1,'#ffec6100');
  c.fillStyle=r;c.fillRect(0,0,w,h);
 });
 function decal(map,w,h,y){
  const mesh=plane(g,w,h,flat(0xffffff,{map,transparent:true,depthWrite:false}),0,BELT_Y+y,0);
  mesh.rotation.x=-Math.PI/2;mesh.receiveShadow=false;return mesh;
 }
 // The stroke is inset 22 pixels at either end of this 1152px texture.
 const frame=decal(zone,(EXIT-ENTER)*1152/(1152-44),1.955,.006);
 frame.position.x=(ENTER+EXIT)/2;
 const pool=decal(spotlight,1,1,.016);
 // The background pass clears this stencil each frame. The enlarged back
 // faces of hollow cans and cups can sit IN FRONT of the original label.
 // Draw the border only outside the real silhouette, including clear PET.
 const mask=flat(0xffffff,{colorWrite:false,transparent:true,depthWrite:false,
  depthTest:false,side:T.DoubleSide,forceSinglePass:true,
  stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp});
 const gold=flat(0xffe883,{side:T.BackSide,transparent:true,depthWrite:false,opacity:.975,
  stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc});
 const deck=document.createElement('div');
 deck.id='keyDeck';deck.className=touch?'hud tapped':'hud';document.getElementById('game').appendChild(deck);
 const caps=boxes.map((bin,i)=>{
  const cap=document.createElement('button');
  cap.type='button';cap.textContent=i+1;
  cap.setAttribute('aria-label',(i+1)+' · '+bin.label);
  cap.setAttribute('aria-keyshortcuts',(i+1)+' '+'ASDFG'[i]);
  cap.onpointerdown=e=>{
   if(e.isPrimary&&e.button===0){e.preventDefault();trigger(i,e)}
  };
  // A native button activation from a keyboard or assistive technology.
  cap.onclick=e=>{if(e.detail===0)trigger(i,e)};
  deck.appendChild(cap);return cap;
 });
 let shell=null,focus=null,target=null,signal=false;
 function position(){
  if(touch||deck.hidden)return;
  const bottom=deck.clientHeight||document.getElementById('game').clientHeight;
  const height=caps[0].offsetHeight;
  for(const [i,box] of boxes.entries()){
   const lab=box.lab,x0=box.x+lab.position.x;
   const [x,y]=project(V(x0,lab.scale.y>1?.054:.246,CZ1));
   // A portrait desktop gets the taller two-line cart signs, too.
   const [,base]=project(V(x0,lab.position.y-lab.scale.y*.202,CZ1-.021));
   const safeY=Math.min(Math.max(y,base+height*.706),bottom-height*.81);
   caps[i].style.left=x+'px';caps[i].style.top=safeY+'px';
  }
 }
 function update(active,item,hint,clock,view,count=false){
  if(active!==g.visible){
   g.visible=active;deck.hidden=!active;
   if(active)position();
  }
  if(!active)item=null;
  if(focus!==item){
   shell?.removeFromParent();shell=null;
   focus=item;
   if(item){
    // Reuse the prop's geometry and the main pass. Never copy textures.
    shell=new T.Group();
    item.obj.updateWorldMatrix(true,true);
    const outline=group(shell);
    const local=item.obj.matrixWorld.clone().invert();
    item.obj.traverse(m=>{
     if(!m.isMesh||m.material.opacity<.21)return;
     const child=new T.Mesh(m.geometry,gold);
     child.matrixAutoUpdate=false;
     child.matrix.multiplyMatrices(local,m.matrixWorld);
     child.renderOrder=3;outline.add(child);
     const inner=new T.Mesh(m.geometry,mask);
     inner.matrixAutoUpdate=false;inner.matrix.copy(child.matrix);
     inner.renderOrder=2;shell.add(inner);
    });
    const d=item.size,e=.068+.045*view.amount;
    shell.rotation.set(0,0,0);shell.position.set(0,0,0);
    outline.scale.set(1+e/d.x,1+e/d.y,1+e/d.z);
    item.obj.add(shell);
   }
  }
  badge.scale.set(1+.44*view.amount,1+.45*view.amount,1);
  // Put the plate on the upper rail, above a long lesson arc.
  badge.position.y=1.433-.316*view.amount;
  pool.visible=!!item;
  if(item){
   const p=item.obj.position;
   pool.position.x=p.x;pool.position.z=p.z;
   pool.scale.set(Math.max(1.27,2*item.rx+.877)*view.size,1.54,1);
   pool.material.opacity=.87+.126*Math.sin(clock*6.65);
  }
  const key=item&&hint&&!touch?item.cat:null;
  if(key!==target||signal!==count){
   target=key;signal=count;
   caps.forEach((cap,i)=>{
    const selected=boxes[i].cat===key;
    cap.classList.toggle('pulse',selected);
    cap.classList.toggle('signal',selected&&count);
   });
  }
 }
 deck.hidden=true;
 function useTouch(){touch=true;deck.classList.add('tapped')}
 return {update,position,frame,pool,useTouch};
}
