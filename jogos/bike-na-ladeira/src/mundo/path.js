import {ways,terrain} from './data/district.js'
import {clamp,mix,wrap} from './math.js'

const byId=new Map(ways.map(w=>[w.id,w]))
const hypot=Math.hypot
const distance=(p,q)=>hypot(q.x-p.x,q.z-p.z)
const direction=(p,q)=>Math.atan2(q.x-p.x,p.z-q.z)
export const resolution=4

export function elevation(x,z){
  const {x0,z0,step,cols,rows,heights:h}=terrain
  const u=clamp((x-x0)/step,0,cols-1.0000001),v=clamp((z-z0)/step,0,rows-1.0000001)
  const i=u|0,j=v|0
  return mix(mix(h[j][i],h[j][i+1],u-i),mix(h[j+1][i],h[j+1][i+1],u-i),v-j)
}

// Each graph leg is [OSM way, first node index, last node index]. Reverse
// legs use decreasing indices. Explicit triples are reconstructed links.
export function trace(itinerary){
  const nodes=[],legs=[]
  let prev
  for(const entry of itinerary){
    const [id,start,end]=entry
    const w=byId.get(id)
    if(!w)throw Error('Missing way '+id)
    const step=start>end?-1:1
    const leg={id,from:w.nodes[start],to:w.nodes[end],kind:w.kind,name:w.name||'',surface:w.surface||'',first:nodes.length,last:0}
    if(prev&&prev.id!==leg.from)throw Error('Disconnected ways at '+id+' '+start+' '+prev.id+' '+leg.from)
    if(prev)leg.first--
    for(let i=start;i!==end+step;i+=step){
      if(prev&&i===start)continue
      const [x,y,z]=w.pts[i]
      const p={id:w.nodes[i],x,y,z,way:id,index:i,raw:0}
      if(prev)p.raw=prev.raw+distance(prev,p)
      nodes.push(p)
      prev=p
    }
    leg.last=nodes.length-1
    legs.push(leg)
  }
  return {nodes,legs}
}

// Round the survey polyline at street junctions with circular fillets.
// Keep the cross-section normal continuous so barriers do not kink.
export function survey(trace,design){
  const {nodes,legs}=trace
  const pts=design(nodes,legs)
  const spans=[]
  let length=0
  let prev=pts[0],yaw=direction(prev,pts[1])
  function straight(q){
    const d=distance(prev,q)
    if(d>.001){
      yaw+=wrap(direction(prev,q)-yaw)
      spans.push({x:prev.x,z:prev.z,s:length,a:yaw,d,k:0})
      length+=d
    }
    prev=q
  }
  for(let i=1;i<pts.length-1;i++){
    const p=pts[i],q=pts[i+1]
    const a=direction(prev,p),turn=wrap(direction(p,q)-a)
    if(Math.abs(turn)<.0001){straight(p);continue}
    const ratio=Math.tan(Math.abs(turn)*.5)
    const trim=Math.min(p.trim||Math.max(8,16*ratio),distance(p,q)*(p.share||.49),distance(prev,p)*.995)
    const r=trim/ratio
    const start={x:p.x-trim*Math.sin(a),z:p.z+trim*Math.cos(a)}
    straight(start)
    const k=Math.sign(turn)/r,d=Math.abs(turn)*r
    spans.push({...start,s:length,a:yaw,d,k})
    length+=d
    yaw+=turn
    prev={x:p.x+trim*Math.sin(yaw),z:p.z-trim*Math.cos(yaw)}
  }
  straight(pts.at(-1))
  const finish=length
  const n=Math.ceil((finish+80)*resolution)+1
  const xx=new Float64Array(n),zz=new Float64Array(n),angles=new Float64Array(n)
  let j=0
  for(let i=0;i<n;i++){
    const s=i/resolution
    while(j+1<spans.length&&spans[j+1].s<=s)j++
    const {s:start,x,z,a,k}=spans[j],d=s-start,t=a+d*k
    xx[i]=x+(k?(Math.cos(a)-Math.cos(t))/k:d*Math.sin(a))
    zz[i]=z+(k?(Math.sin(a)-Math.sin(t))/k:-d*Math.cos(a))
    angles[i]=t
  }
  // Return a chainage for every original survey node, including those on the
  // inside of a rounded turn. This anchors the section labels and heights.
  let from=0
  for(const p of nodes){
    let min=Infinity,index=from
    for(let i=from;i<=Math.ceil(finish*resolution);i++){
      const d=(p.x-xx[i])**2+(p.z-zz[i])**2
      if(d<min){min=d;index=i}
    }
    p.s=index/resolution;p.offset=Math.sqrt(min)
    from=index
  }
  const route={nodes,legs,xx,zz,yaw:angles,spans,finish}
  for(const leg of legs){
    leg.s=nodes[leg.first].s
    leg.end=nodes[leg.last].s
  }
  return route
}
