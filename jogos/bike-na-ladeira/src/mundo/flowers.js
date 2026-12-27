// Flower market on the last terrace of Ricardo Cumming.
// All geometry shares the street batch, including the enamel lettering.
import {point,height,angle} from './route.js'
import {local,tint} from './mesh.js'
import {random} from './math.js'

const cream=0xfff2d7,ivory=0xe3d8bb,teal=0x12766a,iron=0x164048,brass=0xe2a749
const cherry=0xea215c,berry=0xc7206f,peach=0xff6440
const bouquets=[0xffb521,0xffeff4,cherry,0xf84f24,0xfe5a8f,0xa969e0]
const both=[-1,1]
const tau=Math.PI*2

// Scalloped corollas with a little of their underside showing and
// a small bright heart. The plane faces the aisle and tips up.
function blossom(m,p,x,y,z,size,color,tilt,rotation){
  const co=Math.cos(tilt),sn=Math.sin(tilt)
  const c=p(x,y,z),pollen=0xffc63b
  const petals=color===0xffb521?8:rotation>.5?6:5
  let a
  for(let j=0;j<=2*petals;j++){
    const t=rotation+tau*j/(2*petals),w=size*(j%2?.61+.24*rotation:1),v=w*Math.sin(t)
    const cupped=(j%2?.12:.22)*w
    const b=p(x+w*Math.cos(t),y+v*co+cupped*sn,z-v*sn+cupped*co)
    if(j)m.tri(c,a,b,[tint(color,.67),tint(color,j%2?1.09:.96),tint(color,j%2?.96:1.08)])
    a=b
  }
  const s=size*.24
  const h=(u,v)=>p(x+u*s,y+v*s*co+s*sn*.51,z-v*s*sn+s*co*.51)
  m.quad(h(-1,0),h(0,-1),h(1,0),h(0,1),color===0xffb521?0x6e370e:pollen)
}

function foliage(m,r,p,x,y,z,size,shade=1){
  // A broken silhouette and a lighter upper plane on each spray.
  for(let i=0;i<8;i++){
    const t=tau*(i+r()*.76)/8,s=size*(.83+r()*.55)
    const u=s*Math.cos(t),v=s*Math.sin(t)
    const h=.23*s
    const leaf=tint(i%2?0x467d32:0x719530,shade*(.78+r()*.3))
    m.quad(p(x,y-h,z),p(x+u*.53-v*.36,y+v*.53+u*.36,z+s*.15),
      p(x+u,y+v,z-h),p(x+u*.62+v*.32,y+v*.62-u*.32,z+s*.12),
      [0x173825,leaf,tint(leaf,1.28),tint(leaf,.87)])
  }
}

// Buckets on the counters, and baskets trailing down from the roof.
function bunch(m,r,center,facing,color,hanging){
  const p=local(center,facing)
  const pot=hanging?0xb16338:r()<.6?0x819296:0xa95636
  const size=hanging?1.36:.98+r()*.2
  const h=hanging?.21:.24+r()*.14
  m.rod(p(0,0,0),p(0,h,0),.098*size,pot,7,true,.147*size)
  m.rod(p(0,h-.048,0),p(0,h+.004,0),.166*size,tint(pot,1.33),7)
  if(hanging){
    for(let i=0;i<3;i++){
      const a=i*tau/3
      m.rod(p(.18*Math.cos(a),h,.18*Math.sin(a)),p(0,1,0),.009,iron,3)
    }
  }
  const w=size*.164
  for(let j=0;j<7;j++){
    const t=j*tau/7,dx=Math.cos(t)*w,dz=Math.sin(t)*w
    m.tri(p(-dz*.45,h-.034,dx*.45),p(dx*1.36,h+.20+r()*.11,dz*1.42),
      p(dz*.45,h-.034,-dx*.45),[0x184a38,0x8eb43d,0x275d3a])
  }
  foliage(m,r,p,0,h+.149,0,w*1.2)
  if(hanging){
    foliage(m,r,p,-w*.52,h-.02,w,.17)
    foliage(m,r,p,w*.53,h-.11,w*.75,.14)
  }
  for(let j=0;j<(hanging?7:5);j++){
    const t=j*2.4,z=(.24+.43*r())*w
    const behind=j===1||j===4
    const y=h+(behind?.29:.18)+w*Math.sin(t)*.77
    blossom(m,p,w*Math.cos(t),y,behind?-.04:z+w*.53,(.073+r()*.059)*size,
      j===3?tint(color,1.18):color,.12+r()*.96,r()*tau)
  }
}

