import {COURSES,sectionAt,angle,bend,bounds,grade,height,surface,width,roadGrade,environment,nearJump,gapAt,bank,kerb} from './route.js'
import {clamp,mix,damp,smooth,wrap} from './math.js'

// Fixed-step single-track model in the street's Frenet frame.
// Speed is measured along the ground. Yaw stays in world space, including
// during a jump, so a rider cannot steer by following the coordinate system.
export const DT=1/120, G=9.81, BAR=.395
export const materials={
  asphalt:{grip:1.18,drag:.18,shake:.014},
  concrete:{grip:1.12,drag:.21,shake:.018},
  roof:{grip:1.08,drag:.29,shake:.035},
  wood:{grip:.99,drag:.28,shake:.045},
  cobble:{grip:.91,drag:.50,shake:.086},
  dirt:{grip:.81,drag:.60,shake:.062},
  stairs:{grip:.78,drag:.68,shake:.22}
}
export const chassisYaw=b=>b.yaw
export function spawn(line=0,s=0,speed=0,x=0){
  const y=height(line,s,x),yaw=angle(line,s),pitch=Math.atan(grade(line,s,x,yaw))
  const b={
    line,s,x,y,time:0,start:s,nextSplit:sectionAt(line,s)+1,splits:[],speed,yaw,pitch,bodyPitch:pitch,lean:0,steer:0,gaze:0,grounded:true,surface:surface(line,s,x),
    skid:0,slide:0,front:0,rear:0,pedal:0,crank:0,wheel:0,shift:0,preload:0,compression:0,crouch:0,
    frontWheel:0,rearWheel:0,frontRoll:speed,rearRoll:speed,
    rebound:0,lastGrade:pitch,stuck:0,frontSlide:0,airTime:0,crash:'',crashTime:0,finished:false,
    vy:0,flightSpeed:0,heading:yaw,airHeight:0,wobble:0,launch:0,landing:'',buffer:0,events:[],
    lip:null,catchPose:null,trick:'',trickPhase:0,width:width(line,s),side:0,scrape:0,light:0,inside:0,crowd:0,dog:0,
    contactTime:0,touchdown:null,contact:null,crashes:0,brushes:0
  }
  return environment(b)
}

// Decals and airborne debris refer to fixed places in the city, even if
// the bars have moved since. Keep each contact immutable for film seeks.
function touch(b,side,hard){
  const {s,x,y,speed,time,pitch}=b
  return {s,x,y,side,hard,speed,time,pitch}
}
function bail(b,reason,side){
  if(b.crash)return
  b.crash=reason
  b.side=side
  b.crashes++
  if(side)b.contact=touch(b,side,true)
  b.events.push({type:'crash',reason,side,speed:b.speed})
}

function recover(b){
  const {line,time,crashes,brushes,nextSplit,splits,start}=b
  // After a second hit on the very same vehicle, resume closer to its
  // leading edge so an old correction can't turn us straight back into it.
  const lastStruck=['car','van','pole'].includes(b.crash)?bounds(line,b.s).obstacle?.s:undefined
  const repeat=lastStruck!=null&&b.lastStruck===lastStruck
  let s=Math.max(start,b.s-(repeat?3:6.25))
  let rolling=0
  for(const lip of COURSES[line].jumps){
    if(lip.side||s>=lip.s+lip.span+6)continue
    // If the wheels made the far edge, resume on the landing itself.
    // Otherwise rewind to a few metres of solid deck before the lip.
    if(b.s>lip.s+lip.span+1.4){
      s=Math.max(s,lip.s+lip.span+.86)
      continue
    }
    // A short uphill roll-in cannot accelerate from jogging speed to
    // the 11 m/s required at the bus lip. Restore a viable approach.
    const bus=lip.kind==='bus'
    if(s>lip.s-(bus?42:lip.kind==='roof'?21:8)){
      s=Math.min(s,lip.s-6)
      rolling=bus?14.1:lip.kind==='roof'?11.5:10
      break
    }
  }
  // Restore enough approach speed for a gap, but leave turning room at
  // the sharp switchbacks. Time and any crossed gates survive the reset.
  s=Math.max(start,s)
  const speed=Math.max(rolling,Math.min(6.8,5+s*.2,targetSpeed(line,s,{pace:.74})))
  // Give a recovering rider the guide line through the next narrowing.
  const {left,right}=bounds(line,s)
  const x=clamp(aim(line,s),left+BAR+.08,right-BAR-.08)
  Object.assign(b,spawn(line,s,speed,x),{start,time,crashes,brushes,nextSplit,splits,lastStruck})
  b.events.push({type:'recover'})
}

