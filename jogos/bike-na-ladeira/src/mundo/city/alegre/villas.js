import {tint} from '../../mesh.js'
import {oriel} from './facades.js'

const cream=0xffedd1,eggshell=0xfcf4e2,petrol=0x244d5b,ink=0x20323e,honey=0xe5ad48
const cobalt=0x367da2,sienna=0xaf4235,weather=0xa69b87

// A timber observation room above the bend in the roof line. The lower
// awning and the upper lantern both follow the clipped corners.
function lantern(F,x,y,r){
  const {p,m,d,q,ctx,rod}=F
  const corner=(i,k=1,h=0)=>{
    const a=.392699+i*.785398
    return p(x+r*k*Math.cos(a),y+h,.164+r*k*Math.sin(a))
  }
  const ledge=(u,v,ru,rv,c)=>{
    for(let i=0;i<8;i++)m.quad(corner(i,ru,u),corner(i+1,ru,u),corner(i+1,rv,v),corner(i,rv,v),c)
  }
  ledge(-.43,.179,1.06,1.06,petrol)
  ledge(.176,.31,1.1,1,cream)
  ledge(.31,.69,1,1,cobalt)
  ledge(.62,.736,1.033,1.03,cream)
  ledge(2.64,2.811,1.09,1.13,cream)
  ledge(2.811,2.92,1.13,1.09,honey)
  ledge(2.92,3.42,1.09,.743,0x528287)
  ledge(3.42,4.86,.743,.112,0x467175)
  ledge(4.86,5.04,.112,.008,petrol)
  for(let i=0;i<8;i++){
    const L=corner(i,1,.676),R=corner(i+1,1,.676)
    q.quad(L,R,corner(i+1,1,2.699),corner(i,1,2.699),0xffffff,ctx.art['w'+((i+5)&7)])
    m.rod(corner(i,1.012,.178),corner(i,1.012,2.71),.092,cream,6)
    m.rod(corner(i,1.088,2.915),corner(i,.751,3.412),.038,petrol,4)
    m.rod(corner(i,.751,3.412),corner(i,.102,4.98),.035,petrol,4)
    m.tri(p(x,y-.419,.164),corner(i,1.06,-.43),corner(i+1,1.06,-.43),0x264657)
  }
  rod([x,y+4.94,.16],[x,y+6.36,.16],.031,ink)
  m.rod(p(x,y+5.18,.16),p(x,y+5.34,.16),.143,honey,9,true)
  rod([x-.92,y+5.83,.16],[x+.86,y+5.83,.16],.022,honey)
  d.tri(p(x+.72,y+5.578,.16),p(x+1.174,y+5.83,.16),p(x+.72,y+6.092,.16),honey)
  d.quad(p(x-.957,y+5.54,.16),p(x-.564,y+5.683,.16),p(x-.564,y+5.951,.16),p(x-.957,y+6.126,.16),honey)
}

function crest(F,x,y,w,h,c){
  const {p,m,rod}=F
  const a=p(x-w/2,y,.18),b=p(x+w/2,y,.18),d=p(x,y+h,.18)
  m.tri(a,b,d,c)
  m.quad(a,b,p(x+w/2,y,-1.42),p(x-w/2,y,-1.42),petrol)
  for(const u of [-1,1]){
    const x0=x+u*w/2
    m.face('roof',p(x0+.12*u,y-.069,.31),p(x0+.12*u,y-.069,-1.53),
      p(x,y+h+.059,-1.53),p(x,y+h+.059,.31),0x638689,0,0,2,2.7)
    rod([x,y+h,.319],[x0+.12*u,y-.067,.319],.069,cream)
    rod([x,y+h-.23,.214],[x0-.36*u,y-.025,.214],.031,cream)
    rod([x0,y+.26,.326],[x0,y-.283,.326],.036,cream)
    rod([x,y+h-.09,.212],[x+u*w*.193,y+.06,.212],.044,cream)
  }
  rod([x,y-.04,.26],[x,y+h+.68,.26],.04,cream)
  m.rod(p(x,y+h+.473,.254),p(x,y+h+.617,.254),.096,honey,7,true,.035)
}

