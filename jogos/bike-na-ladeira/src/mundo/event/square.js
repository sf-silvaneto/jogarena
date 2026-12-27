import {angle,width,COURSES} from '../route.js'
import {at,local} from '../mesh.js'
import {mix} from '../math.js'
import {navy,red,sun,cream,steel,alloy,black,flag,border,both} from './signs.js'

// An interpretation of the square's fountain. A stone rim surrounds the
// pool and a verdigris sea figure stands above four dolphin water spouts.
function fountain(m,origin,a){
  const p=local(origin,a)
  const {cos,sin,PI}=Math
  const grey=0x95968e,slate=0x696e70,light=0xc5c1b1
  const green=0x38605a,copper=0x53796a,high=0x74927a,deep=0x1e3f3d
  function basin(y,z,d,e,c){
    m.rod(p(0,y,0),p(0,z,0),d,c,36,false,e)
  }
  basin(-.14,.147,2.96,2.93,slate)
  basin(.147,.218,2.93,2.793,grey)
  basin(.218,.542,2.793,2.729,light)
  basin(.542,.58,2.729,2.82,grey)
  basin(.58,.683,2.82,2.817,light)
  const rim=(u,r,y)=>p(sin(u)*r,y,cos(u)*r)
  for(let i=0;i<36;i++){
    const u=i*PI/18,v=(i+1)*PI/18
    m.quad(rim(u,2.817,.683),rim(v,2.817,.683),rim(v,2.56,.683),rim(u,2.56,.683),light)
    m.quad(rim(u,2.56,.683),rim(v,2.56,.683),rim(v,2.56,.394),rim(u,2.56,.394),grey)
    m.quad(rim(u,2.56,.479),rim(v,2.56,.479),rim(v,.78,.479),rim(u,.78,.479),
      i%6<3?0x56a6a4:0x63b8b4)
    if(i%3===2)m.rod(rim(u,2.56,.687),rim(u,2.817,.687),.008,slate,3)
  }
  basin(.18,.688,1.28,1.111,slate)
  basin(.688,.809,1.111,.87,grey)
  basin(.809,1.303,.87,.609,light)
  basin(1.303,1.471,.609,.823,grey)
  basin(1.471,1.572,.823,.779,light)
  basin(1.572,1.735,.779,.531,green)
  for(let j=0;j<4;j++){
    const f=local(origin,a+j*PI*.5)
    // Curled tails frame the pedestal.
    m.rod(f(0,.98,.74),f(0,1.046,1.034),.18,copper,7,true,.154)
    m.rod(f(0,1.043,1.012),f(0,.984,1.232),.145,green,7,true,.048)
    m.rod(f(0,.916,.732),f(0,1.396,.628),.137,green,7,false,.061)
    for(const k of both){
      m.rod(f(0,1.369,.628),f(k*.193,1.509,.811),.068,copper,6,true,.034)
      m.rod(f(k*.122,1.06,1.016),f(k*.139,1.06,1.012),.025,deep,6,true)
      m.tri(f(k*.071,1.063,.97),f(k*.274,.875,.874),f(k*.113,.89,.81),high)
    }
    function stream(u){
      return f(0,.991+.589*u-1.107*u*u,1.216+u*.993)
    }
    for(let i=0;i<14;i++)m.rod(stream(i/14),stream((i+1)/14),.019,i%5?0xaeefdb:0xffffff,4)
    for(let n=0;n<3;n++){
      const r=.118+n*.086
      for(let i=0;i<8;i++){
        const q=u=>f(r*cos(u),.49,2.209+r*sin(u))
        m.rod(q(i*PI/4),q((i+.75)*PI/4),.009,0xd1ebe0,3)
      }
    }
  }

  // Sea figure with a flowing robe, forward bent knee, raised trident
  // and outstretched hand. The patina is brighter on exposed folds.
  function tube(start,end,d,e,c=copper,n=9){m.rod(p(...start),p(...end),d,c,n,true,e)}
  function joint(x,y,z,d,c=green){
    tube([x,y-d,z],[x,y,z],d*.42,d,c)
    tube([x,y,z],[x,y+d,z],d,d*.42,c)
  }
  const l=[-.262,2.37,.283],r=[.203,2.289,-.097],hip=[.015,2.814,-.062]
  tube([-.278,1.768,.173],l,.102,.118)
  tube(l,hip,.155,.227,green)
  tube([.337,1.745,-.224],r,.099,.14)
  tube(r,hip,.134,.242)
  tube([-.032,2.643,-.079],[.037,3.408,.004],.229,.317,copper,12)
  tube([.037,3.408,.004],[.083,3.58,.014],.328,.119,copper,12)
  tube([-.017,2.698,-.069],[.061,2.884,-.072],.326,.269,deep,13)
  for(let i=0;i<14;i++){
    const u=i*2*PI/14,v=(i+1)*2*PI/14
    const fold=(t,k)=>p(.011+.299*sin(t-k*.5)+k*(.17*sin(t)-.091),
      2.814-k*(.802+.245*sin(t)),.312*cos(t-k*.5)-.086+k*.205*cos(t))
    m.quad(fold(u,1),fold(v,1),fold(v,0),fold(u,0),i%2===0?green:copper)
    m.rod(fold(u,1),fold(u,0),.023,high,5,false,.033)
  }
  tube([.073,3.502,.014],[.122,3.732,.061],.116,.115,green)
  joint(.112,3.814,.081,.169,copper)
  joint(.098,3.88,.019,.176,green)
  tube([.071,3.74,.095],[.076,3.512,.239],.117,.043,green)
  for(let i=0;i<9;i++){
    const u=i*PI*2/9
    joint(.109+.164*sin(u),3.909,.047+.166*cos(u),.057,high)
  }
  tube([.088,3.827,.196],[.085,3.773,.261],.029,.026,high)
  tube([.31,3.401,.044],[.539,3.571,.124],.126,.093)
  tube([.539,3.571,.124],[.599,3.85,.273],.103,.063)
  joint(.598,3.876,.277,.077)
  tube([-.23,3.378,.031],[-.489,3.149,.119],.117,.087)
  tube([-.489,3.149,.119],[-.717,3.211,.337],.093,.048)
  tube([-.717,3.211,.337],[-.83,3.298,.43],.062,.037,high)
  tube([.351,1.731,.276],[.789,4.757,.276],.026,.024,0x927439)
  tube([.534,4.354,.276],[.943,4.354,.276],.034,.032,0x927439)
  for(const i of [-1,0,1]){
    const x=.737+i*.202,y=i===0?4.777:4.658
    tube([x,4.354,.276],[x+.058,y,.276],.019,.022,0xac8e4e)
    tube([x+.058,y,.276],[x+.081,y+.125,.276],.052,.004,0xb79c53)
  }
}

