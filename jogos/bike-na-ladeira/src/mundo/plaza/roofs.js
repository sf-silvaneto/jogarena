import {local,tint} from '../mesh.js'

// Party walls and the partly exposed sides along Almirante Montt. These
// are only seen obliquely, or in reverse angle replay shots.
function flank({batch,print,art},lot,i,j,base,floors,n,wall){
  const m=batch(1677),ink=print(1677)
  const [x,z]=lot.ring[i],[u,v]=lot.ring[j]
  const a=Math.atan2(v-z,u-x),w=Math.hypot(v-z,u-x),h=lot.eave-base
  const p=local([x,base,z],a),bay=w/n,rise=h/floors
  const trim=0xe0d1b6,old=tint(wall,.66)
  m.face('render',p(0,0,.065),p(w,0,.065),p(w,h,.065),p(0,h,.065),[old,old,wall,wall],0,0,w,h)
  for(let k=0;k<floors;k++){
    const y=rise*k
    m.box(p(w/2,y,.12),w,.17,.18,k?trim:old,a)
    for(let t=0;t<n;t++){
      const c=bay*(t+.5),r=Math.min(.76,bay*.24)
      const bottom=y+rise*.22,top=y+rise*.85
      const color=t%2?trim:0xb09d85
      m.quad(p(c-r-.14,bottom-.13,.101),p(c+r+.14,bottom-.13,.101),
        p(c+r+.14,top+.13,.101),p(c-r-.14,top+.13,.101),color)
      ink.quad(p(c-r,bottom,.129),p(c+r,bottom,.129),p(c+r,top,.129),p(c-r,top,.129),
        0xefecec,art['w'+(k*3+t*5)%8])
      m.box(p(c,bottom-.11,.17),r*2+.35,.11,.34,color,a)
    }
  }
  for(let x of [.17,w-.17])m.rod(p(x,0,.21),p(x,h,.21),.078,0x664e41,5)
  m.box(p(w*.5,h,.02),w+.19,.33,.64,trim,a)
}

// Vents, service rooms and aerials are sited by eye inside their named
// rings. Group a few together on a roof and leave other roofs bare.
function service(m,lot,x,z,angle,size){
  const p=local([x,lot.eave,z],angle),steel=0x565357
  function mast(x,z,h){
    m.rod(p(x,0,z),p(x,h,z),.058,steel,5,false,.028)
    m.rod(p(x,h-.5,z-1.05),p(x,h-.5,z+1.05),.033,steel,4)
    for(let i=-2;i<=2;i++){
      const r=.51-i*.083
      m.rod(p(x-r,h-.5,z+i*.48),p(x+r,h-.5,z+i*.48),.026,0x909593,4)
    }
  }
  function flue(u,v,h){
    const body=tint(lot.color,.78)
    m.box(p(u,h*.5-.04,v),.83,h+.09,.79,body,angle)
    m.box(p(u,h-.12,v),1,.24,.92,steel,angle)
    for(let i of [-1,1]){
      m.rod(p(u+i*.21,h,v),p(u+i*.21,h+.45,v),.147,0x955644,6,true,.12)
      m.rod(p(u+i*.21,h+.4,v),p(u+i*.21,h+.49,v),.151,0x413837,6,true)
    }
  }
  if(size===0){
    flue(0,0,2.37)
    return
  }
  m.box(p(0,1,0),4.65,2.02,3.42,tint(lot.color,.91),angle)
  m.box(p(0,2.08,0),4.92,.16,3.76,0x686562,angle)
  m.box(p(-1.21,.95,1.735),.94,1.92,.06,steel,angle)
  for(let i=0;i<5;i++)m.box(p(.84,1.05+i*.148,1.742),1.52,.093,.121,0x72695e,angle)
  mast(2.1,-1.2,4.98)
  flue(-3.26,.31,1.86)
  if(size===1)return
  // Paired vented hoods over the two wider rooftops.
  for(let x of [3.83,6.03]){
    m.box(p(x,.52,.3),1.85,1.03,2.9,0x969390,angle)
    m.rod(p(x,1.04,.3),p(x,1.16,.3),.754,0x454449,10,true)
    for(let j=-3;j<=3;j++){
      const z=j*.18,u=Math.sqrt(.56-z*z)
      m.rod(p(x-u,1.18,.3+z),p(x+u,1.18,.3+z),.028,0x8a8d90,4)
    }
  }
}

