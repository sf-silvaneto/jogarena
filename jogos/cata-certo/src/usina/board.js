import {DAYS} from './shifts.js';
import {debugMode} from './progress.js';
import {mark} from './marks.js';

const $=id=>document.getElementById(id);
const lock='<svg class="mark lock" aria-label="Trancado" viewBox="0 0 24 24" fill="none">'+
 '<path d="M6.6 10V8a5.4 5.4 0 1 1 10.8 0v2" stroke="currentColor" stroke-width="3"/>'+
 '<rect fill="currentColor" x="4" y="9" width="16" height="13" rx="3"/>'+
 '<path d="M12 14v3" stroke="#ffeac3" stroke-width="3" stroke-linecap="round"/></svg>';
const calendar='<svg class="mark" aria-hidden="true" viewBox="0 0 24 24" fill="none">'+
 '<rect x="2" y="4" width="20" height="18" rx="3" fill="#ffe5a6"/><path stroke="#d98031" stroke-width="3" d="M2 8h20"/>'+
 '<path stroke="#ffcb58" stroke-linecap="round" stroke-width="3" d="M7 3v3m10-3v3"/>'+
 '<path d="m7 15 3 3 7-6" stroke="#23634a" stroke-width="2.7" stroke-linejoin="round"/></svg>';
export function awardStars(n){
 return '<span class="medals" role="img" aria-label="'+n+' de 3 estrelas">'+[0,1,2].map(i=>
  '<span class="'+(n>i?'earned':'empty')+'">'+mark('star')+'</span>').join('')+'</span>';
}
export function board(s,career,start,reset,refresh){
 const modal=$('shifts'),confirm=$('resetConfirm'),grid=$('shiftGrid');
 const heroes=['can','mug','tallboy','aa','duck','wrapping','keyboard','trophy'];
 let opener=null;
 const show=(panel,on)=>{
  if(on){
   opener=document.activeElement;
   s.dialog=panel.id;document.body.classList.add('choosing');
  }else{
   s.dialog=null;document.body.classList.remove('choosing');
   opener?.focus({preventScroll:true,focusVisible:false});opener=null;
  }
  panel.classList.toggle('hide',!on);
 };
 function close(){if(s.dialog)show($(s.dialog),false)}
 function open(){
  if(s.dialog||s.bookOpen||s.running&&!s.paused)return;
  const {rank,stars,next,high}=career.status();
  $('rank').textContent=rank;
  $('starTotal').innerHTML=mark('star')+stars.reduce((a,b)=>a+b,0)+' / 21';
  $('rosterNote').textContent=debugMode?'Teste · todos os turnos abertos.':
   s.paused?'Escolha um turno para recomeçar.':next===8?'O modo sem fim está aberto. Seu recorde é '+high.toLocaleString('pt-BR')+'.':'Ganhe uma estrela para abrir o próximo turno.';
  grid.innerHTML=DAYS.map(({n,title,label,district,twist,day})=>{
   const locked=!career.canPlay(n),cur=n===(debugMode&&s.shiftN||next),endless=n===8;
   const heading=debugMode?(endless?'Turno 8':'Turno '+n+' · '+day):(endless?'GALPÃO 3':label);
   const state=locked?'locked':cur?'due':'done';
   const bottom=locked?lock:endless?'<b class="infinite">∞</b>':cur?'Começar '+mark('arrow'):awardStars(stars[n-1]);
   const alt=locked?'Trancado':cur||endless?'Começar':stars[n-1]+' estrelas';
   return '<button type="button" data-day="'+n+'" class="'+state+'" aria-label="'+(debugMode?heading:label)+', '+title+', '+district+'. '+twist+'. '+alt+'"'+(locked?' disabled':'')+'>'+
    '<small>'+heading+'</small><span class="model"><img alt="" draggable="false" data-portrait="'+heroes[n-1]+'"></span>'+
    '<strong>'+title+'</strong><span class="hood">'+(endless?'5 erros':district)+'</span><span class="outcome">'+bottom+'</span></button>';
  }).join('');
  // Previously photographed portraits are resolved by the render pass.
  show(modal,true);refresh();
  grid.querySelector('.due').focus({preventScroll:true,focusVisible:false});
 }
 grid.addEventListener('click',e=>{
  const tile=e.target.closest('[data-day]');
  if(!tile||tile.disabled)return;
  const n=Number(tile.dataset.day);
  if(!career.canPlay(n))return;
  close();start(n);
 });
 for(const b of document.querySelectorAll('.openBoard')){
  b.innerHTML=calendar+'Turnos';b.onclick=open;
 }
 $('closeBoard').innerHTML=mark('close');
 $('closeBoard').onclick=close;
 $('resetProgress').onclick=()=>{
  show(confirm,true);$('cancelReset').focus({preventScroll:true,focusVisible:false});
 };
 $('cancelReset').onclick=close;
 $('confirmReset').onclick=()=>{close();reset()};
 for(const d of [modal,confirm])d.onclick=e=>{if(e.target===d)close()};
 document.addEventListener('keydown',e=>{
  if(!s.dialog)return;
  if(e.key==='Escape'||e.key.toLowerCase()==='p'){
   e.stopImmediatePropagation();e.preventDefault();close();
  }
  const active=$(s.dialog);
  if(e.key==='Tab'){
   const controls=active.querySelectorAll('button:enabled');
   const first=controls[0],last=controls[controls.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
   if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
  if(s.dialog==='shifts'&&e.key.startsWith('Arrow')){
   const n=Number(document.activeElement?.dataset.day);
   const columns=matchMedia('(max-aspect-ratio: 19/20)').matches?2:4;
   const d={ArrowUp:-columns,ArrowDown:columns,ArrowLeft:-1,ArrowRight:1}[e.key];
   const tile=grid.querySelector('[data-day="'+(n+d)+'"]:enabled');
   if(tile){e.preventDefault();tile.focus()}
  }
 },true);
 return {close,open};
}
