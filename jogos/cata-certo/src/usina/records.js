import {TYPES,CATS} from './items.js';
import {findKeys,portraits as images} from './portraits.js';
import {FACTS} from './facts.js';
import {bayPrint} from './bay-print.js';
import {rng} from './kit.js';
import {mark} from './marks.js';
import {DAYS} from './shifts.js';
import {readProgress,saveProgress} from './progress.js';
import {awardStars} from './board.js';
import {postcard,downloadCard} from './postcard.js';
import {emblem} from './hauler.js';
import {comparisons,compareByType,difference} from './comparisons.js';
import {inReach} from './pick-zone.js';

const $=id=>document.getElementById(id);
export function portrait(type){
 return '<img alt="" draggable="false" data-portrait="'+type+'"'+(images[type]?' src="'+images[type]+'"':'')+'>';
}
const short={bowling:'Boliche',duck:'Patinho',juicer:'Espremedor',trophy:'Troféu',keyboard:'Teclado',lanyards:'Crachás',
 goggles:'Óculos',horn:'Buzina',cableCar:'Bondinho',seal:'Foca',wheel:'Roda',headset:'Visor',hoodie:'Moletom',pitch:'Slides',pin:'Broche'};
const facts={
 cups:['coffeeCup','Copos e tampas'],cartons:['juice','Caixinhas'],foil:['foil','Alumínio'],caps:['pet','Tampas'],
 film:['bag','Sacolas'],mylar:['chips','Salgadinhos'],foam:['foam','Isopor'],compostable:['fork','Garfo verde'],
 hanger:['hanger','Cabides'],rigid:['toy','Plástico duro'],ceramic:['mug','Louça'],paint:['paint','Latas de tinta'],
 shredded:['shredded','Picado'],cells:['aa','Pilhas']
};
const two=n=>String(n).padStart(2,'0');
const slot=(k,found)=>'<span class="sticker '+(found?'got':'missing')+'">'+portrait(k)+(found?'':'<i>?</i>')+'</span>';
const destination=k=>'<span class="dest '+TYPES[k].cat+'">'+CATS[TYPES[k].cat].label+'</span>';
function paper(){
 const r=rng(130),pulp=document.createElement('canvas');
 pulp.width=pulp.height=128;
 const ctx=pulp.getContext('2d',{willReadFrequently:true});
 const pixels=ctx.createImageData(128,128);
 for(let i=0;i<pixels.data.length;i+=4){
  pixels.data[i]=237;pixels.data[i+1]=186;pixels.data[i+2]=114;pixels.data[i+3]=119*r();
 }
 ctx.putImageData(pixels,0,0);
 document.body.style.setProperty('--pulp','url('+pulp.toDataURL()+')');
}
function collection(key,list){
 const values=new Set();
 const saved=readProgress(key);
 if(Array.isArray(saved))for(const k of saved)if(list.includes(k))values.add(k);
 function save(){saveProgress(key,[...values])}
 function add(k){
  if(!list.includes(k)||values.has(k))return false;
  values.add(k);save();return true;
 }
 function reset(){values.clear();save()}
 return {values,add,reset,list};
}
export function records(s,refresh){
 paper();
 const finds=collection('cata-certo.book',findKeys);
 const lessons=collection('cata-certo.facts',Object.keys(FACTS));
 const differences=collection('cata-certo.differences',comparisons.map(p=>p.id));
 const leaf=document.createElement('canvas');
 leaf.width=leaf.height=120;
 const phone=document.documentElement.classList.contains('touch');
 emblem(leaf.getContext('2d',phone?{willReadFrequently:true}:{}),0,0,120);
 const leafIcon='<img class="leaf" alt="Rio Limpo" src="'+leaf.toDataURL()+'">';
 const notes=[],card=$('findCard');
 const spot=$('spotCard'),pending=[],presented=new Map();
 let current=null,seconds=0,previous=null;
 function reveal(pair){
  current=pair;seconds=pair?2.65:0;
  document.body.classList.toggle('comparing',!!pair);
  spot.hidden=!pair;
  spot.lastElementChild.innerHTML=pair?difference(pair,portrait):'';
  if(pair)differences.add(pair.id);
 }
 // Compare what the player has actually seen. Prefer a partner on the
 // belt, then the most recently outlined partner this shift. The order
 // of arrival does not matter. A new neighbour can enter the zone even
 // while the outline stays on the same object.
 function compare(item){
  if(!item)return;
  const type=item.type,options=compareByType.get(type);
  if(!options)return;
  let match,priority=-Infinity;
  for(const p of options){
   if(differences.values.has(p.id)||pending.includes(p))continue;
   const other=p.a===type?p.b:p.a;
   const neighbour=s.items.find(q=>q.type===other&&!q.skipped&&(inReach(q)||
     item.lookalike&&q.lookalike&&q.state==='belt'&&q.obj.position.x<item.obj.position.x));
   const rank=neighbour?s.t+10-Math.abs(neighbour.obj.position.x-item.obj.position.x):
    previous!==item?presented.get(other)??-Infinity:-Infinity;
   if(rank>priority){match=p;priority=rank}
  }
  previous=item;presented.set(type,s.t);
  if(match){
   if(current)pending.push(match);
   else reveal(match);
  }
 }
 function spotState(){
  return {active:!!current,id:current?.id??null,pair:current?[current.a,current.b]:[],left:seconds};
 }
 let cardTime=0;
 function clearCards(){
  notes.length=0;cardTime=0;card.className='hud';card.textContent='';
  pending.length=0;previous=null;presented.clear();reveal(null);
 }
 function showNote(){
  if(cardTime>0||!notes.length)return;
  const {key,isFact,type}=notes.shift();
  if(isFact){
   const line=FACTS[key].byType?.[type]??FACTS[key].short;
   card.innerHTML='<b>'+leafIcon+'Você sabia?</b><p>'+line+'</p>';
  }else{
   const t=TYPES[key];
   card.innerHTML=portrait(key)+'<div><small>ACHADO CURIOSO '+finds.values.size+' / '+findKeys.length+'</small><b>'+
    t.name+'</b><p>'+t.cap+'</p><p class="why">'+t.why+' → '+destination(key)+'</p></div>';
  }
  card.className='hud on '+(isFact?'fact':'find');cardTime=3.6;
 }
 function observe(type){
  const key=TYPES[type].fact;
  if(!key||!lessons.add(key))return;
  notes.push({isFact:true,key,type});showNote();
 }
 function remember(key){
  finds.add(key);
  notes.push({isFact:false,key});showNote();
 }
 function tick(dt,interrupted){
  if(interrupted)return;
  if(current){
   seconds=Math.max(0,seconds-dt);
   if(seconds<=1e-6)reveal(pending.shift()||null);
   return;
  }
  cardTime=Math.max(0,cardTime-dt);
  if(cardTime<=1e-6&&card.classList.contains('on')){
   cardTime=0;card.classList.remove('on');card.textContent='';showNote();
  }
 }
 let opener=null,shelf=finds,page=0;
 const pageSize=9;
 const indexById=new Map(comparisons.map(p=>[p.id,p]));
 function hideBook(){
  if(!s.bookOpen)return;
  s.bookOpen=false;
  $('book').classList.add('hide');document.body.classList.remove('reading');
  opener?.focus({preventScroll:true,focusVisible:false});
 }
 function choose(k){
  if(!shelf.values.has(k))return;
  const fact=shelf===lessons;
  for(const el of $('index').children)el.setAttribute('aria-pressed',String(el.dataset.pick===k));
  if(shelf===differences){
   $('folio').innerHTML='<h3>Ache a diferença</h3><div class="pairViews">'+difference(indexById.get(k),portrait)+'</div>';
   refresh();return;
  }
  const key=fact?facts[k][0]:k,t=TYPES[key];
  $('folio').innerHTML='<div class="stamped">'+
   '<span class="edition">Nº '+two(1+shelf.list.indexOf(k))+'</span>'+portrait(key)+
   '</div><div class="legend"><h3>'+(fact?facts[k][1]:t.name)+'</h3><p>'+(fact?FACTS[k].text:t.cap)+'</p>'+
   (fact?'<small>'+leafIcon+'Regra desta cooperativa. Na sua cidade pode mudar.</small>':'<p class="why">'+t.why+' → '+destination(k)+'</p>')+'</div>';
  refresh();
 }
 function showShelf(next){
  shelf=next;
  const fact=shelf===lessons,has=shelf.values;
  $('book').classList.remove('pairs');
  $('factTools').hidden=!fact;
  $('pairPages').hidden=true;
  $('showDifferences').innerHTML='Ache a diferença <b>'+differences.values.size+'</b>'+mark('arrow');
  $('tabFacts').setAttribute('aria-pressed',String(fact));
  $('tabFinds').setAttribute('aria-pressed',String(!fact));
  $('count').textContent=has.size+' de '+shelf.list.length+(fact?' guardadas':' achados');
  $('index').innerHTML=shelf.list.map((key,i)=>{
   const own=has.has(key);
   const [picture,title]=fact?facts[key]:[key,short[key]];
   return '<button type="button" data-pick="'+key+'"'+(own?'':' disabled')+'>'+
    slot(picture,own)+'<span class="name">'+(own?title:'Nº '+two(i+1))+'</span></button>';
  }).join('');
  if(has.size)choose([...has].at(-1));
  else $('folio').innerHTML='<div class="stamped empty">'+bayPrint()+'</div>'+
   '<div class="legend"><h3>'+(fact?'Você sabia?':'Esteira 3')+'</h3><p>'+
   (fact?'As curiosidades da placa aparecem aqui enquanto você joga.':'Cada coisa estranha aparece nesta esteira.')+'</p></div>';
  refresh();
 }
 function showPairs(n=0){
  shelf=differences;page=n;
  const all=[...differences.values].reverse(),pages=Math.ceil(all.length/pageSize);
  const batch=all.slice(n*pageSize,(n+1)*pageSize);
  $('book').classList.add('pairs');
  $('count').textContent=all.length+' de '+differences.list.length+' pares';
  $('showDifferences').innerHTML=mark('back')+'Curiosidades';
  $('pairPages').hidden=pages<2;
  $('pairPage').textContent=(n+1)+' / '+pages;
  $('prevPairs').disabled=n===0;$('nextPairs').disabled=n+1>=pages;
  const blanks=Math.min(pageSize,differences.list.length-n*pageSize)-batch.length;
  $('index').innerHTML=batch.map(key=>{
   const {a,b}=indexById.get(key);
   return '<button type="button" data-pick="'+key+'" aria-label="'+TYPES[a].name+' e '+TYPES[b].name+'">'+
    portrait(a)+portrait(b)+'</button>';
  }).join('')+'<span class="pairSlot" aria-hidden="true"><i>?</i><i>?</i></span>'.repeat(blanks);
  if(batch.length)choose(batch[0]);
  else{
   $('index').innerHTML='<p>Os pares parecidos aparecem aqui enquanto você joga.</p>';
   $('folio').innerHTML='<div class="stamped empty">'+bayPrint()+'</div><div class="legend"><h3>Ache a diferença</h3></div>';
   refresh();
  }
 }
 $('showDifferences').onclick=()=>shelf===differences?showShelf(lessons):showPairs();
 $('prevPairs').innerHTML=mark('back');$('nextPairs').innerHTML=mark('arrow');
 $('prevPairs').onclick=()=>showPairs(page-1);$('nextPairs').onclick=()=>showPairs(page+1);
 function openBook(){
  if(s.running&&!s.paused||s.dialog)return;
  opener=document.activeElement;s.bookOpen=true;
  document.body.classList.add('reading');$('book').classList.remove('hide');
  showShelf(finds);$('closeBook').focus({preventScroll:true,focusVisible:false});
 }
 $('tabFacts').onclick=()=>showShelf(lessons);
 $('tabFinds').onclick=()=>showShelf(finds);
 $('closeBook').innerHTML=mark('close');
 $('closeBook').onclick=hideBook;
 $('book').addEventListener('click',e=>{if(e.target===$('book'))hideBook()});
 $('index').onclick=e=>choose(e.target.closest('[data-pick]')?.dataset.pick);
 document.querySelector('.binding').innerHTML='<i></i>'.repeat(8);
 for(const el of document.querySelectorAll('.openBook')){
  el.innerHTML=mark('book')+'Álbum';
  el.onclick=openBook;
 }
 addEventListener('keydown',e=>{
  if(s.dialog)return;
  if(s.bookOpen&&e.key==='Escape'){
   e.preventDefault();e.stopImmediatePropagation();hideBook();
  }
  if(e.key==='Tab'&&!e.altKey&&!e.ctrlKey){
   const active=s.bookOpen?'book':s.paused?'pause':!s.running&&!s.preview?'result':'';
   if(!active||$(active).classList.contains('hide'))return;
   const controls=Array.from($(active).querySelectorAll('button:enabled')).filter(b=>b.getClientRects().length);
   const first=controls[0],last=controls.at(-1);
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
 });
 function clear(){
  hideBook();clearCards();
  document.body.classList.remove('finished');
  $('result').classList.add('hide');
 }
 function reset(){finds.reset();lessons.reset();differences.reset();clear()}
 function report(){
  const r=s.result,day=DAYS[s.shiftN-1],last=day.n===7&&r.stars>0;
  const grade=['Tente de novo','Turno cumprido','Bom turno','Fardo nota dez'][r.stars];
  const line=last?'Modo sem fim liberado':r.unlocked?DAYS[day.n].label+' liberado':
   r.stars===0?'Acerte 70% de primeira para ganhar uma estrela.':'Maior sequência · '+s.bestStreak;
  document.body.classList.add('finished');
  $('result').classList.toggle('endless',s.endless);
  $('resStars').innerHTML=s.endless?'':awardStars(r.stars);
  $('resTitle').textContent=s.endless?(r.newHigh?'Novo recorde!':'Fim da linha'):last?r.rank:grade;
  $('resSub').textContent=s.endless?'Seu recorde · '+r.high.toLocaleString('pt-BR'):
   (r.promoted?'Subiu de cargo · '+(last?'':r.rank+'   /   '):'')+line;
  $('serial').textContent=s.endless?'GALPÃO 3   •   SEM FIM':(day.label+'   /   '+day.district).toUpperCase();
  const stat=(label,n,icon='')=>'<div><dt>'+(icon?mark(icon):'')+label+'</dt><dd>'+n+'</dd></div>';
  $('resHero').innerHTML=stat('Pontos',s.score.toLocaleString('pt-BR'),'star')+stat('Certos de primeira',r.percent+'%','sorted');
  $('resStats').innerHTML=stat('Itens separados',s.pulled)+stat('Máquina travada',s.jams)+stat('Pilhas perdidas',s.fires)+stat('Erros de caçamba',s.wrong);
  $('resCount').textContent=s.finds.size+' / '+findKeys.length+' achados';
  $('missLabel').textContent=r.missed.length?'Mais errados':'Nenhum erro!';
  $('resFinds').innerHTML=r.missed.map(([k,n])=>'<div class="entry"><div class="sample">'+portrait(k)+
   (n>1?'<em>×'+n+'</em>':'')+'</div><strong>'+TYPES[k].name+'</strong>'+destination(k)+'</div>').join('');
  $('resFinds').hidden=!r.missed.length;
  if(s.endless){
   postcard($('postcard'),s);
   $('saveCard').onclick=()=>downloadCard($('postcard'),s.score);
  }
  const go=s.endless?'Jogar de novo':r.stars?last?'Jogar sem fim':'Próximo turno':'Repetir o turno';
  $('againBtn').innerHTML=go+mark('arrow');
  $('result').classList.remove('hide');
  $('againBtn').focus({preventScroll:true,focusVisible:false});
  refresh();
 }
 return {report,clear,remember,observe,reset,tick,clearCards,book:finds.values,facts:lessons.values,
  compare,spotState,differences:differences.values,get showing(){return cardTime>0||!!current}};
}
