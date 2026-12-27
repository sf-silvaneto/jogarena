import {tint} from '../mesh.js'
import {mix} from '../math.js'

// Vehicles face local -Z. Fit a rigid chassis to the chord between the ends
// of each obstacle, including the grade and any change in shoulder width.
export function parkingFrame(a,b,reverse=false){
  if(reverse)[a,b]=[b,a]
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
  const span=Math.hypot(dx,dz)
  const len=Math.hypot(span,dy)
  const forward=[dx/len,dy/len,dz/len]
  const right=[-dz/span,0,dx/span]
  const up=[-dx*dy/(span*len),span/len,-dz*dy/(span*len)]
  const origin=[(a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5]
  return {len,p:(x,y,z)=>[
    origin[0]+right[0]*x+up[0]*y-forward[0]*z,
    origin[1]+up[1]*y-forward[1]*z,
    origin[2]+right[2]*x+up[2]*y-forward[2]*z
  ]}
}

export const trim=0x21252a,rubber=0x191b20,metal=0xa4afad,white=0xffffff
export function panels(m,p,decals){
  const q=(a,b,c,d,col,coat=0,key)=>m.quad(p(...a),p(...b),p(...c),p(...d),col,decals[key],coat)
  const rod=(a,b,r,c,n=6)=>m.rod(p(...a),p(...b),r,c,n)
  function side(x,y,z,w,h,col,coat=0,key){
    const d=Math.sign(x)*w*.5
    q([x,y-h*.5,z+d],[x,y-h*.5,z-d],[x,y+h*.5,z-d],[x,y+h*.5,z+d],col,coat,key)
  }
  function end(x,y,z,w,h,col,coat=0,key){
    const d=Math.sign(z||1)*w*.5
    q([x-d,y-h*.5,z],[x+d,y-h*.5,z],[x+d,y+h*.5,z],[x-d,y+h*.5,z],col,coat,key)
  }
  function top(x,y,z,w,d,col,coat=0,key){
    q([x-w*.5,y,z+d*.5],[x+w*.5,y,z+d*.5],[x+w*.5,y,z-d*.5],[x-w*.5,y,z-d*.5],col,coat,key)
  }
  function box(x,y,z,w,h,d,c,coat=0){
    side(x-w*.5,y,z,d,h,c,coat);side(x+w*.5,y,z,d,h,c,coat)
    end(x,y,z-d*.5,w,h,c,coat);end(x,y,z+d*.5,w,h,c,coat)
    top(x,y+h*.5,z,w,d,c,coat);top(x,y-h*.5,z,w,d,c,coat)
  }
  // Bilinear coordinates keep the black border, glass and divider flush
  // with sloping pillars and windscreens.
  function pane(A,B,C,D,axis,sign){
    const at=(u,v,bias)=>A.map((a,i)=>
      mix(mix(a,B[i],u),mix(D[i],C[i],u),v)+(axis===i?sign*bias:0))
    return (lo,bottom,hi,top,c,coat=0,key,e=0)=>{
      q(at(lo,bottom,e),at(hi,bottom,e),at(hi,top,e),at(lo,top,e),c,coat,key)
    }
  }
  return {m,p,decals,q,rod,side,end,top,box,pane}
}

export function wheel({m,p,decals},x,z,r,rim,detail=true){
  const sign=Math.sign(x),n=detail?18:9
  const t=decals['rim'+rim]
  const hub=p(x,r-.007,z)
  const cavity=p(x-sign*r*.45,r-.007,z)
  let last
  for(let i=0;i<=n;i++){
    const u=i/n*Math.PI*2,s=Math.sin(u),c=Math.cos(u)
    const at=(d,h)=>p(x-sign*r*d,r-.007+r*h*c,z+r*h*s)
    const A=at(.65,1),B=at(.12,1),C=at(0,.89),D=at(0,.61),E=at(.45,1.18)
    const uv=[mix(t[0],t[2],.5-.5*s),mix(t[1],t[5],.5+.5*c)]
    if(last){
      const [a,b,c,d,v,e]=last
      if(i<=n*.26||i>=n*.74)m.tri(e,E,cavity,0x101214)
      m.quad(a,A,B,b,i%2?rubber:0x1d2023)
      if(detail){
        m.quad(b,B,C,c,0x30302f)
        m.quad(c,C,D,d,rubber)
      }else m.quad(b,B,D,d,rubber)
      m.quad(d,D,hub,null,white,[...v,...uv,(t[0]+t[2])*.5,(t[1]+t[5])*.5],3)
    }
    last=[A,B,C,D,uv,E]
  }
}

// Lower body, with true openings over the wheel wells. Cross-sections
// have a narrow folded sill, waist crease and rounded shoulder.
export function shell(frame,L,W,h,r,axles,color,rim){
  const {q,end,top}=frame
  const ends=L*.5,w=W*.5
  const sections=[[-ends,.24],[-ends+.09,.19],[-ends+.22,.17]]
  for(const z of axles){
    const radius=r+.055
    sections.push([z-radius-.033,.17])
    for(let j=0;j<=10;j++){
      const a=Math.PI*j/10
      sections.push([z-radius*Math.cos(a),r+radius*Math.sin(a)])
    }
    sections.push([z+radius+.033,.17])
  }
  sections.push([ends-.22,.17],[ends-.09,.19],[ends,.24])
  const dark=tint(color,.57),mid=tint(color,.83),light=tint(color,1.04)
  for(const s of [-1,1]){
    let last
    for(const [z,base] of sections){
      const k=Math.max(0,(Math.abs(z)-ends+.23)/.23)
      const x=s*(w-.064*k)
      const a=[x*.92,base,z],b=[x*.975,base+.052,z]
      const c=[x*.975,h-.108-k*.073,z],d=[x*.91,h-k*.073,z]
      if(last){
        const [A,B,C,D]=last
        q(A,a,b,B,mid,1)
        q(B,b,c,C,[mid,mid,color,color],1)
        q(C,c,d,D,light,1)
        q(D,d,[0,d[1],z],[0,D[1],D[2]],color,1)
        if(base>.22||A[1]>.22)q(A,a,[0,base,z],[0,A[1],A[2]],rubber)
      }
      last=[a,b,c,d]
    }
    for(const z of axles)wheel(frame,s*w*.937,z,r,rim)
  }
  for(const s of [-1,1]){
    const z=s*ends
    const half=w-.064
    const a=half*.92,b=half*.975,c=half*.91
    // The end cap matches the folded sill and shoulder exactly.
    q([-a,.24,z],[a,.24,z],[b,.292,z],[-b,.292,z],mid,1)
    end(0,(h+.111)*.5,z,b*2,h-.473,color,1)
    q([-b,h-.181,z],[b,h-.181,z],[c,h-.073,z],[-c,h-.073,z],light,1)
    end(0,.23,z-s*.009,W*.84,.086,rubber)
    end(0,.348,z+s*.009,W*.986-.115,.156,dark,1)
    end(0,.39,z+s*.013,W*.976-.115,.044,trim)
  }
  top(0,.198,0,W*.74,L-.12,trim)
}
