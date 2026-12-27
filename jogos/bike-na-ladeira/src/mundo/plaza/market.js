import {local,at} from '../mesh.js'
import {angle,width} from '../route.js'
import {bed} from '../ground.js'
import {mix,random} from '../math.js'
import {person} from '../city/sides.js'
import {shopPaint} from './glass.js'

const both=[-1,1],iron=0x273c40,cream=0xffedd3,pine=0xb37646
const colors=[0xc83727,0xf1c241,0xfffbdd,0x4868a9,0x108075,0xfb6946]
const fruit=[0xbfd748,0xf05526,0xfbc048,0xe98151,0xfbdfb2,0xa4466c]

function sign(ink,art,p,id,r,y,z,h){
  ink.quad(p(-r,y,z),p(r,y,z),p(r,y+h,z),p(-r,y+h,z),0xffffff,art['name'+id])
}

// Two temporary market halls on Prat. A reinforced strip runs over
// their ridges. The point of the gap is directly between the two signs.
export function booths(line,{batch,print,art,stands}){
  const m=batch(732),ink=print(732)
  function market(start,end,tone,id){
    for(const side of both){
      const u=(s,d=0,h=0)=>at(line,s,side*(width(line,s)*.5+d),h-.205)
      for(let s=start;s<end;s++){
        const p=(a,d)=>u(a,d,-d*.357)
        m.face('roof',p(s,-.1),p(s,1.68),p(s+1,1.68),p(s+1,-.1),tone,0,s,1.78,s+1)
        m.rod(p(s,1.65),p(s+1,1.65),.064,cream,6)
        if(s===start||s===end-1||s%3===0){
          const a=s===end-1?end:s
          const b=p(a,1.47),floor=[b[0],bed(line,a)-.215,b[2]]
          m.rod(b,floor,.069,iron,6)
          m.rod(p(a,1.67),u(a,0,-.61),.046,iron,5)
        }
        const q=(t,y)=>u(t,1.39,-.58+y)
        m.face('boards',q(s,-.41),q(s+1,-.41),q(s+1,0),q(s,0),s%2?tone:cream,s,0,s+1,.41)
      }
    }
    const s=start===737?start:end
    const a=angle(line,s)+(s===end?Math.PI:0)
    const p=local(at(line,s),a),r=width(line,s)*.5,v=r+1.68
    m.box(p(0,-.84,.047),v*2,.55,.27,cream,a)
    for(const side of both){
      m.tri(p(v*side,-.79,.105),p(r*side,-.188,.105),p(r*side,-.79,.105),tone)
      m.box(p(side*1.46,-2.1,.096),.135,3.7,.16,iron,a)
      m.box(p(side*2.16,-2.93,.062),2.46,2.94,.1,0x414434,a)
      for(let k=0;k<4;k++){
        const z=1.78+k*.41
        m.box(p(side*z,-2.41,.145),.326,2.28,.13,k%2?tone:cream,a)
      }
    }
    m.box(p(0,-3,.062),2.36,3.51,.15,iron,a)
    sign(ink,art,p,id,2.1,-1.209,.215,.825)
    const rand=random(id*950)
    for(let i=-3;i<=3;i++){
      const x=i*.596,tone=fruit[(id+3+i)%6]
      m.box(p(x,-2.048,.339),.571,.21,.51,pine,a)
      for(let j=0;j<6;j++){
        const u=x+(j%3-1)*.173,v=-1.832+(j>2?.09:0)
        const z=j>2?.245:.466
        const h=.069+rand()*.051
        m.rod(p(u,v-.112,z),p(u,v,z),.061,tone,7,true,.111)
        m.rod(p(u,v,z),p(u,v+h,z),.111,tone,7,true,.058)
      }
    }
    m.box(p(0,-2.23,.256),4.62,.18,.78,cream,a)
    for(let i=-4;i<=4;i++)m.box(p(i*.487,-3.14,.208),.473,1.61,.24,i%2?shopPaint(id):0xb08058,a)
  }
  market(721,729,0xb3372b,24)
  market(737,745,0x1c7772,27)
  // Spectators at ground level remain outside the ribbon.
  for(const side of both){
    const h=(s,y)=>{
      const q=at(line,s,side*2.93)
      q[1]=bed(line,s)+y
      return q
    }
    for(let j=0;j<5;j++){
      const s=729.57+j*1.69
      m.rod(h(s,-.12),h(s,1.15),.037,iron,6)
      if(j===4)break
      const t=s+1.69
      m.rod(h(s,1.15),h(t,1.15),.044,cream,6)
      m.quad(h(s,.28),h(t,.28),h(t,.98),h(s,.98),j%2?0xe83d23:0x142638)
      for(let k=0;k<2;k++){
        const f=s+.39+k*.72
        const q=at(line,f,side*3.58)
        q[1]=bed(line,f)-.04
        person(stands,q,angle(line,f)-side*1.88,f)
      }
    }
  }
}


