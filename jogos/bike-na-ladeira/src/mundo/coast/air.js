import * as T from 'three'
import {skyLight,lightGLSL} from '../light.js'
import {random,clamp,mix,smooth} from '../math.js'
import {terrain} from '../data/district.js'

const halfX=(terrain.cols-1)*terrain.step*.5,halfZ=(terrain.rows-1)*terrain.step*.5
const middle=`vec2(${(terrain.x0+halfX).toFixed(2)},${(terrain.z0+halfZ).toFixed(2)})`
const extent=`vec2(${halfX.toFixed(2)},${halfZ.toFixed(2)})`

// Objects around the rim are kilometres out. A single bank of fog would
// bleach the whole bay. Keep the city haze near the coast and let a more
// distant, cooler layer separate the headlands.
export const atmosphere=`
  ${lightGLSL}
  vec3 air(vec3 rgb,vec3 pos) {
    vec3 eye=pos-cameraPosition;
    float range=length(eye);
    float depth=max(range-18.,0.)*.000235;
    float marine=1.-exp(-depth*(.35+depth*.92));
    float coast=smoothstep(1250.,3580.,range);
    float farAir=smoothstep(3700.,9300.,range);
    float height=1.-.19*coast*smoothstep(80.,430.,pos.y);
    float k=marine*height*(1.-.24*coast*(1.-farAir));
    vec3 localHaze=mix(vec3(.205,.306,.425),vec3(.417885,.56471,.806952),smoothstep(.12,1.13,depth));
    vec3 fog=mix(localHaze,vec3(.112,.165,.224),coast);
    fog=mix(fog,vec3(.161,.225,.298),farAir);
    if(dusk>.5){
      float facing=max(0.,dot(eye,solar)/max(.01,range));
      float forward=facing*facing;
      vec3 town=mix(vec3(.22,.146,.20),vec3(.54,.268,.195),smoothstep(.12,1.13,depth));
      vec3 rim=mix(vec3(.103,.069,.126),vec3(.239,.136,.169),farAir);
      // Match the street fog exactly along the edge of the survey.
      vec2 edge=abs(pos.xz-${middle})-${extent};
      float outer=smoothstep(0.,580.,max(edge.x,edge.y));
      fog=mix(town,rim,coast*outer)+vec3(.19,.073,.023)*forward*forward*outer;
      k=mix(marine,k,outer);
      farAir*=outer;
    }
    return mix(rgb,fog,min(.965,k+farAir*.105));
  }
  vec3 shade(vec3 norm){
    float diffuse=max(dot(norm,solar),0.);
    if(dusk>.5)return mix(vec3(.143,.071,.069),vec3(.074,.102,.207),norm.y*.5+.5)+diffuse*vec3(1.16,.611,.29);
    return mix(vec3(.18,.11,.09),vec3(.14,.23,.32),norm.y*.5+.5)+diffuse*vec3(1.24,1.127,1.018);
  }
`

// Three periodic wind bands. They move independently at the water surface,
// so even distant wavelets glint without crawling across the horizon.
function ripples(){
  const n=256,r=random(981)
  const data=new Uint8Array(n*n*4)
  for(let channel=0;channel<4;channel++){
    const m=[256,64,16,4][channel],h=m-1
    const samples=Float32Array.from({length:m*m},()=>r())
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=i*m/n,z=j*m/n,a=x|0,b=z|0
      const next=(a+1)&h,s=((b+1)&h)*m,t=b*m
      const u=smooth(0,1,x-a),v=smooth(0,1,z-b)
      const y=mix(mix(samples[t+a],samples[t+next],u),mix(samples[s+a],samples[s+next],u),v)
      data[(i+j*n)*4+channel]=Math.floor(y*255)
    }
  }
  const tex=new T.DataTexture(data,n,n,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipMapLinearFilter
  tex.needsUpdate=true
  return tex
}