export function collision(v,incidence,square=false){
  const fraction=clamp(Math.sin(Math.min(Math.PI*.5,Math.abs(incidence))))
  return (square&&v>2.5)||(v*fraction>7.4&&fraction>.3)?'crash':'scrape'
}
function wall(b,previous,dt){
  const {line:l,s,x}=b
  // Vertical speed over a gap cannot drive the bars into either wall.
  const v=b.grounded?b.speed:b.flightSpeed
  const {left,right,obstacle}=bounds(l,s)
  const side=x<left+BAR?-1:x>right-BAR?1:0
  if(!side)return
  const hit=obstacle&&(!obstacle.side||obstacle.side===side)?obstacle:null
  const a=angle(l,s)
  const slope=side*(width(l,s)-width(l,previous))*.5/Math.max(.001,s-previous)
  const edge=a+Math.atan(slope)
  const incidence=Math.max(0,side*wrap(b.heading-edge))
  // Jogarena: a door frame only scrapes. A parked vehicle or a post still stops the bike.
  const square=!!hit&&!!hit.side&&previous<hit.s
  const normal=v*Math.sin(Math.min(Math.PI/2,incidence))
  b.x=(side===1?right:left)-side*(BAR+.001)
  if(!(hit&&!hit.side)&&collision(v,incidence,square)==='crash'){
    bail(b,hit?.kind||'wall',side)
    return
  }
  let remaining=v
  if(b.contactTime<=0||side!==b.side){
    b.events.push({type:'scrape',side,speed:v})
    b.brushes++
    b.wobble=clamp(.17+.043*normal)
    // A tap rattles the grips. Leaning hard into masonry can take
    // much more momentum away even if the rider stays on the bike.
    remaining=Math.max(1,v*.96-.36*normal-.73*Math.max(normal-1.8,0))
    b.rebound+=3
    b.scrape=1
  }
  b.side=side
  if(!b.contact||b.time-b.contact.time>.07)b.contact=touch(b,side,false)
  b.contactTime=.22
  remaining*=Math.exp(-dt*1.32)
  b.slide=0
  b.yaw=b.heading=edge-side*.036
  if(b.grounded)b.speed=remaining
  else{
    b.flightSpeed=remaining
    b.speed=Math.hypot(remaining,b.vy)
  }
  b.lean*=.5
}
export const turnLimit=(v,grip)=>Math.min(2.05,.53*v,14.1*grip/Math.max(v,1))
function steering(b,u,grip,dt){
  const {speed:v,s,x,line:l}=b
  const raw=clamp(u.steer||0,-1,1),assist=clamp(u.assist||0)
  const a=angle(l,s),r=wrap(b.yaw-a)
  const maxRate=turnLimit(v,grip)
  const ease=clamp(v*.12)
  // Damp the yaw left by a tap without pulling the rider straight
  // off the line they picked. At higher assist settings the bars also
  // lead the bend and return more firmly to the centre of the lane.
  const extra=smooth(.6,1,assist)
  // Jogarena: the help follows the painted guide, which steers round parked vehicles, instead of the middle of the street.
  const align=clamp(-r*5-(x-aim(l,s+v*.35))*(.26+.16*extra+(u.firme||0)),-.82,.82)
  const follow=bend(l,s+v*.16,Math.max(1,v*.2))*v
  const help=clamp((align+(.35+.46*extra)*follow)/Math.max(.5,maxRate),-1,1)
  const request=raw*(1-assist*.23)+help*assist*(1-Math.abs(raw)*.42)
  b.steer=damp(b.steer,clamp(request,-1,1),18,dt)
  const slip=1-b.skid*.32-b.frontSlide*.48
  const rate=clamp(b.steer+b.wobble*.24*Math.sin(b.time*21),-1,1)*maxRate*slip
  b.lean=damp(b.lean,Math.atan(rate*v/G)*.79,11,dt)
  const drift=(Math.max(0,1.14-grip)*.64+b.skid*.7)*ease
  b.slide=damp(b.slide,-rate*drift,7,dt)
  b.yaw=a+clamp(r+rate*dt,-1.28,1.28)
  b.heading=b.yaw
}

function travel(b,d,dt){
  const {line:l,s,x}=b
  const k=bend(l,s)
  const r=b.heading-angle(l,s)
  const forward=d*Math.cos(r)/Math.max(.5,1-k*x)
  const mid=r-.5*k*forward
  b.s+=Math.max(0,d*Math.cos(mid)/Math.max(.5,1-k*x))
  b.x+=d*Math.sin(mid)+b.slide*dt
  wall(b,s,dt)
}

