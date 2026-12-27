import {COURSES,angle} from './route.js'

// Suggested entrance speeds in km/h keyed by rounded distance to each bend.
// These are for a rider reacting to a warning, with time for the tyres to
// scrub speed on the way in. The automated rider instead regulates the
// bike continuously against the curvature limits in layout.js.
const entry=[
  {284:39,317:52,484:41,514:46,596:42,631:57,996:63,1106:57,1163:56,
    1227:48,1248:22,1256:35,1320:56,1469:54,1686:52},
  {320:41,430:32,459:28,467:29,498:32,561:41,585:63,668:51,856:45}
]

const notes=[]
export function corners(line){
  if(notes[line])return notes[line]
  const list=[]
  for(const [s,end,,v] of COURSES[line].turns){
    const a=angle(line,end)-angle(line,s),side=Math.sign(a)
    const last=list.at(-1)
    if(last&&s<last.end+3&&last.side===side){
      last.end=end
      last.arc+=a
      last.v=Math.min(v,last.v)
    }else list.push({s,end,side,v,arc:a})
  }
  const turns=list.filter(t=>Math.abs(t.arc)>.53||t.v<11)
  for(const t of turns){
    const key=Math.round(t.s)
    const reed=line===0&&(key===1248||key===1256)
    t.target=entry[line][key]/3.6
    t.decel=reed?6:7
    t.reaction=reed?.36:.28
    t.release=t.s+(t.end-t.s)*(reed?.65:.60)
  }
  return notes[line]=turns
}

export function launchCue(b,attack=false){
  const {line,s,speed}=b
  const lip=COURSES[line].jumps.find(j=>(j.advice||attack&&j.attackSpeed)&&
    j.s>s&&j.s-s<Math.max(25,2.54*speed))
  if(!lip?.attackSpeed)return lip
  // At Reed and Fischer finish the bend before suggesting a stair jump.
  const cue=turnCue(b)
  if(cue&&(cue.urgent||s<cue.current.release&&cue.current.s<lip.s))return
  return lip
}

function brake(t,v,s){
  // Use a reduced deceleration on the stair landings. Drop the signal
  // early enough that it does not flash back on while pedalling out.
  return s<=t.release&&v>t.target+.5&&
    (v*v-t.target*t.target)/(2*t.decel)+v*t.reaction>Math.max(0,t.s-s)
}

// Queue the next arrow on linked corners like Reed and Gálvez. Check
// both stopping distances and hold the lower target through the pair.
export function turnCue({line,s,speed:v}){
  const turns=corners(line),i=turns.findIndex(t=>s<t.end-1)
  if(i<0)return null
  const current=turns[i],after=turns[i+1],d=Math.max(0,current.s-s)
  if(d>Math.min(56,Math.max(21,v*2.85)))return null
  const next=after&&after.side!==current.side&&
    after.s-current.end<=Math.max(6,.95*current.v)?after:undefined
  return {current,next,d,urgent:brake(current,v,s)||!!(next&&brake(next,v,s)),
    target:next?Math.min(current.target,next.target):current.target}
}