// A narrow, irregular blue ridge is just visible in the marine layer north
// of the far shore. Store heights instead of a panorama to retain edge detail.
function ridges(){
  const n=2048,h=new Uint8Array(n*4)
  const r=random(4672)
  for(let row=0;row<3;row++){
    const y=new Float32Array(n)
    for(let freq=16;freq<1025;freq*=2){
      const q=Float32Array.from({length:freq},()=>r()-.5)
      for(let i=0;i<n;i++){
        const u=i*freq/n,v=u|0
        y[i]+=mix(q[v],q[(v+1)%freq],smooth(0,1,u-v))*(16/freq)**.68
      }
    }
    for(let i=0;i<n;i++){
      const bearing=(i/n-.5)*Math.PI*2
      const shore=smooth(-.17,.75,bearing-.12*row)
      const level=clamp((.71-row*.185+y[i]*.43)*shore)
      h[i*4+row]=Math.round(level*255)
    }
  }
  const tex=new T.DataTexture(h,n,1,T.RGBAFormat)
  tex.wrapS=T.RepeatWrapping
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}

// This triangle runs last. The streets, buildings, and even the lens's
// masked border have already written depth. Only open sky and sea are shaded.
export function skyAndSea(scene,clock,portMap){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const material=new T.ShaderMaterial({
    uniforms:{
      ...skyLight,time:clock,wave:{value:ripples()},ridge:{value:ridges()},port:{value:portMap}
    },
    depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=vec3((position.x+projectionMatrix[2][0])/projectionMatrix[0][0],
                 (position.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      uniform float time;
      uniform sampler2D wave,ridge,port;
      varying vec3 ray;
      ${atmosphere}
      // Rayleigh blue overhead, a rose belt opposite the sun, and peach
      // light scattered by the humid lower air over the port.
      vec3 sunset(vec3 d,float h,float sun){
        float warm=smoothstep(-.98,.84,dot(d.xz,normalize(solar.xz)));
        vec3 zenith=mix(vec3(.008,.012,.066),vec3(.018,.018,.098),warm);
        vec3 upper=mix(vec3(.073,.063,.171),vec3(.145,.074,.152),warm);
        vec3 belt=mix(vec3(.393,.137,.199),vec3(.748,.202,.115),warm);
        vec3 shore=mix(vec3(.491,.229,.221),vec3(1.198,.473,.162),warm);
        vec3 sky=mix(zenith,upper,exp(-2.61*h*h));
        sky=mix(sky,belt,exp(-10.25*h*h));
        sky=mix(sky,shore,exp(-h*12.));
        if(h<.42){
          // A little stratification in the suspended marine haze.
          // The texture wraps once about the horizon.
          vec2 uv=vec2(atan(d.x,-d.z)*.15915494,h*1.83+d.x*.077+d.z*.096+.4);
          vec2 layer=texture2D(wave,uv).bg;
          float haze=(dot(layer,vec2(.88,.12))-.5)*(1.-smoothstep(.018,.42,h));
          sky+=vec3(.05,.026,.015)*haze;
        }
        float a=sun-1.;
        sky+=vec3(.64,.223,.044)*exp(a*6.8);
        if(sun>.63){
          sky+=vec3(1.,.55,.206)*(.53*exp(a*35.)+.68*exp(a*157.)+.8*exp(a*1110.));
          sky+=vec3(6.,4.,1.44)*smoothstep(.999716,.999813,sun);
        }
        return sky;
      }
      vec3 sky(vec3 d,float height) {
        float sun=max(dot(d,solar),0.);
        float h=max(height,0.);
        vec3 base=vec3(0.);
        if(dusk>.5)base=sunset(d,h,sun);
        else{
          base=vec3(.002,.041,.155)+vec3(.052,.13,.24)*exp(-h*3.35)
                 + vec3(.209,.238,.099)*exp(-h*10.);
          base+=vec3(.107,.17,.26)*exp(5.5*(sun-1.));
          if(sun>.89) {
            base+=vec3(1.,.84,.65)*(.52*exp(85.*(sun-1.))+.88*exp(480.*(sun-1.)));
            base+=vec3(7.,6.,4.)*smoothstep(.99984,.999935,sun);
          }
        }
        if(height<.07) {
          float a=atan(d.x,-d.z)*.15915494+.5;
          vec3 peak=texture2D(ridge,vec2(a,.5)).rgb*.048;
          vec3 mask=smoothstep(vec3(-.0018),vec3(.0018),peak-height);
          float opacity=dot(mask,vec3(.12,.18,.21))*smoothstep(.0001,.004,peak.r);
          base=mix(base,dusk>.5?vec3(.158,.065,.136):vec3(.106,.157,.218),opacity);
        }
        return base;
      }
      vec3 water(vec3 d,float range) {
        vec2 p=cameraPosition.xz+d.xz*range;
        vec2 q=mat2(.8,.6,-.6,.8)*p;
        vec2 t=vec2(.0011,.0026)*time;
        vec4 a=texture2D(wave,q*vec2(.0017,.0045)+t);
        vec4 b=texture2D(wave,p*vec2(.0028,.0065)-t.yx);
        vec4 c=texture2D(wave,q*vec2(.00056,.0014)+.31*t);
        float broad=.46*a.a+.36*b.a+.18*c.b;
        float fine=.44*a.g+.36*b.g+.12*c.g+.08*a.r;
        float fresnel=smoothstep(550.,5150.,range);
        vec2 uv=(p-vec2(-1400.,-3500.))/vec2(5000.,3600.);
        vec2 jitter=vec2(a.g-b.g,b.r-c.g)*vec2(.0023,.0042);
        vec3 wharf=texture2D(port,uv+jitter).rgb;
        float shore=wharf.r*2.-1.;
        float strength=.45*(broad-.5)+.68*(fine-.5);
        float spray=texture2D(wave,q*vec2(.0017,.0034)-t*3.9).g;
        float glitter=smoothstep(.617,.724,.4*fine+.18*broad+.23*c.g+.19*spray);
        float toward=dot(normalize(d.xz),normalize(solar.xz));
        float facing=max(0.,toward);
        vec3 sea=vec3(0.);
        if(dusk>.5){
          // The sun sets over land. The reflected sky is visible from
          // the hills even where the headland hides the direct sun path.
          float warm=smoothstep(-.92,.77,toward);
          float grazing=exp(5.2*d.y);
          vec3 sky=mix(vec3(.126,.071,.135),vec3(.403,.124,.063),warm);
          sea=mix(vec3(.012,.027,.079),sky,(.26+.49*fresnel)*grazing);
          float western=smoothstep(-.66,.34,toward);
          sea+=vec3(.153,.064,.009)*western*grazing*(.42+.86*broad);
          sea=mix(sea,mix(vec3(.19,.098,.134),vec3(.541,.203,.086),warm),smoothstep(4650.,16750.,range));
          sea*=max(.04,1.+strength*1.41+min(0.,shore));
          float hull=max(0.,wharf.b-wharf.r);
          sea*=1.-hull*(1.-.42*strength);
          sea+=vec3(1.,.52,.348)*(max(0.,shore)+glitter*(.082+warm*.227));
          float lamp=max(0.,wharf.g-wharf.r)*max(0.,strength*1.93+.68*spray-.08);
          sea+=vec3(1.,.461,.126)*lamp;
          // Ripples interrupt the reflection. A low angle broadens the
          // column, while wind breaks the highlights into short flashes.
          if(facing>.72){
            float glint=exp((facing-1.)*158.);
            float facet=.52*fine+.21*spray+.27*broad;
            float fleck=smoothstep(.494,.68,facet);
            float shine=.144*exp((facing-1.)*21.)+glint*(.242+1.76*fleck+4.38*glitter);
            float shadow=smoothstep(.078,.61,.33*hull-shore);
            sea+=vec3(1.,.473,.109)*shine*(1.-.86*shadow);
          }
        }else{
          sea=mix(vec3(.022,.097,.169),vec3(.047,.09,.154),fresnel);
          sea=mix(sea,vec3(.107,.175,.235),smoothstep(3250.,15000.,range));
          sea*=max(.05,1.+strength+min(0.,shore));
          sea+=vec3(.62,.91,1.)*max(0.,shore);
          sea+=vec3(1.,.98,.91)*glitter*(.12+facing*facing*.97);
        }
        return sea;
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(cameraPosition.y,1.);
        float horizon=d.y+sqrt(h)*.000553;
        vec3 c;
        if(horizon<-.002)c=water(d,h/max(-d.y,.0001));
        else {
          c=sky(d,horizon);
          if(horizon<.002){
            vec3 edge=vec3(.107,.175,.235);
            if(dusk>.5){
              float warm=smoothstep(-.92,.77,dot(normalize(d.xz),normalize(solar.xz)));
              edge=mix(vec3(.19,.098,.134),vec3(.541,.203,.086),warm);
            }
            c=mix(edge,c,smoothstep(-.002,.002,horizon));
          }
        }
        gl_FragColor=vec4(c,1.);
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=900
  mesh.name='Pacific'
  scene.add(mesh)
}
