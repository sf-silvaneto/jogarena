import * as THREE from 'three';
import { TYPES, CATS, stationItem, warmStock, stationDepth, makeItem } from './items.js';
import {footprintShade} from './contact.js';
import {illuminate,windowLight} from './light.js';
import {lane,footprint,binPlace,pileTogether,settleCover} from './placement.js';
import {V,clamp,mix,smooth,blob} from './kit.js';
import { line, BELT_Y, BELT_X1 } from './line.js';
import {discEffects} from './screen.js';
import {createScenery} from './scenery.js';
import { buildCarts, CY, CZ0, CZ1, BIN_D } from './carts.js';
import {apron} from './apron.js';
import {bales} from './bales.js';
import {buildCrew} from './crew/index.js';
import {diagnostics} from './diagnostics.js';
import {debugMode,readProgress,saveProgress} from './progress.js';
import {pacing} from './pace.js';
import {pickZone,nextPick,inReach,ENTER,EXIT} from './pick-zone.js';
import {keyHelp} from './key-help.js';
import {keyLesson} from './key-lesson.js';
import {dropZones} from './drop-zones.js';
import {aids,newHint,placeHint} from './teaching.js';
import {dashboard} from './dashboard.js';
import {mark} from './marks.js';
import {soundPlayer} from './audio/player.js';
import {stationSound} from './audio/station.js';
import {records} from './records.js';
import {inspection} from './inspection.js';
import {board} from './board.js';
import {career,DAYS,SHIFTLENGTH,judge,grade,multiplier} from './shifts.js';
import {FACTS} from './facts.js';
import {paperRain} from './paper-rain.js';
import {portraits as THUMBS,findNames as NAMES,ensurePortraits} from './portraits.js';
import {hangSign,windowProps} from './fixtures.js';
import {stationLayout} from './station-layout.js';
import * as kit from './kit.js';
import {letters} from './type.js';
import {fullscreenButtons,aimSwipe,phoneGuide} from './phone.js';

// Yield between the expensive parts of the one-time setup. A tap can start
// the approaching truck and unlock audio while the line is still being built.
// Manual capture and repeat shifts always build in a single task.
let yielded=0;
const yieldToInput=async()=>{
 if(performance.now()-yielded<56)return;
 await new Promise(resolve=>{
  if(document.hidden)setTimeout(resolve,0);
  else requestAnimationFrame(()=>setTimeout(resolve,0));
 });
 yielded=performance.now();
};
async function mountStation(){
performance.mark('modules');
const params = new URLSearchParams(window.CATA?.opcoes ?? '');
const manual = params.has('manual');
const opening=window.presortOpening;
const input=opening.touch;
opening.progress(17);
if(!manual)await yieldToInput();
if (params.has('clean')) document.body.classList.add('clean');
let nextID=1;
const host = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true });

renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
host.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, 1, 0.05, 200);
const CAM = { pos: new THREE.Vector3(0.55, 4.88, 10.1), look: new THREE.Vector3(0.55, 0.799, 0) };
camera.position.copy(CAM.pos); camera.lookAt(CAM.look);

performance.mark('context');
opening.progress(26);
if(!manual)await yieldToInput();
const lights=illuminate(renderer,scene);

performance.mark('lights');
const conveyor=new THREE.Group(),bank=new THREE.Group();
scene.add(conveyor,bank);
const {beltTex,shaftsD,beacon,beaconM,halo,plate,post}=line(conveyor);
const effects=discEffects(conveyor,shaftsD);
performance.mark('belt');
opening.progress(41);
if(!manual)await yieldToInput();
const scenery=createScenery(scene,lights);
performance.mark('bay');
const CH=buildCarts(bank,CATS);
apron(bank);
performance.mark('cart');
if(!manual)await yieldToInput();
bales(scenery.far);
performance.mark('bales');
opening.progress(55);
if(!manual)await yieldToInput();
const crew=buildCrew(scene);

performance.mark('crew');
opening.progress(65);
if(!manual)await yieldToInput();
// ---------- game state ----------
const careerLog=career();
const S=window.TS_STATE={
 running:false,t:0,dur:SHIFTLENGTH,score:0,speed:.55,spawnT:0,items:[],passed:0,
 contam:0,jam:0,jams:0,pulled:0,wrong:0,finds:new Set(),log:[],route:0,stop:0,
 fires:0,avail:new Set(),slow:0,shiftN:0,firstTry:0,graded:0,misses:{},bestStreak:0,
 rushLeft:0,rushCount:0,endless:false,lives:5,dialog:null,result:null,celebration:0
};
const pace=pacing(S,TYPES,ENTER,EXIT);
const paper=paperRain(scene);
S.mode='unified';
let touch=input.active,gestureGuide;
const shortcuts=keyHelp(touch);
const itemsG = new THREE.Group(); scene.add(itemsG);
// The first fully drawn frame can sit behind a GPU fence. Position the
// contact patch with its prop even before the first animation callback.
function placeContact(it){
 const o=it.obj,shade=it.ao;
 shade.position.set(o.position.x,BELT_Y+.003,o.position.z);
 shade.rotation.y=o.rotation.y;
 shade.visible=it.state!=='fly'&&Math.abs(o.position.z)<.92;
 shade.material.opacity=Math.max(0,.814-Math.abs(o.position.y-it.restY)*2.17);
}
function spawn(type, x, choice) {
  const it=stationItem(type||'can',choice);it.id=nextID++;
  const o=it.obj;itemsG.add(o);
  o.rotation.y=(Math.random()-.5)*(it.type==='duck'?.67:it.type==='bowling'?.95:1.4);
  footprint(it);
  if(S.running&&!SEEN.has(it.type))it.teach=true;
  const pos=lane(it,S.items,x??-5.17,(Math.random()-.5)*1.45,x===undefined,layout.view,camera.position);
  it.restY=BELT_Y+it.size.y*.5;
  o.position.set(pos.x,it.restY,pos.z);
  it.state='belt';it.vy=0;
  o.traverse(c=>{if(c.isMesh){c.userData.item=it;c.castShadow=true}});
  S.items.push(it);
  it.ao=footprintShade(scene,it);
  placeContact(it);
  if((MASTERY[it.type]||0)<3)newHint(scene,it);

  return it;
}
// Stagger a lookalike pair in the same lane. In a pile-up the two
// objects have different depths, so the near one hides part of the far
// silhouette. The leader enters the pick zone first in both cases.
function deliver({keys,kind}){
 const first=spawn(keys[0]);
 if(keys.length<2)return [first];
 const pile=kind==='pile';
 const a=first.obj,b=spawn(keys[1],a.position.x-.9),second=b.obj;
 const heading=(Math.random()-.5)*.44;
 a.rotation.y=heading;second.rotation.y=pile?-.18+heading:heading;
 footprint(first);footprint(b);
 if(pile){
  pileTogether(first,b,layout.view);
 }else{
  second.position.x=a.position.x-Math.max(.882,first.rx+b.rx+.133);
  a.position.z=second.position.z=clamp(a.position.z,-.24,.24);
  first.lookalike=b.lookalike=true;
 }
 for(const item of [first,b])placeContact(item);
 return [first,b];
}
function cleanup(it) { if(it.ao){scene.remove(it.ao);it.ao.material.dispose();it.ao=null;} if (it.hint) { scene.remove(it.hint); it.hint.material.dispose(); it.hint = null; } if (it.spark) { scene.remove(it.spark); it.spark = null; } if (it.tag) { it.tag.remove(); it.tag = null; } if (guide.item === it) guide.item = null; }
function remove(it) { cleanup(it); itemsG.remove(it.obj); const i = S.items.indexOf(it); if (i >= 0) S.items.splice(i, 1); }
const binG = new THREE.Group(); scene.add(binG);
function addToBin(c,it,destination=binPlace(c,it)){
 const {point,scale,angle,slot}=destination;
 const old=c.pile[slot];
 if(old){old.removeFromParent();c.shades[slot].removeFromParent();c.shades[slot].material.dispose()}
 const o=it.obj;
 o.rotation.set(0,angle,0);o.scale.setScalar(scale);o.position.copy(point);
 binG.add(o);c.pile[slot]=o;
 c.shades??=[];
 const shade=blob(binG,1,1,point.x+.024,CY-BIN_D+.005,point.z+.039,.983,0x010101);
 shade.material.fog=false;
 shade.scale.set(it.size.x*scale*1.902,it.size.z*scale*2.24,1);
 shade.rotation.order='YXZ';shade.rotation.y=angle;c.shades[slot]=shade;
}
// ---- teaching: persistent memory of what the player has seen / mastered ----
// Storage may be blocked or may contain a partially written v3b session.
function storedSet(key,valid){
 const list=readProgress(key,[]);
 return new Set(Array.isArray(list)?list.filter(k=>typeof k==='string'&&Object.hasOwn(valid,k)):[]);
}
const SEEN=storedSet('cata-certo.seen',TYPES),SEENCAT=storedSet('cata-certo.seencat',CATS);
const savedMastery=readProgress('cata-certo.mastery',{}),MASTERY={};
for(const k of Object.keys(TYPES)){
 const count=savedMastery[k];
 if(Number.isInteger(count)&&count>=0)MASTERY[k]=Math.min(3,count);
 if(MASTERY[k])SEEN.add(k);
 if(SEEN.has(k))SEENCAT.add(TYPES[k].cat);
}
function saveMem(){
 saveProgress('cata-certo.seen',[...SEEN]);
 saveProgress('cata-certo.mastery',MASTERY);
 saveProgress('cata-certo.seencat',[...SEENCAT]);
}
// The v2 keyboard was a Trash find. Preserve the collected sticker, but
// let Lupe teach the new destination once, even on a mastered v2 save.
if(readProgress('cata-certo.keyboard-route')!=='battery'){
 if(SEEN.delete('keyboard')||MASTERY.keyboard!=null){
  delete MASTERY.keyboard;saveMem();
 }
 saveProgress('cata-certo.keyboard-route','battery');
}
function resetMem(memory={}) {
 SEEN.clear();SEENCAT.clear();for(const k in MASTERY)delete MASTERY[k];
 for(const [k,n] of Object.entries(memory)){
  if(!Object.hasOwn(TYPES,k)||!Number.isInteger(n)||n<1)continue;
  MASTERY[k]=Math.min(3,n);SEEN.add(k);SEENCAT.add(TYPES[k].cat);
 }
 saveMem();
}
const lesson=aids(scene,CH);
// guide: flowing dots from a new item to its bin
const guide={item:null,t:0};
function clearTags(){
 for(const item of S.items)if(item.tag){item.tag.remove();item.tag=null}
}
function makeTag(it,fresh=true){
 clearTags();
 const d=document.createElement('div'),category=CATS[it.cat];
 d.className='tag3d';
 const itemName=({trophy:"Troféu",lanyards:"Crachás",keyboard:"Teclado"})[it.type]||it.name;
 const tag=fresh?(TYPES[it.type].cap?'ACHADO':'NOVO'):'↩';
 const color=({can:'#e5eff2',plastic:'#7dc9ff',paper:'#ffcb53',trash:'#e2d3c7',battery:'#ff8571'})[it.cat];
 d.innerHTML='<small>'+tag+'</small><span>'+itemName+'</span><b style="color:'+color+'"><i>➜</i> '+category.label+'</b>';
 $('floaters').appendChild(d);
 it.tag=d;it.tagT=fresh?3.42:2.76;
}
function notice(it){
 if(S.running)journal.observe(it.type);
 if(!it.noticed&&TYPES[it.type].cap){
  it.noticed=true;
  crew.react('double-take',{x:it.obj.position.x,type:it.type});
 }
}
function indicate(cat,count=false){
 const index=CH.findIndex(c=>c.cat===cat);
 crew.react('point',{cat,index,x:CH[index].x,fingers:count&&shortcuts.fingers?index+1:0});
}
function teach(it,active=false) {
  notice(it);

  const c = CH.find(c => c.cat === it.cat), C = CATS[it.cat];
  SEEN.add(it.type);
  const firstOfCat = !SEENCAT.has(it.cat); SEENCAT.add(it.cat); saveMem();
  sound.play('teach',{pan:pan(c.x)});
  const slow=firstOfCat?2.4:S.shiftN<=2?.72:S.shiftN<=4?.46:.245;
  S.slow=Math.max(S.slow,slow);
  if(!held||it.cat===held.cat)indicate(it.cat,active);
  makeTag(it);
  guide.item=it;guide.t=0;guide.col=C.col;
}

