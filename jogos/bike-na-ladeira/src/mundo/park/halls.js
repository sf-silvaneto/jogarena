import {local,tint} from '../mesh.js'
import {random} from '../math.js'

const iron=0x2b343b,soot=0x433d3c,sand=0xe6c598
// In both halls the source ring runs counter-clockwise in map space.
// Place ornament on its outward side, and follow each clipped corner.
function facade({walls,print,sheet},lot,s,i,j,grade){
  const [x,z]=lot.ring[i],[u,v]=lot.ring[j]
  const w=Math.hypot(u-x,v-z),a=Math.atan2(v-z,u-x)
  const p=local([x,grade,z],a),m=walls(s),ink=print(s),h=lot.eave-grade
  function panel(kind,l,b,r,t,d,color){
    m.face(kind,p(l,b,d),p(r,b,d),p(r,t,d),p(l,t,d),color,l,b,r,t)
  }
  function strip(l,b,r,t,d,color,back=.055){
    m.box(p((l+r)/2,(b+t)/2,(d+back)/2),r-l,t-b,d-back,color,a)
  }
  function card(key,l,b,r,t,d,color=0xffffff){
    ink.quad(p(l,b,d),p(r,b,d),p(r,t,d),p(l,t,d),color,sheet[key])
  }
  function windows(l,b,r,t,d,span=16){
    const count=Math.max(1,Math.round((r-l)/span)),dx=(r-l)/count
    for(let j=0;j<count;j++){
      const x=l+j*dx
      card('panorama',x,b,x+dx,t,d,j%2?0xd3e4ec:0xffffff)
      for(let k=0;k<8;k++){
        const u=x+k*dx/8
        strip(u-.043,b,u+.043,t,d+.134,iron,d-.015)
      }
    }
    strip(l,b-.08,r,b+.052,d+.166,soot)
    strip(l,t-.083,r,t+.093,d+.203,iron)
  }
  return {m,p,a,w,h,panel,strip,card,windows}
}

function gallery(ctx,lot,s,i,j,front=0){
  const {w,h,panel,strip,card,windows}=facade(ctx,lot,s,i,j,72)
  const cement=0xc6c8c7,white=0xf0ebda
  const low=0x898b91
  panel('concrete',-.067,-6,w+.067,h,.066,[low,low,0xffffff,0xffffff])
  // Formwork pours and the inset strip windows are horizontal, even
  // where the road drops a full storey underneath the public gallery.
  for(let v=1.34;v<h;v+=2.36)panel('plain',0,v,w,v+.044,.089,0x88847b)
  for(let x=.3;x<w;x+=4.21)panel('plain',x,-.35,x+.039,h,.09,0x939187)
  strip(-.1,h-.27,w+.1,h+.24,.36,white,-.32)
  strip(-.11,h+.24,w+.11,h+.32,.43,0x979995,-.34)
  if(front){
    const base=front===1?13.53:9.41
    windows(.24,base,w-.24,h-1.51,.16)
    strip(.09,base-.49,w-.09,base,.49,cement)
    strip(.11,h-1.57,w-.11,h-1.13,.56,white)
    const n=Math.round(w/1.27)
    for(let k=0;k<=n;k++){
      const x=.23+(w-.46)*k/n
      strip(x-.068,base,x+.068,h-1.4,.44,0xeee9da,.14)
    }
    if(front===1){
      card('sign3',w-12.27,base-3.11,w-6.48,base-.71,.228)
      card('sign4',w-6.48,base-3.11,w-.72,base-.71,.228)
      strip(w-12.32,base-3.23,w-.64,base-.63,.20,iron)
    }else{
      windows(.47,1,w-.47,7.82,.16)
      strip(0,7.82,w,8.13,.61,white)
      for(let j=0;j<3;j++){
        const x=w-10.65+j*3.4
        strip(x,1.36,x+3.04,7.27,.388,iron)
        card(j===1?'sound':'dance',x+.059,1.44,x+2.981,7.16,.41)
      }
    }
  }else{
    const yard=i===1
    const y=yard?5.64:12.09
    windows(.34,y,w-.34,y+3.76,.18)
    if(w>12)for(let x=1.23;x<w-2;x+=5.9)strip(x,y-.74,x+.217,h-.05,.49,white)
    strip(0,y+3.83,w,y+4.27,1.03,white)
    if(i===4){
      strip(w-19.42,h-3.68,w-1.23,h-.83,.67,iron)
      card('sign0',w-19.33,h-3.58,w-8.46,h-.93,.698)
      card('sign1',w-8.45,h-3.58,w-1.33,h-.93,.699)
    }
    if(yard){
      windows(2,13.02,w-2,17.61,.18)
      for(let j of [0,1,3,4]){
        const x=7+j*15.48
        strip(x,10.08,x+7.3,12.47,.58,soot)
        card('sign'+j,x+.08,10.16,x+7.22,12.39,.61)
      }
    }
  }
}

