import {local} from '../mesh.js'
import {person} from '../city/sides.js'
import {ground} from '../ground.js'
import {row} from './row.js'

const green=0x27645d,pale=0xb8c7a5,brass=0xdca94a,deep=0x13383c
const black=0x252433,ivory=0xffefcd
const oct=Math.PI*.25

// News stall on the little triangular island in El Descanso. Each
// facet has a counter or a display case set back under the roof.
function kiosk({walls,detail,stands,print,art}){
  const s=1465,m=walls(s),d=detail(s),g=print(s)
  const origin=[211.66,47.08,-23.21]
  const center=local(origin)
  const q=Math.tan(oct*.5)
  const h=2.82
  for(let i=0;i<8;i++){
    const angle=oct*i,p=local(origin,angle)
    const box=(u,y,z,w,b,t,col,batch=m)=>batch.box(p(u,y,z),w,b,t,col,angle)
    const badge=(key,u,y,z,w,b)=>{
      const l=u-w*.5,r=u+w*.5,t=y+b
      g.quad(p(l,y,z),p(r,y,z),p(r,t,z),p(l,t,z),0xffffff,art[key])
    }
    function ring(y,a,t,b,k){
      m.quad(p(-q*a,y,a),p(q*a,y,a),p(q*b,t,b),p(-q*b,t,b),k)
    }
    ring(-1,1.94,-.32,1.94,0x69584d)
    ring(-.32,1.94,-.24,1.94,0xe8d7bb)
    ring(-.24,1.94,-.24,1.68,0xc7b8a6)
    ring(-.24,1.68,-.13,1.68,0xa58f75)
    ring(-.13,1.68,-.13,1.46,0xd8ceae)
    ring(-.13,1.46,-.08,1.46,0x776258)
    ring(-.08,1.53,0,1.53,pale)
    ring(0,1.53,.09,1.28,deep)
    ring(.09,1.28,.91,1.28,green)
    ring(.91,1.28,1.015,1.48,brass)
    ring(1.015,1.48,1.07,1.48,deep)
    ring(1.07,1.48,1.07,1.07,ivory)
    const opening=i===2||i===3||i===4
    if(!opening){
      ring(1.055,1.22,2.37,1.22,0x382c28)
      badge('paper',0,1.09,1.23,.92,1.21)
      badge('paper',0,1.09,1.19,.92,1.21)
      for(let j of [0,1,2,3]){
        box(0,1.10+.306*j,1.31,.99,.043,.17,green,d)
        box(0,1.16+.306*j,1.38,.99,.018,.018,brass,d)
      }
    }else{
      for(let n of [-1,1]){
        const x=n*.232,a=angle+Math.sin(9*i+n)*.12
        d.box(p(x,1.13,1.149),.345,.12,.37,0x918a71,a)
        d.box(p(x,1.19,1.149),.352,.02,.37,ivory,a)
      }
    }
    const x=-q*1.28
    box(x,1.23,1.28,.112,2.43,.112,pale)
    for(let y of [.18,.78,1.11,2.23])box(x,y,1.28,.15,.091,.15,brass,d)
    if(i%2)badge('portada',0,.139,1.302,.932,.69)
    else{
      box(0,.50,1.29,.81,.59,.054,deep,d)
      box(0,.50,1.32,.76,.538,.04,green,d)
    }
    ring(2.29,1.32,2.51,1.41,green)
    ring(2.51,1.41,2.51,2.06,0x544736)
    ring(2.51,2.06,h,2.06,green)
    ring(h,2.06,h+.075,2.107,brass)
    badge('diarios',0,2.405,2.112,1.49,.527)
    box(0,2.67,2.055,1.54,.576,.08,green)
    for(let e of [-1,1]){
      d.rod(p(e*.51,2.11,1.28),p(e*.69,2.55,1.94),.035,green,5)
    }
    // The conical roof has a rolled lip and raised lantern.
    const roof=i%2?0x3f8b83:0x579c8c
    const profile=[[h+.075,2.107],[h+.23,1.86],[h+.42,1.31],[h+.94,.53],
      [h+1.1,.43],[h+1.1,.55],[h+1.18,.55],[h+1.18,.36],
      [h+1.48,.36],[h+1.54,.48],[h+1.84,.065]]
    const hues=[deep,roof,roof,roof,brass,brass,green,0x4e5a5b,brass,roof]
    for(let j=0;j<hues.length;j++){
      const [y,a]=profile[j],[t,b]=profile[j+1]
      ring(y,a,t,b,hues[j])
      if(j<4||j===7){
        d.rod(p(a*q,y,a),p(b*q,t,b),.028,j===7?brass:deep,4)
      }
    }
  }
  m.rod(center(0,-.015,0),center(0,.07,0),1.37,deep,8,true)
  m.rod(center(0,h+1.82,0),center(0,h+2.23,0),.071,brass,7,true,.025)
  d.rod(center(0,h+1.91,0),center(0,h+2.016,0),.12,brass,7,true)
  person(stands,center(-.34,.072,-.36),1.75*Math.PI,s)
}

