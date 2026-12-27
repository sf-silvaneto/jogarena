import {local} from '../mesh.js'

const gunmetal=0x283630,verdigris=0x366253,bright=0x689784,brass=0xb7823b
const grey=0x81766d,granite=0xb09889,pale=0xdbc7ae,deep=0x494743
const {sin,cos,PI}=Math

// Bronze silhouettes for the square. Their coats and binoculars stand
// out against the sky from Urriola. The stonework echoes the lighthouse
// forms visible along the waterfront.
function lookout(m,origin,a,scale,captain=false){
  const space=local(origin,a)
  const p=(x,y,z)=>space(scale*x,scale*y,scale*z)
  const body=(A,B,d,e,c=verdigris,sides=8)=>m.rod(p(...A),p(...B),scale*d,c,sides,true,scale*e)
  const band=(y,t,r,s,c,z=0)=>body([0,y,z],[0,t,z],r,s,c,12)
  band(.72,.83,.227,.222,gunmetal)
  band(.83,1.04,.222,.177,verdigris)
  band(1.04,1.08,.187,.181,deep)
  band(1.08,1.36,.18,.247,verdigris)
  band(1.36,1.447,.25,.114,verdigris)
  band(1.43,1.57,.088,.089,gunmetal)
  band(1.516,1.657,.088,.138,verdigris,.036)
  band(1.657,1.763,.138,.109,verdigris,.032)
  band(1.764,1.787,.176,.177,gunmetal,.064)
  band(1.787,1.843,.134,.161,bright,.034)
  band(1.843,1.872,.164,.113,verdigris,.034)
  body([0,1.683,.161],[0,1.61,.202],.012,.037,bright)
  for(const d of [-1,1]){
    body([.19*d,1.391,.041],[0,1.141,.195],.034,.011,bright)
    body([.063*d,1.38,.16],[.055*d,1.07,.173],.019,.024,gunmetal)
    const ankle=[d*.207,d===1?.229:.104,d*.136]
    const knee=[d*.176,.504,d===1?.239:-.063]
    body([d*.119,.841,0],knee,.123,.078)
    body(knee,ankle,.093,.069,gunmetal)
    body(ankle,[ankle[0],ankle[1]-.037,ankle[2]+.134],.088,.066,gunmetal)
    if(d===1)m.rod(p(.15,.003,.143),p(.141,.165,.146),.166*scale,grey,6,true,.11*scale)
    const elbow=captain?[.282*d,1.322,.285]:d===1?[.29,1.196,.194]:[-.293,1.049,-.036]
    const hand=captain?[.101*d,1.635,.268]:d===1?[.23,1.026,.313]:[-.25,.881,.143]
    body([.195*d,1.359,0],elbow,.09,.078)
    body(elbow,hand,.086,.059)
    body(hand,[hand[0],hand[1]+.075,hand[2]+.036],.059,.048,bright)
    if(captain)body([d*.063,1.664,.184],[d*.063,1.657,.384],.033,.059,gunmetal)
  }
  if(!captain)body([-.245,.829,.142],[.228,1.06,.326],.044,.053,gunmetal)
}

// The stone base spreads out across a generous plinth. Separate rings and
// the slightly flared top cast hard shadows over the tapered central shaft.
export function memorial(m,origin,a){
  const p=local(origin,a)
  const step=(lo,hi,r,R,c,n=12,x=0,z=0)=>m.rod(p(x,lo,z),p(x,hi,z),r,c,n,true,R)
  const both=[-1,1]
  const box=(x,y,z,w,h,d,c)=>m.box(p(x,y,z),w,h,d,c,a)
  for(let j=0;j<5;j++){
    const w=15.8-.79*j
    box(0,j*.163-.14,0,w,.55,w,j%2?0x95877e:0xb6a599)
    box(0,j*.163+.11,0,w+.06,.082,w+.06,pale)
  }
  step(.70,.88,6.28,6.13,deep,8)
  step(.88,1.31,6.14,6.08,grey,8)
  step(1.31,1.52,6.08,6.18,pale,8)
  step(1.52,1.69,6.18,5.34,granite,8)
  step(1.69,2.89,5.34,5.31,grey,8)
  step(2.89,3.07,5.31,5.42,pale,8)
  step(3.07,3.34,5.42,3.62,granite,8)
  step(3.34,3.74,3.62,3.23,grey,12)
  step(3.74,4.03,3.29,3.42,pale,12)
  step(4.03,4.57,3.17,2.44,granite)
  step(4.57,4.92,2.61,2.57,grey)
  step(4.92,5.12,2.81,2.76,pale)
  step(5.12,5.53,2.76,2.1,grey)
  step(5.53,5.81,2.23,2.23,granite)
  step(5.81,6.02,2.24,2.13,deep)
  step(6,12.75,2.1,1.65,granite)
  step(12.75,12.94,1.81,1.81,pale)
  step(12.94,13.29,1.71,1.71,grey)
  step(13.29,13.73,1.75,2.1,granite)
  step(13.73,13.99,2.21,2.21,pale)
  step(13.99,14.12,2.13,1.88,deep)
  step(14.12,14.63,1.79,1.54,grey)
  step(14.63,14.81,1.52,1.54,pale)
  step(14.81,15.25,1.28,1.15,gunmetal)
  for(let k=0;k<12;k++){
    const u=k*PI/6,x=sin(u),z=cos(u)
    m.rod(p(2.04*x,6.01,2.04*z),p(1.65*x,12.75,1.65*z),.125,pale,6,false,.082)
    step(13.42,13.79,.11,.17,gunmetal,6,x*1.91,z*1.91)
  }
  for(let i=0;i<4;i++){
    const theta=a+PI*i/2
    const q=local(origin,theta)
    const flag=(u,v)=>q(u,v,4.945)
    // A dark plaque with a sunburst of fine bronze lines.
    m.box(flag(0,2.31),2.21,1.06,.136,gunmetal,theta)
    for(let j=0;j<4;j++){
      const w=[1.67,1.29,1.91,1.51][j]
      m.box(q(0,2.595-.173*j,5.025),w,.043,.031,brass,theta)
    }
    for(const d of both){
      const x=d*1.6
      m.rod(flag(x,1.677),flag(x,2.932),.118,pale,6,true)
      if(d>0)m.box(q(d*3.44,3.162,3.444),1.056,.56,1.056,grey,theta+PI/4)
    }
    const base=q(3.36,3.445,3.36)
    lookout(m,base,theta-PI*.25,1.44)
    for(let j=-2;j<=2;j++){
      const x=j*2.4,z=8.26
      const post=(x,y)=>q(x,y,z)
      m.rod(post(x,-.45),post(x,.941),.123,gunmetal,7,true,.093)
      m.rod(post(x,.93),post(x,1.14),.138,bright,7,true,.076)
      if(j===2)continue
      let prev=post(x,.84)
      for(let k=1;k<=7;k++){
        const t=k/7,next=post(x+t*2.4,.84-.351*sin(t*PI))
        m.rod(prev,next,.032,gunmetal,5)
        prev=next
      }
    }
  }
  lookout(m,p(0,15.24,0),a+PI*.885,1.905,true)
  const mast=p(.58,18.18,-.64)
  m.rod(p(.58,15.37,-.64),mast,.082,gunmetal,9)
  m.tri(mast,p(.52,16.745,-.64),p(-1.69,17.66,-1.21),verdigris)
  m.tri(p(-.39,17.14,-.89),p(-1.69,17.66,-1.21),p(-2.21,16.657,-1.13),bright)
}