function canopy(m,origin,a,colour,design){
  const p=local(origin,a),w=1.834
  for(const i of both){
    for(const j of both){
      const x=i*(w-.16),z=j*(w-.16)
      m.rod(p(x,-.084,z),p(x,2.639,z),.034,steel,5)
      m.rod(p(x,1.977,z),p(x*.628,2.542,z),.021,steel,5)
      m.rod(p(x,2.537,z),p(0,3.47,0),.029,alloy,5)
    }
    m.tri(p(-w,2.593,i*w),p(w,2.593,i*w),p(0,3.492,0),colour)
    m.tri(p(i*w,2.593,-w),p(i*w,2.593,w),p(0,3.492,0),cream)
    m.box(p(0,2.42,i*w),w*2,.369,.046,navy,a)
    m.box(p(i*w,2.42,0),.046,.369,w*2,red,a)
  }
  m.face(p,0,2.42,w+.028,2.884,.352,design)
  m.box(p(0,.536,.559),3.08,1.14,.807,navy,a)
  m.box(p(0,1.113,.564),3.19,.066,.902,steel,a)
  m.face(p,0,.583,.968,3.06,.982,'event')
  for(let j=0;j<8;j++){
    const x=j*.163-.973
    m.rod(p(x,1.146,.534),p(x,1.376,.534),.055,j%2?red:cream,7,true)
    m.rod(p(x,1.376,.534),p(x,1.421,.534),.055,navy,7,true,.031)
  }
}

