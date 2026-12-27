import {gold,navy,iron,cream,bronze,oak,green,white,teal,red,burgundy} from './construction.js'
import {mix} from '../math.js'
import {access,vines} from './access.js'

function window({box,side},x,y,t,w=1.31,h=1.82){
  const s=Math.sign(x)
  box(x,y,t,.084,h,w,cream)
  side(x+.046*s,y,t,w-.16,h-.16,0xc8e6f1,'glass')
  box(x+.056*s,y+.24,t,.052,.058,w-.116,cream)
  box(x+.054*s,y,t,.052,h-.119,.056,cream)
  box(x+.062*s,y-h*.5,t,.173,.097,w+.141,0xeff1dc)
}

function lantern({box,rod},x,y,t){
  rod([x,y,t],[x,y+2.249,t],.07,iron,7)
  rod([x,y,t],[x,y+.342,t],.129,iron,6)
  box(x,y+2.215,t,.291,.077,.297,bronze)
  box(x,y+2.439,t,.276,.406,.279,cream)
  box(x,y+2.679,t,.411,.09,.421,iron)
  rod([x,y+2.611,t],[x,y+2.823,t],.063,bronze)
  for(const s of [-1,1])for(const u of [-1,1])box(x+.136*s,y+2.431,t+.136*u,.027,.445,.027,iron)
}

function canopy(w,t,start,y,top){
  const {box,q,rod,tri,end,side}=w
  const peak=y+1.067
  const half=4.702
  for(const s of [-1,1]){
    const x=s*half
    const at=(x,y,t)=>[x,y,t]
    const a=start-.448,b=t+.39
    q(at(0,peak,a),at(x,y,a),at(x,y,b),at(0,peak,b),top?0xa64232:0x5f8582,'sheet')
    box(x,y-.043,(a+b)*.5,.137,.201,b-a+.04,top?burgundy:green)
    box(s*(half-.27),y-.233,(a+b)*.5,.143,.212,b-a,cream)
    for(const T of [start,t]){
      tri([0,y,T],[x,y,T],[0,peak,T],0xe6bb70)
      rod([0,peak,T],[x,y,T],.117,cream,4)
      rod([0,y,T],[x,y,T],.114,green,4)
      for(let i=0;i<7;i++){
        const u=x*(i+.37)/7
        box(u,y+.51*(1-Math.abs(u/half)),T+.041,.056,.955*(1-Math.abs(u/half)),.104,green)
      }
    }
    box(x*.86,y-.551,t+.193,.318,.33,.268,navy)
    end(x*.86,y-.54,t+.333,.305,.314,white,'clock')
    box(x*.94,y-.69,(t+start)*.5,.118,.721,(t-start)*.912,green)
    side(x*.94+s*.064,y-.69,(t+start)*.5,s*(t-start)*.864,.655,white,'plaque')
  }
  rod([0,peak,start-.52],[0,peak,t+.439],.093,burgundy,6)
  box(0,y-.055,t,9.136,.222,.224,green)
  box(0,y-.521,t+.144,7.21,.929,.165,navy)
  end(0,y-.521,t+.23,7.165,.908,white,'station')
}

function platform({box,rod,top},start,t,low,y){
  for(const s of [-1,1]){
    const x=3.422*s
    box(x,low-.131,(start+t)*.5,1.829,.263,t-start,0x85817a)
    top(x,low+.005,(start+t)*.5,1.81,t-start,0xafa69a,'timber')
    top(2.741*s,low+.009,(start+t)*.5,.147,t-start-.034,gold)
    for(const z of [start,t]){
      box(s*4.208,(low+y)*.5,z,.231,y-low,.231,green)
      box(s*4.208,low+.339,z,.383,.678,.356,navy)
      box(s*4.208,y-.291,z,.347,.121,.324,gold)
      rod([s*4.208,y-1.237,z],[s*3.151,y-.113,z],.102,green,4)
      rod([s*4.208,y-1.532,z],[s*4.208,y-.193,z+(z===t?-1.224:1.224)],.097,green,4)
    }
  }
}