function galleryRoof(ctx,lot){
  const m=ctx.walls(917),p=local([55,lot.eave,203],-.625),metal=0x899da2
  for(let j=0;j<5;j++){
    const z=-26+j*8.3
    const left=-11,right=11
    m.quad(p(left,0,z),p(right,0,z),p(right,2.08,z),p(left,2.08,z),0x426373)
    m.face('roof',p(left,2.08,z),p(right,2.08,z),p(right,0,z+5.7),p(left,0,z+5.7),metal,0,0,22,5.8)
    for(let x of [left,right])m.tri(p(x,0,z),p(x,2.08,z),p(x,0,z+5.7),0xb5bcbd)
    for(let x=left;x<=right;x+=2)m.rod(p(x,0,z),p(x,2.1,z),.069,0xcccabc,4)
  }
}

function arch(side,c,y,r,rise,shade,variant){
  const {m,p,strip,card}=side
  const x0=c-r,x1=c+r,top=y+rise,lip=.285,R=r+lip
  card('cell'+variant,x0,y,x1,top,.142)
  for(let x of [x0-lip,x1])strip(x,y-.11,x+lip,top,.37,shade)
  strip(x0-.41,y-.21,x1+.41,y,.45,tint(shade,.82))
  const point=(a,d,t)=>p(c+d*Math.cos(a),top+d*Math.sin(a),t)
  for(let i=0;i<12;i++){
    const a=Math.PI*i/12,b=Math.PI*(i+1)/12
    const A=point(a,r,.35),B=point(b,r,.35)
    const C=point(b,R,.35),D=point(a,R,.35)
    m.quad(A,D,C,B,i%3===1?shade:tint(shade,.91))
    m.quad(point(a,r,.14),A,B,point(b,r,.14),0x7f6c60)
    m.quad(point(a,R,.08),D,C,point(b,R,.08),tint(shade,.84))
    m.tri(p(c,top,.142),point(a,r,.142),point(b,r,.142),0x23323c)
    if(i%2===0)m.rod(p(c,top,.169),point(a,r,.169),.034,0xbaa98f,4)
  }
  strip(c-.19,top+r-.08,c+.19,top+R+.17,.43,shade)
}

