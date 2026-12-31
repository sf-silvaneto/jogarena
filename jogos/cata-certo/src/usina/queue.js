import {DAYS,LOOKALIKES} from './shifts.js';

// Draw without replacement from a themed load. Intersperse new stock with
// familiar pieces, then rotate through the full pool before refilling it.
export function truck(day,types,random=Math.random){
 const spec=DAYS[day-1],pool=Object.keys(types).filter(k=>types[k].shift<=day);
 const pick=list=>list[Math.floor(random()*list.length)];
 const recent=[],intro=[...spec.opening];
 function shuffle(a){
  for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
 }
 const fresh=shuffle(pool.filter(k=>types[k].shift===day&&!intro.includes(k)));
 let stock=shuffle(pool.filter(k=>!intro.includes(k)&&!fresh.includes(k)));
 let pairPool=[],issue=0;
 const order=shuffle(LOOKALIKES.map(p=>[...p]));
 function draw(list){
  const i=list.findIndex(k=>!recent.includes(k));
  return list.splice(i<0?0:i,1)[0];
 }
 function normal(){
  if(intro.length)return intro.shift();
  if(fresh.length&&(issue%3===0||!stock.length))return draw(fresh);
  if(spec.feature.length&&random()<[.18,.21,.62,.22,.47,.50,.42][day-1]){
   const eligible=spec.feature.filter(k=>!recent.includes(k));
   if(eligible.length)return pick(eligible);
  }
  if(!stock.length)stock=shuffle([...pool]);
  return draw(stock);
 }
 function next(){
  let keys,kind='single';
  if(!intro.length&&day>=4&&issue%9===4){
   if(!pairPool.length)pairPool=shuffle([...order]);
   keys=[...pairPool.pop()];
   if(random()<.5)keys.reverse();
   kind='lookalike';
  }else if(!intro.length&&day>=5&&issue%13===8){
   const a=pick(['duck','tallboy','juice','toy','tin','pet','coffeeCup','mug','robot','cereal']);
   const b=pick(['bag','bag','film','mail','chips']);
   keys=[a,b];kind='pile';
  }else keys=[normal()];
  issue++;
  for(const k of keys){
   const i=fresh.indexOf(k);
   if(i>=0)fresh.splice(i,1);
   const j=stock.indexOf(k);
   if(j>=0)stock.splice(j,1);
   recent.unshift(k);
   recent.length=Math.min(4,recent.length);
  }
  return {keys,kind};
 }
 return {pool,next};
}
