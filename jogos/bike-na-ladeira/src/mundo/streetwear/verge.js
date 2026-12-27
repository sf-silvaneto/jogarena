import {width,bounds,kerb} from '../route.js'
import {edgeAt,occupied} from '../edges.js'
import {tint} from '../mesh.js'
import {random,hash} from '../math.js'
import {seat,paved,strip} from './ground.js'

// Let the loose soil bank a little against the bottom of a wall.
// Texture coordinates run along the slope even through the pinch point.
function soil(m,l,s,side,start,end){
  function row(t){
    const r=.071+.169*hash(t*2,side+4),w=width(l,t)*.5
    const h=t===start||t===end?-.012:.024+hash(t*2,side+17)*.074
    return [seat(l,t,(w-r)*side,-.012),seat(l,t,(w+.01)*side,h*.76),seat(l,t,(w+.2)*side,h)]
  }
  const [a,b,c]=row(s),[d,e,f]=row(s+.5)
  m.face('dirt',a,b,e,d,[0xc3bbb0,0xab9a8e,0xab9a8e,0xc3bbb0],0,s,.21,s+.5)
  m.face('dirt',b,c,f,e,[0xab9a8e,0x71665d,0x71665d,0xab9a8e],.21,s,.41,s+.5)
}

function grass(m,l,s,x,size,rng){
  const summer=rng()>.56
  const col=summer?0x9c833d:rng()<.4?0x677027:0x537233
  const tip=summer?0xd6b779:rng()<.64?0xb8b23b:0xa5af60
  const n=7+Math.floor(rng()*7)
  for(let i=0;i<n;i++){
    const a=i*2.4,dx=Math.sin(a),ds=Math.cos(a)
    const r=(.32+rng()*.46)*size,h=(.28+rng()*.86)*size
    const d=.009+size*.036*rng(),w=size*.13*rng()
    const p=(u,v,b)=>seat(l,s+ds*(u*r+w)-dx*b,x+dx*(u*r+w)+ds*b,v*h-.012)
    const b=p(.4,.67,d*.74),c=p(.4,.67,-d*.74)
    const bright=tint(tip,.8+.33*rng())
    const mid=tint(col,.88+.33*rng())
    const root=tint(col,.47)
    m.quad(p(0,0,-d),p(0,0,d),b,c,[root,root,mid,mid])
    m.tri(c,b,p(1,.71+.47*rng(),0),[mid,mid,bright])
  }
}

const chips=[0x846b52,0x674d3a,0xa58966,0xaf9678,0xb68e58,0xc5ae8d,0x836950,0x9e9785]
function pebble(m,l,s,x,r,rng){
  const color=chips[Math.floor(rng()*chips.length)]
  const top=seat(l,s,x,r*.68)
  const a=seat(l,s-r*.82,x-r*.83,-.006),b=seat(l,s-r*.95,x+r,-.008)
  const c=seat(l,s+r,x+r*.63,-.003),d=seat(l,s+r*.74,x-r,-.01)
  const col=[tint(color,.61),tint(color,.74),color]
  m.tri(a,b,top,col);m.tri(b,c,top,col);m.tri(c,d,top,col);m.tri(d,a,top,col)
}

function scrap(m,l,s,x,rng){
  const leaf=rng()<.72
  const bright=leaf?(rng()<.5?0xc68e3a:0x816734):(rng()<.76?0xe4e0d1:0xc74835)
  const w=leaf?.024+rng()*.023:.047+rng()*.042
  const a=rng()*Math.PI,cs=Math.cos(a)*w,sn=Math.sin(a)*w
  const p=(dx,ds,h)=>seat(l,s+ds*cs+dx*sn,x+dx*cs-ds*sn,h)
  const u=p(-.93,-1,.007),v=p(.47,-.69,.012),z=p(.13,.61,.029)
  m.tri(u,v,z,bright)
  const k=p(-.51,1.29,.005)
  m.tri(u,z,k,tint(bright,.79))
  if(!leaf)m.tri(z,v,p(.91,.75,.008),tint(bright,.67))
}