// A woody stem winding over the lintel, with hanging sprays at each
// pier. Older flowers near the interior are darker and closer to red.
function vines(m,r,p,theta){
  function spray(pos,facing,size,color){
    const q=local(pos,facing)
    foliage(m,r,q,0,0,0,size,.76+r()*.45)
    if(r()<.24)return
    for(let i=0;i<2;i++){
      const s=(.21+r()*.27)*size
      blossom(m,q,(i-.48)*size*.66,(r()-.4)*size,size*.36,s,
        i?tint(color,1.24):color,-r()*.8,r()*tau)
    }
  }
  for(const side of both){
    let previous
    for(let j=0;j<=18;j++){
      const d=j*2/3
      const v=p(side*(1.53+.231*Math.sin(d)),4.386+.1*Math.cos(d*2.9),d)
      if(previous)m.rod(previous,v,.034,0x4c4331,4)
      previous=v
      spray(v,theta(d)+1.31*side,.343,j%3?cherry:berry)
    }
    for(let j=0;j<=4;j++){
      const n=j%2===0?9:5
      previous=null
      for(let i=0;i<n;i++){
        const d=j*3+(j===0?-.19:j===4?.18:.13)+.086*Math.sin(i*1.764)
        const offset=j===0?i*.16:.14*Math.sin(i*1.34)
        const y=4.094-.295*i
        const v=p((2.92+offset)*side,y,d)
        if(previous)m.rod(previous,v,.027,0x473c30,4)
        previous=v
        spray(v,theta(d)+side*(j===0?.02:j===4?2.89:1.25),.352-.012*i,
          (j+(side>0?1:0))%2?cherry:berry)
      }
    }
    // Loose garlands across each end of the market.
    previous=null
    for(let j=0;j<=12;j++){
      const x=(j-6)*.447
      const d=side<0?-.193:12.131
      const y=(side<0?4.665:4.223)-.015*x*x+.054*Math.sin(j*1.6)
      const v=p(x,y,d)
      if(previous)m.rod(previous,v,.048,0x424e28,4)
      previous=v
      spray(v,theta(d)+(side>0?Math.PI:0),.322,berry)
    }
  }
}

function sign(m,p){
  // Raised brass capitals and a twin rule across the entrance.
  const letters=[
    [[.85,1],[0,1],[0,0],null,[0,.53],[.66,.53]],
    [[0,1],[0,0],[.82,0]],
    [[0,.21],[0,.79],[.2,1],[.62,1],[.82,.79],[.82,.21],[.62,0],[.2,0],[0,.21]],
    [[0,0],[0,1],[.59,1],[.78,.89],[.78,.64],[.58,.53],[0,.53],null,[.34,.53],[.83,0]],
    [[.81,1],[0,1],[0,0],[.81,0],null,[0,.53],[.64,.53]],
    [[.78,.91],[.61,1],[.17,1],[0,.85],[0,.63],[.19,.53],[.61,.47],[.79,.34],[.79,.15],[.6,0],[.11,0],[0,.11]]
  ]
  for(let i=0;i<letters.length;i++){
    let last
    for(const pair of letters[i]){
      if(!pair){last=null;continue}
      const b=p((i-2.5)*.524+(pair[0]-.41)*.4,3.949+pair[1]*.461,-.509)
      if(last)m.rod(last,b,.049,0xffdfa1,6,true)
      last=b
    }
  }
  for(const d of both){
    m.rod(p(d*1.7,4.177,-.51),p(d*2.33,4.177,-.51),.022,brass,4)
    m.rod(p(d*1.72,4.26,-.51),p(d*2.08,4.26,-.51),.014,brass,4)
  }
}

