import {debugMode,readProgress,saveProgress} from './progress.js';

// Display order is the unlock order. Rate is the interval between objects
// in seconds. The two endpoints ease into a faster second minute.
export const DAYS=[
 {day:'Seg',title:'Primeiro dia',district:'Centro',twist:'Latas, garrafas, papel e caixas',
  rate:[1.34,.935],speed:[1.76,2.08],rush:[],opening:'can pet paper box',
  feature:'pet can paper box'},
 {day:'Ter',title:'Coleta surpresa',district:'Praia',twist:'Sacolas, isopor e canecas',
  rate:[1.27,.92],speed:[1.815,2.13],rush:[],opening:'bag mug foam jug coffeeCup cupLid',
  feature:'mug foam jug bag tub'},
 {day:'Qua',title:'Depois do jogão',district:'Centro',twist:'Muita lata e a primeira correria',
  rate:[1.215,.905],speed:[1.865,2.18],rush:[52],rushFloor:.699,opening:'tallboy energy crushed chips pieTin foil',
  feature:'can seltzer tallboy crushed energy tin tuna lid foil pieTin'},
 {day:'Qui',title:'Vendo dobrado',district:'Porto',twist:'Eletrônicos e itens parecidos',
  rate:[1.165,.89],speed:[1.92,2.23],rush:[47,93],rushFloor:.687,opening:'aa nineVolt phone',
  feature:'aa powerbank robot phone nineVolt coinCell'},
 {day:'Sex',title:'Dia de mudança',district:'Vila',twist:'Achados curiosos e montes',
  rate:[1.115,.876],speed:[1.975,2.28],rush:[32,89],rushFloor:.675,opening:'duck bowling movingBox goggles trophy',
  feature:'duck bowling trophy juicer goggles horn wheel cableCar seal'},
 {day:'Seg',title:'Fim de ano',district:'Praia',twist:'Embrulhos, pisca-pisca e caixas',
  rate:[1.069,.858],speed:[2.03,2.33],rush:[37,94],rushFloor:.663,opening:'wrapping lights box shredded bow headset',
  feature:'wrapping lights box parcel movingBox bow shredded'},
 {day:'Ter',title:'Limpa no escritório',district:'Distrito',twist:'Teclados, brindes e eletrônicos',
  rate:[1.022,.84],speed:[2.085,2.38],rush:[30,97],rushFloor:.651,opening:'keyboard lanyards vape hoodie pitch pin',
  feature:'keyboard lanyards vape hoodie pitch pin sticky pen'},
 {title:'Sem fim',district:'Galpão 3',twist:'Todos os itens · 5 erros',
  rate:[1.022,.68],speed:[2.085,2.6],rush:[],opening:'',feature:''}
].map((d,i)=>({...d,n:i+1,opening:d.opening.split(' ').filter(Boolean),feature:d.feature.split(' ').filter(Boolean),
 rushLength:i<5?10:9,label:i===7?'Sem fim':'Semana '+(i<5?1:2)+' · '+d.day}));
export const LOOKALIKES=[['silverCan','silver'],['foil','bag'],['juice','chips'],['toy','robot']];
export const SHIFTLENGTH=120;
export function multiplier(streak){
 return streak>=50?4:streak>=25?3:streak>=10?2:1;
}
export function stars(first,total){
 if(!total)return 0;
 const score=100*first;
 return score>=95*total?3:score>=85*total?2:score>=70*total?1:0;
}
// A recovered item is still valuable. Judge the first decision exactly
// once so it can't be farmed for stars or charged again in the crusher.
export function judge(s,item,correct){
 if(item.judged)return;
 item.judged=true;
 s.graded++;
 if(correct){s.firstTry++;return}
 s.misses[item.type]=(s.misses[item.type]||0)+1;
 if(s.endless)s.lives=Math.max(0,s.lives-1);
}
export function missedMost(s){
 return Object.entries(s.misses).sort((a,b)=>b[1]-a[1]).slice(0,3);
}
export function grade(s){
 const percent=s.graded?Math.floor(100*s.firstTry/s.graded):s.running?100:0;
 return {percent,stars:stars(s.firstTry,s.graded)};
}
const titles=['Aprendiz','Triador','Triador','Triador sênior','Triador sênior','Chefe de esteira','Chefe de esteira','Herdeiro da Lupe'];
const key='cata-certo.career';
export function career(){
 let best,record;
 function load(){
  const data=readProgress(key);
  best=Array(7).fill(0);
  if(Array.isArray(data?.stars))for(const [i,n] of data.stars.slice(0,7).entries()){
   if(!Number.isInteger(n)||n<1||n>3)break;
   best[i]=n;
  }
  record=Number.isSafeInteger(data?.high)&&data.high>=0?data.high:0;
 }
 load();
 // A debug visit can leave gaps. Rank still follows the unbroken streak.
 const completed=()=>best.includes(0)?best.indexOf(0):best.length;
 const canPlay=n=>Number.isInteger(n)&&n>=1&&n<=(debugMode?DAYS.length:completed()+1);
 const status=()=>({stars:[...best],next:completed()+1,rank:titles[completed()],high:record});
 function save(){
  saveProgress(key,{stars:best,high:record});
 }
 function finish(s){
  const before=status(),n=s.shiftN;
  if(!canPlay(n))throw Error('Turno trancado');
  const result=grade(s);
  if(n===8)record=Math.max(record,s.score);
  else best[n-1]=Math.max(before.stars[n-1],result.stars);
  save();
  const after=status();
  return {...result,rank:after.rank,promoted:before.rank!==after.rank,unlocked:after.next>before.next,
   high:after.high,newHigh:after.high>before.high,missed:missedMost(s)};
 }
 function reset(){best.fill(0);record=0;save()}
 return {status,canPlay,finish,reset};
}
