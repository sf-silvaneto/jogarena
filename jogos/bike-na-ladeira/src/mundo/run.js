import {DT,spawn,step,pilot} from './dynamics.js'
import {COURSES,environment} from './route.js'
import {clamp,wrap,mix} from './math.js'

const cachedGates=[]
// Section practice starts with a realistic rolling speed. Only the top
// gate is a standing start. All gates are on a continuous riding surface.
export function checkpoints(line){
  if(cachedGates[line])return cachedGates[line]
  const b=spawn(line),route=COURSES[line]
  const gates=[{s:0,speed:0,index:0}]
  for(let i=0;i<240/DT&&!b.finished&&gates.length<route.sections.length;i++){
    step(b,pilot(b))
    const next=route.sections[gates.length]
    if(b.s>=next.s)gates.push({s:next.s,speed:b.speed,index:gates.length})
  }
  cachedGates[line]=gates
  return gates
}

// Store renderable state. Unbounded wheel and crank angles keep their
// direction between samples. Heading follows the shortest arc.
const interpolated=['x','y','s','speed','vy','crank','wheel','frontWheel','rearWheel','compression',
  'crouch','preload','skid','frontSlide','wobble','lean','steer','gaze','front','rear','pedal',
  'shift','light','airHeight','airTime','crashTime','scrape','trickPhase']
const angular=['heading','yaw','pitch','bodyPitch']
export function capture(b){
  const f={time:b.time,grounded:b.grounded,surface:b.surface,trick:b.trick,side:b.side,
    crash:b.crash,crashes:b.crashes,touchdown:b.touchdown,contact:b.contact,line:b.line,finished:b.finished,landing:b.landing,catchPose:b.catchPose}
  for(const k of interpolated)f[k]=b[k]
  for(const k of angular)f[k]=b[k]
  return f
}
export function replayState(frames,t){
  let lo=0,hi=frames.length-1
  while(lo+1<hi){
    const i=(lo+hi)>>1
    if(frames[i].time<t)lo=i
    else hi=i
  }
  const a=frames[lo],b=frames[hi]
  // Never sweep the bike backwards through a wall during a recovery.
  if(a.crash&&!b.crash||b.s<a.s-.1)return environment({...t<b.time?a:b})
  const u=clamp((t-a.time)/Math.max(b.time-a.time,1e-10))
  const frame={...(u<.5?a:b),time:mix(a.time,b.time,u),finished:b.finished&&u>=1}
  for(const k of interpolated)frame[k]=mix(a[k],b[k],u)
  for(const k of angular)frame[k]=a[k]+wrap(b[k]-a[k])*u
  if(a.trick!==b.trick){
    frame.trickPhase=u<.5?a.trickPhase:b.trickPhase
    if(a.trick&&u<1&&b.catchPose?.name===a.trick&&t<b.catchPose.time){
      const c=b.catchPose
      frame.trick=a.trick
      frame.catchPose=null
      frame.trickPhase=mix(a.trickPhase,c.phase,clamp((frame.time-a.time)/(c.time-a.time)))
    }
  }
  return environment(frame)
}

export class Ride{
  constructor(line=0,section=0){
    this.line=line
    this.reset(section)
  }
  reset(section=0){
    const n=COURSES[this.line].sections.length
    this.index=clamp(Math.trunc(section)||0,0,n-1)
    const gate=this.index?checkpoints(this.line)[this.index]:{index:0,s:0,speed:0}
    const b=this.b=spawn(this.line,gate.s,gate.speed)
    this.frames=[capture(b)]
    this.gate=gate
    this.ticks=0
    this.air=0
    this.peak=gate.speed
    this.moment=null
    this.cues=[]
    return b
  }
  get section(){return this.b.nextSplit-1}
  retry(){return this.reset(this.section)}
  advance(input){
    const {b}=this
    if(b.finished)return []
    step(b,input,DT)
    const events=b.events
    this.ticks++
    if(this.ticks%2===0||events.length){
      const f=capture(b)
      this.frames.push(f)
    }
    this.peak=Math.max(this.peak,b.speed)
    for(const e of events){
      const cue={time:b.time,s:b.s,...e}
      this.cues.push(cue)
      if(e.type==='land'){
        this.air+=e.air
        if(e.grade!=='crash'&&(!this.moment||e.air>this.moment.air))this.moment=cue
      }
    }
    return events
  }
  simulate(seconds,options={}){
    const count=Math.round(seconds/DT)
    for(let i=0;i<count&&!this.b.finished;i++)this.advance(pilot(this.b,options))
    return this.b
  }
  result(){
    const {b,gate}=this
    return {line:this.line,time:b.time,finished:b.finished,crashes:b.crashes,brushes:b.brushes,
      partial:gate.index>0,start:gate.index,splits:b.splits.slice(),peak:this.peak,air:this.air,moment:this.moment}
  }
}
