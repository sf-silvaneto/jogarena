import {mix,random} from '../math.js'
import {green,iron,teal,oak,bronze,white} from './construction.js'

// The terrace is well above street level on the coarse survey. A narrow
// zig-zag stair fits between the service house and the next parcel.
export function access(w,c){
  const {box,rod,beam,end,top,fence}=w
  const x=5.391,a=-4.153,b=1.273
  const n=6,start=c.entry,rise=(c.top-start)/n
  const count=16,h=rise/count,step=(b-a)/count
  for(let i=0;i<n;i++){
    const y=start+i*rise
    const reverse=i%2===1
    const t0=reverse?b:a,t1=reverse?a:b
    const sign=reverse?-1:1
    for(let j=0;j<count;j++){
      const t=t0+step*(j+.5)*sign,Y=y+h*(j+1)
      top(x,Y,t,1.279,step+.003,j%4?0xab9990:0xbeb7a1)
      end(x,Y-h*.5,t-step*sign*.5,1.279,h+.012,0x776957)
    }
    box(x,y+rise-.095,t1+sign*.632,1.561,.191,1.267,0x91776a)
    for(const s of [-1,1]){
      const u=x+.606*s
      beam(u,t0,y-.146,t1,y+rise-.146,.104,.183,iron)
      for(let k=0;k<=4;k++){
        const t=mix(t0,t1,k*.25),Y=y+rise*k*.25
        box(u,Y+.466,t,.05,1.112,.047,green)
      }
      for(const z of [.474,1.008]){
        rod([u,y+z,t0],[u,y+rise+z,t1],.042,green,4)
        rod([u,y+rise+z,t1],[u,y+rise+z,t1+sign*1.253],.039,green,4)
      }
    }
    fence([x-.647,y+rise,t1+sign*1.253],[x+.647,y+rise,t1+sign*1.253],3,green)
    rod([4.277,y-1.227,t1-.254],[5.551,y+rise-.149,t1+sign*.535],.106,iron,4)
  }
  for(const u of [x-.666,x+.666])for(const t of [a-1.136,b+1.103]){
    const height=t>0?c.top-rise:c.top
    box(u,(height+4)*.5,t,.146,height-4,.146,teal)
    box(u,start-.32,t,.296,2.77,.302,0x75615b)
    box(u,height+.522,t,.105,1.042,.105,teal)
    box(u,height+1.057,t,.143,.076,.143,bronze)
  }
  box(x,start-.104,a-.623,1.528,.217,1.254,0x91897e)
  box(2.734,start-.282,-5.701,6.867,.433,1.371,0xa49583)
  end(.39,start+1.367,-5.071,1.882,2.856,green)
  end(.39,start+1.261,-5.077,1.597,2.565,oak,'timber')
  end(.39,start+3.199,-5.078,-3.815,.477,white,'station')
}

function pot(w,x,y,t,rng){
  const {box,tri,rod}=w
  box(x,y,t,.34,.303,1.486,0x844132)
  box(x,y+.155,t,.377,.066,1.529,0xb75836)
  const leaves=[0x4d7427,0x637c21,0x445c19,0x819032,0x1f4925]
  const flowers=[0xbb0b49,0xe61374,0xc93672,0xf391aa,0xae153f]
  for(let i=0;i<13;i++){
    const u=t-.638+i*.105
    const height=y+.144+rng()*.254
    const v=x+.051+rng()*.117
    const hang=.092+(i%5===2?.631:rng()*.18)
    rod([x,y+.12,u],[v,height,u],.017,0x386532,4)
    rod([v,height,u],[v+.054,y-hang,u],.016,0x295527,4)
    for(let j=0;j<11;j++){
      const Y=mix(height,y-hang,rng())
      const d=u+rng()*.171-.086,a=v+.049
      const f=j<4?flowers:leaves,c=f[Math.floor(rng()*f.length)]
      const r=j<4?.11:.162
      tri([a,Y+.049,d],[a+.132,Y-r,d+.056],[a+.07,Y,d-.082],c)
      if(j<4)tri([a+.14,Y-.102,d],[a+.03,Y+.047,d+.079],[a+.116,Y+.036,d-.067],c)
    }
  }
}

export function vines(w,c){
  const rng=random(315)
  pot(w,4.673,c.top+.338,-1.936,rng)
  pot(w,4.295,c.top+.343,1.376,rng)
  pot(w,7.786,c.bottom+.866,c.length-4.331,rng)
}