// Low rail, flower beds and a slatted bench on the remaining wedge.
function island({line,walls,detail,art,print}){
  const s=1469,m=walls(s),d=detail(s),g=print(s)
  const angle=-.218,p=local([216.86,46.59,-23.53],angle)
  const box=(x,y,z,w,h,b,color)=>m.box(p(x,y,z),w,h,b,color,angle)
  box(0,-.31,0,5.93,.71,1.29,0xa38a69)
  box(0,0,0,6.03,.142,1.38,0xe1d7bb)
  for(let x of [-1.95,1.95]){
    box(x,.29,0,1.8,.46,1.04,0xa85238)
    box(x,.50,0,1.94,.104,1.16,0xc57a4d)
    for(let j=0;j<3;j++){
      const a=x-1.41+j*.24,z=-.38+j*.37,h=[.69,.91,.77][j]
      g.quad(p(a+1.86,.47,z),p(a,.47,z),p(a,.47+h,z),p(a+1.86,.47+h,z),0xffffff,art.flowers)
    }
  }
  for(let x of [-.78,.78]){
    box(x,.34,0,.061,.48,.49,black)
    d.rod(p(x,.41,.19),p(x,1.01,.27),.042,black,4)
  }
  for(let z of [-.21,-.07,.07,.21])box(0,.596,z,1.95,.044,.11,0xcf8c48)
  for(let y of [.72,.86,1])box(0,y,.271,1.95,.112,.052,0xc7813f)
  for(let x of [207.2,208.65,214.0,216.0,218.0,220.0]){
    const z=-24.94,y=ground(line,x,z)
    d.rod([x,y-.14,z],[x,y+.72,z],.072,deep,7,true)
    d.rod([x,y+.59,z],[x,y+.63,z],.087,brass,7,true)
  }
}

// Continue the measured corner up the east edge of Cumming. Fit two
// fictional shops in the gap in coverage opposite the parked vans.
function uphill(ctx,corner){
  const m=ctx.walls(1488)
  const [x,z]=corner.ring[3],[u,v]=corner.ring[4]
  const angle=Math.atan2(z-v,x-u),p=local([x,0,z],angle)
  const pt=l=>{const [x,,z]=p(l,0,0);return [x,z]}
  function shop(a,b,depth,eave,roof,opts){
    const id=Math.round(40+a),w=b-a
    const lot={id,ring:[pt(b),pt(a)],eave}
    row(ctx,lot,1488,1,opts)
    // Short hipped ends keep the adjoining eaves continuous.
    const h=eave+.84
    const A=p(a,eave,0),B=p(b,eave,0),C=p(b,eave,-depth),D=p(a,eave,-depth)
    const L=p(a+1,h,-depth*.47),R=p(b-1,h,-depth*.47)
    const face=(a,b,c,d,length)=>
      m.face('sheet',a,b,c,d,opts.color,0,0,length,eave-45)
    face(p(a,45,-depth),p(b,45,-depth),C,D,w)
    face(p(b,45,0),p(b,45,-depth),C,B,depth)
    face(p(a,45,-depth),p(a,45,0),A,D,depth)
    m.face('roof',A,B,R,L,roof,0,0,w,depth*.47)
    m.face('roof',L,R,C,D,roof,0,0,w,depth*.53)
    m.tri(A,L,D,roof)
    m.tri(B,C,R,roof)
    m.box(p((a+b)*.5,eave-.071,-depth),w,.15,.21,0xd8c69d,angle)
    for(let j=a;j<b;j+=1){
      const l=Math.min(j+1,b)
      const surface=(x,d)=>{
        const [u,,v]=p(x,0,d)
        return p(x,ground(ctx.line,u,v)+.115,d)
      }
      const f=surface(j,1.57),g=surface(l,1.57)
      m.face('tile',f,g,surface(l,0),surface(j,0),0xdfd9cd,0,0,1,1.57)
      m.quad(p(j,45,1.57),p(l,45,1.57),g,f,0xaf9c87)
    }
  }
  shop(0,9.56,7.96,54.16,0x795e5d,{shops:[14,11],color:0xe2678a,trim:0xffead3,plain:true,
    tin:true,closed:0,tag:0,awning:[null,'ivory']})
  shop(9.56,16.76,6.36,58.46,0xb95f42,{shops:[13],color:0x9ac4bc,trim:0xffefd2,
    ironwork:2,awning:['stripe']})
}

export function descanso(ctx,parcels){
  kiosk(ctx)
  island(ctx)
  const corner=parcels.find(p=>p.id===442522761)
  if(corner)uphill(ctx,corner)
}
