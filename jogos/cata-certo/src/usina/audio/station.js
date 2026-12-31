import {instruments} from './instruments.js';

// This score can play in an AudioContext or at exact times in an
// OfflineAudioContext. No recordings, network fetches or wall-clock timers.
export function stationSound(ctx,dest=ctx.destination,seed){
 const sounds=instruments(ctx,dest,seed);
 const {note,knock,air,mallet,phrase,rand}=sounds;
 function rattle(t,p,force=1){
  for(let i=0;i<5;i++){
   const q=rand();
   air(t+.069*i*q,920+2350*q,.9,(.084+.088*q)*force,.061+q*.107,.002,p+.104*q);
  }
 }
 function can(t,p,tone){
  knock(t,186*tone,.64,p);
  for(const [hz,vol,decay] of [[651,.052,.175],[1201,.078,.285],[1843,.063,.21],[2984,.067,.218],[4217,.047,.103],[5339,.021,.104]]){
    note(t+.002,hz*tone,vol,decay,hz*tone*.994,.0014,p);
    note(t+.058,hz*tone*1.075,vol*.537,decay*.69,hz*tone*1.029,.0017,p);
  }
  air(t,3763,1.39,.138,.097,.0013,p,2044);
  note(t+.13,2144*tone,.024,.264,2117*tone,.002,p+.09);
  knock(t+.149,172,.261,p+.06);
 }
 function plastic(t,p,k){
  const f=({jug:239,tub:361,pet:313})[k];
  knock(t,f*.433,.573,p);
  note(t,f*1.173,.175,.186,f*.76,.005,p);
  note(t,f*2.15,.072,.112,f*1.861,.004,p);
  note(t+.081,f*1.63,.066,.136,f*1.2,.003,p);
  air(t+.023,2168,1.1,.103,.143,.006,p,1342);
 }
 function soft(t,p,strength=1){
  air(t,1600,.67,.093*strength,.463,.081,p,372);
  air(t+.048,2872,1.15,.081*strength,.274,.068,p,1435);
 }
 function land(t,k,p,tone){
  if(k==='can')can(t,p,tone);
  else if(['pet','jug','tub'].includes(k))plastic(t,p,k);
  else if(k==='bag'){
    soft(t,p,1.77);rattle(t+.045,p,.4);knock(t+.094,106,.23,p);
  }else if(k==='paper'||k==='box'){
    const f=k==='box'?96:152;
    knock(t,f,1,p);knock(t+.067,f*.82,.415,p-.025);
    air(t,1469,.57,.132,.152,.007,p,471);rattle(t+.009,p,.511);
  }else if(k==='aa'||k==='vape'||k==='powerbank'){
    knock(t,271,.827,p);knock(t+.119,209,.48,p-.058);
    note(t+.009,1436,.072,.16,1452,.002,p);
    phrase(t+.124,[72,79],.067,.093,.21);
  }else if(k==='duck'){
    knock(t,217,.49,p);
    note(t+.024,656,.105,.257,1145,.034,p,'triangle');
    note(t+.035,1463,.03,.166,2105,.034,p);
    note(t+.203,942,.073,.161,636,.021,p,'triangle');
  }else if(k==='bowling'){
    knock(t,71,1.51,p);knock(t+.211,96,.58,p-.109);
    note(t+.05,103,.122,.418,55,.016,p);
    air(t,251,.56,.24,.35,.016,p-.045,181);
  }else if(k==='keyboard'){
    knock(t,142,.964,p);
    for(let i=0;i<7;i++){
     const b=t+.022*i+.022*rand();
     air(b,3724,1.1,.129,.036,.001,p,2512);
     note(b,587+215*rand(),.086,.045,447,.0014,p);
    }
  }else if(k==='trophy'||k==='mug'){
    knock(t,194,.743,p);
    [1,2.3,3.541,4.232].forEach((m,i)=>{
     const f=m*(k==='trophy'?784:542)*tone;
     note(t+.015,f,.084/(1+i),.52/(1+.49*i),f,.0014,p);
    });
  }else{
    knock(t,129*tone,.857,p);rattle(t+.023,p,.571);
    if(k==='lights'||k==='lanyards'||k==='hanger'){
     note(t+.028,1861,.026,.235,1606,.003,p);
     note(t+.085,1443,.049,.172,1417,.002,p);
    }
    if(k==='juicer')phrase(t+.046,[69,64],.029,.106,p,.197);
  }
 }
 function play(name,data={},time=ctx.currentTime){
  const t=time+.003,p=data.pan??0,tone=.94+.12*rand();
  switch(name){
   case 'start':knock(t,187,.56,p);soft(t,p,.63);break;
   case 'teach':
    phrase(t,[72,76,79],data.lid?.113:.073,.079,-.058,.772);
    if(data.lid){knock(t+.031,217,.68,p);soft(t+.064,p,1.06);knock(t+.313,112,.45,p)}
    break;
   case 'grab':air(t,1005,.74,.139,.097,.009,p,1476);note(t,193,.054,.067,251,.004,p);break;
   case 'swish':soft(t,p,.78);break;
   case 'land':land(t,data.type,p,tone);break;
   case 'find':phrase(t,[76,79,81,84],.072,.069,.21,.552);break;
   case 'streak':phrase(t,[67,72,76],.05,.048,.11,.358);break;
   case 'bounce':
    knock(t,103,.931,p);
    note(t,338,.078,.328,161,.018,p,'triangle');
    note(t+.109,216,.065,.298,375,.014,p);
    break;
   case 'miss':knock(t,107,.6,.39);air(t,874,1.3,.083,.17,.035,.43,352);break;
   case 'wrap':
    rattle(t,.41,1);soft(t+.006,.57,1.27);
    note(t,271,.043,.299,98,.041,.4,'triangle');break;
   case 'stop':
    knock(t,77,1.419,.389);knock(t+.102,173,.889,.31);
    note(t,261,.108,.479,64,.013,.16,'triangle');
    air(t,1943,.85,.126,.49,.031,.26,134);
    break;
   case 'restart':
    knock(t,189,1,.33);knock(t+.13,113,.731,.23);
    note(t+.067,78,.11,.561,192,.068,.221,'triangle');
    phrase(t+.147,[64,67,72],.094,.085,.235,.552);
    break;
   case 'fizz':
    for(let i=0;i<13;i++){
     const z=t+i*.023+.012*rand(),f=1884+2092*rand();
     air(z,f,.67,.049+.114*rand(),.069+.136*rand(),.0015,.461+.117*rand(),1537);
     note(z,191+176*rand(),.038,.041,117,.003,.47,'sawtooth');
    }
    note(t,102,.052,.48,59,.01,.52,'triangle');
    break;
   case 'finish':
    phrase(t,[60,64,67,72,76,79],.121,.094,.01,.795);
    phrase(t+.558,[60,72],.09,.027,-.12,1.092);
    break;
   case 'on':mallet(t,659.255,.114,.389);mallet(t+.079,783.99,.091,.541);break;
   case 'page':soft(t,.08,.721);rattle(t,-.15,.238);break;
   case 'pick':mallet(t,523.251*tone,.066,.164,p);break;
  }
 }
 return {...sounds,play};
}
