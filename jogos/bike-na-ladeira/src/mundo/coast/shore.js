// Water lies north (smaller Z) of this line. Within the supplied extract
// the rim follows the rail sidings beyond Avenida Errázuriz. The headlands
// and the curve of the far bay are scenery outside the surveyed district.
export const rim=[
  [-2120,-7200],[-1840,-4010],[-1320,-2690],[-1110,-2510],[-830,-2200],
  [-630,-1700],[-410,-1364],[-115,-1060],[40,-914],[180,-774],
  [560,-394],[690,-315],[840,-275],[1260,-221],[1580,-223],[1970,-286],
  [2280,-354],[2580,-482],[2880,-650],[3110,-970],[3430,-1490],
  [3600,-2060],[3660,-2620],[3980,-3170],[4060,-3660],
  [4530,-4030],[4650,-4580],[4820,-5270],[5170,-6220],[5400,-7200]
]
export function shore(x){
  if(x<=rim[0][0])return rim[0][1]
  for(let i=1;i<rim.length;i++){
    const [u,v]=rim[i]
    if(x<=u){
      const [a,b]=rim[i-1]
      return b+(v-b)*(x-a)/(u-a)
    }
  }
  return rim[rim.length-1][1]
}
const segments=rim.slice(1).map(([x,z],i)=>{
  const [a,b]=rim[i],u=x-a,v=z-b
  return {a,b,u,v,scale:1/(u*u+v*v)}
})

// Distance measured along the normal, so steep pieces of coast do not
// force the headlands up more abruptly than the open part of the bay.
export function inland(x,z){
  let best=Infinity
  for(const {a,b,u,v,scale} of segments){
    const i=x-a,j=z-b
    const t=Math.min(1,Math.max(0,(u*i+v*j)*scale))
    const d=(i-u*t)**2+(j-v*t)**2
    if(d<best)best=d
  }
  return (z<shore(x)?-1:1)*Math.sqrt(best)
}