function launch(b,pop,slope,lip){
  b.grounded=false
  b.launch=b.s
  b.takeoffSpeed=b.speed
  b.takeoffY=b.y
  b.peakAir=0
  b.airTime=0
  b.lip=lip
  b.buffer=0
  b.preload=0
  b.flightSpeed=b.speed/Math.hypot(1,slope)
  b.vy=b.flightSpeed*slope+pop
  b.events.push({type:'jump',speed:b.speed,pop,lip:lip?.s})
}

function land(b,y){
  const theta=Math.atan(grade(b.line,b.s,b.x,b.heading))
  const impact=Math.max(0,b.flightSpeed*Math.sin(theta)-b.vy*Math.cos(theta))
  const severity=impact+Math.abs(b.pitch-theta)*3.2+Math.abs(b.lean)*1.5
  const hard=severity>13||!Number.isFinite(severity)
  const rough=clamp((severity-6.3)/7)
  b.touchdown={time:b.time,impact,s:b.s,x:b.x,y}
  b.landing=hard?'crash':rough>.7?'sketchy':rough>.2?'heavy':'clean'
  b.events.push({type:'land',grade:b.landing,impact,lip:b.lip?.s,air:b.airTime,
    length:b.s-b.launch,rise:b.peakAir,drop:b.takeoffY-y,takeoffSpeed:b.takeoffSpeed})
  b.speed=clamp((b.flightSpeed*Math.cos(theta)+b.vy*Math.sin(theta))*(.996-.32*rough),1,32)
  b.grounded=true
  b.y=y
  b.vy=0
  b.lastGrade=theta
  b.rebound=Math.min(34,impact*3.3+clamp(b.airTime*1.6)*1.9)
  b.wobble=rough*.67
  b.airHeight=0
  b.airTime=0
  if(b.trick)b.catchPose={name:b.trick,time:b.time,phase:b.trickPhase}
  b.trick=''
  b.trickPhase=0
  b.lip=null
  if(hard)bail(b,'landing',0)
}

function flying(b,u,dt){
  const {line:l,lip}=b
  // A grab is pure animation. No style input enters the force model.
  if(!b.trick&&u.grab&&b.width>2.5&&['nohand','tailwhip'].includes(u.grab)){
    // Choose once so replay and ghost poses agree across the landing.
    const narrow=!lip||lip.side||lip.kind==='container'||b.width*.5-Math.abs(b.x)<1.38
    const catchAt=b.s+.64*b.flightSpeed
    const late=!narrow&&catchAt>=lip.s+lip.span&&
      b.y+.64*b.vy-.5*G*.64*.64<height(l,catchAt,b.x)
    b.trick=u.grab==='tailwhip'&&(narrow||late)?'whip':u.grab
    b.events.push({type:'style',name:b.trick})
  }
  if(b.trick){
    const hold=b.trick==='nohand'
    b.trickPhase=clamp(b.trickPhase+dt*(hold?(u.grab==='nohand'?4.7:-6.1):1.48))
    if(hold&&!b.trickPhase)b.trick=''
  }
  b.airTime+=dt
  b.vy-=G*dt
  b.y+=b.vy*dt
  b.speed=Math.hypot(b.vy,b.flightSpeed)
  travel(b,b.flightSpeed*dt,dt)
  if(b.crash)return
  b.gaze=damp(b.gaze,0,8,dt)
  b.lean=damp(b.lean,0,4,dt)
  b.frontRoll=Math.max(0,b.frontRoll-(b.front*52+.13)*dt)
  b.rearRoll=Math.max(0,b.rearRoll-(b.rear*48+.24)*dt)
  const y=height(l,b.s,b.x)
  const air=gapAt(l,b.s)
  const floor=air?height(l,air.s+air.span)-3.3:y
  b.airHeight=Math.max(0,b.y-floor)
  b.peakAir=Math.max(b.peakAir,b.airHeight)
  b.pitch=damp(b.pitch,clamp(Math.atan2(b.vy,b.flightSpeed)*.68-b.shift*.11,-.56,.27),5,dt)
  b.bodyPitch=b.pitch
  if(air){
    if(b.y<floor||b.s<air.s+air.span&&b.speed<2)bail(b,air.kind,0)
  }else if(b.y<=y){
    if(b.y<y-.2)bail(b,lip?.kind||'edge',0)
    else land(b,y)
  }
}

