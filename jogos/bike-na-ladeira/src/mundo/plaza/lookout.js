import {mix} from '../math.js'

// Local stair mural, composed in the elevation facing downhill. Project a
// setting sun and three bands of surf onto the separate concrete risers.
function mosaic(m,p,index,a,b,rise){
  const row=index/23
  const pigment=x=>{
    const sky=row<.12?0x277381:0x319592
    const sun=(x-.47)**2+((row-.345)*1.54)**2<.247**2
    const swell=row-.044*Math.sin(x*9+row*4)
    if(swell>.78)return swell>.86?0x175467:0x206d79
    if(swell>.706)return 0x63b7ac
    if(swell>.61)return 0xeee3b3
    if(swell>.439)return 0x134b68
    if(sun)return row>.30?0xf89029:0xffcd60
    return row>.364?0xc05542:sky
  }
  let start=0,col=pigment(0)
  for(let j=1;j<=40;j++){
    const next=pigment(j/40)
    if(next===col&&j<40)continue
    const u=mix(a,b,start/40),v=mix(a,b,j/40)
    m.quad(p(0,u),p(0,v),p(0,v,rise),p(0,u,rise),col)
    start=j;col=next
  }
}

// A little landing shared by the corner café and its neighbour. Continue
// the ironwork along the stone steps down to the flower market.
export function lookout({batch,print,stands,art}){
  const s=1677,m=batch(s),ink=print(s),iron=0x283838
  const top=33.748,edge=0xeadfcd,wall=0xbbaa92
  function guard(a,b,n){
    const p=(i,h)=>a.map((v,k)=>mix(v,b[k],i/n)+(k===1?h:0))
    for(let i=0;i<n;i++){
      ink.quad(p(i,0),p(i+1,0),p(i+1,.88),p(i,.88),0xffffff,art.rail)
      m.rod(p(i,-.04),p(i,.939),.049,iron,5)
    }
    m.rod(p(n,-.04),p(n,.93),.049,iron,5)
    m.rod(p(0,.89),p(n,.89),.056,iron,5)
  }
  function terrace(a,b,u,v,y,h){
    const p=(x,z,dy=0)=>[x,mix(y,h,(x-a)/(b-a))+dy,z]
    m.face('tile',p(a,v),p(b,v),p(b,u),p(a,u),0xd0c7b8,a,v,b,u)
    for(const z of [u,v]){
      m.face('block',p(a,z,-4),p(b,z,-4),p(b,z),p(a,z),wall,a,0,b,4)
      m.rod(p(a,z),p(b,z),.064,edge,4)
    }
    for(const x of [a,b])m.face('block',p(x,u,-4),p(x,v,-4),p(x,v),p(x,u),wall,u,0,v,4)
  }
  terrace(328.3,332.6,-188.58,-183.76,top,top)
  m.box([331.58,33.47,-188.715],1.83,.194,.347,wall)
  m.box([331.58,33.34,-189.03],1.83,.18,.304,wall)
  guard([328.37,top,-183.79],[332.58,top,-183.79],2)
  guard([332.58,top,-183.79],[332.58,top,-185.41],1)
  guard([332.58,top,-187.85],[332.58,top,-188.80],1)
  const n=23,rise=.168,run=.312,base=332.60
  const low=-185.41,high=-187.85
  const foot=base+run*n
  const level=x=>top-rise*(x-base)/run
  for(let i=0;i<n;i++){
    const x=base+run*i,y=top-rise*(i+1)
    const p=(u,z,h=0)=>[x+u,y+h,z]
    m.quad(p(0,low),p(run,low),p(run,high),p(0,high),0xbfb7aa)
    mosaic(m,p,i,low,high,rise)
    m.quad(p(run-.042,low,.004),p(run,low,.004),p(run,high,.004),p(run-.042,high,.004),edge)
    for(const z of [low,high]){
      m.face('block',p(0,z,-4),p(run,z,-4),p(run,z),p(0,z),wall,x,y-4,x+run,y)
      if(i%4===0)m.rod(p(0,z),p(0,z,rise+.9),.043,iron,4)
    }
  }
  for(const z of [low,high]){
    m.rod([base,top+.9,z],[foot,level(foot)+.9,z],.046,iron,5)
    m.rod([foot,level(foot),z],[foot,level(foot)+.94,z],.049,iron,5)
  }
  terrace(foot,346,high,low,level(foot),29.11)
  for(const [x,z] of [[329,-184.2],[329.9,-184.17],[331,-184.15],[331.92,-184.5],[332.16,-185.17]]){
    stands.push({x,y:top,z,s,angle:1.69})
  }
}