export function flowers(line,batch,stands=[]){
  const m=batch(1663),rng=random(18453)
  const base=height(line,1663),s0=1657.43
  const theta=d=>angle(line,s0+d)
  // The last few metres bow slightly to the right. The stall edge follows
  // that bend so neither posts nor vendors can enter the timed corridor.
  function p(x,y,d){
    const q=point(line,s0+d,x)
    return [q.x,base+y,q.z]
  }
  const box=(x,y,d,w,h,length,color)=>m.box(p(x,y,d),w,h,length,color,theta(d))
  const beam=(d,top,height,width,paint)=>box(0,top-height*.5,d,width,height,.17,paint)
  function pillar(x,d){
    box(x,.47,d,.42,1,.42,ivory)
    box(x,.1,d,.5,.22,.5,iron)
    box(x,.95,d,.45,.1,.45,teal)
    box(x,1.04,d,.5,.08,.5,cream)
    m.rod(p(x,1.08,d),p(x,3.86,d),.164,cream,12,false,.136)
    for(const y of [1.16,3.68,3.76]){
      m.rod(p(x,y-.03,d),p(x,y+.03,d),.18,y<2?teal:brass,10,true)
    }
    box(x,3.837,d,.392,.116,.392,ivory)
    box(x,3.952,d,.486,.115,.486,cream)
  }
  function stall(side,j){
    const d=j*3+1.5, x=v=>v*side
    const facing=theta(d)-side*Math.PI/2
    const cloth=[0xbd3549,teal,0xe88630,0x398da2][(j+(side>0?0:1))%4]
    // Stock room, counter, plank fascia and moulding
    const back=local(p(x(4.20),0,d),theta(d))
    box(x(4.29),1.25,d,.12,2.63,2.95,iron)
    m.face('boards',back(0,0,1.458),back(0,0,-1.458),back(0,2.54,-1.458),back(0,2.54,1.458),
      0xd6b282,0,0,2.916,2.54)
    box(x(4.18),1.984,d,.18,.094,2.95,0x75502e)
    box(x(4.18),2.541,d,.18,.111,2.95,0x8e5432)
    for(let i=0;i<7;i++){
      const t=d-1.118+.36*i
      const color=i%2?cloth:0x96705a
      box(x(4.128),2.166,t,.16,.267,.298,color)
      if(i%3){
        const label=local(p(x(4.041),2.18,t),theta(t))
        m.quad(label(0,-.05,-.09),label(0,-.05,.09),label(0,.05,.09),label(0,.05,-.09),cream)
      }
    }
    box(x(3.02),.482,d,.72,.95,2.33,teal)
    const pane=local(p(x(2.65),0,d),theta(d))
    m.face('boards',pane(0,0,1.15),pane(0,0,-1.15),pane(0,.98,-1.15),pane(0,.98,1.15),cloth,0,0,2.3,.98)
    box(x(3.02),.964,d,.8,.089,2.39,ivory)
    box(x(3.02),1.011,d,.84,.047,2.43,0x82543b)
    // Cloth valance over a sloping canopy.
    for(let i=0;i<10;i++){
      const a=d-1.38+i*.276,b=a+.276
      const color=i%2?cloth:cream
      const front=t=>p(x(3.21),2.68,t)
      m.quad(front(a),front(b),p(x(4.45),3.18,b),p(x(4.45),3.18,a),color)
      const drop=t=>p(x(3.204),2.509,t)
      m.quad(front(a),front(b),drop(b),drop(a),color)
      m.tri(drop(a),drop(b),p(x(3.204),2.441,(a+b)*.5),color)
    }
    for(const t of [d-1.372,d+1.372]){
      m.rod(p(x(3.215),2.674,t),p(x(4.281),2.213,t),.027,iron,4)
      m.rod(p(x(3.215),2.674,t),p(x(4.432),3.174,t),.029,iron,4)
    }
    for(let i=0;i<5;i++){
      const t=d-.899+.449*i
      const flowers=bouquets[(i+2*j+(side>0?1:0))%bouquets.length]
      bunch(m,rng,p(x(2.91+rng()*.14),1.033,t),theta(t)+.99*side,flowers,false)
    }
    // Flower sellers look up the course from behind the counter.
    if(j%3||side<0){
      const t=d-.417+rng()*.406,[u,v,w]=p(x(3.747),0,t)
      stands.push({x:u,y:v,z:w,angle:facing-side*.34,s:s0+t})
    }
  }
  for(const side of both){
    const x=side*2.58
    for(let j=0;j<=4;j++){
      const d=j*3
      pillar(x,d)
      box(4.31*side,1.88,d,.145,3.792,.14,iron)
      box(4.31*side,3.16,d,.23,.3,.21,cream)
      if(j===4)continue
      stall(side,j)
      const a=d-(j===0?.26:0),b=d+3+(j===3?.26:0)
      const at=(t,h,v)=>p(v*side,h,t)
      m.face('tile',at(a,0,2.312),at(a,0,4.45),at(b,0,4.45),at(b,0,2.312),cream,0,a,2.1,b)
      for(const v of [2.312,4.45]){
        m.face('stone',at(a,-2.2,v),at(b,-2.2,v),at(b,0,v),at(a,0,v),ivory,a,0,b,2.2)
      }
      if(j===0||j===3){
        const t=j===0?a:b
        m.face('block',at(t,-2.2,2.312),at(t,-2.2,4.45),at(t,0,4.45),at(t,0,2.312),ivory,0,0,2.138,2.2)
      }
    }
  }
  for(let i=0;i<=4;i++)beam(i*3,4.236,.252,5.638,cream)
  for(let i=0;i<20;i++)beam(.31+i*.6,4.312,.115,5.69,i%2?0x815744:0xa56f4d)
  // The eaves are covered. The open lattice above the centre stripe casts
  // short, broken shadows across the run-up to the drop.
  for(const d of both){
    for(let j=0;j<4;j++){
      const a=j?3*j:-.229,b=j<3?3*j+3:12.265
      const high=t=>p(1.46*d,4.45,t),low=t=>p(4.64*d,3.69,t)
      m.face('roof',low(a),low(b),high(b),high(a),0xd15731,a,0,b,3.22)
      for(const [x,y,width,h,color] of [[4.59,3.582,.135,.18,teal],[2.58,4.064,.231,.243,teal],[1.481,4.388,.14,.15,0x933d24]]){
        box(d*x,y,(a+b)*.5,width,h,b-a+.08,color)
      }
      const q=j*3+1.46
      m.rod(p(2.941*d,4.09,q),p(2.941*d,3.527,q),.019,iron,4)
      bunch(m,rng,p(2.941*d,2.527,q),theta(q)+d*.99,j%2?berry:peach,true)
    }
  }
  box(0,4.178,-.397,5.42,.725,.196,teal)
  box(0,4.549,-.397,5.63,.112,.289,cream)
  box(0,3.825,-.397,5.63,.085,.268,brass)
  sign(m,p)
  vines(m,rng,p,theta)
}
