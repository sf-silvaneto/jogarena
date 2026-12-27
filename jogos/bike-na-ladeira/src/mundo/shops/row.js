import {local,tint} from '../mesh.js'
import {ground} from '../ground.js'
import {clamp,mix,random} from '../math.js'
import {shopPaint} from '../plaza/glass.js'
import {person} from '../city/sides.js'

const cream=0xfff2d5
const iron=0x262933
const blades={0:7,1:1,3:0,4:3,11:5,20:0,24:1,25:6,26:0,28:2,30:4}

// Fit flush to a measured edge, seen from the street. The upper storeys
// share their courses of plaster, but the entrances step down the grade.
export function row({line,walls,detail,print,art,stands},lot,s,first,opts){
  const {ring,eave}=lot
  const [x,z]=ring[first],[u,v]=ring[first-1]
  const angle=Math.atan2(v-z,u-x),w=Math.hypot(u-x,v-z),mid=w/2
  const p=local([x,0,z],angle)
  const m=walls(s),d=detail(s),g=print(s)
  const rng=random(lot.id^Math.imul(first,1371))
  const y0=ground(line,x,z),y1=ground(line,u,v)
  const grade=a=>mix(y0,y1,a/w)
  const low=Math.min(y0,y1),high=Math.max(y0,y1)
  const {shops,color,trim=cream,shutters,ironwork,plain,awning,brick}=opts
  const stone=tint(trim,.76),cap=tint(trim,.88)
  const lobby=high+clamp(eave-high-2.3,3.21,3.98)
  const levels=Math.max(1,Math.round((eave-lobby)/3.42)),rise=(eave-lobby)/levels
  const n=Math.max(shops.length,Math.round(w/(plain?3.29:2.83))),pitch=w/n

  const card=(key,c,y,width,h,b,k=0xffffff)=>{
    const l=c-width/2,r=c+width/2,t=y+h
    g.quad(p(l,y,b),p(r,y,b),p(r,t,b),p(l,t,b),k,art[key])
  }
  const box=(c,y,width,h,b,col,back=.048,batch=d)=>
    batch.box(p(c,y+h*.5,(b+back)*.5),width,h,b-back,col,angle)
  const band=(c,y,width,h,b,col,back=.048)=>{
    const l=c-width*.5,r=c+width*.5,t=y+h
    const a=p(l,y,b),q=p(r,y,b),e=p(r,t,b),f=p(l,t,b)
    m.quad(a,q,e,f,col)
    m.quad(f,e,p(r,t,back),p(l,t,back),col)
    m.quad(p(l,y,back),p(r,y,back),q,a,tint(col,.68))
  }
  const frame=(c,y,width,h,b,k)=>{
    const l=c-width/2,r=c+width/2,t=y+h
    m.quad(p(l,y,b),p(r,y,b),p(r,t,b),p(l,t,b),k)
    m.quad(p(l,y,.053),p(l,y,b),p(l,t,b),p(l,t,.053),tint(k,.81))
    m.quad(p(r,y,b),p(r,y,.053),p(r,t,.053),p(r,t,b),tint(k,.81))
  }
  // Stucco, corrugated iron and blockwork. Continue below the lower
  // doorways to cover the basement exposed at the foot of each block.
  function surface(kind,y,t,a,b){
    m.face(kind,p(-.05,y,.055),p(w+.05,y,.055),p(w+.05,t,.055),p(-.05,t,.055),
      [a,a,b,b],0,0,w,t-y)
  }
  surface('block',low-2,low+.54,0x575457,0xd8c5b0)
  surface(brick?'brick':'render',low+.54,lobby,brick?0xdecab7:tint(color,.81),brick?0xffefe0:color)
  surface(opts.tin?'sheet':'render',lobby,eave,tint(color,.89),color)
  for(let i=0;i<levels;i++){
    const y=lobby+rise*i
    band(mid,y-.113,w+.10,.154,i?.21:.36,i?cap:trim)
    if(!i&&!plain)band(mid,y-.207,w+.10,.095,.31,stone)
  }
  band(mid,eave-.165,w+.15,.199,.48,trim)
  if(!plain){
    band(mid,eave-.37,w+.12,.20,.31,stone)
    band(mid,eave+.034,w+.19,.091,.57,cap)
  }
  for(let i=0;i<=n;i++){
    const edge=i===0||i===n,c=i===0?.174:i===n?w-.174:pitch*i
    const y=grade(c)-.52
    frame(c,y,.29,lobby-y-.22,.272,edge?trim:cap)
    box(c,y,.375,.98,.35,stone)
    box(c,lobby-.43,.421,.204,.36,trim)
    if(edge||opts.order&&i%opts.order===0){
      frame(c,lobby+.043,.315,eave-lobby-.422,.181,trim)
      if(!plain){
        band(c,lobby+.12,.415,.162,.266,cap)
        band(c,eave-.52,.418,.151,.258,trim)
      }
    }
  }

  function canvas(a,b,y,id,type){
    const end=1.78,t=y-.39,color=shopPaint(id)
    const A=p(a,t,end),B=p(b,t,end),C=p(b,y,.30),D=p(a,y,.30)
    if(type==='stripe'){
      // Scallops only on the hanging valance. The opaque lining casts
      // the same shadow as the solid canvas on neighbouring shops.
      const uv=art.awning.slice()
      uv[1]=uv[3]=mix(uv[1],uv[5],.15)
      g.quad(A,B,C,D,0xffffff,uv)
      m.quad(p(a,t-.021,end),p(b,t-.021,end),p(b,y-.021,.30),p(a,y-.021,.30),0xd3afa4)
      card('awning',(a+b)/2,t-.27,b-a,.29,end)
    }else{
      const fill=type==='ivory'?0xfff1db:color
      m.quad(A,B,C,D,[fill,fill,tint(fill,.8),tint(fill,.8)])
      m.quad(p(a,t-.30,end),p(b,t-.30,end),B,A,fill)
      band((a+b)/2,t-.272,b-a,.045,end+.01,type==='ivory'?color:cream,end)
    }
    for(let u of [a,b]){
      d.rod(p(u,y,.30),p(u,t,end),.034,iron,4)
      d.rod(p(u,t,end),p(u,t-.30,.16),.031,iron,4)
      d.rod(p(u,t-.31,end),p(u,t,end),.016,iron,4)
    }
  }
  // Two-sided enamel signs on projecting iron brackets are legible
  // while moving along a facade at a shallow angle.
  function plaque(c,y,index){
    const near=.42,far=1.58,H=1.61,t=y+H
    box(c,y,.096,H,far,iron,near,m)
    for(let e of [-1,1]){
      const a=e<0?near:far,b=e<0?far:near,u=c+e*.058
      g.quad(p(u,y,a),p(u,y,b),p(u,t,b),p(u,t,a),0xffffff,art['blade'+index])
    }
    for(let h of [y+.15,t-.14])d.rod(p(c,h,.06),p(c,h,.48),.049,iron,5)
    d.rod(p(c,t+.21,.10),p(c,t,far-.15),.034,iron,4)
  }
  for(let i=0;i<shops.length;i++){
    const id=shops[i],color=shopPaint(id),from=Math.round(i*n/shops.length),to=Math.round((i+1)*n/shops.length)
    const a=from*pitch+.25,b=to*pitch-.25,c=(a+b)*.5
    const y=Math.max(grade(a),grade(b))
    const h=Math.min(.771,(b-a)*.167)
    const top=Math.min(lobby-.25,y+3.61),sill=top-h
    box(c,sill,b-a,h,.33,color,.06,m)
    card('name'+id,c,sill,b-a-.07,h,.35)
    for(let j=from;j<to;j++){
      const u=(j+.5)*pitch,y=grade(u)+.085,r=pitch*.5-.31,height=sill-y
      const entry=j===from
      const closed=opts.tag!=null?'tag'+opts.tag:'slats'
      const key=opts.closed===j?closed:'shop'+(entry?(id%2?2:3):id===0||id===9?0:id===4||id===13?5:rng()<.61?1:4)
      card(key,u,y,r*2,height,.118,key==='slats'?0xdbdedc:0xffffff)
      for(let e of [-1,1])frame(u+e*r,y,.114,height,.20,color)
      if(entry){
        const count=1+Math.round(3.6*Math.abs(grade(u-r)-grade(u)))
        for(let q=0;q<count;q++)box(u,y-.16*(q+1),r*2+.21,.17,.49+q*.27,stone)
      }else{
        band(u,y-.14,r*2+.15,.46,.22,color)
        band(u,y+.32,r*2+.21,.09,.295,cap)
      }
    }
    if(sill<lobby-1.08){
      for(let j=from;j<to;j++)card('office',(j+.5)*pitch,top+.03,pitch-.45,lobby-top-.32,.126)
      band(c,top-.015,b-a,.078,.36,cap)
    }
    if(awning?.[i])canvas(a-.045,b+.045,sill,id,awning[i])
    if(id in blades)plaque(y0>y1?a-.125:b+.125,sill+.32,blades[id])
  }

  function balcony(c,y,r){
    const front=1.18
    box(c,y-.157,r*2+.23,.157,front+.08,cap,.05,m)
    box(c,y-.04,r*2+.31,.06,front+.14,trim)
    card('rail',c,y,r*2,.916,front)
    box(c,y+.89,r*2+.045,.062,front+.04,iron,front-.04)
    for(let u of [c-r,c+r]){
      g.quad(p(u,y,.13),p(u,y,front),p(u,y+.91,front),p(u,y+.91,.13),0xffffff,art.rail)
      d.rod(p(u,y+.9,.12),p(u,y+.9,front),.035,iron,5)
      d.rod(p(u,y-.16,front-.14),p(u,y-.71,.085),.048,iron,4)
    }
    if(rng()<.69){
      person(stands,p(c-.19,y+.025,.765),angle+Math.PI,s)
      if(r>1.04&&rng()<.27)person(stands,p(c+.54,y+.025,.76),angle+Math.PI+.36,s)
    }else card('flowers',c,y+.45,1.24,.89,front+.029)
  }
  for(let i=0;i<levels;i++){
    const ornate=!plain&&i===0
    for(let j=0;j<n;j++){
      const c=(j+.5)*pitch,bottom=lobby+rise*i
      const deck=i===0&&ironwork&&(first+j)%ironwork===0
      const y=bottom+(deck?.19:rise*.179),t=bottom+rise-(ornate?.71:.48)
      const r=Math.min(.89,pitch*.274,(t-y)*.42)
      card('w'+(rng()*8|0),c,y,r*2,t-y,.089)
      for(let e of [-1,1]){
        const u=c+e*(r+.059)
        frame(u,y,.118,t-y,.171,trim)
        if(shutters&&pitch>2.56&&j%3!==2)card('slats',u+e*.261,y,.35,t-y,.107,shutters)
      }
      band(c,y-.091,r*2+.38,.10,.263,cap)
      band(c,t-.041,r*2+.29,.14,.22,trim)
      if(ornate){
        band(c,t+.104,r*2+.45,.071,.31,cap)
        box(c,t-.14,.172,.31,.25,cap)
      }
      if(deck)balcony(c,bottom+.137,pitch*.346)
      else if(i<2&&rng()<.18)card('flowers',c,y,.94,.612,.27)
    }
  }
  if(opts.street)card('road0',opts.street>0?w-.75:.75,lobby+.091,1.28,.47,.30)
  if(w>5.3){
    const c=y0>y1?w-.174:.174
    d.rod(p(c,low,.39),p(c,eave-.08,.39),.063,tint(stone,.64),6)
    for(let h=low+.75;h<eave-.22;h+=1.9)d.rod(p(c,h,.39),p(c,h+.079,.39),.078,iron,6)
  }
}