export function square(m,cloth,line,crew){
  const {finish:s}=COURSES[line]
  if(!line)fountain(m,border(line,s+8.42,-1,4.14),angle(line,s+8.42)-1.083)
  const end=s+31
  const a=angle(line,end),p=local(at(line,end),a),w=width(line,end)*.5
  // The brake animation stops by +10 m. Leave the full lane clear,
  // with room for the lens and the front wheel on either side.
  crew.push({p:p(-1.43,0,18.12),s:end-18.12,angle:a+Math.PI-.23,pose:'camera'})
  crew.push({p:border(line,s+1.93,-1,.441),s:s+1.93,angle:a+Math.PI*.79,pose:'check'})
  crew.push({p:p(5.34,0,4.3),s:end-4.3,angle:a+Math.PI+.38,pose:'marshal'})
  crew.push({p:p(-5.8,0,4.96),s:end-4.96,angle:a+Math.PI-.39,pose:'clap'})
  for(let i=0;i<6;i++){
    const x=mix(-w,w,i/6),y=mix(-w,w,(i+1)/6)
    m.rod(p(x,-.09,0),p(x,1.103,0),.03,steel,6)
    m.rod(p(x,1.104,0),p(y,1.104,0),.024,steel,6)
    m.face(p,(x+y)*.5,.588,0,y-x,.992,['day','rider','gear','fruit','port','tyre'][i])
  }
  // Finish runout and canopy row from the overview reference.
  for(let i=0;i<5;i++){
    const x=(i-2)*4.09
    canopy(m,p(x,0,-4.42),a,[navy,cream,red,cream,sun][i],'timing')
    crew.push({p:p(x-.672,0,-4.64),s:end+4.6,angle:a+Math.PI,pose:'marshal',row:1})
  }
  for(let j=0;j<3;j++)for(let k=-10;k<=10;k++){
    const x=k*.678+.224*(j%2)
    const pose=['phone','clap','wave','flag','rail','cheer'][((k+12)*7+3*j)%6]
    crew.push({p:p(x,0,-.443-.688*j),s:end+.411+j*.69,angle:a+Math.PI,pose,row:j})
  }
  for(const side of both){
    const x=(w-.076)*side
    m.rod(p(x,0,0),p(x,5.2,0),.039,steel,6)
    flag(cloth,local(p(x,5.171,0),a),0,0,0,1.75)
  }
  // A camera crane over the approach, with counterweights and a
  // suspended gimbal above the spectator row.
  const b=angle(line,s-17)
  const q=local(border(line,s-17,-1,4.9),b)
  m.box(q(0,.709,0),1.28,1.549,1.452,black,b)
  m.rod(q(0,1.481,0),q(0,3.551,0),.139,alloy,7,true,.114)
  for(const i of both){
    m.rod(q(0,1.469,0),q(0,-.058,i*1.27),.062,alloy,5)
    m.rod(q(-1.65,2.606,i*.091),q(5.25,6.553,i*.091),.084,black,6)
  }
  m.box(q(-1.59,2.55,0),.531,.573,.521,black,b)
  m.rod(q(5.246,6.586,0),q(5.246,6.066,0),.038,steel)
  m.box(q(5.247,6.023,0),.373,.312,.496,black,b)
  m.rod(q(5.246,6.023,.244),q(5.246,5.899,.508),.124,0x161d23,8,true,.166)
}
