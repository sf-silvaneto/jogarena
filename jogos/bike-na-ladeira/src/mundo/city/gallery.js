import {angle,COURSES} from '../route.js'
import {local,at} from '../mesh.js'
import {person,viewer} from './sides.js'
import {random} from '../math.js'

// A print shop on Pasaje Templeman has lent its exhibition hall to the
// race. All the prints in the high nave have counterparts out in the city.
const cream=0xffefcd,marigold=0xfabc3e,blue=0x163c59,glass=0x193644
const light=0xd4e6da,slate=0x272333,ochre=0xcca170,red=0xc74928
const both=[-1,1]
function printSign(m,p){
  // Seven enamel channel letters on a small box sign.
  const letters=[
    [[.79,.82],[.59,1],[.18,1],[0,.79],[0,.19],[.19,0],[.79,0],[.79,.44],[.44,.44]],
    [[0,0],[.31,1],[.46,1],[.78,0],null,[.14,.441],[.69,.441]],
    [[0,1],[0,0],[.74,0]],
    [[.71,0],[0,0],[0,1],[.71,1],null,[0,.52],[.58,.52]],
    [[0,0],[0,1],[.54,1],[.72,.83],[.72,.63],[.54,.46],[0,.46],null,[.36,.46],[.73,0]],
    [[.28,0],[.28,1],null,[.28,1.22],[.49,1.45]],
    [[0,0],[.31,1],[.46,1],[.78,0],null,[.14,.441],[.69,.441]]
  ]
  letters.forEach((rows,i)=>{
    const mark=(x,y)=>p((i-3.36+x)*.378,2.849+y*.37,.025)
    let prev
    for(const q of rows){
      if(!q){prev=null;continue}
      const b=mark(...q)
      if(prev)m.rod(prev,b,.027,cream,6,true)
      prev=b
    }
  })
}

