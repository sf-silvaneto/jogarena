import {V,smooth} from './kit.js';
import {CY,CZ0,CZ1} from './carts.js';
import {footprint} from './placement.js';
import {animate} from './crew/acting.js';

// Three practice pieces on the stopped line. The exercise owns only its
// sample, Lupe's pose and the cues. The truck, grade, mastery and clock
// stay exactly where they were until the last throw has landed.
const pieces=['can','pet','paper'];
const names=['Metal','Plástico','Papel'];
export function keyLesson({items,carts,crew,view,camera,project,spawn,remove,placeContact,lesson,sound,shortcuts}){
 const panel=document.getElementById('keyLesson'),message=document.getElementById('keyMessage');
 const words=message.querySelector('p'),steps=message.querySelectorAll('i');
 const lupe=crew.lupe;
 let index=0,phase='idle',item=null,seconds=0,oldPose,oldAction,deck,place;
 function position(){
  if(!item)return;
  const [x,y]=project(item.obj.position);
  const projectCart=project(V(.55,CY,CZ0));
  const unit=project(item.obj.position.clone().add(V(1,0,0)))[0]-x;
  const style=panel.style;
  style.setProperty('--line',projectCart[1]+'px');
  style.setProperty('--spot-x',x+'px');style.setProperty('--spot-y',y+'px');
  style.setProperty('--spot-w',unit*view.size*1.13+'px');
  style.setProperty('--spot-h',unit*view.size*(.65+.26*view.amount)+'px');
  if(phase==='press'){
   const teacher=lupe.root.localToWorld(V(0,1.83,.18)).project(camera);
   style.setProperty('--teacher-x',(teacher.x+1)*50+'%');
   style.setProperty('--teacher-y',(1-teacher.y)*panel.clientHeight*.5+'px');
   style.setProperty('--teacher-width',unit*lupe.root.scale.x*1.77+'px');
   style.setProperty('--teacher-height',unit*lupe.root.scale.x*.91+'px');
   animate(lupe,0,0);
   lesson.update(0,.18,{item,t:.55},null,null,true,camera,false,items,false);
  }
 }
 function stage(){
  phase='press';seconds=0;
  const bin=carts[index];
  item=spawn(pieces[index],place,0);
  item.practice=true;
  item.obj.rotation.y=[-.24,-.38,.24][index];
  item.obj.position.z=.08;
  footprint(item);placeContact(item);
  if(item.hint){
   item.hint.position.set(place,item.obj.position.y-item.size.y*.5+.021,.08);
   item.hint.rotation.y=item.obj.rotation.y;
  }
  crew.react('point',{cat:bin.cat,index,x:bin.x,fingers:index+1});
  // Hold the fully articulated count indefinitely, including on a slow GPU.
  animate(lupe,0,.64);
  deck.update(true,item,true,0,view);
  lesson.update(.24,.18,{item,t:.31},null,null,true,camera,false,items,false);
  words.replaceChildren('Aperte ',document.createElement('kbd'),' para mandar para ',document.createElement('b'));
  words.querySelector('kbd').textContent=index+1;
  words.querySelector('b').textContent=names[index];
  steps.forEach((s,j)=>s.className=j<index?'done':j===index?'current':'');
  message.classList.remove('nudge');
  position();
  sound.play('teach');
 }
 function start(keys){
  deck=keys;index=0;
  oldPose=lupe.pose;oldAction=lupe.action;
  // Choose a clear patch near center without moving a single delivery.
  let best=-Infinity;
  for(let n=0;n<=20;n++){
   const x=.55+.25*(n-10);
   let gap=1.24;
   for(const it of items)if(it.state==='belt')gap=Math.min(gap,Math.abs(x-it.obj.position.x)-it.rx*view.size);
   const fit=gap-Math.abs(x-.55)*.125;
   if(fit>best){best=fit;place=x}
  }
  sound.motion(0);
  document.body.classList.add('key-training');
  panel.hidden=false;stage();
 }
 function answer(key){
  if(phase!=='press')return false;
  if(key!==String(index+1)){
   message.classList.remove('nudge');void message.offsetWidth;message.classList.add('nudge');
   return false;
  }
  const bin=carts[index];
  phase='sending';seconds=0;
  item.state='fly';item.fly={method:'keys',t:0,from:item.obj.position.clone(),to:V(bin.x,CY-.35,(CZ0+CZ1)*.5)};
  if(item.hint)item.hint.visible=false;
  item.ao.visible=false;
  deck.update(true,null,false,0,view);
  lesson.update(0,0,{item:null,t:0},null,null,true,camera,false,[],false);
  message.classList.remove('nudge');
  steps[index].className='done';
  sound.unlock();sound.play('swish');
  if(index===2)shortcuts.complete();
  return true;
 }
 function tick(dt){
  if(phase==='press')return;
  seconds+=dt;
  if(phase==='sending'){
   const f=item.fly,o=item.obj,t=f.t=Math.min(1,seconds/.345);
   o.position.lerpVectors(f.from,f.to,smooth(t));
   o.position.y+=.78*Math.sin(t*Math.PI);
   o.rotation.x=.56*Math.sin(t*Math.PI);
   o.scale.setScalar(1-.26*smooth(t));
   position();
   if(t<1)return;
   sound.play('land',{type:item.type});
   remove(item);item=null;
   if(index<2){index++;stage();return}
   phase='success';seconds=0;
   lesson.update(.34,0,{item:null,t:0},null,null,true,camera,false,[],false);
   crew.react('nod');
   message.classList.add('success');
   words.textContent='Isso! Pelo teclado é mais rápido.';
   sound.play('streak');
  }else if(phase==='success'){
   animate(lupe,seconds,dt);
   if(seconds>=1.12)stop();
  }
 }
 function stop(){
  if(phase==='idle')return;
  if(item)remove(item);
  item=null;phase='idle';seconds=0;
  lupe.pose=oldPose;lupe.action=oldAction;lupe.dirty=true;
  panel.hidden=true;message.classList.remove('success','nudge');
  document.body.classList.remove('key-training');
 }
 function state(){
  const active=phase!=='idle';
  return {active,phase,step:active?index+1:0,key:phase==='press'?index+1:null,
   completed:shortcuts.state().completed};
 }
 return {start,answer,tick,stop,state,position,get active(){return phase!=='idle'},
  get waiting(){return phase==='press'},get target(){return phase==='press'?item:null}};
}
