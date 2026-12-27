import * as T from 'three'
import {Batch} from '../mesh.js'
import {skyLight} from '../light.js'

// One lookup in a grid identifies the nearest light to a surface.
// Most cells are empty. The spacing of the poles is greater than the
// reach of a lamp, so the shader does not have to sum over sources.
export function lampGrid(lights){
  const cells=512,scale=3
  const table=new Float32Array(cells*cells*4)
  const distance=new Float32Array(cells*cells).fill(180)
  for(const {bulb:[x,y,z],globe,arm,pendant} of lights){
    if(arm||pendant)continue
    const a=Math.floor(x/scale)+256,b=Math.floor(z/scale)+256
    for(let t=b-5;t<=b+5;t++)for(let s=a-5;s<=a+5;s++){
      if(t<0||t>=cells||s<0||s>=cells)continue
      const i=t*cells+s
      const r=(x-(s-255.5)*scale)**2+(z-(t-255.5)*scale)**2
      if(r<distance[i]){
        table.set([x,y,z,globe?2:1],i*4)
        distance[i]=r
      }
    }
  }
  const map=new T.DataTexture(table,cells,cells,T.RGBAFormat,T.FloatType)
  map.needsUpdate=true
  return map
}

// The five-metre pole lamps have recessed bulbs. The plaza standards
// have frosted glass, and light the pavements on both sides.
export const lampShader=`
uniform highp sampler2D lampGrid;
vec3 streetLamp(vec3 p,vec3 n){
  vec4 lamp=texture2D(lampGrid,p.xz/1536.+.5);
  if(lamp.w==0.)return vec3(0.);
  vec3 toLamp=lamp.xyz-p;
  float r2=dot(toLamp,toLamp);
  float inverse=inversesqrt(.01+r2);
  float aim=toLamp.y*inverse;
  bool globe=lamp.w>1.5;
  float facing=max(0.,dot(toLamp,n)*inverse);
  float beam=globe?.61:smoothstep(.52,.98,aim);
  float fade=1.-smoothstep(25.,93.,r2);
  vec3 colour=globe?vec3(1.,.46,.15):vec3(1.,.57,.235);
  return colour*(beam*fade*(.06+facing)*14./(6.+r2));
}
`

export function streetLights(scene,lights){
  const group=new T.Group()
  group.name='Faroles'
  const glass=new Batch()
  const p=[],q=[],ids=[]
  for(const {bulb,bearing,globe,pendant} of lights){
    if(pendant){
      const [x,y,z]=bulb
      glass.rod([x,y-.01,z],[x,y+.01,z],.203,0xffffff,12,true)
    }else if(!globe)glass.box(bulb,.594,.05,.295,0xffffff,bearing)
    const i=p.length/3
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      p.push(...bulb)
      q.push(x,y,pendant?-1:globe?1:0)
    }
    ids.push(i,i+1,i+2,i,i+2,i+3)
  }
  const lit=new T.MeshBasicMaterial({color:new T.Color(3.4,1.8,.61),fog:false})
  glass.mesh(group,lit,'Bulbs',false,false)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('corner',new T.Float32BufferAttribute(q,3))
  g.setIndex(ids)
  const m=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute vec3 corner;
      varying vec4 glow;
      void main(){
        vec4 eye=viewMatrix*vec4(position,1.);
        float radius=1.58+.004*max(-eye.z,0.);
        float fade=1.-smoothstep(88.,154.,-eye.z);
        if(corner.z<0.){
          radius=.83;
          fade*=.76;
        }
        glow=vec4(corner.xy,max(0.,corner.z),fade);
        eye.xy+=corner.xy*radius;
        eye.z+=mix(.13,.32,glow.z);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec4 glow;
      void main(){
        float r2=dot(glow.xy,glow.xy);
        float peak=mix(.86*exp(-553.*r2),2.1*(1.-smoothstep(.018,.032,r2)),glow.z);
        float halo=exp(-9.1*r2)*.107+.4*exp(-52.*r2);
        vec3 light=peak*vec3(1.66,.97,.39)+halo*vec3(1.,.488,.186);
        gl_FragColor=vec4(light,glow.w);
      }`
  })
  const glow=new T.Mesh(g,m)
  glow.renderOrder=7
  group.add(glow)
  scene.add(group)
  const update=()=>{group.visible=!!skyLight.dusk.value}
  update()
  return {map:lampGrid(lights),update,count:lights.length}
}
