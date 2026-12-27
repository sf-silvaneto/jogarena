import {ground} from '../ground.js'
import {local,tint} from '../mesh.js'
import {random} from '../math.js'

const stone=0xd7cbb7,iron=0x334345,clay=0xb75c44

export function watchers(stands,p,angle,s,places){
  for(const [x,y,z,sit] of places){
    const [u,v,w]=p(x,y,z)
    stands.push({x:u,y:v,z:w,s,angle:angle+Math.PI,pose:sit?'sit':undefined})
  }
}

function entry({line,walls,stands},hall){
  const [x,z]=hall.ring[4],[u,v]=hall.ring[3]
  const a=Math.atan2(v-z,u-x),p=local([x,69.38,z],a),m=walls(1005)
  const box=(x,y,z,w,h,d,c)=>m.box(p(x,y,z),w,h,d,c,a)
  const first=4.27,last=11.93,depth=1.08,N=11,rise=.178,tread=.31
  const H=N*rise,W=last-first
  box(8.1,H*.5-.61,depth/2,W,H+1.22,depth,stone)
  for(let j=0;j<N;j++){
    const h=j*rise,d=depth+tread*(N-j-.5)
    box(8.1,h*.5-.51,d,W,h+1.02,tread,0xb9a896)
    box(8.1,h+.089,d,W+.05,.178,tread+.041,stone)
  }
  for(let x of [first+.1,last-.1]){
    m.rod(p(x,H+.91,.25),p(x,H+.91,depth),.043,iron,5)
    m.rod(p(x,H+.91,depth),p(x,.91,depth+tread*N),.043,iron,5)
    for(let j of [0,5,10]){
      const d=depth+tread*j
      m.rod(p(x,H-j*rise,d),p(x,H-j*rise+.91,d),.048,iron,5)
    }
  }
  watchers(stands,p,a,1002,[[6.4,H,.68],[7.32,H,.81],[10.16,H,.7],[4.84,H-3*rise,2.34,1],
    [5.65,H-3*rise,2.34,1],[9.13,H-5*rise,2.95,1]])
  // A narrow pavement follows the old masonry down into the square.
  const [r,t]=hall.ring[2],theta=Math.atan2(t-v,r-u),q=local([u,0,v],theta)
  for(let j=0;j<25;j++){
    const l=j*4.08,b=l+4.08
    const y=k=>{
      const [x,,z]=q(k,0,1.35)
      return ground(line,x,z)+.17
    }
    const A=y(l),B=y(b)
    m.face('tile',q(l,A,1.3),q(b,B,1.3),q(b,B,0),q(l,A,0),0xeee3d8,l,0,b,1.3)
    m.face('block',q(l,A-2,1.3),q(b,B-2,1.3),q(b,B,1.3),q(l,A,1.3),stone,l,0,b,2)
  }
}

// Angular folded steel, with separate bends on each of the two wings.
function sculpture(m,x,y,z,a,size){
  const p=local([x,y,z],a),q=(u,h,v)=>p(size*u,size*h,size*v)
  m.rod(q(0,-2.8,0),q(0,.34,0),size*1.95,0xbcb6ac,12,true)
  m.rod(q(0,.33,0),q(0,.69,0),size*1.68,0x797877,12,true)
  for(let side of [-1,1]){
    const A=q(side*.78,.67,0),B=q(0,.67,side*.33),C=q(-.2,2.46,side*.29)
    const D=q(side*1.23,3.4,side>0?-.92:.68),E=q(side*3.78,side>0?6.66:4.89,.56*side)
    const F=q(side*2.62,side>0?4.38:3.83,-.98*side)
    const color=side>0?0xea3d23:0x187993
    m.tri(A,B,C,color)
    m.tri(C,A,D,tint(color,.81))
    m.tri(D,C,E,color)
    m.tri(D,E,F,side>0?0xf37732:0x349ab5)
    m.rod(C,E,size*.052,0xe79843,4)
  }
}

function theatre({walls}){
  const m=walls(966),angle=.113,p=local([111,79.72,156],angle)
  const box=(x,y,z,w,h,d,col)=>m.box(p(x,y,z),w,h,d,col,angle)
  // A small outdoor stage on the shallow natural terrace. Gather the
  // seating on just one side to keep the open park paths legible.
  box(0,-2.26,0,32,4.46,23,stone)
  m.face('tile',p(-16,0,11.5),p(16,0,11.5),p(16,0,-11.5),p(-16,0,-11.5),0xfff9f3,0,0,32,23)
  for(let k=0;k<7;k++){
    const h=.36*(7-k),x=k*1.02-15.41
    box(x,h/2,0,1.02,h,21.8,0xb29d8a)
    box(x,h,0,1.07,.076,21.8,stone)
    for(let i of [-1,1]){
      box(x,h+.107,i*5.68,.61,.14,8.5,k%3===0?clay:0xbb895a)
      box(x+.69,h-.18,i*.72,.35,.19,1.44,stone)
    }
  }
  box(9.8,.247,0,10.8,.50,17.5,iron)
  m.face('wood',p(4.4,.5,8.75),p(15.2,.5,8.75),p(15.2,.5,-8.75),p(4.4,.5,-8.75),0xe9d3b7,0,0,10.8,17.5)
  const [x,y,z]=p(11.4,.5,-.32)
  sculpture(m,x,y,z,-1.42,1.18)
  for(let dir of [-1,1]){
    for(let k of [5.24,14.28]){
      m.rod(p(k,.43,dir*8),p(k,4.8,dir*8),.125,iron,6)
      box(k,3,dir*7.7,.88,1.62,.81,0x242733)
    }
    m.rod(p(5.24,4.72,dir*8),p(14.28,4.72,dir*8),.16,iron,5)
  }
  for(let k=0;k<13;k++){
    const h=k*.16+.15
    box(16.2+k*.29,-h-.82,0,.29,1.64,5.6,0xc9b6a5)
  }
}

export function yard(ctx,hall){
  const {line,walls,grow}=ctx,rng=random(64527)
  entry(ctx,hall)
  theatre(ctx)
  function tree(s,x,z,h){grow(s,x,ground(line,x,z),z,h)}
  for(let i=0;i<8;i++)tree(964,60+i*10.63,126+2.1*Math.sin(i),7.6+rng()*4.2)
  for(let i=0;i<7;i++)tree(979,84+8.83*i,181+i*.96,4.53+rng()*3.13)
  for(let i=0;i<5;i++)tree(961,151-i*1.44,135+i*10.78,6.52+rng()*4.15)
  for(let i=0;i<5;i++)tree(982,104+i*9.5,207+i*1.29,5+rng()*3.74)
  const m=walls(981)
  sculpture(m,121.1,ground(line,121.1,201),201,.56,.86)
  for(let i=0;i<6;i++){
    const x=88.41+i*8.83,z=181.55+i*.96,y=ground(line,x,z)
    const p=local([x,y,z],.1)
    m.box(p(0,-.66,0),4.81,2.28,1.9,0xa79a89,.1)
    m.box(p(0,.50,0),4.92,.12,1.98,stone,.1)
    for(let k=0;k<3;k++)m.box(p(0,.605,.31+.18*k),3.84,.076,.15,0xae734d,.1)
  }
}