// Small kiosks clustered along the back of the race village. The counter
// faces the pedestrian routes to either side of the monument.
export function fair({batch,print,art,stands},slab,a){
  const rng=random(38771)
  function kiosk(s,x,bearing,id){
    const m=batch(s),ink=print(s)
    const hue=shopPaint(id)
    const p=local(slab(s,x,-.014),bearing)
    const r=1.91,t=2.59
    const box=(x,y,z,w,h,d,c)=>m.box(p(x,y,z),w,h,d,c,bearing)
    for(const i of both){
      for(const j of both){
        const x=i*(r-.179),z=j*(r-.17)
        m.rod(p(x,-.34,z),p(x,t,z),.035,iron,5)
        m.rod(p(x,1.7,z),p(x*.54,t-.14,z),.034,iron,5)
      }
      m.tri(p(-r,t,r*i),p(r,t,r*i),p(0,t+.847,0),hue)
      m.tri(p(i*r,t,r),p(i*r,t,-r),p(0,t+.847,0),cream)
      box(0,t-.134,i*r,r*2,.27,.08,hue)
      box(i*r,t-.134,0,.064,.272,r*2,cream)
      box(i*r,t-.21,0,.082,.058,r*2,hue)
    }
    sign(ink,art,p,id,1.76,2.18,r+.057,.464)
    // Canvas skirt, wooden top and three trays of goods.
    box(0,.449,1,3.4,1.01,.773,hue)
    box(0,.976,1,3.49,.083,.854,pine)
    for(let i=-1;i<=1;i++){
      box(i,1.06,1.117,.94,.103,.47,0xf3ce8c)
      for(let j=0;j<4;j++)box(i+j*.212-.314,1.164,1.072,.19,.169,.283,fruit[(i+j+id+1)%fruit.length])
    }
    for(let j=0;j<5;j++){
      if(j===4&&rng()>.34)continue
      const inside=j===0
      person(stands,p(inside?.36:-1.24+.763*(j-1),0,inside?.28:1.959+rng()*.57),
        bearing+(inside?Math.PI:0)+rng()*.39-.12,s)
    }
  }
  const ids=[23,24,11,25,29,30,27,3,16]
  for(let j=0;j<7;j++)kiosk(958+5.06*j,-18.72,a-Math.PI/2,ids[j])
  for(let j=0;j<6;j++)kiosk(994.5,-18-5.23*j,a,ids[j+2])
  for(let j=0;j<4;j++)kiosk(954-5.06*j,-42.23,a-Math.PI/2,ids[6-j])
  for(let j=0;j<3;j++)kiosk(915+5*j,-15.9,a-Math.PI/2,ids[j+5])

  function rest(s,x,side){
    const m=batch(s),yaw=a-side*Math.PI*.5
    const p=local(slab(s,x,.006),yaw)
    for(const i of both){
      m.rod(p(i*.93,-.24,.231),p(i*.93,.428,.195),.054,iron,5)
      m.rod(p(i*.93,-.24,-.18),p(i*.93,.881,-.311),.041,iron,5)
      m.rod(p(i*.93,.404,-.261),p(i*.93,.404,.25),.051,iron,5)
    }
    for(let j=0;j<4;j++)m.box(p(0,.444,j*.131-.183),2.54,.062,.124,pine,yaw)
    for(let j=0;j<2;j++)m.box(p(0,.685+j*.154,-.253),2.54,.135,.054,pine,yaw)
    for(let j=-1;j<=1;j++){
      if(rng()<.27)continue
      person(stands,p(.722*j,.566,.055),yaw+Math.PI,s,'sit')
    }
  }
  for(const s of [917,923,931,937,943,951,965,983,1004])rest(s,s<930?-11.23:-12.94,1)
  for(const s of [927,933,939,945,969,977])rest(s,-37.62,1)
  for(let i=0;i<34;i++){
    const x=-8-i*1.218
    const y=slab(966,x,-.11),m=batch(966)
    if(i<11||i>17&&i<23||i>30)continue
    m.rod(y,slab(966,x,.56),.138,iron,6,true,.103)
    m.rod(slab(966,x,.534),slab(966,x,.61),.121,0xd2c48c,6,true,.12)
  }
  // Visitors cross the plaza in pairs, leaving space around the base.
  for(let j=0;j<38;j++){
    const rear=j<14
    const s=rear?912+rng()*13:953+rng()*36
    const x=rear?-26-rng()*11:-22.56-rng()*17
    const count=2+Math.floor(3*rng())
    const yaw=a+mix(.546,2.65,rng())
    for(let k=0;k<count;k++){
      const t=s+rng()*.61
      const q=x+.756*k
      person(stands,slab(t,q,-.019),yaw+rng()*.78,t)
    }
  }
  for(let j=0;j<8;j++){
    const s=946+j*1.09
    person(stands,slab(s,-15.26+.71*rng(),-.02),a+1.91,s)
  }
  kiosk(915,-49,a-Math.PI/2,20)
  kiosk(915,-43.66,a-Math.PI/2,8)
  for(const x of [-23.7,-44.6]){
    rest(887,x,x<-30?-1:1)
    rest(895,x,x<-30?-1:1)
  }
  for(let k=0;k<3;k++){
    const m=batch(983),s=989.3,x=-44.78+k*3.75,h=10.3+.72*k
    const p=local(slab(s,x),a)
    m.rod(p(0,-.14,0),p(0,h,0),.087,0xf4ede0,7,true,.064)
    for(let j=0;j<8;j++){
      const u=j/8,v=u+.125,c=k===1?(j<3?0x1a3b88:cream):colors[k===2?1:4]
      const f=(u,y)=>p(u*2.7,h-.035-.39*u-y,.235*Math.sin(7*u))
      m.quad(f(u,0),f(v,0),f(v,.835),f(u,.835),c)
      m.quad(f(u,.835),f(v,.835),f(v,1.667),f(u,1.667),k===1?0xd32f26:cream)
    }
  }
}
