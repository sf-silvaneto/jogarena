import {mix} from '../math.js'

// Shop doors open onto narrow stone landings above the cross slope.
// Where the street rises, an outside stair runs parallel to the wall.
export function landing(m,ink,art,p,w,style){
  const {stair,balustrade}=style
  const depth=stair?1.60:1.30
  const ya=stair||balustrade?-14:-.63
  const cap=0xb5ada2,stone=0xeee8d9,rail=0x313833
  const a=0,b=w
  m.face('tile',p(a,0,depth),p(b,0,depth),p(b,0,0),p(a,0,0),0xefe7d7,a,0,b,depth)
  m.face('block',p(a,ya,depth),p(b,ya,depth),p(b,0,depth),p(a,0,depth),stone,a,ya,b,0)
  m.face('block',p(a,ya,0),p(a,ya,depth),p(a,0,depth),p(a,0,0),stone,0,ya,depth,0)
  m.face('block',p(b,ya,depth),p(b,ya,0),p(b,0,0),p(b,0,depth),stone,0,ya,depth,0)
  m.quad(p(a,-.16,depth+.012),p(b,-.16,depth+.012),p(b,0,depth+.012),p(a,0,depth+.012),cap)
  function guard(a,b,d,y=0){
    const n=Math.ceil((b-a)/2.6)
    for(let i=0;i<n;i++){
      const u=mix(a,b,i/n),v=mix(a,b,(i+1)/n)
      ink.quad(p(u,y,d),p(v,y,d),p(v,y+.89,d),p(u,y+.89,d),0xffffff,art.rail)
      m.rod(p(u,y,d),p(u,y+.93,d),.049,rail,4)
    }
    m.rod(p(b,y,d),p(b,y+.93,d),.049,rail,4)
    m.rod(p(a,y+.90,d),p(b,y+.90,d),.051,rail,5)
  }
  if(stair){
    const rise=style.grade-stair,steps=Math.ceil(rise/.174)
    const h=rise/steps,dx=.29,d=depth+1.19
    const end=w-(style.setback||0),start=end-steps*dx
    guard(0,Math.max(.4,start-1.1),depth-.07)
    guard(start+.22,w,depth-.07)
    const color=0xa9a499,edge=0x655f58
    m.face('tile',p(start-1.19,0,d),p(start,0,d),p(start,0,depth),p(start-1.19,0,depth),stone,0,0,1.19,1.19)
    m.face('block',p(start-1.19,ya,d),p(start,ya,d),p(start,0,d),p(start-1.19,0,d),stone,0,ya,1.19,0)
    m.face('block',p(start-1.19,ya,depth),p(start-1.19,ya,d),p(start-1.19,0,d),p(start-1.19,0,depth),stone,0,ya,1.19,0)
    for(let i=0;i<steps;i++){
      const x=start+i*dx,y=-h*(i+1)
      m.quad(p(x,y,d),p(x+dx,y,d),p(x+dx,y,depth),p(x,y,depth),color)
      m.quad(p(x,y,d),p(x,y,depth),p(x,y+h,depth),p(x,y+h,d),edge)
      m.face('block',p(x,ya,d),p(x+dx,ya,d),p(x+dx,y,d),p(x,y,d),stone,x,ya,x+dx,y)
      if(i%4===0)m.rod(p(x,y,d-.07),p(x,y+h+.90,d-.07),.041,rail,5)
    }
    m.rod(p(start-1.19,.9,d-.07),p(start,.9,d-.07),.046,rail,5)
    m.rod(p(start,.9,d-.07),p(end,.9-rise,d-.07),.046,rail,5)
    m.rod(p(end,-rise,d-.07),p(end,.9-rise,d-.07),.041,rail,5)
    m.rod(p(start-1.19,0,d-.07),p(start-1.19,.9,d-.07),.041,rail,5)
    // Link the two Montt flights along the outside of the bakery rail.
    if(style.link){
      const t=end+style.link,y=.013-rise
      m.face('tile',p(end,y,d),p(t,y,d),p(t,y,depth),p(end,y,depth),stone,0,0,style.link,d-depth)
      m.face('block',p(end,ya,d),p(t,ya,d),p(t,y,d),p(end,y,d),stone,end,ya,t,y)
      m.face('block',p(t,ya,d),p(t,ya,depth),p(t,y,depth),p(t,y,d),stone,0,ya,d-depth,y)
      guard(end+.03,t,d-.07,y)
    }
  }else if(balustrade){
    guard(w*balustrade[0],w*balustrade[1],depth-.08)
  }
}
