import {local} from '../mesh.js'
import {person} from '../city/sides.js'

const iron=0x293137,sandstone=0xcbaa88,cream=0xffebca

// The corner of Elías leaves a wedge in front of the café. The terraces
// on that lane and the pocket courtyard lower down are set back beyond
// the parked vehicles, pedestrian kerbs and race barrier.
function kit(ctx,s,a,b){
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
  const p=local([a[0],0,a[1]],angle)
  const m=ctx.walls(s),d=ctx.detail(s),g=ctx.print(s)
  const box=(x,y,z,w,h,t,color,batch=m)=>batch.box(p(x,y,z),w,h,t,color,angle)
  function floor(l,r,y,back,front){
    box((l+r)*.5,y-.733,(back+front)*.5,r-l,1.42,front-back,0x977355)
    box((l+r)*.5,y-.061,(back+front)*.5,r-l+.08,.109,front-back+.074,sandstone)
    m.face('tile',p(l,y,front),p(r,y,front),p(r,y,back),p(l,y,back),0xf3e2c7,0,0,r-l,front-back)
  }
  function rail(l,r,y,z){
    const n=Math.round((r-l)/1.38)
    for(let j=0;j<n;j++){
      const a=l+(r-l)*j/n,b=l+(r-l)*(j+1)/n
      g.quad(p(a,y,z),p(b,y,z),p(b,y+.85,z),p(a,y+.85,z),0xffffff,ctx.art.rail)
    }
    box((l+r)*.5,y+.836,z,r-l+.01,.081,.082,iron)
    for(let x of [l,r]){
      d.rod(p(x,y,z),p(x,y+.937,z),.055,iron,5,true)
      d.rod(p(x,y+.937,z),p(x,y+1.015,z),.068,0xc48632,6,true)
    }
  }
  function pot(x,y,z,w){
    box(x,y+.192,z,w,.386,.29,0x96412d)
    box(x,y+.368,z,w+.069,.087,.368,0xbc5738)
    g.quad(p(x-w*.5,y+.34,z),p(x+w*.5,y+.34,z),p(x+w*.5,y+.91,z),p(x-w*.5,y+.91,z),0xffffff,ctx.art.flowers)
  }
  function table(x,y,z,color){
    const stem=(a,b,r,col,t=r)=>d.rod(p(x,y+a,z),p(x,y+b,z),r,col,10,true,t)
    stem(0,.09,.208,iron,.13)
    stem(.05,.75,.058,iron)
    stem(.70,.77,.44,0xb66937)
    stem(.77,2.51,.025,0x9f7746)
    // Sewn parasol with a contrasting hem and overlaid vent.
    const edge=(i,r,h)=>p(x+r*Math.cos(i*Math.PI/6),y+h,z+r*Math.sin(i*Math.PI/6))
    for(let i=0;i<12;i++){
      const tone=i%2?color:cream
      m.quad(edge(i,1.19,2.08),edge(i+1,1.19,2.08),edge(i+1,.35,2.39),edge(i,.35,2.39),tone)
      m.quad(edge(i,1.19,1.964),edge(i+1,1.19,1.964),edge(i+1,1.19,2.08),edge(i,1.19,2.08),tone)
      m.tri(edge(i,.39,2.391),edge(i+1,.39,2.391),p(x,y+2.52,z),color)
    }
    for(let e of [-1,1]){
      const a=x+e*.657
      box(a,y+.485,z,.403,.07,.434,0xb36831,d)
      for(let k of [-1,1])d.rod(p(a-k*.17,y,z+k*.171),p(a+k*.17,y+.51,z+k*.171),.024,iron,4)
      box(a+e*.172,y+.72,z,.045,.47,.428,0x995126,d)
    }
  }
  const guest=(x,y,z)=>person(ctx.stands,p(x,y,z),angle+Math.PI,s)
  return {p,m,d,floor,rail,pot,table,guest}
}

export function terraces(ctx,parcels){
  const elias=parcels.find(l=>l.id===442376026)
  if(elias){
    const t=kit(ctx,1576,elias.ring[3],elias.ring[2])
    t.floor(.16,2.74,37.13,.11,1.85)
    t.floor(2.74,5.62,36.86,.11,2.16)
    t.floor(5.62,7.79,36.50,.11,2.49)
    for(let i=0;i<3;i++)t.floor(6.16,7.75,36.31-i*.18,2.49+i*.31,2.80+i*.31)
    t.pot(4.07,36.86,1.95,1.34)
    t.guest(5.16,36.86,1.62)
    t.floor(7.84,10.5,36.05,.11,2.73)
    t.floor(10.50,13.89,35.62,.11,3.96)
    t.rail(10.56,13.82,35.62,3.91)
    t.table(12.09,35.62,2.96,0xe85a25)
    t.guest(10.98,35.62,3.32)
    t.guest(13.31,35.62,3.29)
    for(let i=0;i<6;i++)t.floor(13.89+i*.354,14.244+i*.354,35.45-i*.19,.11,3.72)
    t.floor(16.03,18.09,34.42,.11,2.16)
    t.pot(17.31,34.42,1.93,1.22)
    t.d.rod(t.p(13.73,36.51,3.71),t.p(16.09,35.32,3.71),.044,iron,5)
    t.d.rod(t.p(16.09,34.08,3.71),t.p(16.09,35.32,3.71),.037,iron,5)
  }
  const west=parcels.find(l=>l.id===442376028)
  const east=parcels.find(l=>l.id===442376029)
  if(west&&east){
    const t=kit(ctx,1621,west.ring[4],east.ring[1])
    t.floor(.14,8.78,31.13,-8.71,-4.05)
    t.rail(.22,3.08,31.13,-4.14)
    t.rail(5.04,8.72,31.13,-4.14)
    t.table(1.83,31.13,-5.74,0xc33e30)
    t.table(6.97,31.13,-5.92,0x3f7e7c)
    for(let x of [.75,2.61,5.57,6.51,8.13])t.guest(x,31.13,-4.66)
    for(let i=0;i<6;i++)t.floor(3.11,5.01,30.98-i*.174,-4.05+i*.36,-3.69+i*.36)
    for(let x of [.97,2.33,5.99,7.55])t.pot(x,30.48,-3.88,1.19)
    // A string of triangular pennants between the two inside corners.
    const colors=[0xd7432a,0x1b8b99,0xf4bf31,0xf9e7c1]
    const rope=(x,h=0)=>t.p(x,35.09-.73*Math.sin(x*.338)+h,-.95)
    for(let i=0;i<21;i++){
      const x=9.34*i/21
      t.d.rod(rope(x),rope(x+.45),.011,iron,3)
      t.m.tri(rope(x+.03),rope(x+.4),rope(x+.21,-.48),colors[i%4])
    }
  }
}