// ---------- HUD helpers ----------
const $ = id => document.getElementById(id);
const v3 = new THREE.Vector3();
const panel=dashboard();
const sound=soundPlayer(!manual||params.has('audio'));
const pan=x=>clamp((x-.55)*.139,-.58,.58);
const popups=[];
function positionAward(f){
 const [x,y]=project(f.pos);
 const em=clamp(Math.min(width*.0162,height*.0291),15,36);
 const pad=Math.min(width*.48,f.pad*em);
 f.d.style.left=clamp(x,pad,width-pad)+'px';
 const miss=f.penalty&&f.pos.x>BELT_X1;
 const top=miss?project(V(4.5,BELT_Y,.06))[1]+.028*height:f.penalty?y-1.75*em:y+.806*em;
 f.d.style.top=top+'px';
 f.rise=miss?height*.035:f.penalty?42:Math.min(2.12*em,height*.042);
}
function floater(pos,n,label){
 const penalty=n<0;
 // A quick second success refreshes that cart's number in place.
 // The score total and landing sounds still count every drop.
 for(let j=popups.length-1;j>=0;j--){
  const old=popups[j];
  if(penalty&&old.penalty)old.t=Math.max(old.t,.92);
  else if(!penalty&&!old.penalty&&old.pos.x===pos.x){
   old.d.remove();popups.splice(j,1);
  }
 }
 const d=document.createElement('div');
 d.className='floater';d.style.color=penalty?'#ff9e94':'#9ef0b4';
 d.textContent=(penalty?'':'+')+n;
 if(label){
  if(penalty)d.append(' '+label);
  else{
   const caption=document.createElement('span');
   caption.textContent=label;d.appendChild(caption);
   d.insertAdjacentHTML('beforeend',mark(label==='achado curioso!'?'book':'escape'));
   d.setAttribute('aria-label',d.textContent);
  }
 }
 const f={d,t:0,pos:pos.clone(),penalty,pad:penalty&&label?4.4:1.425};
 positionAward(f);
 $('floaters').appendChild(d);popups.push(f);
}
function popStep(dt){
 for(let i=popups.length-1;i>=0;--i){
  const f=popups[i];f.t+=dt;
  if(f.t>1.13){f.d.remove();popups.splice(i,1);continue}
  f.d.style.opacity=clamp((1.025-f.t)*3.65);
  f.d.style.transform='translate(-50%,calc(-100% - '+(f.t*f.rise)+'px)) scale('+(1+.16*Math.sin(7*f.t))+')';
 }
 showingNotice=S.running&&panel.notice(S,dt,journal.showing);
 journal.tick(dt,showingNotice);
}
let showingNotice=false;
function clearNotices(){
 showingNotice=false;panel.clearNotice();journal.clearCards();
}
function logLine(txt, cls) { S.log.unshift([txt, cls]); S.log.length = Math.min(S.log.length, 6); $('log').innerHTML = S.log.map(([t, c]) => '<div class="' + c + '">' + t + '</div>').join(''); }
function addScore(n,pos,label){
 if(S.endless)n=Math.max(-S.score,n);
 S.score+=n;
 if(pos)floater(pos,n,label);
 return n;
}
function flash(c) { const f = $('flash'); f.style.background = c; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

// ---------- sorting ----------
function sortInto(it, cat, method='toss') {
  const ch = CH.find(c => c.cat === cat);
  pace.record(it.cat===cat,it,method);
  shortcuts.record(method,it.cat===cat);
  judge(S,it,it.cat===cat);
  S.rideTaught=true;notice(it);
  if(hover===it)hover=null;
  if (it.tag) { it.tag.remove(); it.tag = null; } if (guide.item === it) guide.item = null;
  const p = it.obj.position.clone(); const name = it.name; 
  if (it.cat !== cat) {
    // wrong bin: it bounces back out and the right answer is shown. You learn by doing, not by reading.
    clearTags();
    S.streak=0;crew.react('wince');
    // On the first two days leave a clear landing for the correction.
    // The return still follows the same arc and the same release promise.
    if(S.shiftN<=2)S.slow=Math.max(S.slow,1.18);
    if(touch&&navigator.userActivation?.hasBeenActive)navigator.vibrate?.(14);
    S.wrong++; if((MASTERY[it.type]||0)<3)MASTERY[it.type]=0; saveMem(); it.state = 'fly'; it.fly = { t: 0, from: p, scale:it.obj.scale.x, to: new THREE.Vector3(ch.x, CY + 0.15, (CZ0 + CZ1) / 2), bounce: true, ch };
    ch.rim.color.set(0xff3b30);ch.errorT=.6;
    it.reteach=true;if(!it.hint)newHint(scene,it);
    guide.item=it;guide.t=0;guide.col=CATS[it.cat].col;
    makeTag(it,false);
    logLine('↩ ' + name + ' voltou da caçamba ' + CATS[cat].label, 'neg');
    if(S.wrong>3&&!pace.grace())addScore(-5,p,'');
    panel.update(S,true);
    if(S.endless&&!S.lives)endShift();
    return;
  }
  // Once the new piece is safely away, bring up the next one without
  // spending the remainder of Lupe's slow-motion cue on an empty belt.
  if(touch&&(method==='tap'||method==='swipe')&&!guide.item)S.slow=Math.min(S.slow,.24);
  sound.play('swish',{pan:pan(ch.x)});
  const destination=binPlace(ch,it);
  const award=V(ch.x,CY,(CZ0+CZ1)*.5);
  it.state = 'fly'; it.fly = { t: 0, from: p, scale:it.obj.scale.x, to: destination.point, cat, ch, destination, method, angle:it.obj.rotation.y }; S.pulled++; MASTERY[it.type] = Math.min(3,(MASTERY[it.type] || 0) + 1); saveMem();
  S.passed++;S.streak++;S.bestStreak=Math.max(S.bestStreak,S.streak);
  const find=!!TYPES[it.type].cap;
  const points=cat==='battery'?60:find?30:cat==='trash'?10:20;
  const label=find?'achado curioso!':cat==='battery'?'fogo evitado':'';
  addScore(points*multiplier(S.streak),award,label);
  logLine((find?'★ ':'✓ ')+name+' → '+CATS[cat].label,find?'find':'pos');
  if(find&&!S.finds.has(it.type)){
   S.finds.add(it.type);sound.play('find');journal.remember(it.type);
  }
  ch.hitT=.458;
  panel.update(S,true);
  if(S.streak%5===0){
   sound.play('streak');
   if(touch&&navigator.userActivation?.hasBeenActive)navigator.vibrate?.(9);
  }
  crew.react(S.streak%5?'nod':'shimmy');
}
performance.mark("dashboard");
const refresh=()=>{redraw=true};
const journal=records(S,refresh);
const loupe=inspection(renderer,scene,refresh);
function inspect(on){
 if(loupe.expanded===on)return;
 loupe.expand(on);
 if(on&&loupe.expanded)sound.motion(0);
 last=performance.now();
}
performance.mark("records");
function passEnd(it){
  pace.record(false,it);
  // The opening grace waives point and machinery penalties. Sorting
  // accuracy still measures every first decision on the ticket.
  judge(S,it,false);
  S.passed++;S.contam++;S.streak=0;
  if(pace.grace()){S.freeMisses++;return}
  const p=it.obj.position.clone();
  if(TYPES[it.type].wraps){
    sound.play('wrap');
    S.jam+=34;it.caught=effects.catchWrap(it.type,p.z);
    addScore(-20,p,'enroscou!');
    logLine(it.name+' enroscou na peneira','neg');
    if(S.jam>=100){
      sound.play('stop');
      S.jams++;S.stop=3;S.jam=0;
      panel.stopped(addScore(-150));
      flash('radial-gradient(ellipse at center,transparent 56%,#db3d154d)');
    }
  }else if(it.cat==='battery'){
    sound.play('fizz');
    S.fires++;effects.arcFlash(p.z);
    panel.escaped(it.name,addScore(-120));
    flash('radial-gradient(ellipse at 96% 51%,#ffa1347a,transparent 33%)');
    logLine(it.name+' passou direto','neg');
  }else{
    sound.play('miss');
    addScore(it.cat==='trash'?-5:-10,p,'');
    logLine(it.name+' foi para o aterro','neg');
  }
}
// ---------- input ----------
const trace=debugMode?diagnostics(renderer.domElement,S,begin):null;
const zones=dropZones(CH,project);
let deck=null,focus=null,selected=null,drawnPick,simConsumed=false;
function syncPick(dt=0){
 const enabled=S.running&&!held;
 if(!S.running||!inReach(selected)||selected.skipped)selected=null;
 if(grab&&!held&&!inReach(grab.item))releasePointer();
 if(S.running&&!deck)deck=pickZone(conveyor,CH,project,(i,event)=>chooseKey(i,event,'tap'),touch);
 // Let a bounced object finish its correction without a conflicting arc.
 // An explicit selection can take priority over the correction.
 const retry=!selected&&guide.item?.reteach&&['fly','drop'].includes(guide.item.state);
 const chosen=enabled&&!retry?selected||nextPick(S.items):null;
 if(!held&&!retry&&focus!==chosen){
  if(focus?.tag){focus.tag.remove();focus.tag=null}
  const previous=guide.item;
  if(previous?.tag&&previous!==chosen){previous.tag.remove();previous.tag=null}
  guide.item=null;guide.t=0;
  if(chosen){
   chosen.readyAt??=S.t;
   notice(chosen);
   if(!SEEN.has(chosen.type)){chosen.taught=true;teach(chosen,true)}
   else if((MASTERY[chosen.type]||0)<3||chosen.reteach){
    guide.item=chosen;guide.col=CATS[chosen.cat].col;indicate(chosen.cat,true);
   }else if(shortcuts.fingers)indicate(chosen.cat,true);
  }
 }
 focus=chosen;
 const hint=chosen&&shortcuts.hints&&((MASTERY[chosen.type]||0)<3||chosen.reteach||shortcuts.fingers);
 deck?.update(S.running,chosen,hint,clock.t,layout.view,shortcuts.fingers);
 shortcuts.update(S.running,dt);
}
// Exactly one action can consume a submitted outline. Never search the
// belt on an input event. In entirely draw-free simulations a fixed step
// serves as the frame until __render is used for the first time that shift.
function activePick(){return practice.active?practice.target:focus}
function visiblePick(){
 const it=manual&&drawnPick===undefined&&!simConsumed?activePick():drawnPick;
 if(practice.active&&it!==practice.target)return null;
 return !held&&inReach(it)&&!it.skipped?it:null;
}
function chooseKey(index,event,method='keys'){
 if(!S.running||S.paused||practice.active||held)return;
 const it=visiblePick();
 if(!it){trace?.record(event,null,null,null);return}
 inspect(false);
 if(drawnPick!==undefined)drawnPick=null;else simConsumed=true;
 if(index===-1){
  it.skipped=true;shortcuts.record('skip',false);trace?.record(event,it,null,null,'skipped');
 }else{
  const c=CH[index];
  sound.unlock();
  trace?.record(event,it,null,c,it.cat===c.cat?'sorted':'wrong',{method,chuteAt:c.cat});
  sortInto(it,c.cat,method);
 }
 syncPick();
}
const hand={x:0,y:0,offset:0},visual=V(),side=V();
let grab=null;
const el=renderer.domElement,ray=new THREE.Raycaster(),ptr=new THREE.Vector2(),hit=V();
const plane=new THREE.Plane(V(0,1,0),-(BELT_Y+.55));
let hover=null,held=null,overChute=null,activePointer=null,lastPointer=null;
const ring=new THREE.Mesh(new THREE.RingGeometry(.26,.29,44),new THREE.MeshBasicMaterial({
 color:0xffffff,transparent:true,opacity:.85,depthWrite:false,toneMapped:false
}));
ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);
function cursor(e) {
 const r=host.getBoundingClientRect();
 return {x:e.clientX-r.left,y:e.clientY-r.top,touch:touch&&(e.pointerType==='touch'||params.get('touch')==='1')};
}
function cast(p,dy=0){
 ptr.set(p.x/host.clientWidth*2-1,1-(p.y-dy)/host.clientHeight*2);
 ray.setFromCamera(ptr,camera);
}
function pickItem(p){
 if(!p)return null;
 let best=null,closest=1.2;
 for(const it of S.items){
  if(!inReach(it))continue;
  const [x,y]=project(it.obj.position);
  const rx=Math.max(p.touch?26:15,(it.rx+.05)*width/9.6);
  const ry=Math.max(p.touch?25:14,(it.size.y*.5+it.rz*.42+.062)*width/9.6);
  const distance=Math.hypot((x-p.x)/rx,(y-p.y)/ry);
  if(distance<closest){best=it;closest=distance}
 }
 return best;
}
function cartAt(p){
 if(!p||p.y<zones.rear-1)return null;
 const pitch=zones.pitch(p.y);
 if(Math.abs(p.x-width*.5)>pitch*2.52)return null;
 return zones.chuteAt({x:p.x,y:p.y,offset:0});
}
function moveHand(p){
 if(!grab.moved){
  if(Math.hypot(p.x-grab.x,p.y-grab.y)<(grab.touch?7:3))return;
  grab.moved=true;
  const it=grab.item;
  if(!guide.item&&it.teach&&!SEEN.has(it.type)){it.taught=true;teach(it)}
  sound.play('grab',{pan:pan(it.obj.position.x)});
  if(guide.item&&it.cat!==guide.item.cat&&it.hint?.visible&&crew.lupe.action?.type==='point')indicate(it.cat);
  it.fromBelt=it.obj.position.clone();
  it.gripScale=grab.touch?1.24:1.134;
  held=it;hover=null;it.state='held';
 }
 const o=held.obj,view=layout.view;
 hand.offset=p.touch?Math.min(32,height*.062):0;
 // Intersect at the animated height. Apply the very same vertical offset
 // and depth scale used to draw this prop on tall displays.
 const y=o.position.y+(view.size-1)*held.size.y*.5;
 plane.constant=-y;
 cast(p,hand.offset);
 if(ray.ray.intersectPlane(plane,hit))o.position.z=clamp(hit.z/view.z,-.8,3.2);
 const z=o.position.z*view.z;
 visual.set(.55,y,z).project(camera);
 side.set(1.55,y,z).project(camera);
 const sy=height*(.5-visual.y*.5);
 const sx=zones.drawnX(p.x,p.y,sy);
 o.position.x=.55+(2*sx/width-1-visual.x)/(side.x-visual.x);
 visual.set(o.position.x,y,z).project(camera);
 hand.x=width*(.5+visual.x*.5);hand.y=height*(.5-visual.y*.5);
 // Cross the physical back rim and this is an ordinary placement.
 // Pull back over the belt to cancel it. A short diagonal above the
 // rim can travel all the way to a distant cart with a single stroke.
 grab.magnet=zones.chuteAt(hand,grab.magnet);
 if(grab.touch&&p.y>=zones.lip)grab.crossed=true;
 grab.aim=grab.touch&&!grab.crossed?aimSwipe(grab,p,zones,CH):null;
 overChute=grab.aim||grab.magnet;
 if(grab.touch&&overChute&&!manual&&grab.shown===undefined){
  // A small swipe can fit entirely between animation frames. Submit
  // its first target here, never on pointerup. Subsequent motion must
  // still wait for presentation before it can change the promise.
  // Manual replays own frame submission, including no-draw gestures.
  lesson.update(0,clock.t,guide,held,overChute,true,camera,!S.rideTaught,S.items,true);
  renderFrame();
 }
}
// The release promise includes an empty frame. Several late move events
// or an interruption may arrive before the next WebGL submission.
function rememberHighlight(){
 grab.shown=overChute;grab.swipe=!!grab.aim;
}
function releasePointer(){
 const id=activePointer;
 if(held&&guide.item&&guide.item!==held&&guide.item.cat!==held.cat&&S.running){
  indicate(guide.item.cat);
 }
 activePointer=null;held=null;overChute=null;hover=null;grab=null;
 el.style.cursor='default';
 if(id!==null&&el.hasPointerCapture(id))el.releasePointerCapture(id);
}
function finishHand(event={type:'interrupt'}){
 if(!grab)return;
 if(!held){
  // A press only captures the pointer. The item and its neighbors keep
  // riding normally, including the top of a pile, until a real drag.
  const repeat=grab.touch&&selected===grab.item;
  const it=grab.item,click=event.type==='pointerup'&&inReach(it);
  trace?.record(event,it,null,null,click?'selected':'returned');
  releasePointer();
  if(click){
   it.skipped=false;selected=it;simConsumed=false;
   syncPick();
   if(repeat)inspect(true);
   // Submit the new outline before a fast keypress can see the old one.
   // Pure fixed-step simulations continue to work without any draws.
   if(!manual||drawnPick!==undefined){
    lesson.update(0,clock.t,guide,null,null,true,camera,!S.rideTaught,S.items,touch);
    renderFrame();
   }
  }
  return;
 }
 const it=held;
 // Manual simulations can run a whole gesture without drawing a frame.
 if(manual&&grab.shown===undefined)rememberHighlight();
 const c=grab.shown,swipe=grab.swipe;
 if(c){
  trace?.record(event,it,c,c,it.cat===c.cat?'sorted':'wrong',{drawn:[hand.x+contentLeft,hand.y+contentTop],
    chuteAt:c.cat,method:swipe?'swipe':'drag'});
  releasePointer();
  sortInto(it,c.cat,swipe?'swipe':'place');
 }else settleHand(event);
}
function settleHand(event={type:'interrupt'}){
 const it=held;
 trace?.record(event,it,null,null,event.type==='pointerup'?'dropped':'returned');
 releasePointer();
 // A release on rubber falls vertically at the new location. Only an
 // actual wrong-bin decision may send the prop back across the line.
 const from=it.obj.position.clone();
 const spot=lane(it,S.items,clamp(from.x,-4.52,BELT_X1-.04),from.z,false,layout.view,camera.position);
 it.state='settle';it.vy=0;
 it.settle={t:0,from,to:V(spot.x,it.restY,spot.z),scale:it.obj.scale.x};
}
el.addEventListener('pointermove',e=>{
 if(!S.running||S.paused||practice.active||activePointer!==null&&e.pointerId!==activePointer)return;
 lastPointer=cursor(e);
 if(grab)moveHand(lastPointer);
 else hover=pickItem(lastPointer);
 trace?.record(e,held||hover,overChute,overChute,null,held&&grab?.moved?{
  drawn:[hand.x+contentLeft,hand.y+contentTop],chuteAt:grab.magnet?.cat||null
 }:null);
 el.style.cursor=held?'grabbing':hover?'grab':cartAt(lastPointer)?'pointer':'default';
});
el.addEventListener('pointerdown',e=>{
 if(!S.running||S.paused||practice.active||grab||e.button!==0||e.isPrimary===false)return;
 lastPointer=cursor(e);
 const cart=cartAt(lastPointer);
 if(cart){
  e.preventDefault();chooseKey(CH.indexOf(cart),e,'tap');return;
 }
 if(loupe.expanded){e.preventDefault();inspect(false);return}
 const it=pickItem(lastPointer);
 trace?.record(e,it,null,null);
 if(!it)return;
 sound.unlock();
 activePointer=e.pointerId;grab={...lastPointer,item:it,at:S.t,moved:false,magnet:null};
 el.setPointerCapture(activePointer);
});
el.addEventListener('pointerup',e=>{
 if(!S.running||S.paused||practice.active)return;
 if(!grab||e.pointerId!==activePointer){trace?.record(e,null,null,null);return}
 lastPointer=cursor(e);
 finishHand(e);
});
for(const event of ['pointercancel','lostpointercapture'])el.addEventListener(event,e=>{
 if(e.pointerId===activePointer)finishHand(e);
});
el.addEventListener('pointerleave',()=>{if(!held){lastPointer=null;hover=null}});
// Capture before button activation, pause, skip or the regular aliases.
addEventListener('keydown',e=>{
 if(!practice.active||e.metaKey||e.ctrlKey||e.altKey||['Escape','p','P'].includes(e.key))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(e.repeat||!practice.waiting||visiblePick()!==practice.target)return;
 if(practice.answer(e.key)){
  if(drawnPick!==undefined)drawnPick=null;else simConsumed=true;
  redraw=true;last=performance.now();
 }
},true);
addEventListener('keydown',e=>{
 if(!S.running||S.paused||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
 const k=+e.key,alias=e.key.length===1?'asdfg'.indexOf(e.key.toLowerCase()):-1;
 const index=k>=1&&k<=5?k-1:alias;
 if(index>=0||e.key===' '){
  e.preventDefault();chooseKey(index,e);
 }
});

// ---------- loop ----------
let deviceOut=false,deviceGeneration=0,stationLive=false;
function pauseShift(on){
 // Pausar no meio da aulinha do teclado encerra a aulinha: senão não dava para abrir o menu.
 if(on&&S.running&&practice.active){practice.stop();syncPick()}
 if(!S.running||practice.active||S.paused===on||(!on&&(deviceOut||window.CATA?.preso?.())))return;
 if(on){inspect(false);finishHand()}
 S.paused=on;sound.suspend(on);
 panel.pause(on,S);if(!on)deck?.position();refresh();
 last=performance.now();
 if(!manual){frames=0;epoch=last}
}
$('pausar').onclick=()=>pauseShift(true);
// A quick tap immediately after a belt drag can receive touchend with
// no subsequent click. Commit inside the button on release, then suppress
// the compatibility click so it cannot fall through to the pause ticket.
$('pausar').addEventListener('touchend',e=>{
 if(!touch)return;
 e.preventDefault();
 const r=e.currentTarget.getBoundingClientRect();
 for(const {clientX:x,clientY:y} of e.changedTouches){
  if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom){pauseShift(true);break}
 }
},{passive:false});
$('resumeBtn').onclick=()=>{sound.unlock();pauseShift(false)};
addEventListener('keydown',e=>{
 if(!S.running||S.bookOpen||S.dialog||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key===' '&&!S.paused)return;
 if(['Escape','p','P',' '].includes(e.key)){
  if(e.key===' '&&e.target.tagName==='BUTTON')return;
  e.preventDefault();pauseShift(!S.paused);
 }
});
function suspendTab(){
 if(!manual||touch)pauseShift(true);
}
addEventListener('pagehide',suspendTab);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)suspendTab();
 last=performance.now();
 if(!manual){frames=0;epoch=last}
});
const adaptive=!manual&&!params.has('native');
let redraw=true,width=0,height=0,quality=1,ideal=1,displayDpr=0;
let contentTop=0,displayHeight=0,contentLeft=0,displayWidth=0;
const fullFrame=new WeakMap();
// Draw the ceiling and floor into the cutout margins. Gameplay, the
// pointer ray and the cart layout all keep the original safe rectangle.
function edgeCamera(cam){
 if(height===displayHeight&&width===displayWidth)return cam;
 if(!fullFrame.has(cam))fullFrame.set(cam,cam.clone(false));
 const dst=fullFrame.get(cam);
 dst.copy(cam,false);
 const m=dst.projectionMatrix.elements;
 m[0]*=width/displayWidth;
 m[8]=(m[8]*width+displayWidth-width-2*contentLeft)/displayWidth;
 m[5]*=height/displayHeight;
 m[9]=(m[9]*height+height+2*contentTop-displayHeight)/displayHeight;
 dst.projectionMatrixInverse.copy(dst.projectionMatrix).invert();
 return dst;
}
const frameTimes=[];
function frameSize(){
 renderer.setDrawingBufferSize(displayWidth,displayHeight,ideal*quality);
 redraw=true;
}
function adapt(ms){
 if(!adaptive||ms<=0||ms>550||document.hidden)return;
 frameTimes.push(ms);
 if(frameTimes.length<49)return;
 frameTimes.sort((a,b)=>a-b);
 // A long shader compilation or background tab should never turn down quality.
 const median=frameTimes[24],low=touch?35.2:20,high=touch?31:17.3;
 const old=quality;
 if(median>low)quality=Math.max(.625,quality-.125);
 if(median<high)quality=Math.min(1,quality+.0625);
 if(quality!==old)frameSize();
 frameTimes.length=0;
}
function resize(){
 const w=host.clientWidth,h=host.clientHeight,full=el.clientHeight,across=el.clientWidth;
 const {top,left}=host.getBoundingClientRect();
 if(!w||!h||!full||!across||(w===width&&h===height&&displayDpr===devicePixelRatio&&full===displayHeight&&top===contentTop&&across===displayWidth&&left===contentLeft))return;
 if(touch&&grab&&(w!==width||h!==height))finishHand();
 width=w;height=h;displayDpr=devicePixelRatio;displayHeight=full;contentTop=top;
 displayWidth=across;contentLeft=left;
 const limit=touch?825000:adaptive?2457600:Infinity;
 ideal=Math.min(touch?1.75:2,displayDpr,Math.sqrt(limit/(across*full)));
 frameSize();
 layout.resize(w,h);zones.resize(w);deck?.position();practice.position();stationDepth.value=layout.view.z;loupe.resize();
 // The glass can stop simulation for a whole rotation. Reproject the
 // teaching path and glove now, without advancing the belt or lesson.
 if(touch&&S.running)lesson.update(0,clock.t,guide,held,overChute,true,camera,!S.rideTaught,S.items,true);
 for(const f of popups)positionAward(f);
 if(window.__cams)window.__cams.gameplay={pos:camera.position.toArray(),look:layout.view.look,fov:camera.fov};
}
el.addEventListener('webglcontextlost',e=>{
 e.preventDefault();
 deviceOut=true;deviceGeneration++;
 $('reconnect').hidden=false;
 pauseShift(true);
 $('resumeBtn').disabled=$('againBtn').disabled=$('goBtn').disabled=true;
});
el.addEventListener('webglcontextrestored',()=>{
 // Three has reinstated the context. Recreate all off-screen imagery
 // without reconstructing the shift, the hands, or the player's records.
 windowLight(renderer,scene);scenery.invalidate();loupe.invalidate();frameSize();
 lights.sun.shadow.needsUpdate=true;
 deviceOut=false;last=performance.now();
 $('reconnect').hidden=true;
 $('resumeBtn').disabled=$('againBtn').disabled=$('goBtn').disabled=false;
 if(!manual&&!stationLive)requestAnimationFrame(prepareStation);
});
addEventListener('resize', resize); new ResizeObserver(resize).observe(host);
window.visualViewport?.addEventListener('resize',resize);
let last = performance.now(), visible = true; const clock = { t: 0 };
function tick(now) {
  requestAnimationFrame(tick);
  const elapsed=now-last;last=now;
  if(deviceOut||!visible||document.hidden||(S.paused||S.bookOpen||S.dialog||practice.waiting||loupe.expanded)&&!redraw){
    // Suspended time is not a slow frame. Keep the last active reading
    // visible, and begin a new sample when the station is moving again.
    frames=0;epoch=now;return;
  }
  adapt(elapsed);
  // Feedback between keys follows wall time even on a slow display. No
  // part of that elapsed time is ever applied to the stopped conveyor.
  const dt=clamp(elapsed/1000,0,practice.active?.35:.05);
  update(dt);renderFrame(now);
}
function update(dt) {
  if(S.paused||S.bookOpen||S.dialog||loupe.expanded)return;
  simConsumed=false;
  if(practice.active){
   practice.tick(dt);
   if(!practice.active){
    syncPick();
    lesson.update(0,clock.t,guide,null,null,true,camera,!S.rideTaught,S.items,touch);
   }
   return;
  }
  clock.t+=dt;
  if(S.celebration>0){
   S.celebration=Math.max(0,S.celebration-dt);
   paper.step(1.65-S.celebration);
   if(S.celebration<1e-7){
    S.celebration=0;paper.clear();journal.report();S.attract=true;
   }
  }
  S.slow=Math.max(0,S.slow-dt);
  const moving=S.stop<=0;
  // Briefly ease the line while the finger obscures its pick. Holding
  // still cannot stall the shift and a mouse never receives this assist.
  const contact=grab?.touch&&!held&&S.t-grab.at<.21;
  const sp=moving?S.speed*(S.slow>0?.12:contact?.26:1):0;
  if(S.stop>0){
    S.stop=Math.max(0,S.stop-dt);
    if(S.stop<1e-7){sound.play('restart');S.stop=0;effects.clearWraps();crew.react("cheer")}
  }
  sound.motion(S.running?sp:0);
  effects.step(dt);
  const alert=S.stop>0?Math.max(0,Math.cos((3-S.stop)*13.1))**2:0;
  beacon.intensity=alert*6;beaconM.material.emissiveIntensity=.18+alert*3;
  halo.material.opacity=.11+.89*alert;
  beltTex.offset.x -= sp * dt / 2;
  shaftsD.forEach((s, i) => s.rotation.z -= (moving ? 7 : 0) * dt);
  if (S.running) {
    S.t = Math.min(S.dur,S.t+dt); if(S.t>S.dur-1e-7)S.t=S.dur;
    pace.feed(dt,moving,deliver);
    const showHelp=pace.slowing&&!S.rushLeft&&moving;
    if($('slowLine').hidden===showHelp)$('slowLine').hidden=!showHelp;
  } else if(S.preview){
    S.speed=.19;
    S.spawnT-=dt;
    if(S.spawnT<=0){
     const [key,variant]=attractItems[S.demoN++%attractItems.length];
     spawn(key,-4.998,variant);S.spawnT=5.96;
    }
  } else if(S.attract){
    S.spawnT-=dt;
    if(S.spawnT<=0){
     const pool=[...S.avail];
     spawn(pool[Math.floor(Math.random()*pool.length)]);S.spawnT=.7+Math.random()*.6;
    }
    S.speed=.5;
  }
  for (const it of [...S.items]) {
    const o = it.obj;
    if(it.support)settleCover(it,dt);
    if(it.state==='belt'){
      o.position.x+=sp*dt;
      if(o.position.x>BELT_X1+.1){it.state='screen';cleanup(it);if(S.running&&(!S.endless||S.lives))passEnd(it)}
    }
    else if(it.state==='screen'){
      if(it.caught){
        const pull=1-Math.exp(-dt*12);
        o.position.x=mix(o.position.x,it.caught.x,pull);
        o.position.z=mix(o.position.z,it.caught.z,pull);
        o.position.y=mix(o.position.y,BELT_Y+.031,pull);
        o.scale.multiplyScalar(Math.exp(-dt*8));o.rotation.z-=dt*6;
        if(o.scale.x<.05)remove(it);
      }else{
        o.position.x+=(moving?sp+.4:0)*dt;
        o.position.y+=o.position.x>6.6?-dt*3:moving?.085*dt:0;
        if(moving)o.rotation.z-=dt*3;
        if(o.position.y<0)remove(it);
      }
    }
    else if(it.state==='held'){
      const lift=1-Math.exp(-dt*19.38);
      o.position.y=mix(o.position.y,BELT_Y+.55,lift);
      if(it.gripScale)o.scale.setScalar(mix(o.scale.x,it.gripScale,lift));
      o.rotation.x=Math.sin(clock.t*6)*.05;
      if(grab?.moved){
       moveHand(lastPointer);
      }
    }
    else if(it.state==='settle'){
      const f=it.settle;f.t=Math.min(1,f.t+dt/.148);
      o.position.lerpVectors(f.from,f.to,f.t*f.t);
      o.scale.setScalar(mix(f.scale,1,smooth(f.t)));
      if(f.t===1){it.state='belt';it.settle=null;o.rotation.x=0}
    }
    else if (it.state === 'drop') { it.vy -= 9.8 * dt; o.position.y += it.vy * dt; if (o.position.z > 1.0) o.position.z -= dt * 3; if (o.position.y <= it.restY) { o.position.y = it.restY; it.state = 'belt'; o.rotation.x = 0; } }
    else if (it.state === 'fly') {
      const f=it.fly; f.t+=dt*(f.back?2.2:f.method==='place'?3.54:f.method==='keys'||f.method==='tap'||f.method==='swipe'?3.12:2.6);
      const t=Math.min(1,f.t),arc=Math.sin(t*Math.PI);
      if(f.bounce||f.back){
        o.position.lerpVectors(f.from,f.to,t);
        o.position.y+=arc*(f.back?.367:.488);
        o.rotation.x=arc*.78;
        o.scale.setScalar(mix(f.scale||1,1,smooth(t)));
        if(f.bounce&&t===1){
          sound.play('bounce',{pan:pan(f.ch.x)});
          indicate(it.cat);
          // Leave a full reaction after the return. At the old fixed
          // landing limit a fast belt took the piece away in .18 s.
          const limit=Math.min(2.67,EXIT-.98*S.speed);
          const clear=lane(it,S.items,Math.min(limit,Math.max(.21,o.position.x+.411,...S.items.filter(i=>i.state==='belt'&&i.obj.position.x<EXIT).map(i=>i.obj.position.x+.31))),.28,false,layout.view,camera.position);
          it.fly={t:0,from:o.position.clone(),to:V(clear.x,it.restY+.25,clear.z),back:true};
        }else if(f.back&&t===1){
          it.state='drop';it.vy=0;o.rotation.x=0;
          if(S.running&&it.reteach&&!selected){
            guide.item=it;guide.t=0;guide.col=CATS[it.cat].col;
            if(!it.tag)makeTag(it,false);
          }
        }
      }else{
        const dest=f.destination;
        // Move horizontally clear of the side wall before descending.
        const place=f.method==='place';
        const horizontal=smooth(t/(place?.716:.81));
        const landing=place?smooth((t-.26)/.74):smooth((t-.56)/.44);
        o.position.lerpVectors(f.from,f.to,horizontal);
        // A successful placement sinks straight through the opening.
        // Reserve the spring up from the rim for a wrong bin.
        const rise=f.method==='keys'||f.method==='tap'||f.method==='swipe'?.67:.56;
        o.position.y=mix(f.from.y,f.to.y,landing)+(place?0:arc*rise);
        o.scale.setScalar(mix(f.scale,dest.scale,smooth(t)));
        o.rotation.y=mix(f.angle,dest.angle,smooth(t));
        o.rotation.x=arc*(place?.279:.78);
        if(t>=.941&&!f.landed){
          const material={can:'can',plastic:'pet',paper:'paper',battery:'powerbank'};
          const type=['keyboard','jug','tub','box','aa','vape'].includes(it.type)?it.type:material[it.cat]||it.type;
          sound.play('land',{type,pan:pan(f.ch.x)});f.landed=true;
        }
        if(f.t>=1.15){f.ch.hitT=.329;remove(it);addToBin(f.ch,it,dest)}
      }
    }
  }
  if(S.running){
   if(S.t>=S.dur||S.endless&&!S.lives)endShift();
   else panel.update(S);
  }
  // The belt keeps moving even if the player parks the mouse and uses 1–5.
  if(S.running||focus)syncPick(dt);
  if(!held&&lastPointer&&!lastPointer.touch&&S.running){
    const under=pickItem(lastPointer);
    if(under!==hover){hover=under;el.style.cursor=hover?'grab':cartAt(lastPointer)?'pointer':'default'}
  }
  for (const it of S.items) { const o = it.obj;
    if(it.ao)placeContact(it);
    if(it.hint)placeHint(it,MASTERY[it.type]||0,S.running,guide,held,hover);
    if (it.spark) { it.spark.position.set(o.position.x + 0.12, o.position.y + 0.28, o.position.z); const s = 0.22 + 0.2 * Math.max(0, Math.sin(clock.t * 5 + o.position.x * 3)); it.spark.scale.setScalar(s); }
    if(it.tag){
      const interrupted=held&&it!==held;
      it.tag.hidden=!!interrupted;
      if(!interrupted&&(it.tagT-=dt)<=0){it.tag.remove();it.tag=null}
    }
  }
  // A skipped prop has no automatic lesson. Let a resting finger reveal
  // its rim when the line has no other cue, without lifting the object.
  const preview=held||(!focus&&!guide.item?grab?.item:null);
  lesson.update(dt,clock.t,guide,preview,overChute,S.running,camera,!S.rideTaught,S.items,touch);
  if(hover&&hover.state!=="belt")hover=null;
  ring.visible=!!held&&S.running&&!held.hint?.visible&&held.obj.position.z<.82;
  if(ring.visible){
    const p=held.obj.position;
    ring.position.set(p.x,p.y-held.size.y*held.obj.scale.y*.5+.016,p.z);
    ring.scale.setScalar(1+Math.sin(clock.t*8)*.06);
  }
  crew.marco.bracing=S.running&&S.rushLeft>0;
  crew.step(clock.t,dt);
  popStep(dt);
  for(const c of CH)if(c.errorT>0&&(c.errorT-=dt)<=0)c.rim.color.copy(c.baseColor);
  // Give the original wordless demo and the next delivery first priority.
  // Never interrupt a captured pointer, a click selection or a return arc.
  if(S.running&&shortcuts.pending&&S.t>=6&&!grab&&!selected&&!S.stop&&
     pace.status().delivered>1&&S.items.every(it=>it.state==='belt'))practice.start(deck);
}

