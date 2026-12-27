import {local,tint} from '../mesh.js'
import {ground} from '../ground.js'
import {point,width} from '../route.js'
import {watchers} from './yard.js'

const dark=0x294240,stone=0xe2d3ba

function walk({line,detail},from,to,side,d){
  const m=detail(from)
  function vertex(s,v,h=0){
    const a=point(line,s,side*(width(line,s)/2+v))
    return [a.x,a.y+h,a.z]
  }
  for(let s=from;s<to;s++){
    const a=vertex(s,3.47),b=vertex(s+1,3.47),c=vertex(s+1,d),e=vertex(s,d)
    m.face('tile',a,b,c,e,0xd4b896,s,0,s+1,d-3.47)
    m.face('stone',vertex(s,d,-3.4),vertex(s+1,d,-3.4),c,e,stone,s,0,s+1,3.4)
    m.rod(vertex(s,d,.25),vertex(s+1,d,.25),.12,dark,4)
    m.rod(vertex(s,d,.96),vertex(s+1,d,.96),.049,dark,5)
    if(s%2===0)m.rod(e,vertex(s,d,1.01),.046,dark,5)
  }
  for(let s of [from,to]){
    m.face('stone',vertex(s,3.47,-3.4),vertex(s,d,-3.4),vertex(s,d),vertex(s,3.47),stone,0,0,d-3.47,3.4)
    m.rod(vertex(s,d),vertex(s,d,1.01),.047,dark,5)
  }
}

function setting({line,detail},s,side,d,raised){
  const pos=point(line,s,side*(width(line,s)/2+d))
  const base=[pos.x,raised?pos.y:ground(line,pos.x,pos.z),pos.z]
  const a=pos.angle+side*Math.PI/2,p=local(base,a)
  return {m:detail(s),angle:a,p,base}
}

function bench(ctx,s,side,d,raised){
  const {m,p,angle}=setting(ctx,s,side,d,raised)
  const wood=0xb7864e
  for(let x of [-.89,.89]){
    m.rod(p(x,-.26,.19),p(x,.43,.19),.067,dark,5)
    m.rod(p(x,-.26,-.19),p(x,.95,-.28),.067,dark,5)
    m.rod(p(x,.435,-.22),p(x,.435,.26),.051,dark,5)
  }
  for(let i=0;i<3;i++){
    m.box(p(0,.47,-.19+i*.18),2.25,.072,.157,wood,angle)
    m.box(p(0,.62+i*.15,-.18-i*.023),2.25,.123,.076,wood,angle)
  }
  watchers(ctx.stands,p,angle,s,[[-.53,.49,.14,1],[.31,.49,.14,1]])
}

function canopy(ctx,s,side,d,color,raised){
  const {m,p,angle}=setting(ctx,s,side,d,raised)
  const pale=0xffedcd
  for(let x of [-1,1])for(let z of [-1,1]){
    const u=x*1.95,v=z*1.42
    m.rod(p(u,-.67,v),p(u,2.78,v),.047,dark,5)
    if(z>0)m.rod(p(u,2.1,v),p(u*.69,2.73,v),.036,dark,4)
  }
  for(let d of [-1,1]){
    const v=d*1.54
    m.box(p(0,2.64,v),4.13,.29,.049,color,angle)
    m.box(p(0,2.52,v),4.13,.059,.065,pale,angle)
    m.box(p(2.044*d,2.64,0),.049,.29,3.08,color,angle)
    m.tri(p(-2.06,2.78,v),p(2.06,2.78,v),p(0,3.73,0),color)
    m.tri(p(2.06*d,2.78,-1.54),p(2.06*d,2.78,1.54),p(0,3.73,0),tint(color,.93))
  }
  // Little print stand with two silk-screened exhibition notices.
  m.box(p(0,.48,.64),3.56,.96,.76,0x31535b,angle)
  m.box(p(0,.98,.64),3.68,.123,.84,pale,angle)
  const ink=ctx.print(s)
  for(let j=0;j<4;j++){
    const u=-1.64+.82*j
    ink.quad(p(u,.075,1.04),p(u+.81,.075,1.04),p(u+.81,.91,1.04),p(u,.91,1.04),
      0xffffff,ctx.sheet[j%2===0?'sports':'graphic'])
  }
  watchers(ctx.stands,p,angle,s,[[-.83,0,-.14],[.32,0,.05],[1.2,0,-.19]])
}

function lantern(ctx,s,side,d,raised,plaque=false){
  const {m,p,base,angle}=setting(ctx,s,side,d,raised)
  m.rod(p(0,-.64,0),p(0,.28,0),.264,dark,7,false,.175)
  m.rod(p(0,.28,0),p(0,1.07,0),.165,dark,7,false,.111)
  m.rod(p(0,1.06,0),p(0,4.34,0),.103,dark,6,false,.061)
  m.rod(p(0,4.29,0),p(0,4.44,0),.142,dark,6,false,.30)
  m.rod(p(0,4.4,0),p(0,5.06,0),.245,0xffe5b2,6,false,.341)
  m.rod(p(0,5.06,0),p(0,5.38,0),.464,dark,6,false,.071)
  m.rod(p(0,5.38,0),p(0,5.58,0),.097,dark,6,true,.043)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,X=Math.cos(a),Z=Math.sin(a)
    m.rod(p(X*.24,4.37,Z*.24),p(X*.349,5.1,Z*.349),.032,dark,4)
  }
  if(!plaque)return
  const b=angle-side*Math.PI/2,q=local(base,b)
  m.box(q(-.33,3.14,.17),2.93,.71,.073,dark,b)
  ctx.print(s).quad(q(-1.74,2.807,.22),q(1.08,2.807,.22),q(1.08,3.47,.22),q(-1.74,3.47,.22),
    0xffffff,ctx.sheet.sign5)
}

export function terraces(ctx){
  const {line,grow}=ctx
  walk(ctx,1027,1064,1,8.55)
  // Leave the jump and the skyline clear. Native broad crowns filter the
  // strong lateral sun as the timed street passes into the plaza.
  function tree(s,side,d,h,raised){
    const {base}=setting(ctx,s,side,d,raised)
    grow(s,...base,h)
  }
  for(let [s,d,h] of [[1031,6.44,8.13],[1042,7.36,11.26],[1053,6.45,12.16],[1062,7.25,9.58]])tree(s,1,d,h,true)
  for(let [s,d,h] of [[1073,5.27,10.56],[1079.4,5.19,9.12],[1097,6.7,8.65]])tree(s,1,d,h,false)
  for(let [s,d,h] of [[1069,4.96,15.08],[1085,8.42,12.42],[1092,9.8,8.51]])tree(s,-1,d,h,false)
  for(let s of [1034,1037,1050,1057])bench(ctx,s,1,7.35,true)
  canopy(ctx,1046.4,1,6.53,0xeee1c4,true)
  canopy(ctx,1071,-1,8.40,0xd75035,false)
  lantern(ctx,1039.45,1,5.87,true)
  lantern(ctx,1059.38,1,5.53,true,true)
  lantern(ctx,1082,-1,5.79,false)
  lantern(ctx,1093,1,5.88,false)
}
