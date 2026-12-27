import {curve,clamp,mix,smooth} from './math.js'
import {puerto,mirador} from './layout.js'

import {resolution} from './path.js'
export const COURSES=[puerto,mirador].map(c=>({...c,drop:curve(c.profile,0)-curve(c.profile,c.finish)}))
function segment(knots,s){
  let l=0,h=knots.length-1
  if(s>=knots[h][0])return h
  while(l+1<h){
    const m=(l+h)>>1
    if(knots[m][0]<=s)l=m
    else h=m
  }
  return l
}
export function angle(line,s){
  const a=COURSES[line].yaw,t=clamp(s*resolution,0,a.length-1.00001),i=t|0
  return mix(a[i],a[i+1],t-i)
}
export const bend=(line,s,r=.5)=>(angle(line,s+r)-angle(line,s-r))/(2*r)
export function width(line,s){
  const w=COURSES[line].widths,i=segment(w,s),a=w[i],b=w[i+1]
  return b?mix(a[1],b[1],clamp((s-a[0])/(b[0]-a[0]))):a[1]
}
export function bounds(line,s){
  const half=width(line,s)*.5
  let left=-half,right=half,obstacle=null
  for(const o of COURSES[line].obstacles){
    if(o.s>s)break
    if(s>=o.end)continue
    if(!o.side){left=-o.opening*.5;right=-left}
    else if(o.side===-1)left+=o.depth
    else right-=o.depth
    obstacle=o
  }
  return {left,right,obstacle}
}
export function stairRamp(line,s){
  for(const j of COURSES[line].jumps)if(j.side&&s>j.s-j.run&&s<=j.s)return j
}
export function kerb(line,s){
  for(const k of COURSES[line].kerbs)if(s>=k.s&&s<=k.end)return k
}
export function bank(line,s,x){
  const w=COURSES[line].wall
  if(!w||s<=w.s||s>=w.end)return 0
  const across=clamp((x*w.side-.4)/3.25)
  return across*across*smooth(w.s,w.s+11,s)*(1-smooth(w.end-10,w.end,s))
}
export function surface(line,s,x=0){
  const j=stairRamp(line,s)
  if(j&&x*j.side>.14||bank(line,s,x)>.005)return 'wood'
  const p=COURSES[line].paving
  return p[segment(p,s)][1]
}
export function height(line,s,x=0){
  const c=COURSES[line]
  const flight=c.stairs.find(f=>s>=f.s&&s<=f.end)
  const y=flight?mix(curve(c.profile,flight.s),curve(c.profile,flight.end),(s-flight.s)/(flight.end-flight.s)):curve(c.profile,s)
  if(!x)return y
  const j=stairRamp(line,s)
  if(j)return y+j.rise*((s-j.s+j.run)/j.run)**2*smooth(.08,.47,x*j.side)
  const w=bank(line,s,x)
  if(w)return y+w*2.5
  const k=kerb(line,s)
  if(k){
    const edge=width(line,s)*.5-x*k.side
    return y+.115*smooth(.99,.84,edge)*smooth(k.s,k.s+1,s)*smooth(k.end,k.end-1,s)
  }
  return y
}
export function nearJump(line,s,reach=1){
  for(const j of COURSES[line].jumps)if(s>=j.s-reach&&s<=j.s)return j
}
export function roadGrade(line,s,x=0,yaw=angle(line,s)){
  const lip=nearJump(line,s,.165)
  return grade(line,lip?lip.s-.165:s,x,yaw)
}
export function environment(b){
  const {line,s}=b,c=COURSES[line]
  b.width=width(line,s)
  const h=c.house
  b.inside=h?smooth(h.s-.5,h.s+.7,s)*smooth(h.end+.35,h.end-.65,s):0
  b.nearFinish=smooth(c.finish-150,c.finish-9,s)
  b.dog=0;b.dogSide=0;b.crowd=.05+.95*b.nearFinish;b.crowdSide=0
  for(const [d,side] of c.dogs)if(Math.abs(d-s)<23){
    b.dog=smooth(23,1,Math.abs(d-s));b.dogSide=side
    break
  }
  for(const [start,end,side] of c.crowds)if(s>start-26&&s<end+26){
    const level=smooth(start-26,start+4,s)*smooth(end+26,end-4,s)*(.76+.09*Math.cos(s*.53))
    if(level>b.crowd){b.crowd=level;b.crowdSide=side}
  }
  const f=c.stairs.find(f=>s>=f.s&&s<f.end)
  b.stepDepth=f?(f.end-f.s)/f.count:.46
  return b
}
export function grade(line,s,x=0,yaw=angle(line,s)){
  const relative=yaw-angle(line,s)
  const dx=.16*Math.sin(relative), ds=.16*Math.cos(relative)/Math.max(.55,1-x*bend(line,s))
  return (height(line,s+ds,x+dx)-height(line,s-ds,x-dx))/.32
}
export function point(line,s,x=0){
  const {xx,zz,yaw}=COURSES[line]
  const t=clamp(s*resolution,0,yaw.length-1.00001),i=Math.floor(t)
  const a=mix(yaw[i],yaw[i+1],t-i),tail=s-t/resolution
  const sn=Math.sin(a),cs=Math.cos(a)
  return {x:mix(xx[i],xx[i+1],t-i)+x*cs+tail*sn,z:mix(zz[i],zz[i+1],t-i)+x*sn-tail*cs,
    y:height(line,s,x),angle:a}
}
export function sectionAt(line,s){
  const list=COURSES[line].sections
  let i=0
  while(i+1<list.length&&s>=list[i+1].s)i++
  return i
}
export function gapAt(line,s){
  for(const f of COURSES[line].jumps)if(!f.side&&s>f.s&&s<f.s+f.span)return f
}