// ---------- shift flow ----------
function clearItems() { [...S.items].forEach(remove); }
const warmed=new Set();
function prepareStock(n){
 if(manual&&!params.has('warmline')||warmed.has(n))return;
 // A returning phone player can have the entire collection unlocked.
 // Prime the day's likely deliveries. Cache the rest as they arrive.
 const day=DAYS[n-1];
 const stock=touch?[...new Set([...day.opening,...day.feature])]:
  Object.keys(TYPES).filter(k=>TYPES[k].shift<=n&&!warmed.has(TYPES[k].shift));
 for(let k=touch?n:1;k<=n;k++)warmed.add(k);
 warmStock(renderer,scene,camera,stock,()=>held||deviceOut||document.hidden);
}
function startShift(n=careerLog.status().next) {
 if(!careerLog.canPlay(n)||deviceOut)return false;
 inspect(false);practice.stop();
 // Isolate the delivery order from idle animation, geometry allocation
 // and sound variation so the same truck keeps its intended mix.
 const feedRandom=kit.rng(window.CATA?.semente??Math.floor(Math.random()*4294967296));
 shifts.close();
 sound.suspend(false);sound.play('start');
 S.paused=false;panel.pause(false,S);journal.clear();
 layout.placeSign(false);S.preview=false;document.body.classList.remove('title');
 clearNotices();popups.length=0;
 lesson.reset();paper.clear();
 focus=selected=null;drawnPick=undefined;simConsumed=false;releasePointer();lastPointer=null;clearItems();crew.reset();effects.reset();paintLabels();
 guide.item=null;guide.t=0;
 $('floaters').innerHTML='';$('log').innerHTML='';
 const experienced=Object.values(MASTERY).some(count=>count>0);
 Object.assign(S,{
  shiftN:n,endless:n===8,dur:n===8?Infinity:touch&&n===1?90:SHIFTLENGTH,slow:0,
  rideTaught:experienced,teachTouch:!experienced,running:true,attract:false,
  t:0,score:0,streak:0,bestStreak:0,passed:0,firstTry:0,graded:0,lives:5,misses:{},
  contam:0,jam:0,jams:0,pulled:0,wrong:0,finds:new Set(),log:[],route:n-1,
  stop:0,fires:0,result:null,celebration:0
 });
 trace?.shift(n);
 $('start').classList.add('hide');$('result').classList.add('hide');
 $('slowLine').hidden=true;
 const starter=spawn(pace.reset(feedRandom),-1.04,0);
 starter.obj.position.z=.064;starter.obj.rotation.y=-.251;
 footprint(starter);placeContact(starter);starter.readyAt=0;
 // Seeing an object on an earlier visit does not mean the player moved
 // it. Resume the wordless cue without announcing a known object as NEW.
 panel.update(S,true);syncPick();prepareStock(n);
 last=performance.now();redraw=true;
 return true;
}
function endShift(){
 if(!S.running)return;
 inspect(false);practice.stop();
 sound.motion(0);sound.play('finish');
 S.running=false;$('slowLine').hidden=true;
 if(!S.endless)for(const it of S.items){
  // Do not ask the player to beat a whistle for a delivery still off
  // screen. A piece left unattended for a full reaction counts once.
  if(!it.judged&&it.readyAt!=null&&S.t-it.readyAt>=.8)judge(S,it,false);
 }
 S.result=careerLog.finish(S);
 if(held)settleHand();else releasePointer();
 clearTags();guide.item=null;guide.t=0;syncPick();
 clearNotices();crew.marco.bracing=false;S.rushLeft=0;
 if(S.shiftN===7&&S.result.stars){
  crew.react('celebrate');paper.play(touch);S.celebration=1.65;S.speed=.274;
  document.body.classList.add('finished');
 }else{
  journal.report();S.attract=true;
 }
}
performance.mark("props");
windowProps(scenery.far);
performance.mark('lesson');
const titleMode=hangSign(scene);
const layout=stationLayout({scene,camera,conveyor,bank,crew,titleMode,carts:CH,lesson,ring,plate,post});
const practice=keyLesson({items:S.items,carts:CH,crew,view:layout.view,camera,project,spawn,remove,placeContact,lesson,sound,shortcuts});
function paintLabels(){
  // seed each open-top bin with a few examples, so the bin itself shows what goes in it
  const examples=['can','pet','box','bag','aa'];
  CH.forEach((c,i)=>{
   for(const prop of c.pile)prop.removeFromParent();
   for(const shade of c.shades||[]){shade.removeFromParent();shade.material.dispose()}
   c.shades=[];c.pile=[];c.nextSlot=0;
   addToBin(c,stationItem(examples[i],i===0?3:0));
  });
}
performance.mark('fixtures');
paintLabels();