function civicFlag({q,rod},x,y,t){
  rod([x,y,t],[x,y+4.514,t],.043,iron,6)
  const f=(u,v)=>[x+1.768*u,y+4.313-v-.129*u+.074*Math.sin(u*6+v),t+.135*Math.sin(8*u+.78*v)+.351*u]
  for(let i=0;i<12;i++){
    const a=i/12,b=(i+1)/12
    q(f(a,0),f(b,0),f(b,.55),f(a,.55),i<4?0x1c4180:white)
    q(f(a,.55),f(b,.55),f(b,1.1),f(a,1.1),red)
  }
  const v=(a,r)=>[x+.283+Math.sin(a)*r,y+4.084+Math.cos(a)*r,t+.214]
  for(let k=0;k<5;k++){
    const a=k*Math.PI*.4
    q(v(a,.171),v(a+.628,.073),v(0,0),v(a-.628,.073),white)
  }
}

function upper(w,c){
  const {box,end,side,fence,rod,top:floor}=w
  const y=c.top,h=y+3.81
  // The upper landing rises on a retaining wall. A service house, ticket
  // office and belvedere occupy the end of the mapped pedestrian approach.
  box(0,(y+1)*.5,-2.49,8.188,y-1,5.011,0xbeb3a8,'wall')
  for(let i=0;i<5;i++){
    const Y=y-1.95-3.375*i
    box(0,Y,-2.493,8.418,3.35,5.043,i===4?0x7e6f60:i%2?0x917763:0x918773,'wall')
    box(0,Y+1.595,-2.493,8.582,.14,5.207,0xb4a594)
    for(const s of [-1,1])for(const t of [-1.331,-3.831])window(w,s*4.234,Y,t,1.27,1.575)
    for(const x of [-3.094,3.094]){
      end(x,Y,.071,1.401,1.941,cream)
      end(x,Y,.076,1.231,1.814,0xadc1ca,'glass')
      box(x,Y,.085,.063,1.864,.073,cream)
    }
  }
  box(0,y-.247,-2.521,9.445,.493,5.273,iron)
  floor(0,y+.016,-2.512,9.417,5.241,0xceb799,'timber')
  box(0,y+1.61,-3.654,7.498,3.183,2.24,teal,'timber')
  for(let i=0;i<3;i++){
    const x=(i-1)*2.273
    end(x,y+1.633,-2.519,1.912,1.824,cream)
    end(x,y+1.633,-2.511,1.773,1.705,0xb7d0d5,'glass')
    box(x,y+1.633,-2.487,.077,1.783,.084,cream)
    box(x,y+1.896,-2.485,1.926,.068,.061,cream)
    box(x,y+.712,-2.48,2,.107,.32,oak)
  }
  end(0,y+2.946,-2.498,1.833,.474,white,'ticket')
  for(const s of [-1,1]){
    const x=s*4.56
    fence([x,y,s>0?-4.063:-4.968],[x,y,.263],6,green)
    fence([s*4.284,y,.016],[s*4.284,y,2.777],4,green)
    rod([x,y-.188,-.798],[s*4.202,y-3.74,-2.484],.122,iron)
    rod([s*4.202,y-2.939,-.457],[s*4.202,y-.227,2.438],.107,iron)
    side(s*3.759,y+1.467,-3.632,.842*s,1.215,white,'poster')
  }
  fence([2.549,y,2.759],[4.23,y,2.759],3,green)
  platform(w,0,2.796,y,h)
  canopy(w,2.839,-4.427,h,true)
  civicFlag(w,-2.607,h+.382,-1.538)
  lantern(w,-4.421,y,-.313)
  lantern(w,4.422,y,-.313)
}

