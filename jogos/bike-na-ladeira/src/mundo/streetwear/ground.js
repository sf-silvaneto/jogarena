import {at} from '../mesh.js'
import {width,kerb,surface,stairRamp,bank,gapAt} from '../route.js'
import {mix,smooth} from '../math.js'
import {uv} from './ink.js'

export function paved(l,s){
  if(gapAt(l,s)||stairRamp(l,s)||bank(l,s,-2)>0||bank(l,s,2)>0)return false
  const k=surface(l,s)
  return k==='asphalt'||k==='concrete'||k==='cobble'
}

// Match the half-metre sections of the pavement mesh, including the fall
// to its outer gutter. Dropping a decal straight onto the smooth height
// function can put its middle below the chord of a grade transition.
export function seat(l,s,x,h=.005){
  const a=Math.floor(s*2)*.5,t=(s-a)*2
  const p=at(l,a,x,h)
  if(t){
    const q=at(l,a+.5,x,h)
    for(let j=0;j<3;j++)p[j]=mix(p[j],q[j],t)
  }
  const half=width(l,s)*.5,inset=half-Math.abs(x)
  if(inset<.43&&half>1.84&&s>50&&s<1640&&!kerb(l,s)&&paved(l,s)){
    const fall=.024*(1-smooth(0,.32,.19))
    p[1]-=inset<.19?mix(.024,fall,inset/.19):mix(fall,0,(inset-.19)/.24)
  }
  return p
}

export function strip(m,l,name,s,t,path,color,u=0,v=1,start=0,end=1){
  const along=d=>mix(start,end,(d-s)/(t-s))
  let a=s,[x,y]=path(s),p=seat(l,s,x),q=seat(l,s,y)
  while(a<t-.00001){
    const b=Math.min(t,(Math.floor((a+.00001)*2)+1)*.5)
    const [j,k]=path(b),r=seat(l,b,j),z=seat(l,b,k)
    m.quad(p,q,z,r,color,uv(name,u,along(a),v,along(b)))
    a=b;p=r;q=z
  }
}