const attractItems=[['box',1],['duck',0],['can',0],['bowling',0],['paper',0],['pet',1],['can',3],['aa',0],['bag',0]];
function showTitle(){
 S.preview=true;S.speed=.19;S.spawnT=4.7;S.demoN=0;
 layout.placeSign(true);
 document.body.classList.add('title');
 for(const [k,x,z,angle,variant=0] of [
  ['can',-4.982,-.273,.242,3],['pet',-2.71,.062,-.412,0],['can',-1.475,-.087,.363],
  ['duck',-.749,.019,.066],['box',.506,.126,-.183],['bag',1.902,.197,-.473],
  ['aa',2.882,-.359,.47],['can',3.066,.489,-.428,3]
 ]){
  const it=spawn(k,x,variant);
  it.obj.rotation.y=angle;it.obj.position.z=z;footprint(it);placeContact(it);
  if(it.hint)it.hint.visible=false;
 }
 crew.step(0,0);
}
performance.mark('bins');
opening.progress(74);
camera.fov = 28.12; resize();
const requestedShift=debugMode?params.get('shift'):null;
const direct=requestedShift==='endless'?8:/^[1-8]$/.test(requestedShift)?Number(requestedShift):0;
if(!direct&&!params.has('clean'))showTitle();
else document.body.classList.remove('title');
function begin(n){sound.unlock();startShift(n)}
const again=()=>begin(S.endless?8:S.result?.stars?S.shiftN+1:S.shiftN);
const shifts=board(S,careerLog,begin,()=>{
 careerLog.reset();resetMem();shortcuts.reset();journal.reset();begin(1);
},refresh);
function phoneMode(){
 touch=S.touch=true;shortcuts.useTouch();deck?.useTouch();
 if(practice.active){
  // A second thumb can tap a cart before the first live outline is
  // drawn. The removed exercise must never count toward the real shift.
  practice.stop();drawnPick=null;syncPick();
  lesson.update(0,clock.t,guide,null,null,true,camera,!S.rideTaught,S.items,true);
 }
 fullscreenButtons();gestureGuide=phoneGuide();
 loupe.enableTouch(it=>S.running&&!S.paused&&!grab&&!!it&&visiblePick()===it,inspect);
 const debugLabel=document.getElementById('debugShifts');
 if(debugLabel)debugLabel.title='Toque em um turno.';
 const shadow=lights.sun.shadow;
 if(shadow.map){shadow.map.dispose();shadow.map=null}
 shadow.mapSize.set(768,768);
 shadow.autoUpdate=false;shadow.needsUpdate=true;
 displayDpr=0;quality=1;frameTimes.length=0;
 resize();
 addEventListener('pointerup',sound.unlock,{capture:true,once:true});
}
input.change=phoneMode;
if(input.active)phoneMode();
addEventListener('keydown',e=>{
 if(window.CATA||!stationLive||S.running||S.bookOpen||S.dialog||S.celebration||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.target.tagName!=='BUTTON'&&(e.key==='Enter'||e.key===' ')){
  e.preventDefault();if(S.result)again();else begin();
 }
});
$('againBtn').onclick=again;
if(direct)startShift(direct);
let avisarPreparo;const preparo=new Promise(ok=>avisarPreparo=ok);
function stationReady(){
 avisarPreparo();
 stationLive=true;opening.done();
 $('goBtn').onclick=()=>begin();
 if(opening.requested&&!S.running)begin();
 last=performance.now();
 if(!manual)requestAnimationFrame(tick);
 prepareStock(S.shiftN||careerLog.status().next);
 // Os retratos do álbum são desenhados quando ele abre, como no celular: desenhar no começo travava o primeiro turno.
}
if(manual){
 if(!params.has('arrival'))stationReady();
}else{
 requestAnimationFrame(prepareStation);
}
function settle(){
 // Do not run the shift clock while the first frame is still on the GPU.
 const gen=deviceGeneration;
 const gl=renderer.getContext(),fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
 gl.flush();
 return new Promise(done=>{
  function present(){
   if(deviceOut||gen!==deviceGeneration){done();return}
   if(fence&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
    requestAnimationFrame(present);return;
   }
   if(fence)gl.deleteSync(fence);
   done();
  }
  requestAnimationFrame(present);
 });
}
async function prepareStation(){
 if(deviceOut||stationLive)return;
 const generation=deviceGeneration;
 const interrupted=()=>generation!==deviceGeneration||deviceOut||stationLive;
 // Keep the first real tap responsive while the renderer prepares materials.
 performance.mark('prepare');
 opening.progress(80);
 const parallel=renderer.extensions.has('KHR_parallel_shader_compile');
 const panorama=scenery.prepare(renderer,layout.view.far,parallel);
 if(parallel)await Promise.all([panorama,renderer.compileAsync(scene,camera)]);
 else{
  renderer.compile(scene,camera);
  await settle();
 }
 if(interrupted())return;
 performance.mark('programs-ready');
 opening.progress(92);
 if(opening.requested&&!S.running)begin();
 renderFrame();
 performance.mark('first-submit');
 await settle();
 if(interrupted())return;
 if(opening.requested&&!S.running){
   // A press during the draw should reveal the first can, not the title.
   begin();renderFrame();await settle();
   if(interrupted())return;
 }
 frames=0;epoch=performance.now();stationReady();
}
// Os itens do primeiro dia são montados e preparados ainda no carregamento, para não travar quando cada um chega.
const estoque=()=>{for(const tipo of new Set([...DAYS[0].opening,...DAYS[0].feature])){const {obj,contact}=stationItem(tipo,0);renderer.initTexture(contact.map);renderer.compile(obj,camera,scene)}};
window.TS = { estoque, preparo, S, sound,stationSound,crew, scene,layout, resetMem, CH, MASTERY, startShift, endShift, spawn, sortInto, THUMBS, NAMES, TYPES, CATS, FACTS, DAYS, camera, renderer, setVisible: v => visible = v, render: () => renderFrame(), step: (sec, dt = 1 / 30) => { for (let t = 0; t < sec; t += dt) update(dt); }, items: () => S.items };
// Local capture controls share the game's renderer, models and light rig.
if(manual)window.TS.stage={T:THREE,kit,letters,lights,scenery,conveyor,bank,itemsG,binG,lesson,titleMode,beltTex,footprint,makeItem,deliver};
performance.mark('ui');
document.dispatchEvent(new CustomEvent('ts-ready'));