function ticketHall(w,c){
  const {q,box,side,rod,end}=w
  const floor=c.bottom,top=floor+3.677
  const lot=c.parcel
  // The original polygon continues beneath the right-hand track. Only
  // the ground floor spans the full survey footprint.
  for(let i=0;i<lot.length;i++){
    const [x,t]=lot[i],[u,v]=lot[(i+1)%lot.length]
    q([x,-1,t],[u,-1,v],[u,.427,v],[x,.427,t],0xa3988a,'wall')
  }
  q(...lot.map(([x,t])=>[x,.427,t]),0x77726d)
  const right=lot.filter(([x])=>x>5).sort((a,b)=>a[1]-b[1])
  const [a,b]=right
  const u=2.61
  const edge=(p)=>p[1]+(u-p[0])*(p===a?.11:-.17)
  const vertices=[[u,edge(a)],a,b,[u,edge(b)]]
  for(let i=0;i<4;i++){
    const [x,t]=vertices[i],[v,z]=vertices[(i+1)%4]
    q([x,.402,t],[v,.402,z],[v,floor,z],[x,floor,t],0xc3aa8b,'wall')
    if(i!==3)q([x,floor,t],[v,floor,z],[v,top,z],[x,top,t],0xd7804a,'timber')
    rod([x,1.28,t],[x,top,t],.169,green,4)
    rod([x,top,t],[v,top,z],.139,cream,4)
    rod([x,floor,t],[v,floor,z],.104,teal,4)
    if(i===0||i===2){
      const sign=i===2?1:-1
      const X=mix(x,v,.5),T=mix(t,z,.5)
      box(X,floor+1.28,T+.385*sign,2.734,2.671,.194,green)
      end(X,floor+1.233,T+.496*sign,2.383*sign,2.465,0x344556)
      end(X,floor+2.857,T+.496*sign,2.433*sign,.602,white,'ticket')
    }
  }
  const [X,A]=a,[Y,B]=b
  const len=Math.hypot(X-Y,A-B)
  for(let i=0;i<5;i++){
    const k=(i+.5)/5,x=mix(X,Y,k)+.087,t=mix(A,B,k)
    window(w,x,floor+1.929,t,1.254,1.827)
  }
  side((X+Y)*.5+.196,top-.415,(A+B)*.5,len*.64,.656,white,'plaque')
  q(...vertices.map(([x,t])=>[x,top,t]),0x497266,'sheet')
  return top
}

function lower(w,c){
  const {fence,box,top,rod}=w
  const y=c.bottom,h=y+5.976,L=c.length
  ticketHall(w,c)
  const a=L-3.192,b=L+1.116
  platform(w,a,b,y,h)
  box(-.842,y-.377,L+1.211,7.267,.742,1.621,0x989184,'wall')
  box(0,y-1.301,L+1.41,5.552,1.904,1.272,0xbaa993,'wall')
  canopy(w,b,a,h,false)
  fence([-4.221,y,a],[-4.221,y,b+.886],5,green)
  fence([-4.347,y,b+.841],[-1.127,y,b+.841],5,green)
  lantern(w,-3.72,y,b+.59)
  const count=27,step=9.553/count,rise=(y-c.exit)/count
  for(let i=0;i<count;i++){
    const t=b+1.123+step*i,Y=y-i*rise
    box(.384,(Y+c.exit-1)*.5,t,2.895,Y-c.exit+1.006,step+.024,0xb7a697)
    top(.384,Y+.01,t+.133,2.89,.084,cream)
    if(i%3===0)for(const x of [-.966,1.764])rod([x,Y,t],[x,Y+.97,t],.048,green)
  }
  for(const x of [-.966,1.764])rod([x,y+.965,b+1.123],[x,y+.965-count*rise,b+1.123+count*step],.059,green)
}

export function stations(w,c){
  upper(w,c)
  lower(w,c)
  access(w,c)
  vines(w,c)
}
