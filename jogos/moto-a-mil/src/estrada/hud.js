import {FINISH,curvature} from './track.js'

export const speedText=(corner,apex=false)=>String(5*Math.round((apex?corner.minimum:corner.entry)*3.6/5))

// The approach and the bend can have very different speed targets.
// Keep the distance and the recommendation on the same point of the line.
export function cornerTarget(corner,s){
  if(s>=corner.apex)return {distance:'Exit'}
  const apex=s>=corner.turn
  const metres=(apex?corner.apex:corner.turn)-s
  // Slow the count at speed. Keep the last five metres visible until
  // the rider actually crosses the target.
  const distance=metres>100?10*Math.round(metres/10):5*Math.ceil(metres/5)
  return {apex,distance:distance+' m',speed:speedText(corner,apex)}
}

function forward(b){
  return Math.sqrt(Math.max(0,b.v*b.v-b.vx*b.vx))/Math.max(.25,1-curvature(b.s)*b.x)
}

// Time each rider past the same metre marks. Interpolate between marks so
// braking, a stationary player or a change of leader can't distort the gap.
export function raceTiming(race){
  const marks=new Map(race.riders.map(b=>[b,{s:b.s,at:new Float32Array(FINISH+1).fill(NaN)}]))
  let last=race.time
  return ()=>{
    const {time,player:p}=race
    const leading=p.position===1
    let next,left=false,right=false,closingLeft=false,closingRight=false
    for(const b of race.riders){
      const record=marks.get(b)
      const from=record.s
      for(let m=Math.max(0,Math.floor(from)+1);m<=b.s&&m<=FINISH;m++){
        record.at[m]=last+(time-last)*(m-from)/(b.s-from)
      }
      record.s=b.s
      if(b===p)continue
      // Use the official order even after riders have crossed the finish.
      if(leading){
        if(!next||b.position<next.position)next=b
      }else if(b.position<p.position&&(!next||b.position>next.position))next=b
      const dx=b.x-p.x,behind=p.s-b.s
      if(Math.abs(behind)<2.05&&Math.abs(dx)>.3){
        if(dx<0)left=true
        else right=true
      }else if(behind>=2.05&&behind<24&&Math.abs(dx)>.58){
        // Project the gap over the next .6 s, stopping the prediction
        // if braking brings the bikes back to matching speeds.
        const speed=forward(b)-forward(p),accel=b.accel-p.accel
        const horizon=accel<0?Math.min(.6,Math.max(0,-speed/accel)):.6
        const closing=speed+.5*accel*horizon
        if(closing<=2||behind>=2.05+horizon*closing)continue
        const until=Math.min(.25,(behind-2.05)/closing)
        if(Math.sign(dx)*(dx+until*(b.vx-p.vx))>.58){
          if(dx<0)closingLeft=true
          else closingRight=true
        }
      }
    }
    last=time
    const front=leading?p:next,back=leading?next:p
    const {at}=marks.get(front)
    const m=Math.floor(back.s)
    // On the grid no rider has passed the other bike's position yet.
    // Keep the interval in metres until the first shared timing mark.
    const metres=!Number.isFinite(at[m])
    let gap=front.s-back.s
    if(gap>0&&!metres){
      const end=front.s>=m+1?at[m+1]:time
      const fraction=(back.s-m)/Math.min(1,front.s-m)
      gap=time-at[m]-(end-at[m])*fraction
    }
    return {number:next.number,leading,gap:Math.max(0,gap),metres,left,right,closingLeft,closingRight}
  }
}