// Loose aggregate is deepest at the outside of the gutter. Split the
// transfer at that joint so its inner edge stays level on the road.
function grit(ink,l,s,e,side,reach,color){
  const edge=t=>side*(width(l,t)*.5-.026)
  const band=(u,v)=>strip(ink,l,'grit',s,e,t=>[edge(t)-side*u,edge(t)-side*v],color,u/reach,v/reach)
  const split=Math.min(.196,reach)
  band(0,split)
  if(reach>split)band(split,reach)
}
function dirt(l,c,detail,ink,rng){
  for(const [i,[a,kind]] of c.paving.entries()){
    if(kind!=='dirt')continue
    const b=c.paving[i+1]?.[0]??c.finish
    for(const side of [-1,1]){
      for(let s=a;s<b;s+=.5){
        const w=width(l,s)*.5
        const open=occupied(edgeAt(l,s,side).kind)
        const m=detail(s)
        if(!open&&edgeAt(l,s,side).kind!=='deck')soil(m,l,s,side,a,b)
        for(let j=0;j<4+rng()*6;j++){
          const t=s+rng()*.5
          const dist=(.032+rng()**2*.49)*Math.min(1,w/.94)
          const r=(.012+rng()**2*.049)*(dist>.31?.6:1)
          pebble(m,l,t,(width(l,t)*.5-dist)*side,r,rng)
        }
        if(rng()<.17)scrap(m,l,s,(w-.16-.2*rng())*side,rng)
        if(w>1.08&&rng()<.49)grass(m,l,s,(w-.105)*side,.085+rng()*.138,rng)
      }
      for(let s=a;s<b;s+=2.5)grit(ink(s),l,s,Math.min(s+2.5,b),side,Math.min(.64,width(l,s)*.27),0xfbd69e)
    }
    for(let j=0;j<5;j++){
      const x=rng()-.5,start=a+rng()*(b-a)*.62
      const w=.196+.38*rng()
      strip(ink(start),l,'rubber',start,Math.min(b-.2,start+3+rng()*8),s=>{
        const centre=(x+.14*Math.sin(s*.4))*Math.min(1,width(l,s)*.38)
        return [centre-w*.5,centre+w*.5]
      },0x825737)
    }
  }
}

function shoulders(l,detail,ink){
  const rng=random(10973+l)
  // Loose fines wash over the paving stones on the old streets.
  // Break up runs of cobbles, leaving the centre of the street exposed.
  const stones=l?[[26,121],[153,185],[288,312],[343,351],[460,475],[619,660],[966,989]]:
    [[312,345],[1370,1454]]
  for(const [start,end] of stones){
    for(let s=start;s<end-1.6;s+=.92+rng()*1.46){
      const side=rng()<.5?-1:1
      const n=2.41+rng()*3.84,r=.53+rng()*.48
      const offset=.57+rng()*.81
      const color=rng()<.75?0x9d8c7a:0x716355
      strip(ink(s),l,'dust',s,Math.min(end,s+n),t=>{
        const x=side*Math.min(offset,width(l,t)*.5-.46-r)
        return [x-r,x+r]
      },color,side<0?1:0,side>0?1:0)
    }
  }
  // Pockets of dry grass against exposed banks, the verge above
  // Aquiles Reed and the old retaining walls on Gálvez and Urriola.
  const banks=l?[[342,350],[461,473],[620,650]]:[[1148,1180]]
  for(const [start,end] of banks){
    for(let s=start;s<end;s+=2){
      const r=.58+rng()*.12
      grit(ink(s),l,s,s+2,-1,r,0xe6cd98)
      if(rng()<.33)continue
      const clump=s+.76+rng()*.55
      for(let j=0;j<5;j++){
        const t=clump+(rng()-.5)*1.26,x=-width(l,t)*.5+.095+rng()*.24
        grass(detail(t),l,t,x,.145+rng()*.192,rng)
      }
    }
  }
}
export function verge(l,detail,ink,c){
  const rng=random(12947+l)
  dirt(l,c,detail,ink,rng)
  shoulders(l,detail,ink)
  for(const side of [-1,1]){
    for(let s=1;s<c.finish-1;){
      s+=.64+2.6*rng()
      if(!paved(l,s-.46)||!paved(l,s+.46)||bounds(l,s).obstacle)continue
      const k=edgeAt(l,s,side).kind
      if(k==='square'||k==='deck')continue
      const w=width(l,s)*.5
      const m=detail(s)
      const wall=k==='mural'||k==='stone'
      const growth=wall?.42:occupied(k)?.043:.17
      if(w>1.55&&rng()<growth)grass(m,l,s,(w-.08)*side,.11+rng()*(wall?.24:.09),rng)
      const scatter=wall?5:occupied(k)?2:3
      for(let j=0;j<scatter*rng();j++){
        const t=s+rng()*.6-.3,x=(width(l,t)*.5-.065-rng()**2*.36)*side
        if(rng()<.44)scrap(m,l,t,x,rng)
        else pebble(m,l,t,x,.016+rng()**2*.038,rng)
      }
    }
    for(let s=0;s<c.finish-1;){
      const end=s+2+rng()*3.5
      if(paved(l,s)&&paved(l,end)&&paved(l,(s+end)*.5)&&!kerb(l,s)&&!kerb(l,end)&&
        Math.min(width(l,s),width(l,end))>3.8){
        const k=edgeAt(l,s,side).kind
        const wall=k==='mural'||k==='stone'
        if(wall||rng()<.37){
          grit(ink(s),l,s,end,side,.26+rng()*(wall?.38:.17),0xbaa899)
        }
      }
      s=end
    }
  }
}