// The broad four-storey block on the left has a timber gallery between
// two enclosed bays. Its ends turn onto the side streets at the original
// parcel corners. Each side reads separately on the drop from the hut.
function house(F){
  const {w,H,art,face,block,rod,fan,p,d,kit}=F
  const h=H/4,cols=14,step=w/cols
  face('boards',0,-1.98,w,H+1.974,.016,cobalt)
  face('stone',0,-2.22,w,2.64,.022,weather)
  face('render',0,.42,w,h-.425,.026,0x2a6379)
  kit.landing(F,.023,.13,w-.049,1.47)
  for(let j=0;j<4;j++){
    const y=j*h
    block(.012,y+h-.185,w-.025,.185,.212,cream)
    block(.06,y+h-.283,w-.12,.092,.137,tint(petrol,.91))
    for(let i=0;i<cols;i++){
      const x=(i+.5)*step
      const wing=i<2||i>11
      const gallery=i>4&&i<9
      if(!j){
        const key=i===1||i===6||i===10?'shop1':'shop'+(i%6)
        block(x-.936,.19,1.868,2.49,.046,cream)
        art(key,x-.84,.22,1.68,2.371,.064)
        if(i===3||i===9||i===12){
          const k=i===3?26:i===9?3:10
          block(x-1.613,2.458,3.226,.429,.193,cream)
          art('name'+k,x-1.565,2.497,3.13,.35,.213)
        }
      }else if(wing&&j<3){
        oriel(F,x,y+.083,step-.306,h-.34,petrol,cream,j*7+i)
      }else{
        const a=y+(gallery?.221:.676)
        kit.sash(F,x,a,1.152,y+h-.531-a,i+2*j,cream)
        block(x-.784,y+h-.484,1.568,.13,.169,cream)
        if(!gallery){
          for(const u of [x-1.056,x+.677])art('slats',u,y+.61,.382,h-1.126,.106,0x296078)
        }
        if(j===3||wing){
          for(const u of [-.55,.55])rod([x+u,y+h-.38,.084],[x,y+h-.079,.084],.04,cream)
        }
        if(j===1&&i%3===1)art('flowers',x-.46,y+.476,.918,.9,.236)
      }
    }
  }
  for(const i of [0,2,5,9,12,14]){
    const x=Math.min(w-.23,Math.max(.058,i*step-.09))
    block(x,.213,.18,H-.232,.177,cream)
    for(const y of [.18,h,h*2,h*3,H-.43])block(x-.043,y,.266,.233,.254,eggshell)
  }
  const l=step*5,r=step*9,len=r-l
  for(const y of [h,h*2,h*3]){
    block(l-.08,y-.157,len+.16,.171,1.493,cream)
    block(l-.08,y-.065,len+.16,.083,1.521,honey,1.459)
    for(let j=0;j<6;j++){
      const a=l+len*j/6,b=a+len/6
      art('rail',a,y,b-a,.923,1.413)
      if((j+(y/h|0))%3!==1)fan(a+.53,y+.015,1.037)
      else kit.flowers(F,a+.137,y+.05,1.194,1.282,0xdf366b)
    }
    rod([l,y+.911,1.414],[r,y+.911,1.414],.046,cream)
  }
  for(let j=0;j<=4;j++){
    const x=l+step*j
    block(x-.08,.063,.16,H-.28,1.461,cream,1.302)
    for(let k=0;k<4;k++){
      const y=h*(k+1)-.13
      block(x-.123,y-.193,.246,.201,1.504,honey,1.249)
      for(const u of [-1,1]){
        const a=x+u*.587
        if(a<l||a>r)continue
        rod([x,y-.639,1.361],[a,y-.008,1.361],.059,cream)
        d.tri(p(x,y-.309,1.39),p(x,y-.011,1.39),p(x+u*.296,y-.015,1.39),cream)
        rod([x+u*.414,y-.379,1.373],[x+u*.137,y-.07,1.373],.033,cream)
      }
    }
  }
  block(l-.19,H-.166,len+.38,.211,1.717,cream)
  for(let i=0;i<5;i++){
    const a=step*i
    if(i%2===0)kit.flowers(F,a+.264,.132,1.167,step-.574,i?0xd9453e:0xdf4869)
  }
  block(-.05,H-.149,w+.1,.276,.411,cream)
  crest(F,step*3.5,H+.045,step*2.77,1.752,cobalt)
  crest(F,step*10.5,H+.045,step*2.77,1.752,cobalt)
  lantern(F,step,H,step*.796)
  // Enclosed porch under the lookout.
  block(.817,3*h,3.57,h-.257,1.76,petrol)
  for(let i=0;i<3;i++)art('w'+i,.935+i*1.122,3*h+.408,1.038,h-.795,1.79)
  for(const u of [.93,2.04,3.17,4.277]){
    rod([u,3*h+.018,1.8],[u,H-.06,1.8],.041,cream)
    rod([u,3*h-.54,.596],[u,3*h,1.722],.058,cream)
  }
}

