import {width,kerb,surface} from '../route.js'
import {random,mix} from '../math.js'
import {tint} from '../mesh.js'
import {strip,seat,paved} from './ground.js'
import {uv} from './ink.js'

function transverse(mark,l,name,s,left,right,thick,color){
  const count=Math.ceil((right-left)/1.24)
  const [u,v,,,x,y]=uv(name)
  let a=seat(l,s,left),d=seat(l,s+thick,left),start=v
  for(let i=1;i<=count;i++){
    const offset=mix(left,right,i/count),end=mix(v,y,i/count)
    const b=seat(l,s,offset),c=seat(l,s+thick,offset)
    mark.quad(a,b,c,d,color,[u,start,u,end,x,end,x,start])
    a=b;d=c;start=end
  }
}

// Saw joints between the slabs get interrupted at driveways and vanish
// where the road changes material. A little offset avoids a centre stripe.
function concrete(l,c,ink,rng){
  for(const [i,[a,kind]] of c.paving.entries()){
    if(kind!=='concrete')continue
    const b=c.paving[i+1]?.[0]??c.finish
    const section=3.36+rng()*1.32
    for(let s=a+section;s<b-.21;s+=section){
      if(!paved(l,s-.2)||!paved(l,s+.3)||rng()<.082)continue
      const w=width(l,s)*.5,k=kerb(l,s)
      transverse(ink(s),l,'joint',s,-w+(k?.side===-1?1.15:.45),w-(k?.side===1?1.15:.45),.181,rng()<.71?0xdecbb6:0x9c907f)
    }
    for(let s=a+1;s<b-9;s+=12+rng()*8){
      const e=Math.min(s+7+rng()*12,b)
      const x=(rng()<.5?-1:1)*(.34+1.3*rng())
      if(rng()>.7||!paved(l,s)||!paved(l,e)||Math.min(width(l,s),width(l,e))*.5-Math.abs(x)<1.19)continue
      strip(ink(s),l,'joint',s,e,()=>[x-.06,x+.06],0xc0bdb9)
    }
  }
}

function brakes(l,c,ink,rng){
  const arcs=c.spans.filter(p=>Math.abs(p.k)*p.d>.51&&p.s<c.finish-10)
  let last=-30
  for(const {s,d,k} of arcs){
    if(s-last<11)continue
    const side=Math.sign(k)
    for(let i=0;i<2+rng()*2;i++){
      let a=s-(1+rng()*7),e=s+d*(.34+rng()*.59)
      while(a<e&&!paved(l,a))a+=.25
      while(e>a&&!paved(l,e))e-=.25
      if(e-a<2.2)continue
      const x=rng()*.72-.51,v=1.04*rng()-.36
      const track=.122+rng()*.19
      const color=[0x211c19,0x363231,0x171614,0x403832][i]
      strip(ink(s),l,'rubber',a,e,t=>{
        const f=(t-a)/(e-a)
        const z=x+side*(v*f*f+.19*Math.sin(f*Math.PI))
        return [z-track*.5,z+track*.5]
      },color)
    }
    last=s
  }
  // The dark leaks next to parked cars normally accumulate under
  // the engine and in a single spot by the kerb.
  for(const o of c.obstacles){
    if(!o.depth||o.kind==='pole')continue
    for(let i=0;i<5;i++){
      const v=i===0?o.end+.7:o.s+(o.end-o.s)*rng()
      const w=.28+rng()*.65
      const x=(width(l,v)*.5-o.depth+rng()*.64-.2)*o.side
      strip(ink(v),l,'oil',v-w*.5,v+w*.5,()=>[x-w*.4,x+w*.4],0xbfbcb2)
    }
  }
}