function entrance(m,door,l,sign){
  const s=(door.s+door.end)*.5
  const a=angle(l,s)+(sign>0?0:Math.PI),p=local(at(l,s),a)
  const bar=(x,y,z,w,h,d,c)=>m.box(p(x,y,z),w,h,d,c,a)
  const half=door.opening/2
  const sky=0x358c97
  const wall=(x,X,y,Y,z,c,k='render')=>m.face(k,p(x,y,z),p(X,y,z),p(X,Y,z),p(x,Y,z),c,x,y,X,Y)
  wall(-4.25,4.25,2.53,7,.1,sky,'boards')
  bar(0,3.13,.069,8.46,1.22,.26,blue)
  bar(0,2.56,.165,8.55,.108,.3,marigold)
  bar(0,3.65,.228,8.64,.187,.437,cream)
  for(const y of [6.59,6.89])bar(0,y,.182,8.67,.179,.56,cream)
  for(let j=-11;j<=11;j++)bar(j*.365,6.75,.259,.175,.154,.244,marigold)
  for(const side of both){
    const w=4.25-half
    bar(side*(half+w*.5),1.22,0,w,2.68,door.end-door.s,blue)
    bar(side*(half+.095),1.24,0,.18,2.54,.397,cream)
    for(const u of [.34,2.27]){
      bar(side*(half+.218),u,.087,.32,.149,.4,ochre)
      bar(side*(half+.218),u+.085,.087,.407,.067,.47,cream)
    }
    for(let j=0;j<7;j++){
      bar(side*(half+.087),j*.31+.203,.21,.143,.31,.083,slate)
      bar(side*(half+.087),j*.31+.204,.26,.141,.158,.04,marigold)
    }
    for(const base of [.76,2.35]){
      const x=side*(base+.59)
      bar(x,5.11,.189,1.29,2.27,.11,cream)
      bar(x,5.11,.239,1.095,2.09,.04,glass)
      bar(x,5.58,.271,1.108,.061,.039,cream)
      bar(x,5.11,.275,.046,2.09,.041,cream)
      bar(x,3.99,.278,1.42,.132,.35,cream)
      bar(x,6.24,.263,1.43,.1,.291,cream)
      for(const off of [-1,1])bar(x+.267*off,5.91,.266,.495,.497,.04,off>0?0x397489:0x477f85)
    }
    const x=side*2.99
    bar(x,1.307,.208,2.32,1.776,.091,ochre)
    bar(x,1.308,.255,2.168,1.628,.023,glass)
    for(let j=-2;j<=2;j++)bar(x+.36*j,1.304,.286,.034,1.647,.051,cream)
    for(const y of [.501,1.657,2.074])bar(x,y,.288,2.196,.038,.052,cream)
    bar(x,.437,.318,2.39,.143,.422,cream)
    for(const z of [-1,1])bar(x+z*1.19,1.598,.233,.1,2.1,.145,sky)
  }
  bar(0,3.083,.279,3.286,.836,.314,red)
  printSign(m,local(p(0,0,.437),a))
  for(const x of [-1.51,1.51])bar(x,3.075,.434,.06,.572,.1,marigold)
  // A recessed compass motif and a slim row of small coloured panes
  // around the inside of the doorway give depth to the first landing.
  for(const d of both){
    const off=d*(half+.078)
    bar(off,1.284,-.224,.157,2.489,.072,ochre)
    for(let j=0;j<7;j++)bar(off,.18+j*.34,-.274,.144,.146,.045,j%2?blue:cream)
    const x=d*1.388
    bar(x,1.513,-.191,.579,2.05,.027,marigold)
    bar(x,1.513,-.216,.5,1.956,.032,glass)
    for(let j=0;j<4;j++){
      const y=.802+j*.474
      const k=[red,marigold,0x30bdbc,marigold][j],v=-.24
      m.quad(p(x-.21,y,v),p(x,y-.2,v),p(x+.21,y,v),p(x,y+.2,v),k)
    }
  }
  bar(0,2.711,-.223,3.489,.141,.136,cream)
  for(let j=0;j<7;j++)bar((j-3)*.469,3.053,-.182,.396,.429,.026,j%2?marigold:0xdc6146)
  // High fanlight catches sky above the narrow portal.
  for(let i=0;i<15;i++){
    const corner=j=>p(.573*Math.cos(j*Math.PI/15),4.055+2.127*Math.sin(j*Math.PI/15),.17)
    m.tri(p(0,4.055,.17),corner(i),corner(i+1),i%2?marigold:glass)
  }
}

// Folded paper birds hang from the rafters in the light from the fanlight.
function mobiles(m,p,rng){
  const reds=[0xff673a,0xffda5d,0xfff2d1,0x52cdb3,0xf0505c]
  for(let i=0;i<33;i++){
    const s=1.44+i*.589,x=2.67*Math.sin(i*.722)+rng()*.3
    const y=2.77+rng()*.56,body=local(p(x,y,s),rng()*1.26-.63)
    const size=.289+rng()*.311,col=reds[i%reds.length]
    m.rod(p(x,y,s),p(x,4.36,s),.0054,0x916e53,3)
    for(const d of both){
      const a=body(0,-.12,-size*.67),b=body(d*.068,.024,0),c=body(0,-.007,size*.74)
      m.tri(a,c,b,col)
      m.tri(a,b,body(d*size,.253,.138),col)
      m.tri(b,c,body(d*size,.253,.138),i%2?marigold:cream)
    }
  }
}