function returns(F){
  const {H,w,face,block,art,kit}=F
  const h=H/4,n=Math.max(2,Math.round(w/2.49))
  face('boards',-.038,-1.71,w+.076,H+1.70,.019,cobalt)
  for(let j=0;j<4;j++){
    block(0,h*j-.034,w,.156,.169,cream)
    for(let i=0;i<n;i++){
      const u=(i+.5)*w/n
      if(j===3&&i===n-1){
        art('clock',u-1.15,h*j+.4,2.3,1.72,.092)
      }else kit.sash(F,u,h*j+.716,1.145,h-.989,j+i,cream)
    }
  }
  block(0,H-.16,w,.21,.382,cream)
  block(.042,-.88,.162,H+.854,.174,cream)
  block(w-.193,-.88,.162,H+.854,.174,cream)
}

function storefront(F,name,paint){
  const {w,H,kit,block,art,face,p,m,rod}=F,z=.83
  face('boards',-.02,-1.48,w+.04,H+1.81,.023,paint)
  const n=Math.max(2,Math.round(w/2.03)),step=w/n
  const y=H-2.566
  kit.landing(F,.018,y,w-.035,.68)
  for(let i=0;i<n;i++){
    const u=i*step
    art('shop'+((i+name)%6),u+.093,y+.116,step-.187,2.1,.061)
    block(u+.018,y-.124,.148,2.481,.136,cream)
    if(i%2===1)rod([u,y+1.69,.116],[u,y+2.22,z],.028,ink)
  }
  const stripes=Math.ceil(w/.26)
  for(let i=0;i<stripes;i++){
    const x=i*w/stripes,r=x+w/stripes,c=i%2?cream:paint
    m.quad(p(x,y+2.19,z),p(r,y+2.19,z),p(r,y+2.475,.03),p(x,y+2.475,.03),c)
    m.quad(p(x,y+2.056,z),p(r,y+2.056,z),p(r,y+2.19,z),p(x,y+2.19,z),tint(c,.83))
  }
  block(-.04,y+2.461,w+.08,.709,.166,tint(paint,.64))
  block(-.087,y+3.167,w+.174,.108,.235,cream)
  block(-.06,y+2.439,w+.12,.109,.204,cream)
  const len=Math.min(5.22,w-.46)
  art('name'+name,(w-len)/2,y+2.583,len,.53,.195)
}

function ochre(F){
  const {block,face,w,H,kit,art,rod}=F
  const h=H/3
  face('boards',-.034,-1.33,w+.058,H+1.315,.016,sienna)
  for(let k=0;k<3;k++){
    const y=k*h
    block(.015,y-.095,w-.03,.163,.123,cream)
    for(let j=0;j<5;j++){
      const u=w*(j+.5)/5
      if(!k)art('shop'+j,u-.931,y+.143,1.862,h-.46,.066)
      else if(j===0||j===4)oriel(F,u,y+.09,2.037,h-.263,sienna,cream,k*5+j)
      else kit.sash(F,u,y+.553,1.024,h-1.023,k+j,cream)
    }
  }
  for(let j=0;j<5;j++){
    const x=w*(j+.5)/5
    rod([x-.74,H-.42,.068],[x,H-.149,.068],.037,cream)
    rod([x+.74,H-.42,.068],[x,H-.149,.068],.037,cream)
  }
  kit.balcony(F,w*.219,h+.047,w*.565,petrol,true)
  block(0,H-.14,w,.228,.24,cream)
  crest(F,w*.5,H+.047,6.95,1.69,sienna)
}

