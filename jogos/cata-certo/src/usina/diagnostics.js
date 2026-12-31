import {clipBuffer} from './clip.js';
import {DAYS} from './shifts.js';

// Constructed only on the explicit debug URL. All the evidence stays in
// the current tab until the player asks the browser for a pair of files.
export function diagnostics(canvas,state,jump){
 const box=document.createElement('aside');
 box.id='diagnostics';box.setAttribute('aria-label','Shift picker and input log');
 box.innerHTML=`<style>
  #diagnostics{position:fixed;top:calc(env(safe-area-inset-top) + .74vh);left:52%;transform:translateX(-50%);font:600 clamp(8.5px,min(.803vw,1.389vh),15px)/1.072 ui-monospace,Menlo,monospace;background:#102428ec;border:1px solid #97b9aa66;border-radius:.84em;padding:.49em .75em .64em;z-index:40;pointer-events:none;box-shadow:0 .42em 1.14em #100a133d;color:#e8f6eb;width:39.7em;max-width:calc(100vw - 2 * var(--edge) - env(safe-area-inset-left) - env(safe-area-inset-right));font-variant-numeric:tabular-nums}
  #diagnostics header{display:flex;align-items:center;gap:.64em;line-height:1}
  #diagnostics strong{font:800 1.1em system-ui;letter-spacing:.08em;color:#ffdda0}
  #diagnostics strong:before{display:inline-block;content:"";background:#ff7865;width:.69em;height:.69em;border-radius:50%;margin-right:.55em}
  #diagnostics small{color:#bbd3c7;font:inherit;font-size:.95em;margin-right:auto}
  #diagnostics button{pointer-events:auto;color:#152b28;background:#ffcf68;border-radius:.54em;font:800 1.16em system-ui;padding:.39em .83em}
  #diagnostics button:active{background:white}
  #debugShifts{display:grid;grid-template-columns:auto repeat(7,1fr) 2.32fr;align-items:center;gap:.34em;margin:.45em 0 .23em;width:37.8em;max-width:100%}
  #debugShifts span{color:#c4dfd1;letter-spacing:.04em;padding-right:.32em}
  #debugShifts b{font-size:1.25em;color:#ffdda0}
  #debugShifts button{background:#36544b;color:#fff6da;font-size:1.23em;border-radius:.42em;box-shadow:inset 0 0 0 1px #a8e3cc36;padding:.3em .17em}
  #debugShifts button:hover{background:#527a6f}
  #debugShifts [aria-pressed=true]{background:#ffcf68;color:#112e28;box-shadow:inset 0 .1em #ffefb5}
  #diagnostics.fold #debugShifts,body.choosing #diagnostics,body.reading #diagnostics{display:none}
  #diagnostics kbd{padding:0 .19em;margin-left:.48em;border:1px solid #95692699;border-radius:.32em;font:inherit;font-size:.86em}
  #diagnostics .events{margin-top:.31em}
  #diagnostics .events>div{display:grid;grid-template-columns:1.04fr 1fr 1.62fr 2.09fr 1fr 1fr 1.41fr;gap:.27em;align-items:center}
  #diagnostics .events>div:first-child{padding:.27em 0;margin-bottom:.22em;border-block:1px solid #a6d1c635;color:#9ebeb4}
  #diagnostics .events i{font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #diagnostics [data-out=sorted]{color:#9bf5bd}
  #diagnostics [data-out=wrong]{color:#ff9984}
  #diagnostics [data-out=dropped],#diagnostics [data-out=returned]{color:#ffd88f}
  #diagnostics footer{display:flex;gap:1.5em;padding-top:.4em}
  #diagnostics footer:empty{display:none}
  #diagnostics a{pointer-events:auto;color:#99dbff}
  #diagnostics #foldLog{padding:.17em .29em;background:none;color:#ffde9d;font-size:1em}
  #foldLog:after{content:' ▴'}
  #diagnostics.fold #foldLog:after{content:' ▾'}
  :is(.title,.interrupted,.reading,.finished) #diagnostics .events,#diagnostics.fold .events{display:none}
  :is(.title,.interrupted,.reading,.finished) #diagnostics,#diagnostics.fold{width:max-content;left:calc(var(--edge) + env(safe-area-inset-left));transform:none;top:calc(env(safe-area-inset-top) + var(--roof))}
  #diagnostics.fold{left:50%;transform:translateX(-50%)}
  .title #diagnostics:not(.fold){top:calc(env(safe-area-inset-top) + var(--roof) + max(43px,var(--u)*3.37))}
  #diagnostics.fold footer{display:none}
  @media(max-width:960px){
    #diagnostics{width:44em;left:50%;top:calc(env(safe-area-inset-top) + var(--roof) + var(--u)*3.32)}
    #diagnostics.fold{left:50%;top:calc(env(safe-area-inset-top) + var(--roof) + var(--u)*3.32)}
    .title #diagnostics{top:calc(env(safe-area-inset-top) + var(--roof) + var(--u)*3.32)}
  }
  @media(max-width:570px),(max-height:540px){#diagnostics{font-size:clamp(7px,1.97vw,8.4px);line-height:1.13;padding:.6em .77em}#diagnostics button{min-height:28px}
   #diagnostics{left:50%;transform:translateX(-50%)}#diagnostics .events>div{gap:.17em}}

  /* Keep the debug controls clear of the live view and both samples.
     Start at the latest event and scroll back on shorter screens. */
  body:not(.title,.choosing,.reading,.interrupted,.finished) #diagnostics{
   --usable:calc(100vh - env(safe-area-inset-top) - env(safe-area-inset-bottom));
   --y:calc(var(--roof) + var(--u)*3.65);
   top:calc(var(--y) + env(safe-area-inset-top));left:auto;right:calc(var(--edge) + env(safe-area-inset-right));transform:none;
   display:flex;flex-direction:column;max-height:calc(.38*var(--usable) - var(--y));width:28vw;
   padding:.47em .63em;font-size:clamp(7px,.704vw,14px);
   background:linear-gradient(#102428f7 3.5em,#102428af 8em);text-shadow:0 1px 2px #061714,0 0 3px #061714
  }
  #diagnostics .history{
   display:flex;flex-direction:column-reverse;overflow:auto;overscroll-behavior:contain;
   scrollbar-width:thin;pointer-events:auto;min-height:0
  }
  #diagnostics .events{flex-shrink:0;min-width:36em}
  #diagnostics .events>div:first-child{position:sticky;top:0;background:#102428}
  #diagnostics.fold .history{display:none}
  #diagnostics #foldLog{white-space:nowrap}
  @media(max-aspect-ratio:7/5){
   body:not(.title,.choosing,.reading,.interrupted,.finished) #diagnostics{width:26vw}
  }
  @media(max-aspect-ratio:6/5){
   body:not(.title,.choosing,.reading,.interrupted,.finished) #diagnostics{width:21.5vw}
  }
  @media(max-width:960px),(max-aspect-ratio:6/5){
   #diagnostics #debugShifts{grid-template-columns:repeat(7,1fr) 2.36fr}
   #diagnostics #debugShifts span,#diagnostics #saveClip kbd{display:none}
   #diagnostics #saveClip{padding-inline:.49em;white-space:nowrap}
  }
  @media(max-height:540px) and (orientation:landscape){
   body:not(.title,.choosing,.reading,.interrupted,.finished) #diagnostics{--y:calc(var(--roof) + var(--u)*3 + 2px)}
   #diagnostics button{min-height:20px}
  }
  @media(max-aspect-ratio:9/10){
   body:not(.title,.choosing,.reading,.interrupted,.finished) #diagnostics{
    --y:max(.31*var(--usable),calc(var(--roof) + 3.72*var(--u) + 17.1vh + 4*clamp(11px,3.2vw,19px)));
    left:50%;transform:translateX(-50%);right:auto;max-height:calc(.474*var(--usable) - var(--y));
    width:max-content;font-size:clamp(7px,1.97vw,10px);padding:.35em .56em
   }
   body:not(.title,.choosing,.reading,.interrupted,.finished) #diagnostics:not(.fold){
    display:grid;grid-template-columns:auto 1fr auto;grid-template-rows:auto auto minmax(0,1fr);
    gap:.23em .4em;width:51em
   }
   body:not(.title,.choosing,.reading,.interrupted,.finished) #diagnostics:not(.fold) header{display:contents}
   #diagnostics #saveClip{grid-column:3;grid-row:1}
   #diagnostics small{grid-column:1/-1;grid-row:2}
   #diagnostics footer{grid-column:2/4;grid-row:2;justify-content:flex-end;padding-top:0}
   #diagnostics .history{grid-column:1/-1;line-height:1.02}
   #diagnostics #debugShifts{grid-column:2;grid-row:1;margin:0;width:100%}
   #diagnostics .events{margin-top:0}
  }
 </style><header><button type="button" id="foldLog" aria-expanded="true" aria-label="Toggle input log"><strong>INPUT</strong></button><small>Starting recorder</small><button type="button" id="saveClip">Save clip<kbd>B</kbd></button></header>
 <nav id="debugShifts" aria-label="Jump to shift" title="Use [ and ] to change shifts. Changes last until reload.">
  <span>SHIFT <b>[ ]</b></span>${DAYS.map(({n,title})=>
   '<button type="button" data-shift="'+n+'" aria-pressed="false" aria-label="'+(n===8?'Endless':'Shift '+n+' · '+title)+'">'+(n===8?'Endless':n)+'</button>').join('')}
 </nav>
 <div class="history"><div class="events"><div><i>Sec</i><i>Input</i><i>X,Y</i><i>Item #</i><i>Glow</i><i>Cart</i><i>Result</i></div></div></div><footer></footer>`;
 document.body.appendChild(box);
 const choices=box.querySelectorAll('[data-shift]');
 function shift(n){
  for(const b of choices)b.setAttribute('aria-pressed',String(+b.dataset.shift===n));
 }
 for(const b of choices)b.onclick=()=>jump(+b.dataset.shift);
 addEventListener('keydown',e=>{
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||!['[',']'].includes(e.key))return;
  e.preventDefault();e.stopImmediatePropagation();
  const next=(state.shiftN||1)+(e.key===']'?1:-1);
  jump(next<1?DAYS.length:next>DAYS.length?1:next);
 },true);
 const field=box.querySelector('.events'),status=box.querySelector('small'),button=box.querySelector('#saveClip'),links=box.querySelector('footer');
 const fold=box.querySelector('#foldLog');
 fold.onclick=()=>fold.setAttribute('aria-expanded',String(!box.classList.toggle('fold')));
 const events=[],rows=[],buffer=clipBuffer();
 let dirty=false,busy=false,latest,lastPaint=-1e6,started=0,stream,media,queue=Promise.resolve(),failure;
 const labels={can:'CAN',plastic:'PLS',paper:'PPR',trash:'TRS',battery:'BAT'};
 const show=c=>labels[c]||'·';
 const short=e=>({interrupt:'pause',lostpointercapture:'lost',pointercancel:'cancel',keydown:e.key||'key'})[e.type]||e.type.replace('pointer','');
 const decimals=n=>Math.round(10*n)/10;
 const sec=n=>(n/1000).toFixed(2);
 function drawLog(){
  dirty=false;
  const visible=events.slice(-12);
  for(const [i,e] of visible.entries()){
   let row=rows[i];
   if(!row){
    row=document.createElement('div');
    for(let k=0;k<7;k++)row.appendChild(document.createElement('i'));
    rows.push(row);field.appendChild(row);
   }
   row.dataset.out=e.outcome||'';
   // The last visible rim and a late pointer sample can disagree.
   const under=e.type.startsWith('pointer')?e.chuteAt:e.resolved;
   const values=[sec(e.ms),short(e),e.x===null?'·':Math.round(e.x)+','+Math.round(e.y),e.item?e.item.type+'#'+e.item.id:'·',
     show(e.highlighted),show(under),e.outcome||'·'];
   for(let j=0;j<7;j++)row.children[j].textContent=values[j];
  }
 }
 function record(e,it,over,resolved,outcome=null,extra){
  const value={ms:decimals(performance.now()),shiftTime:Math.round(state.t*1000)/1000,shift:state.shiftN,
   type:e.type,pointer:e.pointerType||null,pointerId:e.pointerId??null,key:e.key||null,
   x:e.clientX==null?null:decimals(e.clientX),y:e.clientY==null?null:decimals(e.clientY),
   item:it?{id:it.id,type:it.type,cat:it.cat}:null,highlighted:over?.cat||null,
   chuteAt:resolved?.cat||null,resolved:resolved?.cat||null,outcome,...extra};
  events.push(value);latest=value;
  if(!dirty){dirty=true;requestAnimationFrame(drawLog)}
 }
 const capture=document.createElement('canvas'),ctx=capture.getContext('2d',{alpha:false});
 let width,height;
 const supported=window.MediaRecorder&&['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
 function fail(msg){failure=String(msg);status.textContent='JSON only · '+failure}
 function sizeCapture(){
  const scale=Math.min(1,1280/canvas.width,960/canvas.height);
  width=capture.width=2*Math.ceil(canvas.width*scale*.5);
  height=capture.height=2*Math.ceil(canvas.height*scale*.5);
 }
 function start(){
  if(!supported||!capture.captureStream){fail('WebM unavailable');return}
  try{
   stream=capture.captureStream(24);
   const opts={mimeType:supported,videoBitsPerSecond:3600000};
   try{media=new MediaRecorder(stream,{...opts,videoKeyFrameIntervalDuration:900})}
   catch{media=new MediaRecorder(stream,opts)}
   media.ondataavailable=e=>{
    if(e.data.size)queue=queue.then(async()=>buffer.push(new Uint8Array(await e.data.arrayBuffer()))).catch(()=>fail('WebM read error'));
   };
   media.onerror=()=>fail('Recorder unavailable');
   media.start(480);started=performance.now();status.textContent='Rolling 10 s';
  }catch{fail('Recorder unavailable')}
 }
 function frame(){
  if(!width)sizeCapture();
  const now=performance.now();
  if(failure||now-lastPaint<40)return;
  lastPaint=now;
  const factor=Math.min(width/canvas.width,height/canvas.height);
  const w=canvas.width*factor,h=canvas.height*factor,x=(width-w)/2,y=(height-h)/2;
  ctx.fillStyle='#132323';ctx.fillRect(0,0,width,height);
  ctx.drawImage(canvas,x,y,w,h);
  if(!stream&&!failure)start();
  if(latest?.x!=null){
   const cx=x+w*latest.x/innerWidth,cy=y+h*latest.y/innerHeight;
   ctx.beginPath();ctx.arc(cx,cy,7,0,2*Math.PI);
   ctx.strokeStyle='#14242a';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#ffdf76';ctx.lineWidth=2;ctx.stroke();
  }
  const font=Math.min(16,Math.max(10,width/78));
  ctx.font='bold '+font+'px monospace';
  const label=[sec(now)+' s',state.mode,latest&&short(latest),latest?.item&&latest.item.type+' #'+latest.item.id,latest?.resolved,latest?.outcome].filter(Boolean).join('  ');
  ctx.fillStyle='#0b201fe3';ctx.fillRect(4,4,ctx.measureText(label).width+16,font+12);
  ctx.fillStyle='#fff4d1';ctx.fillText(label,12,12+font*.8);
 }
 const urls=[];
 function download(blob,file,label){
  const a=document.createElement('a');
  a.download=file;a.href=URL.createObjectURL(blob);a.textContent=label;urls.push(a.href);
  links.appendChild(a);a.click();
 }
 async function save(){
  if(busy)return;
  busy=true;button.disabled=true;
  const now=Date.now(),snapshot={time:now,timeOrigin:performance.timeOrigin,saveMS:performance.now(),
   recorderStartMS:started,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},
   state:window.__state(),events:events.slice()};
  for(const url of urls.splice(0))URL.revokeObjectURL(url);
  links.replaceChildren();
  try{
   if(media?.state==='recording'){
    // Explicitly deliver the last painted frame on a paused station.
    stream.getVideoTracks()[0]?.requestFrame?.();
    status.textContent='Saving…';
    await new Promise(resolve=>{
     const finish=()=>{clearTimeout(timer);media.removeEventListener('dataavailable',finish);resolve()};
     const timer=setTimeout(finish,1200);
     media.addEventListener('dataavailable',finish);
     try{media.requestData()}catch{finish()}
    });
   }
   await queue;
   const clip=buffer.save();
   if(clip){
    const {blob,...timing}=clip;
    snapshot.clip={...timing,width,height};
    download(blob,'presort-clip-'+now+'.webm','Video');
    status.textContent='Saved '+(clip.duration/1000).toFixed(1)+' s';
   }else status.textContent=failure||'Waiting for frames';
  }catch{status.textContent='Could not save video'}
  finally{
   download(new Blob([JSON.stringify(snapshot)],{type:'application/json'}),'presort-log-'+now+'.json','Input log');
   busy=false;button.disabled=false;
  }
 }
 button.onclick=save;
 addEventListener('keydown',e=>{
  if(e.key.toLowerCase()==='b'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();save()}
 });
 return {record,frame,shift,get expanded(){return !box.classList.contains('fold')}};
}