export function gallery(l,batch,art,murals,stands,lights=[]){
  const c=COURSES[l],{s:a,end:b}=c.house
  const m=batch(a),q=art(a),rng=random(780395)
  const dir=angle(l,a)
  const p=(x,y,t)=>at(l,a+t,x,y)
  const box=(x,y,t,w,h,d,c)=>m.box(p(x,y,t),w,h,d,c,dir)
  const end=b-a
  const openings=c.obstacles.filter(o=>o.kind==='door')
  entrance(m,openings[0],l,1);entrance(m,openings[1],l,-1)
  box(0,4.15,end*.5,8.4,.25,end,0x835034)
  // Keep the level gallery foundation separate from the inclined street.
  box(0,-2.82,end*.5,8.4,5.51,end,0x51494a)
  for(let i=0;i<7;i++){
    const s=.49+i*3.522
    box(0,3.93,s,8.37,.22,.185,0x5a3433)
    for(const d of both){
      const x=3.4*d
      box(x,1.956,s,.149,3.966,.149,cream)
      m.rod(p(x,2.92,s),p(x*.67,3.93,s),.106,blue,4)
      if(i<6){
        const center=1.94+i*3.518
        const lamp=y=>p(d*2.79,y,center)
        m.rod(lamp(3.18),lamp(4.04),.027,0x845838,6)
        m.rod(lamp(3.237),lamp(3.078),.092,marigold,9,true,.257)
        lights.push({bulb:lamp(3.041),pendant:true})
        m.rod(lamp(3.079),lamp(3.038),.23,0xfffce8,9,true)
      }
    }
  }
  mobiles(m,p,rng)
  for(const d of both){
    const side=d*4.13
    m.face('sheet',p(side,-.041,0),p(side,-.041,end),p(side,7,end),p(side,7,0),0xf7dda6,0,-.041,end,7)
    m.face('roof',p(side,7,0),p(0,7,0),p(0,7,end),p(side,7,end),0x974633,0,0,4.1,end)
    m.face('tile',p(side,-.009,0),p(d*1.69,-.009,0),p(d*1.69,-.009,end),p(side,-.009,end),0x86aaa6,0,0,2.51,end)
    box(1.776*d,.524,end*.5,.142,1.046,end-.21,blue)
    box(1.826*d,1.075,end*.5,.243,.071,end-.23,ochre)
    for(let j=0;j<12;j++){
      const z0=.22+j*1.79,z1=z0+1.725
      const r=(s,y)=>p(d*1.704,y,s)
      const z=d>0?z1:z0,t=d>0?z0:z1
      q.quad(r(z,.101),r(t,.101),r(t,.947),r(z,.947),0xfcf0e5,murals.uv(d===1?21:20))
    }
    for(let i=0;i<6;i++){
      const s=1.94+i*3.518
      const alpha=dir-d*.38
      const board=local(p(d*3.31,1.96,s),alpha)
      m.box(board(0,0,0),.124,2.13,3.04,light,alpha)
      m.box(board(-d*.072,0,0),.047,1.651,2.902,ochre,alpha)
      const print=(z,y)=>board(-d*.104,y,z*d)
      const k=d>0?[2,5,11,4,9,6][i]:[0,7,3,10,1,8][i]
      q.quad(print(-1.38,-.713),print(1.38,-.713),print(1.38,.713),print(-1.38,.713),
        0xfff7ed,murals.uv(k))
      m.box(board(-d*.111,-.939,d*1.16),.048,.12,.36,0xfffcf9,alpha)
      if(i%3!==0)person(stands,p(d*2.25,0,s-.68),viewer(l,s+a,d),s+a)
    }
  }
  for(const x of [-1.57,-.875,.875,1.57])box(x,.007,end*.5,.035,.009,end,marigold)
  for(let i=0;i<22;i++){
    const t=i+.5
    const path=(x,s)=>p(x,.011,s)
    m.face('render',path(-.857,i),path(.857,i),path(.857,i+1),path(-.857,i+1),i%2?0x873828:0x8d3928,0,i,1.7,i+1)
    for(const d of both){
      const x=d*(.951+rng()*.352)
      m.rod(p(x,.012,t),p(x,.016,t),rng()*.145+.051,[cream,blue,marigold][i%3],6,true)
    }
  }
}