function pitched(F){
  const {face,w,H,kit,art,block}=F
  face('boards',.023,-.86,w-.046,H+.834,.021,petrol)
  const n=Math.ceil(w/2.39)
  for(let i=0;i<n;i++){
    const u=w*(i+.5)/n
    kit.sash(F,u,H-2.343,1.15,1.693,i*3,cream)
    art('fan',u-.638,H-.664,1.272,.512,.085)
    kit.sash(F,u,H-5.636,1.18,1.714,i*2,cream)
  }
  block(.004,H-.12,w-.008,.166,.176,cream)
  block(.004,H-2.89,w-.008,.188,.142,cream)
}

function teaGarden(F){
  const {w,H,m,kit,p,rod,block,art,face,fan}=F
  const y=H-2.598
  const r=w+.31
  face('boards',-.03,-1.12,w+.062,H+1.11,.017,sienna)
  m.tri(p(-.023,H-.017,.019),p(w+.016,H-.017,.019),p(w*.53,H+.681,.019),sienna)
  rod([0,H,.09],[w*.545,H+.722,.09],.067,cream)
  rod([w,H,.09],[w*.545,H+.722,.09],.067,cream)
  kit.landing(F,-.31,y,r,3.51)
  kit.wallRail(F,-.29,y,3.49,r-1.36,petrol)
  kit.sash(F,w*.35,y+.66,1.66,1.32,1,cream)
  art('shop1',w-.919,y+.068,.852,2.147,.039)
  art('name15',.245,y+2.247,2.72,.336,.071)
  block(-.039,y+2.63,w+.1,.112,.177,cream)
  block(-.032,y,.121,2.617,.088,cream)
  kit.umbrella(F,w*.496,y,1.67,1.56,0xd73f32)
  kit.flowers(F,-.297,y,3.19,w-1.139,0xeb2b35)
  kit.flowers(F,-.225,y+.04,.687,.92,0xda155d)
  fan(.94,y,1.872)
  fan(w-.62,y,2.07)
  kit.stairs(F,w-1.19,y,1.18,3.51)
}

function redCourt(F){
  const {w,H,face,kit,block,rod}=F,h=H/3
  face('boards',-.031,-1.439,w+.062,H+1.426,.019,sienna)
  for(let i=0;i<3;i++){
    const y=h*i
    block(.015,y-.083,w-.03,.166,.151,cream)
    for(let j=0;j<5;j++){
      const u=w*(j+.5)/5
      kit.sash(F,u,y+.61,1.088,h-1.117,i*2+j,cream)
      if(i===2){
        for(const x of [u-.594,u+.594])rod([x,H-.414,.1],[u,H-.137,.1],.043,cream)
      }
    }
  }
  block(.07,0,.147,H,.131,cream)
  block(w-.192,0,.142,H,.131,cream)
  block(-.045,H-.128,w+.09,.249,.27,cream)
  kit.balcony(F,w*.22,h*2+.01,w*.559,ink,false)
  kit.drying(F,w*.258,h+2.37,w*.35,.963,2)
}

export function villas(on){
  on(663632523,11,6,101.38,pitched)
  on(135870331,3,32,102.37,house)
  on(135870331,4,14,102.37,returns)
  on(135870331,5,14,102.37,returns)
  on(135870331,2,50,102.37,returns)
  on(135870377,0,29,102.34,F=>storefront(F,15,0xc65145))
  on(135870377,3,25,102.34,teaGarden)
  on(135870335,3,38,102.07,F=>storefront(F,24,0xd28d38))
  on(135870339,1,48,101.65,ochre)
  on(135870339,0,43,101.65,redCourt)
}
