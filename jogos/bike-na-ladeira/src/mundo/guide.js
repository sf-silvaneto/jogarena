import * as T from 'three'
import {COURSES,point,gapAt,height,bounds} from './route.js'
import {aim} from './dynamics.js'
import {launchCue,turnCue} from './notes.js'
import {clamp} from './math.js'

// Follow the street. On stairs ride the plane across two tread noses,
// keeping a continuous tip even when the camera sees across the drop.
export function createGuide(scene,line){
  const main=path(scene,line,false),cut=path(scene,line,true)
  return (b,enabled,attack)=>{
    main(b,enabled&&!attack)
    cut(b,enabled&&attack)
  }
}

function path(scene,line,attack){
  const c=COURSES[line],p=[],uv=[],station=[],indices=[],strips=[]
  for(let s=3;s<c.finish-3;s+=3.94){
    if(gapAt(line,s+.6)||gapAt(line,s-.6))continue
    if(attack&&c.jumps.some(j=>j.side&&s+.6>j.s&&s-.6<j.s+j.span))continue
    const flight=c.stairs.find(f=>s>=f.s&&s<f.end)
    const run=flight?(flight.end-flight.s)/flight.count:0
    const top=flight?Math.max(0,Math.min(flight.count-2,Math.round((s-flight.s)/run)-1))*run+flight.s:0
    const centre=flight?top+run:s
    const {left,right}=bounds(line,centre)
    const x=clamp(aim(line,centre,{fast:attack}),left+.405,right-.405)
    const half=Math.min(x-left-.058,right-x-.058,flight?.49:.54)
    strips.push({s,first:indices.length})
    const lift=flight?Math.max(0,height(line,top)-height(line,top+run)):0
    // More samples across the width keep the ink on the 115 mm kerb.
    const cols=attack?9:3
    const vertex=(t,v,i,connect)=>{
      const dx=i*2/(cols-1)-1,u=x+dx*half,a=point(line,t,u)
      const k=p.length/3
      p.push(a.x,a.y+lift+.04,a.z)
      station.push(s)
      uv.push(dx,v)
      if(i&&connect)indices.push(k-cols-1,k-cols,k,k,k-1,k-cols-1)
    }
    for(let j=0;j<=4;j++)for(let i=0;i<cols;i++)
      vertex(centre+(j-2)*(flight?run*.48:.265),j*.25,i,j)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('stationAt',new T.Float32BufferAttribute(station,1))
  g.setIndex(indices)
  const ink=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{warning:{value:0},station:{value:0}},
    vertexShader:`
      uniform float station;
      attribute float stationAt;
      varying vec2 coord;
      varying float distanceAhead;
      void main(){
        coord=uv;
        distanceAhead=stationAt-station;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float warning;
      varying vec2 coord;
      varying float distanceAhead;
      void main(){
        vec3 color=warning>1.5?vec3(2.08,.054,.008):
          warning>.5?vec3(1.58,.69,.02):vec3(.002,1.22,.98);
        float x=abs(coord.x);
        float y=abs(coord.y-.765+.56*x);
        float sd=max(y-.148,x-.886);
        float aa=max(.006,.58*fwidth(sd));
        float fade=smoothstep(1.84,4.4,distanceAhead)*(1.-smoothstep(18.,30.,distanceAhead));
        float alpha=(1.-smoothstep(.076-aa,.076+aa,sd))*fade;
        float inner=1.-smoothstep(-.04-aa,-.04+aa,sd);
        gl_FragColor=vec4(mix(vec3(.004,.014,.033),color,inner),alpha*.98);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(g,ink)
  mesh.name=attack?'Attack guide':'Course guide'
  mesh.visible=false
  function update(b,enabled){
    mesh.visible=enabled&&line===b.line&&!b.crash&&!b.finished
    if(!mesh.visible)return
    const begin=strips.findIndex(row=>row.s>b.s+1)
    if(begin<0){mesh.visible=false;return}
    let last=begin
    while(last<strips.length&&strips[last].s<b.s+31)last++
    const first=strips[begin].first
    g.setDrawRange(first,(strips[last]?.first??indices.length)-first)
    ink.uniforms.station.value=b.s
    const cue=!launchCue(b,attack)&&turnCue(b)
    ink.uniforms.warning.value=cue?(cue.urgent?2:cue.d>0?1:0):0
  }
  scene.add(mesh)
  return update
}
