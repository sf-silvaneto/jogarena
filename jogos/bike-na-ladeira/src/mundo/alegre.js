import {trace,survey} from './path.js'

// Second race, linked all the way from Montt to the harbour side of the
// square, via the narrow upper streets and the dogleg into Gálvez.
export const itinerary=[
  [23617670,11,0],[23617667,3,0],[386734912,6,2],[25480624,2,0],
  [23699613,1,0],[23699743,11,5],[25562344,0,1],[983355343,0,1],
  [23704826,9,20],[23699437,8,0],[1174675747,1,0],[551999607,0,7]
]
export const alegre=survey(trace(itinerary),n=>{
  const at=(i,trim,share)=>({...n[i],trim,share})
  // Markers occupy opposite sides of the cobbled street around Galos,
  // and the riding deck in Prat runs between the parked vehicles.
  const rail=(a,b,t,d,trim=11)=>{
    const dx=n[b].x-n[a].x,dz=n[b].z-n[a].z,r=d/Math.hypot(dx,dz)
    return {x:n[a].x+t*dx-r*dz,z:n[a].z+t*dz+r*dx,trim}
  }
  return [n[0],n[1],rail(1,4,.51,2),rail(1,4,.73,-1.8),n[6],n[9],
    n[14],at(18,10),n[20],at(21,8.1,.69),
    at(23,6.5,.55),at(24,6.2,.47),n[25],at(26,4,.35),at(27,8.5),
    at(29,10,.58),at(33,10,.57),at(34,6,.56),
    at(36,10,.73),at(40,9.5),n[43],
    rail(43,45,.44,1.85,11),rail(43,45,.75,-1.7,10),
    n[46],at(48,9),at(49,10),n[52],n[56]]
})