function ground(b,s,slope,u,dt){
  const {line:l,x}=b
  const lip=nearJump(l,s,Math.max(0,b.s-s))
  const stepOff=lip&&(!lip.side||lip.side*x>.19)
  const up=b.preload>.08&&!u.pump&&b.speed>2
  const buffered=up&&nearJump(l,s,b.speed*.32)
  if(buffered)b.buffer=b.preload
  if(stepOff){
    const out=roadGrade(l,lip.s,x,b.heading)
    b.y=height(l,lip.s,x)+out*(b.s-lip.s)
    launch(b,lip.pop+Math.max(b.buffer*2.1,b.preload*1.05),out,lip)
  }else if(up&&!buffered&&!b.buffer){
    launch(b,.86+b.preload*1.7,slope)
  }else{
    b.y=height(l,b.s,x)
    if(!u.pump)b.preload=0
    if(lip)b.buffer=0
  }
}

export function step(b,u={},dt=DT){
  b.events.length=0
  if(b.finished)return
  b.time+=dt
  if(b.crash){
    b.crashTime+=dt
    if(b.crashTime>=1.6)recover(b)
    return
  }
  const {line:l,s,x,speed:v}=b
  b.surface=surface(l,s,x)
  environment(b)
  const {grip,drag,shake}=materials[b.surface]
  b.front=clamp(u.front||0)
  b.rear=clamp(u.rear||0)
  b.pedal=clamp(u.pedal||0)
  b.shift=damp(b.shift,u.shift||0,7,dt)
  b.wobble*=Math.exp(-dt*4)
  b.scrape*=Math.exp(-dt*7)
  b.contactTime-=dt
  b.rebound+=(-300*b.compression-21*b.rebound)*dt
  b.compression=clamp(b.compression+b.rebound*dt)
  b.crouch=damp(b.crouch,b.compression,b.compression>b.crouch?13:8.2,dt)
  if(b.grounded){
    const load=b.preload
    b.preload=damp(b.preload,u.pump?1:0,7,dt)
    b.light=damp(b.light,Math.max(0,-b.shift),10,dt)
    const slope=roadGrade(l,s,x,b.yaw),theta=Math.atan(slope)
    const c=1/Math.hypot(1,slope)
    const transfer=b.shift*.18+clamp(-slope,0,1)*.12+b.front*.16
    b.skid=damp(b.skid,clamp((b.rear*.94+b.front*.12-(.63-transfer)*grip)*2.5)*clamp(v*.2),14,dt)
    b.frontSlide=damp(b.frontSlide,clamp((b.front-(.84+transfer)*grip)*1.9)*clamp(v*.2),12,dt)
    const curvature=clamp(theta-b.lastGrade,-.12,.12)
    const force=clamp(curvature*v/dt*.008,0,.54)
    const rumble=shake*clamp(v/10)*(.55+.45*Math.sin(s*13.7))*(1-.66*b.light)
    b.rebound+=(force+rumble)*300*dt
    b.lastGrade=theta
    const power=b.pedal*5.25*clamp(1-v/20)
    const stairs=b.surface==='stairs'?.275*v*(1-.64*b.light):0
    const curb=kerb(l,s),cut=curb&&b.width*.5-x*curb.side<.95
    if(cut&&!b.onKerb){
      b.events.push({type:'kerb',side:curb.side})
      b.speed*=.979
      b.wobble=Math.max(b.wobble,.22)
      b.rebound+=10
    }
    b.onKerb=!!cut
    const gutter=['asphalt','cobble','concrete'].includes(b.surface)&&b.width>4&&b.width*.5-Math.abs(x)<.62
    const resistance=(cut?.23:0)+(gutter?2.15:0)+drag+.00555*v*v*(1-b.shift*.11)+stairs
    const brakes=grip*(b.front*(8.2-b.frontSlide*3.3)+b.rear*(4.6-b.skid*.8))
    const pump=load*clamp(curvature*v/dt*.08)*1.45
    b.speed=clamp(b.speed+(-G*slope*c+power-resistance-brakes+pump)*dt,0,32)
    steering(b,u,grip+1.85*bank(l,s,x),dt)
    b.pitch=damp(b.pitch,theta-b.shift*.05-b.front*.038,16,dt)
    travel(b,b.speed*dt*c,dt)
    ground(b,s,slope,u,dt)
    b.crank+=dt*b.pedal*clamp(v*.83,0,9)
    const far=15+b.speed*.2
    const rise=(height(l,b.s+far)-height(l,b.s+5))/(far-5)
    b.gaze=damp(b.gaze,clamp((Math.atan(rise)-Math.sin(b.pitch))*.45,-.045,.18)*clamp(b.speed/9),10,dt)
    b.bodyPitch=b.pitch
    b.frontRoll=b.speed*(1-b.frontSlide)
    b.rearRoll=b.speed*(1-b.skid)
  }else flying(b,u,dt)
  b.frontWheel+=dt*b.frontRoll/.36
  b.rearWheel+=dt*b.rearRoll/.36
  b.wheel=b.frontWheel
  const c=COURSES[l],end=c.finish
  const gate=c.sections[b.nextSplit]
  if(gate&&gate.s<=b.s&&gate.s>s){
    const time=b.time-dt*(b.s-gate.s)/(b.s-s)
    b.splits.push(time)
    b.events.push({type:'split',index:b.nextSplit++,time})
  }
  if(b.s>=end&&!b.crash){
    b.time-=dt*(b.s-end)/(b.s-s)
    b.s=end
    b.finished=true
    b.splits.push(b.time)
    b.events.push({type:'finish',time:b.time})
  }
}

