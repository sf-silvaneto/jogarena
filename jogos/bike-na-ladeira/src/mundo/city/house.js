import {gallery} from './gallery.js'
import {angle,COURSES,height,width,point} from '../route.js'
import {at,tint,local} from '../mesh.js'
import {person,viewer} from './sides.js'
import {random} from '../math.js'

const pine=0x965833,trim=0xf5e2ba,oak=0x583721,ink=0x27333a
const teal=0x2f7974,brick=0xa5452f
// The living room wraps around the road so the opening at each end
// coincides with the two collision apertures on the survey.
export function casa(l,batch,art,murals,stands,lights=[]){
  const c=COURSES[l],home=c.house
  if(!home)return
  if(l)return gallery(l,batch,art,murals,stands,lights)
  const {s:a,end:b}=home,m=batch(a),q=art(a),rng=random(26193)
  const A=(s,x,y)=>at(l,s,x,y)
  const box=(s,x,y,w,h,d,k,extra=0)=>m.box(A(s,x,y),w,h,d,k,angle(l,s)+extra)
  const sideWall=(s,t,x,y,H,col,k='boards')=>m.face(k,A(s,x,y),A(t,x,y),A(t,x,H),A(s,x,H),col,s,y,t,H)
  const floor=(s,t,x,z,y,col,k='wood')=>m.face(k,A(s,x,y),A(s,z,y),A(t,z,y),A(t,x,y),col,x,s,z,t)
  for(let s=a;s<b;s++){
    const t=s+1
    floor(s,t,-4.18,-1.69,-.01,0xb5a084)
    floor(s,t,1.69,4.18,-.01,0xb5a084)
    // Worn black running mat on the polished floorboards.
    floor(s,t,-.59,.59,.009,0x42494a,'render')
    for(const d of [-1,1]){
      const x=d*4.04
      sideWall(s,t,x,-.08,3.16,0xedc899,'render')
      sideWall(s,t,x,-.1,1.05,0x7b857b)
      sideWall(s,t,x+d*.09,-4.3,6.53,0x72aeb0,'sheet')
      sideWall(s,t,x-d*.021,1.032,1.13,0x3b4c47)
      sideWall(s,t,d*1.702,0,.17,0x70462a)
      // Open archways to rooms either side of the rider.
      const pier=s===a||s===a+4||s===a+8||s===b-2
      if(pier)box(s+.23,d*1.824,1.5,.235,3,.27,0x8c664b)
      sideWall(s,t,1.71*d,2.56,3.1,0xf0d7ad,'render')
      m.rod(A(s,d*1.727,.71),A(t,d*1.727,.71),.034,pine,7)
      m.rod(A(s,d*1.735,.68),A(s,d*1.735,0),.041,oak,6)
      m.rod(A(s,d*.586,.014),A(t,d*.586,.014),.011,0x9c831d,4)
    }
    floor(s,t,-4.15,4.15,3.09,0xc8b8a1,'boards')
    if(!(s%2))box(s+.12,0,2.984,8.17,.23,.183,oak)
    // The upper storey projects over the street.
    for(const side of [-1,1]){
      const x=4.39*side
      m.face('roof',A(s,x,6.49),A(t,x,6.49),A(t,0,7.2),A(s,0,7.2),0xb75242,s,0,t,4.44)
    }
  }
  function opening(o,sign){
    const s=(o.s+o.end)*.5,x=o.opening*.5,top=2.48,depth=o.end-o.s
    const color=sign>0?0xe6b546:0x297d81
    for(const side of [-1,1]){
      const w=4.14-x
      box(s,side*(x+w/2),top*.5,w,top,depth,color)
      box(s,side*(x+.054),1.24,.115,2.48,depth+.16,0xf3deb9)
      box(s+.134*sign,side*(x+.092),1.12,.185,2.24,.275,0x723520)
      // Safety pads on the reveal, visible from either approach.
      for(let j=0;j<6;j++){
        const h=.19+j*.343
        box(s-.26*sign,side*(x+.111),h,.18,.316,.056,0x21232a)
        box(s-.296*sign,side*(x+.111),h,.185,.138,.019,0xffac1c)
      }
      const X=side*2.64
      const f=sign*.241
      box(s-f,X,1.526,1.34,1.43,.065,0x1e2a35)
      for(const dx of [-.7,0,.7])box(s-f,X+dx,1.526,.066,1.46,.081,trim)
      for(const h of [.8,1.58,2.23])box(s-f,X,h,1.47,.077,.082,trim)
      box(s-f,X,.78,1.61,.095,.24,trim)
      for(let i=0;i<8;i++)box(s-f*1.4,X-.64+.18*i,1.52,.022,1.41,.029,ink)
    }
    box(s,0,2.887,8.26,.82,depth,color)
    box(s,0,2.466,o.opening+.43,.161,depth+.18,trim)
    const p=(x,y,z)=>A(s+z*sign,x,y)
    m.face('sheet',p(-4.15,3.25,0),p(4.15,3.25,0),p(4.15,6.57,0),p(-4.15,6.57,0),0xf0d58e,0,0,8.3,3.32)
    box(s,0,3.245,8.37,.153,.65,trim)
    for(const x of [-2.91,-.92,.92,2.91]){
      box(s-.05*sign,x,4.81,1.47,1.45,.11,ink)
      for(const dx of [-.719,0,.719])box(s-.132*sign,x+dx,4.81,.057,1.5,.064,trim)
      for(const y of [4.1,4.9,5.51])box(s-.132*sign,x,y,1.54,.051,.061,trim)
    }
    m.tri(p(-4.16,6.53,0),p(4.16,6.53,0),p(0,7.19,0),0xdca449)
    box(s-.35*sign,0,3.17,2.44,.12,.54,0x598a7f)
  }
  const doors=c.obstacles.filter(o=>o.kind==='door')
  opening(doors[0],1);opening(doors[1],-1)
  // A kitchen with a tiled backsplash, a refrigerator, shelves and bowls.
  for(let i=0;i<4;i++){
    const s=a+1.39+i*.87
    box(s,3.36,.423,1.12,.856,.86,teal)
    box(s,2.807,.39,.051,.68,.73,0x93aca0)
    box(s,2.739,.646,.053,.038,.21,0xe2bd79)
    box(s,3.36,.902,1.27,.113,.881,trim)
    sideWall(s-.44,s+.44,3.91,.88,1.87,0x73bab6,'tile')
    box(s,3.623,2.19,.56,.7,.852,0xc59962)
    m.rod(A(s,3.17,.934),A(s,3.17,1.13),.088,brick,7,true,.171)
  }
  box(a+5.48,3.38,1.05,1.18,2.1,.956,0xf0e7d8)
  box(a+5.48,2.78,1.37,.029,.045,.94,steelGrey)
  box(a+5.19,2.737,.99,.047,.53,.062,ink)
  box(a+5.34,2.755,1.71,.067,.228,.205,0xedc849)
  // A couch, cushion seams, framed prints and a low round coffee table.
  const seat=a+5.23
  box(seat,-3.368,.323,1.16,.51,3.22,0x7e3a34)
  box(seat,-3.842,.73,.28,.86,3.22,brick)
  for(const d of [-1,1])box(seat+d*1.49,-3.367,.64,1.185,.608,.28,brick)
  for(let i=0;i<3;i++)box(seat+i-1,-3.278,.611,.955,.179,.965,0xb15743)
  box(seat-.88,-3.55,.962,.187,.59,.63,0xd19b3a,.23)
  box(seat+.91,-3.55,.932,.196,.56,.57,0x257778,-.16)
  m.rod(A(seat,-2.316,.021),A(seat,-2.316,.457),.094,oak,10)
  m.rod(A(seat,-2.316,.41),A(seat,-2.316,.51),.441,pine,16,true)
  m.rod(A(seat-.1,-2.32,.49),A(seat-.1,-2.32,.68),.081,trim,9,true)
  for(let i=0;i<4;i++){
    const s=a+2.6+i*3.03
    const p=(v,z)=>A(s+v,-3.944,z)
    box(s,-4.02,1.931,.132,1.22,2.24,pine)
    q.quad(p(-1.01,1.43),p(1.01,1.43),p(1.01,2.438),p(-1.01,2.438),0xffe6bd,murals.uv([5,1,3,6][i]))
  }
  // Pendant over the kitchen and a second one above the couch.
  for(const [x,s] of [[2.61,a+3.05],[-2.86,a+6.71]]){
    m.rod(A(s,x,2.58),A(s,x,3.13),.018,ink,4)
    m.rod(A(s,x,2.43),A(s,x,2.67),.252,teal,12,true,.078)
    m.rod(A(s,x,2.405),A(s,x,2.43),.237,trim,12,true)
    m.rod(A(s,x,2.366),A(s,x,2.414),.194,0xffffda,12,true,.215)
    lights.push({bulb:A(s,x,2.37),pendant:true})
  }
  // Narrow bookcase by the exit.
  box(b-2.14,2.57,1.181,1.38,2.36,.47,oak,Math.PI*.5)
  for(let j=0;j<6;j++){
    const s=b-2.14,y=j*.346+.128
    box(s,2.39,y,.54,.048,1.45,pine)
    for(let i=0;i<13;i++){
      const h=.13+rng()*.17
      box(s-.625+i*.103,2.212,y+h*.5+.032,.21,h,.094,[0xf1cf8d,0x8a3d31,0x3b7270,0x555245,0xb27d51][rng()*5|0])
    }
  }
  // Furniture behind the edge also serves as a spectator rail.
  for(const [d,offset] of [[1,7.53],[-1,9.12],[1,9.77]])
    person(stands,A(a+offset,d*2.376,0),viewer(l,a+offset,d),a+offset)
  for(const side of [-1,1]){
    floor(b,b+3.1,side*1.16,side*3.99,-.055,0x9e8168)
    for(let i=0;i<3;i++){
      const s=b+.67+i*.938
      person(stands,A(s,side*2.31,.0),viewer(l,s,side),s)
      m.rod(A(s,side*3.82,-5.63),A(s,side*3.82,-.062),.103,oak,6)
    }
    m.rod(A(b,side*3.82,.98),A(b+3,side*3.82,.98),.057,teal)
    for(let j=0;j<=6;j++)m.rod(A(b+j*.5,side*3.82,-.05),A(b+j*.5,side*3.82,.99),.035,ink)
  }
}
const steelGrey=0x494d49
