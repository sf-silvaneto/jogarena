import {truck} from './truck.js';
import {approach} from './approach.js';
import {credit,locationPlate} from './hauler.js';
import {letters} from './type.js';
import {touchEntry} from './touch-entry.js';

// The play button is live before WebGL loads. If the player chooses
// to start right away, the clock waits for the first frame of the belt.
document.getElementById('start').setAttribute('aria-label','Cata-Certo, '+credit);
const args=new URLSearchParams(window.CATA?.opcoes??'');
const touch=touchEntry(args);
const gate=document.getElementById('arrival');
let monitor;
const start=document.getElementById('goBtn');
const opening=window.presortOpening={
 requested:false,ctx:null,touch,
 progress(value){
  const meter=document.getElementById('loadBar');
  if(!touch.active||!meter)return;
  meter.setAttribute('aria-valuenow',value);
  meter.firstChild.style.width=value+'%';
 },
 enter(){
  if(opening.requested)return;
  opening.requested=true;
  try{
   if(localStorage.getItem('cata-certo.muted')!=='1'){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(Context){
      opening.ctx=new Context({latencyHint:'interactive'});
      opening.ctx.resume().catch(()=>{});
    }
   }
  }catch{}
  gate.classList.add('rolling');
  start.setAttribute('aria-busy','true');
  start.lastChild.nodeValue='Começando…';
 },
 done(){
  if(!gate.isConnected)return;
  opening.progress(100);
  document.getElementById('loadBar').remove();
  document.body.classList.remove('arriving');
  monitor?.disconnect();gate.remove();
  // Free the large approach canvases even while the opening API survives.
  if(touch.active)for(const c of gate.querySelectorAll('canvas'))c.width=c.height=0;
  start.removeAttribute('aria-busy');
  start.lastChild.nodeValue='Começar turno';
  performance.mark('station-shown');
 }
};
if(args.has('clean')||args.has('manual')&&!args.has('arrival')){
 opening.done();
}else{
 const outlines=letters.map(([d,x])=>'<path fill-rule="evenodd" transform="translate('+x+' 0)" d="'+d+'"/>').join('');
 const sign='<div id="gateSign"><svg viewBox="0 0 836 144" aria-hidden="true"><g fill="#fff3ce" stroke="#fff4cf" stroke-linejoin="round" stroke-width="2">'+outlines+'</g></svg>'+
  '<canvas width="1660" height="196"></canvas></div>';
 gate.innerHTML='<canvas></canvas>'+sign+'<div class="arrivalRoad">' +truck()+'</div>';
 locationPlate(gate.querySelector('#gateSign canvas').getContext('2d',touch.active?{willReadFrequently:true}:{}));
 const bay=gate.querySelector('canvas');
 const resize=()=>approach(bay,gate.clientWidth,gate.clientHeight);
 monitor=new ResizeObserver(resize);monitor.observe(gate);
 resize();
 start.onclick=opening.enter;
 performance.mark('start-available');
}