// These are racing lines, not inputs. The same desired offsets also drive
// the optional painted guide. A lead-in matters more than late corrections.
function windowed(s,start,end,inLen,outLen){
  return smooth(start-inLen,start,s)*smooth(end+outLen,end,s)
}
function choose(opts,key,start){
  const requested=opts[key]??opts.fast
  return typeof requested==='number'?requested===start:requested
}
export function aim(line,s,opts={}){
  const c=COURSES[line]
  let x=0
  for(const o of c.obstacles){
    if(o.s>s+20)break
    if(!o.side||s>o.end+16)continue
    const slack=width(line,o.s)*.5-o.depth
    if(slack<1.16){
      const off=clamp(1.16-slack,0,.95)*windowed(s,o.s-2,o.end+1,17,14)
      if(off>Math.abs(x))x=-o.side*off
    }
  }
  for(const j of c.jumps){
    if(!j.side||s<j.s-31||s>j.s+j.span+22)continue
    const fast=choose(opts,'stairs',j.s)
    x+=j.side*(fast?.96:-.47)*windowed(s,j.s-j.run-2,j.s+j.span,19,16)
  }
  const w=c.wall
  if(w&&(opts.wall??opts.fast))x+=w.side*2.72*windowed(s,w.s+17,w.end-11,21,22)
  if(opts.cut??opts.fast)for(const k of c.kerbs){
    if(s<k.s-22||s>k.end+22||!choose(opts,'cut',k.s))continue
    const middle=(k.s+k.end)/2
    x+=k.side*(width(line,middle)*.5-.79)*windowed(s,middle-3,middle+3,22,23)
  }
  return x
}

export function targetSpeed(line,s,opts={}){
  let target=opts.target||24
  const c=COURSES[line]
  for(const [a,z,,cap] of c.turns){
    if(z<s)continue
    if(a>s+64)break
    const high=(opts.wall??opts.fast)&&a>=c.wall.s&&a<c.wall.end
    const v=(high?19.5:cap)*(opts.pace||1)
    target=Math.min(target,Math.sqrt(v*v+12*Math.max(0,a-s-3)))
  }
  return target
}

// Feed forward the turn needed at the tyre when the bars respond. Feedback
// corrects tracking error in metres and heading error in radians.
export function pilot(b,opts={}){
  const {speed:v,s,line:l,x}=b
  const target=targetSpeed(l,s,opts)
  const grip=materials[surface(l,s,x)].grip+1.85*bank(l,s,x)
  const omega=turnLimit(v,grip)
  const lead=v*.055
  const desired=aim(l,s,opts)
  const d=1.5
  const plus=aim(l,s+d,opts),minus=aim(l,s-d,opts)
  const k=bend(l,s+lead,Math.max(.4,v*.075))
  const metric=Math.max(.55,1-k*desired)
  const feed=(k+(plus+minus-2*desired)/(d*d))*v/metric
  const direction=angle(l,s)+Math.atan((plus-minus)/(2*d*metric))
  const correction=-wrap(b.yaw-direction)*5.5-(x-desired)*10/Math.max(v,4)
  const steer=clamp((feed+correction)/Math.max(.01,omega),-1,1)
  return {steer,pedal:clamp((target-v)*1.1),front:clamp((v-target)*.54),
    shift:b.surface==='stairs'&&opts.light!==false?-1:0}
}