// Public capture and testing API. Simulation time is independent of the GPU.
const cams=window.__cams={
  gameplay:{pos:camera.position.toArray(),look:layout.view.look,fov:camera.fov},
  'trailer-opening':{pos:[2.949,4.277,9.362],look:[.428,.82,-.052],fov:35.64},
  lupe:{pos:[-1.22,2.184,.81],look:[-1.693,1.841,-1.56],fov:27.19},
  marco:{pos:[2.564,2.204,.81],look:[3.041,1.864,-1.56],fov:27.83},
  polo:{pos:[-1.47,1.977,1.08],look:[-1.716,1.639,-1.55],fov:36.541},
  hoodie:{pos:[2.741,1.977,1.08],look:[3.107,1.655,-1.55],fov:36.641},
  cue:{pos:[-1.04,2.474,1.166],look:[-1.69,1.596,-1.3],fov:38.55},
  veteran:{pos:[-.724,2.037,.988],look:[-1.768,1.689,-1.533],fov:34.646},
  comic:{pos:[1.871,2.306,1.446],look:[3.042,1.733,-1.453],fov:34.13},
  rookie:{pos:[2.154,1.97,.991],look:[3.034,1.69,-1.533],fov:34.962},
  pair:{pos:[.612,3.222,5.826],look:[.63,1.446,-1.47],fov:28.23},
  bayside:{pos:[-1.36,2.01,-1.4],look:[-6.17,.54,-9],fov:33},
  lids:{pos:[.55,5.46,8.65],look:[.55,.95,.92],fov:34}
};
let frames=0, epoch=performance.now(), sceneCalls=0,shadowAt=-Infinity;
window.__fps=0; window.__tris=0;
function renderFrame(now=performance.now()){
  if(deviceOut)return;
  redraw=false;
  const clean=document.body.classList.contains('clean');
  const pick=activePick();
  const playing=S.running&&!practice.active&&!S.paused&&!S.dialog&&!S.bookOpen&&!clean;
  const subject=touch&&held?held:pick;
  const inspecting=loupe.update(playing?subject:null,clock.t,touch&&!!selected&&selected===pick);
  if(playing)journal.compare(pick);
  if(journal.showing||S.bookOpen||S.dialog||S.result)ensurePortraits(renderer,scene);
  const tip=!!(gestureGuide&&playing&&!loupe.expanded&&!held&&pick&&S.shiftN===1&&S.pulled<2&&S.t<12&&S.teachTouch);
  const banner=loupe.expanded||tip||showingNotice||journal.showing||(S.running&&trace?.expanded)||(inspecting&&width<=height*.9);
  titleMode.covered(practice.active||(banner&&!clean&&!S.paused));
  for(const actor of [crew.lupe,crew.marco]){
   const distance=camera.position.distanceTo(actor.root.position);
   const pixels=renderer.domElement.height*.302*actor.root.scale.x/(distance*Math.tan(camera.fov*Math.PI/360));
   actor.detail(pixels>147);
  }
  crew.present();
  if(touch&&(now-shadowAt>=1000/30||held||manual)){
   lights.sun.shadow.needsUpdate=true;shadowAt=now;
  }
  layout.prepare(S.items);
  const eye=edgeCamera(camera);
  scenery.draw(renderer,eye,layout.view.far===camera?eye:edgeCamera(layout.view.far),touch);
  layout.restore();
  drawnPick=pick;
  if(held)rememberHighlight();
  if(gestureGuide){
   const target=playing&&held&&grab.swipe?project(v3.set(grab.shown.x,CY,(CZ0+CZ1)/2)):null;
   gestureGuide.draw(tip,target);
  }
  trace?.frame();
  window.__tris=renderer.info.render.triangles;sceneCalls=renderer.info.render.calls;
  loupe.draw(clock.t);
  if(++frames && now-epoch>750){ window.__fps=+(frames*1000/(now-epoch)).toFixed(1); frames=0;epoch=now; }
}
window.__render=renderFrame;
window.__setCam=pose=>{
  const {pos,look,fov}=typeof pose==='string'?cams[pose]:pose;
  camera.position.set(...pos);camera.lookAt(...look);
  if(fov)camera.fov=fov;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();zones.resize(width);
};
window.__sim=sec=>{
  const dt=1/60,n=Math.floor(sec*60+1e-8);
  for(let i=0;i<n;i++) update(dt);
  if(sec-n*dt>1e-8)update(sec-n*dt);
};
window.__start=startShift;
window.__spawn=(type,x)=>spawn(type,x).id;
window.__sort=(id,bin)=>{
 const it=S.items.find(i=>i.id===id),c=typeof bin==='number'?CH[bin-1]:CH.find(c=>c.cat===bin);
 if(!S.running||S.paused||practice.active||!it||!['belt','held'].includes(it.state)||!c)return false;
 if(held===it)releasePointer();
 sortInto(it,c.cat);syncPick();
 return true;
};
function project(p){
  layout.screenPoint(v3.copy(p));
  return [(.5+v3.x*.5)*width,(.5-v3.y*.5)*height];
}
function clientPoint(p){
 const pxy=project(p);pxy[0]+=contentLeft;pxy[1]+=contentTop;return pxy;
}
window.__state=()=>({
 touch,deviceOut,pixelRatio:ideal*quality,shadowSize:lights.sun.shadow.mapSize.x,
 controls:S.mode,pace:pace.status(),pick:visiblePick()?.id??null,focus:activePick()?.id??null,pickZone:{left:ENTER,right:EXIT},shortcuts:shortcuts.state(),keyLesson:practice.state(),audio:sound.state(),book:[...journal.book],bookOpen:!!S.bookOpen,paused:S.paused||practice.active,demo:lesson.sample.cursor.visible,crew:crew.state(),running:S.running,shift:S.shiftN,t:S.t,dur:S.dur,score:S.score,streak:S.streak||0,passed:S.passed,pulled:S.pulled,wrong:S.wrong,
 sorted:grade(S).percent,graded:S.graded,firstTry:S.firstTry,combo:multiplier(S.streak),bestStreak:S.bestStreak,misses:{...S.misses},
 career:careerLog.status(),result:S.result,rank:careerLog.status().rank,lives:S.lives,endless:S.endless,rushCount:S.rushCount,rushLeft:S.rushLeft,
 celebration:S.celebration,dialog:S.dialog,facts:[...journal.facts],loupe:loupe.state(),spot:journal.spotState(),
 differences:[...journal.differences],contam:S.contam,speed:S.speed,slow:S.slow,
 sparks:effects.sparks.length,wraps:effects.wraps.length,stop:S.stop,jam:S.jam,jams:S.jams,fires:S.fires,finds:[...S.finds],route:S.route,avail:[...S.avail],
 held:grab?.item.id??null,selected:selected?.id??null,over:overChute?.cat??null,guide:practice.active?practice.target?.id??null:(held?held.hint?.visible?held.id:null:guide.item?.id??null),seen:[...SEEN],mastery:{...MASTERY},
 bins:CH.map(c=>({cat:c.cat,unlocked:true,x:c.x,lid:false,lift:c.lift,screen:clientPoint(new THREE.Vector3(c.x,CY,(CZ0+CZ1)/2))})),
 items:S.items.map(i=>({id:i.id,type:i.type,cat:i.cat,name:i.name,pile:!!i.pile,lookalike:!!i.lookalike,practice:!!i.practice,state:i.state,skipped:!!i.skipped,x:i.obj.position.x,z:i.obj.position.z,screen:i===held&&grab?.moved?[hand.x+contentLeft,hand.y+contentTop]:clientPoint(i.obj.position),hint:i.hint?.visible||false,taught:!!i.taught,motion:i.state==='fly'?i.fly.method:null})),
 gesture:held?grab.swipe?'swipe':'drag':null,quality,renderSize:[renderer.domElement.width,renderer.domElement.height],fps:window.__fps,tris:window.__tris,calls:sceneCalls
});
}
mountStation();
