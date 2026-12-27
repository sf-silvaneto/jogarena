import * as T from 'three'
import {edgeAt} from './edges.js'
import {bounds,point} from './route.js'
import {clamp,random,smooth} from './math.js'

// Analytic, short-lived particles. Origins live on the recorded contact,
// so scrubbing backwards across an impact replays the same flying chips.
// Camera-facing quads use velocity in eye space for the spark streaks.
const vertex=`
  attribute vec3 site;
  attribute vec3 travel;
  attribute vec4 particle;
  varying vec2 xy;
  varying vec3 ink;
  void main(){
    xy=position.xy;
    vec4 center=modelViewMatrix*vec4(site,1.);
    vec3 delta=mat3(modelViewMatrix)*travel;
    vec2 along=length(delta.xy)<.00001?vec2(1.,0.):normalize(delta.xy);
    vec2 across=vec2(-along.y,along.x);
    float size=particle.x;
    center.xy+=size*(position.x*along+position.y*across)+delta.xy*position.x;
    ink=particle.yzw;
    ink.x*=smoothstep(.09,.43,-center.z);
    gl_Position=projectionMatrix*center;
  }
`
const fragment=`
  varying vec2 xy;
  varying vec3 ink;
  float rand(vec2 p){
    vec3 q=fract(p.xyx*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(rand(i),rand(i+vec2(1,0)),u.x),mix(rand(i+vec2(0,1)),rand(i+vec2(1)),u.x),u.y);
  }
  void main(){
    float d=dot(xy,xy);
    if(d>=1.)discard;
    vec3 color;
    float alpha=ink.x;
    float shade=ink.z;
    if(ink.y<.5){
      // Daylit masonry or powdered earth. Disturb the density boundary.
      float n=noise(xy*3.+shade*87.)+.45*noise(xy*8.-shade*31.);
      color=mix(vec3(.49,.346,.218),vec3(.86,.812,.681),shade);
      alpha*=pow(1.-d,1.52)*smoothstep(.17,1.28,n);
    }else if(ink.y<1.5){
      float a=atan(xy.y,xy.x)+shade*7.;
      alpha*=1.-smoothstep(.41,.6,d+.125*sin(3.*a)+.08*sin(a*5.));
      color=mix(vec3(.032,.018,.015),vec3(.85,.73,.55),shade*shade);
    }else{
      color=mix(vec3(2.3,.28,.026),vec3(9.,4.1,.65),1.-smoothstep(.02,.55,d));
      alpha*=1.-smoothstep(.04,.95,d);
    }
    gl_FragColor=vec4(color,alpha);
    #include <colorspace_fragment>
  }
`
export function debris(scene){
  const maximum=344
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geo.setIndex([0,1,2,0,2,3])
  function stream(name,n){
    const a=new T.InstancedBufferAttribute(new Float32Array(maximum*n),n)
    a.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name,a)
    return a
  }
  const site=stream('site',3),travel=stream('travel',3),particle=stream('particle',4)
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false
  }))
  mesh.frustumCulled=false
  mesh.name='Kerb grit'
  mesh.visible=false
  mesh.renderOrder=7
  scene.add(mesh)
  const rng=random(62092)
  const seeds=Array.from({length:180},()=>Array.from({length:9},rng))
  let count=0
  function put(x,y,z,size,alpha,kind,tint,vx=0,vy=0,vz=0){
    if(alpha<.002||count===maximum)return
    site.setXYZ(count,x,y,z)
    travel.setXYZ(count,vx,vy,vz)
    particle.setXYZW(count++,size,alpha,kind,tint)
  }

  function wheelCloud(p,seconds,size,dirt){
    if(seconds<0||seconds>1.16)return
    for(let i=0;i<74;i++){
      const [a,b,c,d,e,f,g]=seeds[i]
      const t=seconds-a*.112
      if(t<0)continue
      const dx=b-.5,dz=c-.5
      const dust=i<31
      const u=t*size
      const y=dust?.08+u*(.18+d*.41):t*(.73+2.4*d-5.1*t)
      const age=t/(.34+.81*e)
      if(y<0||age>1)continue
      const radius=dust?.097+u*.49:.009+.022*g
      put(p.x+dx*(.31+u*4),p.y+y,p.z+dz*(.41+u*3.1),radius,
        (dust?.34:.8)*size*(1-age),dust?0:1,dirt?.31*f:f)
    }
  }
  function strike(b,h){
    const age=b.time-h.time
    if(age<0||age>1.8)return
    const {side,s,speed,hard}=h
    const {left,right,obstacle}=bounds(b.line,s)
    const out=side<0?left:right
    const p=point(b.line,s,out-side*.052)
    const startY=Math.max(p.y,h.y)+1.02+.33*Math.sin(h.pitch)
    const kind=edgeAt(b.line,s,side).kind
    const sparks=obstacle?['car','van'].includes(obstacle.kind):
      ['rail','crowd','deck','front','square','banner'].includes(kind)
    const cs=Math.cos(p.angle),sn=Math.sin(p.angle)
    // A narrowing lane catches the bar end from the side. Follow that
    // plane as the fragments leave it, instead of embedding them in paint.
    const bound=bounds(b.line,s+1.12)
    const plane=clamp(((side<0?bound.left:bound.right)-out)/1.12,-.37,.37)
    const force=clamp(.24+speed/17,.21,1.38)
    const speed0=hard?2:speed
    for(let i=0;i<(hard?170:92);i++){
      const [a,c,d,e,f,g,j,k,l]=seeds[i]
      const t=age-a*(hard?.091:.061)
      if(t<0)continue
      const spark=sparks&&i%5<=2
      const dust=!spark&&(i%4===1||!sparks&&i%4===2)
      const life=spark?.12+.31*k:dust?.36+.58*d:.22+.5*j
      const u=t/life
      if(u>=1)continue
      const forward=hard?(c-.32)*11:speed*(.42+.92*c)
      const across=side*(-.2-d*d*(hard?6.4:2.95))
      const rise=(e-.28)*(dust?2.3:7.6)*force
      const move=dust?t/(1+9*t):t
      const advance=.455+a*.061*speed0+move*forward
      const lateral=move*across+plane*advance
      const y=startY+(g-.5)*.082+rise*move-(dust?0:5*t*t)
      if(y<p.y-.35)continue
      const streak=spark?.008+f*.006:0
      const alpha=dust?.38:.98
      const radius=dust?.061+.39*t:spark?.003+l*.006:.004+l*l*.016
      const vx=forward-speed0
      put(p.x+cs*lateral+sn*advance,y,p.z+sn*lateral-cs*advance,radius,
        alpha*force*(1-u*u)*(dust?.72:1),spark?2:dust?0:1,f,streak*(cs*across+sn*vx),
        streak*(rise-10*t),streak*(sn*across-cs*vx))
    }
  }

  // Compact dust ribbon in soft ground and on a rear-wheel skid.
  function wake(b,dirt){
    const load=clamp((dirt?.57:0)+b.skid)*clamp(b.speed/12)
    if(load<.1)return
    const p=point(b.line,b.s-.64,b.x)
    const cs=Math.cos(b.heading),sn=Math.sin(b.heading)
    for(let i=0;i<49;i++){
      const [a,c,d,e,f,g,j]=seeds[i+28]
      const u=(a+b.time*(1.73+e*.87))%1
      const ds=b.speed*u*.396
      const w=(c-.5)*(.15+u*.68)
      const y=p.y+.051+u*(d*.49+.11)-ds*Math.sin(b.pitch)
      const dust=i<25
      put(p.x-w*cs-ds*sn,y,p.z-w*sn+ds*cs,dust?.067+u*.31:.006+.015*f,
        (dust?.37:.7)*load*(1-u)*(1-u),dust?0:1,dirt?g*.3:j)
    }
  }
  return (b,bike,cam)=>{
    count=0
    const dust=b.surface==='dirt'
    if(b.contact)strike(b,b.contact)
    if(b.crash){
      const origin=point(b.line,b.s,b.x)
      wheelCloud(origin,b.crashTime,.98,dust)
      wheelCloud(bike.impact(),b.crashTime-.46,1.13,dust)
    }else{
      const c=b.touchdown
      if(c&&b.time-c.time<1.16&&c.impact>2.5){
        wheelCloud(point(b.line,c.s,c.x),b.time-c.time,clamp(c.impact*.106),dust)
      }
      if(cam!=='helmet'&&b.grounded)wake(b,dust)
    }
    mesh.visible=count>0
    if(!count)return
    geo.instanceCount=count
    for(const a of [site,travel,particle]){
      a.clearUpdateRanges()
      a.addUpdateRange(0,count*a.itemSize)
      a.needsUpdate=true
    }
  }
}