function arcade(ctx,lot,s,i,j,count,grade,showcase=false){
  const side=facade(ctx,lot,s,i,j,grade)
  const {w,h,strip,panel,card,windows}=side,dx=w/count
  const rand=random(7184+17*i),plaster=0xdeb486
  const base=grade===69?1.9:1.26
  panel('render',-.06,-4,w+.06,h,.068,[0xb06b48,0xb06b48,plaster,plaster])
  panel('stone',-.08,-4,w+.08,base,.091,0xd3cab9)
  strip(-.08,base-.14,w+.08,base+.10,.32,0xc6ab89)
  strip(-.16,h-.42,w+.16,h-.21,.41,sand)
  strip(-.21,h-.21,w+.21,h+.04,.55,0xa68a66)
  const rail=h-5.13,publicSide=i===3
  function bay(k){
    const c=(k+.5)*dx
    arch(side,c,base+.39,Math.min(dx*.29,1.42),Math.min(4.42,rail-base-2.23),0xf2ddb6,rand()*4|0)
    const t=rail+.85,r=dx*.24
    strip(c-r-.14,t-.17,c+r+.14,t+2.81,.196,sand)
    card('cell'+(rand()*4|0),c-r,t,c+r,t+2.59,.219)
    strip(c-r-.26,t-.22,c+r+.26,t-.058,.37,0xe6cfb0)
  }
  strip(0,rail-.23,w,rail+.048,.39,0x997153)
  strip(0,rail+.048,w,rail+.218,.47,0xf0d4ab)
  for(let k=0;k<count;k++){
    if(publicSide&&k>=6&&k<17)continue
    bay(k)
    const x=k*dx
    strip(x-.196,base,x+.196,h-.38,.354,0xd8a279)
    strip(x-.39,h-1.06,x+.39,h-.64,.485,sand)
    strip(x-.33,base,x+.33,base+.47,.43,0xa48b72)
  }
  if(publicSide){
    // Former yard-facing hall under a contemporary glazed screen.
    const l=dx*6-.27,r=dx*17+.27
    windows(l,base-.75,r,h-.84,.44,17.21)
    strip(l,rail-.27,r,rail+.16,.69,iron)
    strip(l,3.83,r,4.13,.63,iron)
    for(let k=6;k<=17;k++){
      const x=k*dx
      strip(x-.127,base-.74,x+.127,h-.39,.78,0x928677)
    }
    for(let j=0;j<4;j++){
      const x=l+dx*(j%2?8:1)+(j%2===0?1:-1)*.07+(j>=2?3.1:0)
      strip(x,2.74,x+2.86,8.67,.82,iron)
      card(j<2?'dance':'sound',x+.046,2.83,x+2.82,8.59,.836)
    }
  }
  if(showcase){
    strip(.6,rail-1.97,w-.6,rail+.125,.57,iron)
    card('sign2',.72,rail-1.87,w-.72,rail+.02,.59)
  }
}

function hallRoof(ctx,lot){
  const m=ctx.walls(1051),y=lot.eave
  const [a,b,c,d,e]=lot.ring.map(([x,z])=>[x,y,z])
  const u=[182,y+2.7,128],v=[161.46,y+2.7,213.59]
  const zinc=0xc5a07e,rust=0x9c674a
  m.face('roof',d,c,u,v,zinc,0,0,101,8.29)
  m.face('roof',a,e,v,u,zinc,0,0,103,8.29)
  m.tri(e,d,v,rust);m.tri(a,b,u,zinc);m.tri(b,c,u,rust)
  for(let [x,z] of [[u,v],[a,u],[b,u],[c,u],[d,v],[e,v]])m.rod(x,z,.144,rust,6)
  const p=local(v,Math.atan2(u[2]-v[2],u[0]-v[0]))
  for(let j=0;j<7;j++){
    const x=6+j*12
    m.rod(p(x,-.41,0),p(x,.72,0),.405,iron,8)
    m.rod(p(x,.72,0),p(x,.98,0),.61,rust,8,true,.14)
  }
}

export function halls(ctx,galleryLot,hallLot){
  gallery(ctx,galleryLot,896,3,2,1)
  gallery(ctx,galleryLot,916,2,1,2)
  const n=galleryLot.ring.length
  for(let i=0;i<n;i++)if(i!==2&&i!==3)gallery(ctx,galleryLot,905,i,(i+n-1)%n)
  galleryRoof(ctx,galleryLot)
  arcade(ctx,hallLot,997,4,3,3,69,true)
  arcade(ctx,hallLot,1051,3,2,22,69)
  arcade(ctx,hallLot,1051,0,4,22,73.4)
  arcade(ctx,hallLot,1092,2,1,1,69)
  arcade(ctx,hallLot,1092,1,0,3,69)
  hallRoof(ctx,hallLot)
}
