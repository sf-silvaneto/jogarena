// The same fullscreen control is available before a shift and at break.
// Browsers which do not offer element fullscreen just use the whole
// dynamic viewport. Never require it to play.
export function fullscreenButtons(){
 const root=document.documentElement;
 if(!document.fullscreenEnabled||!root.requestFullscreen||!document.exitFullscreen)return;
 const corners=['M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5','M4 9h5V4m6 0v5h5M4 15h5v5m11-5h-5v5'];
 const buttons=[];
 function reflect(){
  const on=!!document.fullscreenElement;
  for(const button of buttons){
   const label=on?'Sair da tela cheia':'Tela cheia';
   button.setAttribute('aria-label',label);
   button.setAttribute('aria-pressed',String(on));
   button.title=label;
   button.innerHTML='<svg aria-hidden="true" class="mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+corners[+on]+'"/></svg>';
   if(!button.classList.contains('round'))button.append(on?'Sair':'Tela cheia');
  }
 }
 for(const parent of ['#start .controls','#pause .pauseTools']){
  const button=document.createElement('button');
  button.type='button';button.className='fullScreen '+(buttons.length?'secondary':'instrument round');
  button.addEventListener('click',async()=>{
   try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await root.requestFullscreen();
   }catch{
    // Some in-app browsers advertise fullscreen but reject its use.
    // Keep the surrounding controls and the visible station usable.
    reflect();
   }
  });
  document.querySelector(parent).appendChild(button);
  buttons.push(button);
 }
 reflect();
 document.addEventListener('fullscreenchange',reflect);
}

// Continue a short stroke to the middle of the openings. Aim with the
// displacement from first contact so a thumb can cover the piece off
// center. No category knowledge or velocity guess enters the decision.
export function aimSwipe(start,point,zones,bins){
 const dx=point.x-start.x,dy=point.y-start.y;
 // A lower-lane piece can have just 20 px of rubber below it. Make the
 // arrow appear before the lip even there. Ignore little sideways nudges.
 const room=zones.lip-start.y;
 const down=Math.min(24,Math.max(9,zones.middle*.043),Math.max(6,room*.44));
 const stroke=Math.min(21,Math.max(15,zones.middle*.061),Math.max(10,room*.68));
 if(dy<down||Math.hypot(dx,dy)<stroke||point.y>=zones.lip)return null;
 const at=start.x+dx*(zones.middle-start.y)/dy;
 const u=(at-zones.center)/zones.pitch(zones.middle)+2;
 if(start.aim&&Math.abs(u-bins.indexOf(start.aim))<.61)return start.aim;
 return bins[Math.min(4,Math.max(0,Math.round(u)))];
}

// This cursor and the lit rim are both latched by the submitted frame.
// Keeping it off the moving object also leaves the aim visible behind
// a thumb, including on the dark cart.
export function phoneGuide(){
 const root=document.getElementById('game');
 const tip=document.createElement('div');
 tip.id='swipeTip';tip.className='hud instrument';tip.hidden=true;
 tip.innerHTML='<b>Arraste</b> até a caçamba ou <b>toque</b> nela';
 const arrow=document.createElement('div');
 arrow.className='hud';arrow.id='swipeArrow';arrow.hidden=true;
 arrow.innerHTML='<svg viewBox="0 0 44 36" aria-hidden="true"><path d="m6 9 16 16L38 9" stroke="#122d28" stroke-width="10"/></svg>';
 root.append(tip,arrow);
 function draw(teach,target){
  if(tip.hidden===teach)tip.hidden=!teach;
  if(!target){if(!arrow.hidden)arrow.hidden=true;return}
  arrow.style.transform='translate('+target[0]+'px,'+target[1]+'px) translate(-50%,-47%)';
  arrow.hidden=false;
 }
 return {draw};
}
