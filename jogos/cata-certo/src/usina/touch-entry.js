// This runs during the truck approach. A hybrid laptop may first be used
// with a mouse and then picked up mid-shift, even during Lupe's lesson.
export function touchEntry(args){
 const fixed=args.get('touch');
 const coarse=matchMedia('(pointer: coarse)');
 const html=document.documentElement;
 const input={active:false,change:null};
 function activate(){
  if(fixed==='0'||input.active)return;
  input.active=true;
  html.classList.add('touch');
  input.change?.();
 }
 if(fixed==='1'||coarse.matches)activate();
 if(fixed!=='0'){
  let pending=false;
  function firstTouch(e){
   if(input.active||pending)return;
   if(!e.target.closest?.('button')){activate();return}
   // On a hybrid, reflowing a button under the first finger can lose
   // its click. Switch at capture time on the already targeted click,
   // before the shift starts. Cover a cancelled press or drag-off too.
   pending=true;
   const options={once:true,capture:true,passive:true};
   const pointer=e.type==='pointerdown';
   addEventListener('click',activate,options);
   addEventListener(pointer?'pointercancel':'touchcancel',activate,options);
   addEventListener(pointer?'pointerup':'touchend',()=>setTimeout(activate,360),options);
  }
  coarse.addEventListener('change',e=>{if(e.matches)activate()});
  addEventListener('pointerdown',e=>{if(e.pointerType==='touch')firstTouch(e)},{capture:true,passive:true});
  addEventListener('touchstart',firstTouch,{once:true,capture:true,passive:true});
  for(const name of ['contextmenu','dragstart','selectstart','gesturestart','gesturechange']){
   document.addEventListener(name,e=>{if(input.active)e.preventDefault()},{passive:false});
  }
 }
 return input;
}
