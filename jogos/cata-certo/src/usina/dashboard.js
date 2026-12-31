import {mark} from './marks.js';
import {DAYS,grade,multiplier} from './shifts.js';
import {findKeys} from './portraits.js';

const $=id=>document.getElementById(id);
const set=(id,text)=>{
 const el=$(id);
 if(el.textContent!==String(text))el.textContent=text;
};
const duration=sec=>Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
const remaining=s=>Math.max(0,Math.ceil(s.dur-s.t-1e-7));
export function dashboard(){
 const time='<span title="Tempo restante">'+mark('timer')+'<span class="sr">Tempo restante </span><b id="time">2:00</b></span>';
 const life='<span id="lifeBar" hidden><b class="lives">'+('<i></i>'.repeat(5))+'</b></span>';
 const meter=(icon,id,label,value,extra='')=>
  '<span title="'+label+'">'+mark(icon)+'<span class="sr">'+label+' </span><b id="'+id+'">'+value+'</b>'+extra+'</span>';
 $('hudL').innerHTML=time+life+meter('star','score','Pontos','0','<b id="combo">×1</b>')+
  meter('sorted','purity','Certos de primeira','100%')+meter('book','finds','Achados do turno','0/'+findKeys.length);
 $('route').innerHTML=mark('truck')+'<span><small id="number"></small><b id="district"></b></span>';
 $('pausar').innerHTML=mark('pause');
 $('resumeBtn').innerHTML=mark('play')+'Voltar ao turno';
 const sign=$('route'),clock=$('time'),combo=$('combo'),lifeBar=$('lifeBar');
 let tick=-1,boost=1,lastLife=-1;
 combo.onanimationend=()=>combo.classList.remove('boost');
 function update(s,force=false){
  if(s.t===tick&&!force)return;
  tick=s.t;
  clock.parentElement.hidden=s.endless;
  lifeBar.hidden=!s.endless;
  if(s.endless){
   if(s.lives!==lastLife||force){
    lastLife=s.lives;
    const label=s.lives+(s.lives===1?' vida':' vidas');
    lifeBar.title=label;lifeBar.setAttribute('aria-label',label);
    [...lifeBar.firstElementChild.children].forEach((el,i)=>el.classList.toggle('lost',i>=s.lives));
   }
  }else{
   const left=remaining(s);
   set('time',duration(left));clock.classList.toggle('closing',left<=10);
  }
  set('score',s.score);
  set('purity',grade(s).percent+'%');
  set('finds',s.finds.size+'/'+findKeys.length);
  const m=multiplier(s.streak);
  if(boost!==m||force){
   combo.classList.toggle('boost',m>boost);
   combo.classList.toggle('hot',m>1);
   set('combo','×'+m);boost=m;
  }
  const day=DAYS[s.shiftN-1],rushing=s.rushLeft>0;
  set('number',day.label.toUpperCase());
  if(!rushing)set('district',day.district);
  sign.classList.toggle('rush',rushing);
  if(force)sign.title=day.title+' · '+day.twist;
 }
 function pause(on,s){
  document.body.classList.toggle('interrupted',on);
  $('pause').classList.toggle('hide',!on);
  if(!on)return;
  const day=DAYS[s.shiftN-1];
  $('pausePlace').innerHTML=mark('truck')+day.label.toUpperCase()+' / '+day.district.toUpperCase();
  const time=s.endless?s.lives+(s.lives===1?' vida':' vidas'):mark('timer')+duration(remaining(s));
  $('pauseStats').innerHTML='<span>'+time+'</span><span>'+mark('star')+s.score+'</span><span>'+
   mark('book')+s.finds.size+'/'+findKeys.length+'</span>';
  $('resumeBtn').focus({preventScroll:true,focusVisible:false});
 }
 // One face on the hanging sign. A jam takes precedence, then an escape,
 // then the rush. Return interrupted captions their full remaining time.
 const toast=$('toast');
 let showing='',battery='',batteryT=0,escapeCost=0,stopCost=0;
 function clearNotice(){
  showing=battery='';batteryT=0;
  toast.className='hud';toast.textContent='';
 }
 function escaped(name,cost){battery=name;batteryT=2.6;escapeCost=cost}
 function stopped(cost){stopCost=cost}
 function notice(s,dt,card){
  const halted=s.stop>0,duration=DAYS[s.shiftN-1]?.rushLength||10;
  const rush=s.rushLeft>0&&(!card||s.rushLeft>duration-1.84);
  const key=halted?'jam':batteryT>0?battery:rush?'rush':'';
  // Keep the district on the truck. Only move the rush callout there
  // when the main sign has to carry a fact, a find or a safety warning.
  if(s.rushLeft>0)set('district',key==='rush'?DAYS[s.shiftN-1].district:'CORRE!');
  if(!key){
   if(showing)clearNotice();
   return false;
  }
  if(showing!==key){
   showing=key;
   toast.className='hud on '+(halted?'jam':key==='rush'?'rush':'escape');
   const points='<em>'+mark('star')+(halted?stopCost:escapeCost)+'</em>';
   toast.innerHTML=halted?
    mark('jam')+'<div><b>Esteira parada</b><span id="restartTime"></span></div>'+points+'<i aria-hidden="true"></i>':
    key==='rush'?'<b>CORRE!</b><i aria-hidden="true"></i>':
    mark('escape')+'<div><b>'+battery+'</b><span>Foi para a prensa</span></div>'+points;
  }
  if(halted){
   set('restartTime','Volta em '+Math.max(1,Math.ceil(s.stop-1e-7))+' s');
   toast.style.setProperty('--remaining',String(s.stop/3));
  }else if(key==='rush')toast.style.setProperty('--remaining',String(s.rushLeft/duration));
  else batteryT-=dt;
  return true;
 }
 return {update,pause,clearNotice,escaped,stopped,notice};
}
