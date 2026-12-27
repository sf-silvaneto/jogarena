import * as T from 'three'
import {COURSES,angle,width} from '../route.js'
import {at,local} from '../mesh.js'
import {random} from '../math.js'
import {red,sun,sea,cream,navy,steel,black,both} from './signs.js'

// Worn box-junction paint on the square. Draw across the paving joints,
// then lift off chips and scuffs, especially in the four wheel tracks.
function crossing(scene,p,a){
  const canvas=document.createElement('canvas')
  canvas.width=640
  canvas.height=1280
  const c=canvas.getContext('2d'),rand=random(90703)
  c.strokeStyle='#cc982b'
  c.lineWidth=8
  c.strokeRect(10,10,620,1260)
  c.beginPath()
  for(let y=-724;y<=2004;y+=248){
    c.moveTo(10,y)
    c.lineTo(630,y+620)
    c.moveTo(10,y)
    c.lineTo(630,y-620)
  }
  // Clip the two sets of diagonals cleanly inside the painted rectangle.
  c.stroke()
  c.clearRect(0,0,640,6)
  c.clearRect(0,1274,640,6)
  c.globalCompositeOperation='destination-out'
  c.fillStyle='#000'
  for(let i=0;i<11378;i++){
    const track=i%4
    const x=rand()<.53?track*121+126+51*(rand()-.5):rand()*640
    const y=rand()*1280
    const d=.51+rand()**4*8.1
    c.globalAlpha=.31+rand()*.69
    c.fillRect(x,y,d,d*(.81+2.7*rand()))
  }
  const map=new T.CanvasTexture(canvas)
  map.name='Plaza junction paint'
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const mat=new T.MeshLambertMaterial({map,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const mesh=new T.Mesh(new T.PlaneGeometry(9.8,19.6),mat)
  mesh.name='Faded markings'
  mesh.receiveShadow=true
  mesh.rotation.set(-Math.PI*.5,-a,0,'YXZ')
  mesh.position.fromArray(p(0,.005,-14.9))
  scene.add(mesh)
  return mesh
}

// A pair of paper bursts fires beyond the beam. Integrate the initial
// velocity and gravity with linear drag so the same elapsed time gives
// the same flight in the live run and a replay. All slips share one draw.
export function celebration(scene,line,m){
  const s=COURSES[line].finish
  const a=angle(line,s),p=local(at(line,s),a)
  const junction=crossing(scene,p,a)
  const stations=[10.6,18.38]
  for(const d of stations)for(const side of both){
    const x=(width(line,s+d)*.5+.163)*side
    m.rod(p(x,0,-d),p(x,2.085,-d),.039,steel,6)
    m.rod(p(x+.178*side,1.847,-d),p(x-.092*side,2.186,-d),.125,black,8,true)
    m.rod(p(x+.021*side,2.044,-d),p(x-.043*side,2.127,-d),.129,red,8,true)
  }
  const count=744,rand=random(835012)
  const pos=[],vel=[],color=[],start=[],ids=[]
  const palette=[red,sea,sun,cream,red,sun,cream,navy].map(c=>new T.Color(c))
  for(let i=0;i<count;i++){
    const side=i%2?1:-1,burst=(i>>1)%2
    const d=stations[burst]
    const x=side*(width(line,s+d)*.5+.07)
    const launch=[x,2.19,-d,burst*.289+rand()*.14]
    const velocity=[-side*(6.3+rand()*8.97),1.2+8.5*rand(),-2.8+rand()*5.9,rand()*6.284]
    const col=palette[Math.floor(rand()*palette.length)]
    const h=.015+rand()*.012,w=.036+rand()*.034
    // Solve the ground intersection once. Freeze each slip independently
    // on impact so the ground remains still when the camera comes to rest.
    let lo=0,hi=4
    for(let j=0;j<12;j++){
      const t=(lo+hi)*.5
      const travel=(1-Math.exp(-1.29*t))/1.29
      if(launch[1]+velocity[1]*travel+9.81/1.29*(travel-t)>.021)lo=t
      else hi=t
    }
    for(const [j,k] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(j*w,k*h,hi)
      vel.push(...velocity)
      start.push(...launch)
      color.push(col.r,col.g,col.b)
    }
    const n=i*4
    ids.push(n,n+1,n+2,n,n+2,n+3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('velocity',new T.Float32BufferAttribute(vel,4))
  geo.setAttribute('emitter',new T.Float32BufferAttribute(start,4))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.setIndex(ids)
  const clock={value:0}
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.burstTime=clock
    shader.vertexShader='uniform float burstTime; attribute vec4 velocity; attribute vec4 emitter;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        float age=burstTime-emitter.w;
        float t=clamp(age,0.,position.z);
        float phase=velocity.w;
        float spin=(6.+phase*1.7)*t+phase;
        float roll=2.*phase+13.*t;
        float x=cos(spin)*position.x-sin(spin)*position.y;
        float y=sin(spin)*position.x+cos(spin)*position.y;
        float drag=1.29;
        float travel=(1.-exp(-t*drag))/drag;
        vec3 centre=emitter.xyz+velocity.xyz*travel;
        centre.y+=(9.81/drag)*(travel-t);
        float loft=smoothstep(.025,.16,centre.y);
        centre.y=max(.021,centre.y);
        centre.xz+=loft*t*.216*vec2(sin(spin*.66),cos(roll*.4));
        vec3 transformed=centre;
        if(age>0.){
          vec3 world=(modelMatrix*vec4(centre,1.)).xyz;
          float size=smoothstep(.21,.97,distance(cameraPosition,world));
          transformed+=size*vec3(x,y*sin(roll)*loft,y*cos(roll*loft));
        }
      `)
  }
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Paper streamers'
  mesh.position.fromArray(p(0,0,0))
  mesh.rotation.y=-a
  mesh.frustumCulled=false
  mesh.visible=false
  scene.add(mesh)
  return (b,quality)=>{
    junction.visible=b.s>s-145
    mesh.visible=!!(b.finished&&b.runout>0&&b.s>s-1)
    if(!mesh.visible)return
    clock.value=b.runout
    geo.setDrawRange(0,6*(quality==='low'?216:quality==='balanced'?448:count))
  }
}