const white=0xf3efde, yellow=0xf5ba27
function stripe(ink,l,a,b,x,w,color=white){
  strip(ink(a),l,'paint',a,b,()=>[x-w*.5,x+w*.5],color)
}
function parking(l,ink,o){
  if(!['car','van'].includes(o.kind)||width(l,o.s)<(l?5.32:6.02)||surface(l,o.s)==='cobble')return
  const inner=t=>o.side*(width(l,t)*.5-2.19)
  for(const a of [o.s-.73,o.end+.65]){
    strip(ink(a),l,'paint',a-.71,a+.71,t=>[inner(t)-.062,inner(t)+.062],white)
    const x=inner(a),pad=o.side*(width(l,a)*.5-.39)
    transverse(ink(a),l,'paint',a,Math.min(x,pad),Math.max(x,pad),.13,white)
  }
}
function crossing(ink,l,s,length,color,rng){
  const w=Math.min(width(l,s),width(l,s+length))-1.04
  const n=Math.floor(w/.76)
  transverse(ink(s),l,'paint',s-1.15,-w*.44,w*.5,.26,color)
  for(let i=0;i<n;i++){
    const x=w*((i+.5)/n-.5)
    const end=length-.06*rng(),r=.23+rng()*.038
    const flip=i%2,lo=.12*rng(),hi=1-.11*rng()
    strip(ink(s),l,'paint',s+.055*rng(),s+end,()=>[x-r,x+r],tint(color,.89+.11*rng()),
      flip,1-flip,i%4<2?lo:hi,i%4<2?hi:lo)
  }
}

function junction(l,ink,s,d){
  // Yellow cross-hatching. Clip every diagonal to the box
  // instead of continuing it through the parked cars or barriers.
  const w=width(l,s)*.5-.52
  for(const a of [s,s+d])transverse(ink(a),l,'paint',a,-w,w,.141,yellow)
  for(const side of [-1,1]){
    stripe(ink,l,s,s+d,side*w,.135,yellow)
    for(let i=-w-d+1;i<w;i+=2.72){
      const a=Math.max(0,-w-i),b=Math.min(d,w-i)
      if(b-a<.19)continue
      strip(ink(s),l,'paint',s+a,s+b,t=>{
        const x=side*(i+t-s)
        return [x-.096,x+.096]
      },yellow)
    }
  }
}

export function markings(l,ink,c){
  const rng=random(87143+l)
  concrete(l,c,ink,rng)
  brakes(l,c,ink,rng)
  for(const k of c.kerbs){
    // Retain the raised stone line around the inside of the junction.
    // The old painted kerb is rubbed off in places.
    for(let s=k.s+.6;s<k.end-1.05;s+=3.18){
      if(rng()<.16)continue
      strip(ink(s),l,'paint',s,Math.min(s+3.14,k.end-.65),t=>{
        const x=k.side*(width(l,t)*.5-.726)
        return [x-.104,x+.104]
      },rng()<.6?yellow:white)
    }
  }
  if(l===0){
    // At Manzano, Avenida Alemania, Cárcel, and Plaza El Descanso.
    crossing(ink,l,413,2.55,white,rng)
    crossing(ink,l,624.9,2.6,white,rng)
    crossing(ink,l,877,2.71,white,rng)
    crossing(ink,l,1492,2.4,white,rng)
    junction(l,ink,1567.55,8.57)
  }else{
    // Galos, San Enrique, Urriola, the footways at Prat and Ramos,
    // then the broad crossing at Blanco outside the square.
    crossing(ink,l,52.1,2.47,white,rng)
    crossing(ink,l,123.6,2.38,white,rng)
    crossing(ink,l,285.7,2.21,white,rng)
    crossing(ink,l,697.4,2.57,white,rng)
    crossing(ink,l,770.5,2.52,white,rng)
    crossing(ink,l,854,2.54,white,rng)
    crossing(ink,l,950.4,2.5,white,rng)
    junction(l,ink,957.2,7.3)
  }
  for(const o of c.obstacles)parking(l,ink,o)
  const dashed=l?[[782,805],[823,849]]:[[443,470],[702,794],[860,874],[884,947],[1577,1586]]
  for(const [a,b] of dashed){
    for(let s=a;s<b-2;s+=8){
      stripe(ink,l,s,s+2.7,.06,.185,tint(white,.88+rng()*.12))
    }
  }
}