// The back courts of the shops meet a steep bank above the pergola.
// Short arcade and roof garden face across the bank toward the market.
function court({batch,print,art}){
  const m=batch(1681),ink=print(1681)
  const a=Math.atan2(-8.65,-14.18),p=local([378.75,29,-154.35],a),w=16.61
  const h=6.48,stone=0xe2c490,cream=0xf2e3c8
  m.face('block',p(0,-1,0),p(w,-1,0),p(w,h,0),p(0,h,0),0xc8997b,0,0,w,h)
  for(let x of [0,w])m.face('block',p(x,-1,0),p(x,-1,-6),p(x,h,-6),p(x,h,0),stone,0,0,6,h)
  m.face('tile',p(0,h,0),p(w,h,0),p(w,h,-6),p(0,h,-6),0xbbada5,0,0,w,6)
  m.box(p(w/2,h-.19,0),w+.2,.38,.66,stone,a)
  for(let i=0;i<5;i++){
    const x=i*w/5,u=x+w/5,c=(u+x)*.5
    m.box(p(c,2.66,.056),w/5-.42,4.74,.17,cream,a)
    ink.quad(p(x+.33,.26,.18),p(u-.33,.26,.18),p(u-.33,3.68,.18),p(x+.33,3.68,.18),0x899a8e,art.slats)
    ink.quad(p(x+.33,3.67,.18),p(u-.33,3.67,.18),p(u-.33,5.46,.18),p(x+.33,5.46,.18),0xf5e2ca,art.fan)
    ink.quad(p(x,h,.06),p(u,h,.06),p(u,h+.91,.06),p(x,h+.91,.06),0xffffff,art.rail)
    m.box(p(x,2.69,.11),.44,5.66,.36,stone,a)
    m.box(p(x,5.44,.15),.58,.28,.54,cream,a)
    m.box(p(x,h+.46,.06),.28,1.18,.41,stone,a)
    ink.quad(p(c-.48,h,-.17),p(c+.48,h,-.17),p(c+.48,h+.84,-.17),p(c-.48,h+.84,-.17),0xffffff,art.flowers)
  }
  m.box(p(w/2,5.94,.11),w,.34,.44,cream,a)
  m.box(p(w/2,h+.91,.06),w,.06,.11,0x263432,a)
}

export function roofs(ctx,parcels){
  court(ctx)
  const get=id=>parcels.find(p=>p.id===id)
  const side=(id,...args)=>{
    const lot=get(id)
    if(lot)flank(ctx,lot,...args)
  }
  side(442376012,0,3,42.1,3,4,0x94bbaa)
  side(442376015,1,0,37.5,4,7,0xc56d4b)
  side(442376014,3,2,34,3,8,0xd8b077)
  side(442522748,7,6,29.15,5,2,0xd6956b)
  side(442522748,6,5,29.15,5,3,0xd6956b)
  side(442522748,5,4,32.33,4,3,0xc79376)
  const top=(id,s,...args)=>{
    const lot=get(id)
    if(lot)service(ctx.batch(s),lot,...args)
  }
  top(442376012,1677,334,-209,.02,2)
  top(442376010,1698,364,-209,-.08,2)
  top(442376010,1698,378,-210,-.25,0)
  top(442522754,1677,355,-160,.34,0)
  top(442522748,1733,398,-140,.63,2)
  top(442522748,1733,380,-150,.63,0)
  top(335509643,1740,442,-173,.71,1)
  top(335509645,1750,469,-133,-.38,2)
}
