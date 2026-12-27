import * as T from 'three'
import {Batch} from '../mesh.js'
import {random} from '../math.js'
import {point} from '../route.js'
import {atmosphere} from './air.js'
import {skyLight} from '../light.js'

function bird(){
  const body=new Batch()
  // Leading edge, elbow and swept black primary tips. Model space faces -Z.
  const feather=[
    [.046,.034,-.13,.17],[.242,.081,-.159,.131],[.408,.134,-.198,.121],
    [.554,.11,-.107,.143],[.684,.069,.008,.185],[.86,.021,.189,.225]
  ]
  for(const side of [-1,1]){
    let a,b
    for(let i=0;i<feather.length;i++){
      const [x,y,f,t]=feather[i]
      const u=[side*x,y,f],v=[side*x,y,t]
      if(i)body.quad(a,b,v,u,i>3?0x202734:0xd4d8da)
      a=u;b=v
    }
    body.tri([0,0,.19],[0,.07,.395],[side*.12,.039,.385],0xefefe8)
  }
  body.rod([0,0,-.158],[0,-.015,.042],.071,0xe6e4da,6,false,.102)
  body.rod([0,-.015,.042],[0,.035,.286],.102,0xd8d7ce,6,false,.033)
  body.rod([0,.027,-.256],[0,0,-.158],.05,0xf8f4dd,5,false,.071)
  body.rod([0,.027,-.256],[0,.021,-.324],.034,0xe3a02b,4,false,.009)
  return body.geometry()
}

export function gulls(scene,line,clock){
  const centres=[],orbits=[],r=random(85592)
  function flock(s,offset,height,n,radius){
    const p=point(line,s,offset)
    const direction=r()<.5?-1:1
    const start=r()*6.28
    for(let i=0;i<n;i++){
      const u=radius*(.76+.37*r())
      centres.push(p.x+(r()-.5)*12,p.y+height+r()*6,p.z+(r()-.5)*12,u)
      orbits.push(start+i*.23,direction*(6+r()*3)/u,6.28*r(),.86+.32*r())
    }
  }
  flock(65,-5,23,4,16)
  flock(193,19,29,5,21)
  flock(311,-12,28,3,27)
  flock(695,-28,38,6,46)
  flock(1020,15,41,5,41)
  flock(1320,22,53,8,52)
  flock(1690,-54,55,11,47)
  const base=bird()
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',base.attributes.position)
  g.setAttribute('color',base.attributes.color)
  g.setIndex(base.index)
  g.setAttribute('centre',new T.InstancedBufferAttribute(new Float32Array(centres),4))
  g.setAttribute('orbit',new T.InstancedBufferAttribute(new Float32Array(orbits),4))
  g.instanceCount=centres.length/4
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:{...skyLight,time:clock},
    vertexShader:`
      attribute vec4 centre,orbit;
      varying vec3 paint;
      uniform float time;
      ${atmosphere}
      void main(){
        float a=orbit.x+time*orbit.y;
        vec2 u=vec2(cos(a),sin(a));
        vec3 p=position*orbit.w;
        float upper=abs(p.x);
        float power=smoothstep(.45,.93,sin(orbit.z+time*1.1));
        float wing=sin(time*19.+orbit.z);
        float tip=sin(time*19.+orbit.z-.68);
        p.y+=power*(wing*.63*min(.4,upper)+tip*.96*max(0.,upper-.4));
        p.y-=sign(orbit.y)*p.x*(.21+.12*sin(2.*a));
        p.x*=1.-power*.11*abs(wing);
        p.xz=mat2(-u.x,-u.y,u.y,-u.x)*p.xz*sign(orbit.y);
        vec3 q=centre.xyz+p;
        q.y+=sin(a*2.+orbit.z)*1.86+wing*.044*power;
        q.xz+=u*centre.w;
        float underside=smoothstep(-1.,1.,cameraPosition.y-q.y);
        vec3 light=mix(vec3(.094,.133,.189),vec3(.93,.94,.94),underside);
        if(dusk>.5)light=mix(vec3(.059,.039,.073),vec3(.81,.51,.297),underside);
        paint=air(color*light,q);
        gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
      }`,
    fragmentShader:`
      varying vec3 paint;
      void main(){gl_FragColor=vec4(paint,1.);}`
  })
  const m=new T.Mesh(g,mat)
  m.name='Gulls'
  m.frustumCulled=false
  m.renderOrder=201
  scene.add(m)
}
