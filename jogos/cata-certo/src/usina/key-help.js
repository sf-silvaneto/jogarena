import {readProgress,saveProgress} from './progress.js';

// The number lesson has its own completion flag. An old v3 shortcut count,
// a previous tip dismissal or a touch session cannot complete the exercise.
export function keyHelp(touch){
 const storageKey='cata-certo.input';
 const tip=document.getElementById('keyTip');
 let quick=0,drags=0,dismissed=false,completed=false,reminded=false,remaining=0;
 const saved=readProgress(storageKey);
 if(Number.isInteger(saved?.quick))quick=Math.max(0,Math.min(5,saved.quick));
 completed=saved?.completed===true;
 if(completed){
  if(Number.isInteger(saved.drags))drags=Math.max(0,Math.min(5,saved.drags));
  dismissed=saved.dismissed===true;
  reminded=saved.reminded===true;
 }
 function save(){
  saveProgress(storageKey,{quick,drags,dismissed,completed,reminded});
 }
 function update(active,dt=0){
  remaining=active?Math.max(0,remaining-dt):0;
  if(tip.hidden===(remaining>0))tip.hidden=!remaining;
 }
 tip.onclick=()=>{dismissed=true;update(false);save()};
 function complete(){
  completed=true;drags=0;dismissed=reminded=false;save();
 }
 function record(method,correct){
  const before=drags,previous=quick;
  if(method==='keys'||method==='tap'||method==='skip'){
   if(correct&&quick<5)quick++;
   if(!touch){drags=0;remaining=0}
  }else if(method==='place'&&!touch&&completed){
   drags=Math.min(5,drags+1);
   if(drags===5&&!reminded){
    // Retire on display, including a reload before the player dismisses it.
    reminded=true;remaining=4.5;
   }
  }
  if(before!==drags||previous!==quick){update(true);save()}
 }
 function reset(){
  quick=drags=0;dismissed=completed=reminded=false;update(false);save();
 }
 function useTouch(){touch=true;update(false)}
 return {record,update,reset,complete,useTouch,get pending(){return !touch&&!completed},
  get hints(){return !touch&&quick<5},
  get fingers(){return !touch&&quick<5&&drags>=3&&!reminded},
  state:()=>({quick,drags,dismissed,completed,reminded,touch})};
}
