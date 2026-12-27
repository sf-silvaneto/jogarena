import * as T from 'three'
import {skyLight,lightGLSL} from './light.js'
import {lampShader} from './city/glow.js'
import {COURSES,point} from './route.js'

// Three scales share one sun direction. The district and course never move,
// so we render those depth textures once. The small map follows the wheels.
const sunDirection=skyLight.solar.value

export function createSun(scene) {
  const light=new T.DirectionalLight(0xfff3e6,3.91)
  light.castShadow=true
  light.shadow.mapSize.set(2048,2048)
  light.shadow.radius=.76
  Object.assign(light.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.1,far:140})
  light.shadow.normalBias=.012
  light.shadow.bias=-.00027
  const hemi=new T.HemisphereLight()
  scene.add(light,light.target,hemi)
  function refresh(){
    const late=skyLight.dusk.value
    light.color.set(late?0xffc089:0xfff3e6)
    light.intensity=late?3.65:3.91
    hemi.color.set(late?0xa2b3ff:0xc3deff)
    hemi.groundColor.set(late?0xeaa196:0xffc5ac)
    hemi.intensity=late?.61:.80
  }
  refresh()
  return {
    light,refresh,
    detail(quality){
      const size=quality==='high'?2048:quality==='low'?1024:1536
      const shadow=light.shadow
      if(size===shadow.mapSize.x)return
      shadow.map?.dispose()
      shadow.map=null
      shadow.mapSize.set(size,size)
      shadow.normalBias=.012*2048/size
      shadow.needsUpdate=true
    },
    follow(root){
      light.target.position.copy(root.position)
      light.position.copy(root.position).addScaledVector(sunDirection,69)
    }
  }
}

function depthPass(renderer,world,center,halfWidth,halfHeight,range,res,rows=res) {
  const cam=new T.OrthographicCamera(-halfWidth,halfWidth,halfHeight,-halfHeight,.5,range*2)
  cam.position.copy(center).addScaledVector(sunDirection,range)
  cam.lookAt(center)
  cam.updateMatrixWorld()
  const matrix=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  const depth=new T.DepthTexture(res,rows,T.UnsignedIntType)
  depth.compareFunction=T.LessEqualCompare
  depth.magFilter=depth.minFilter=T.LinearFilter
  const rt=new T.WebGLRenderTarget(res,rows,{format:T.RedFormat,depthTexture:depth})
  renderer.setRenderTarget(rt)
  renderer.render(world,cam)
  renderer.setRenderTarget(null)
  return {matrix,target:rt}
}

const farLight=`
varying vec3 sunWorld;
uniform highp sampler2DShadow courseShade;
uniform highp sampler2DShadow horizonShade;
uniform mat4 courseMatrix,horizonMatrix;
uniform vec4 doorAxis;
uniform vec2 doorOrigin;
vec3 homeLight(){
  vec2 d=sunWorld.xz-doorOrigin;
  float u=dot(d,doorAxis.xy);
  float v=dot(d,vec2(-doorAxis.y,doorAxis.x));
  float w=abs(sunWorld.y-doorAxis.z-1.45);
  float room=smoothstep(-.4,3.1,min(u,doorAxis.w-u))*(1.-smoothstep(3.72,4.6,abs(v)))*(1.-smoothstep(1.52,1.78,w));
  vec3 light=mix(vec3(1.),vec3(.146,.116,.11),room);
  if(room>.0&&dusk>.5){
    bool hall=doorAxis.w>18.;
    float at=hall?1.94+3.518*round((u-1.94)/3.518):(v>0.?3.05:6.71);
    float x=hall?2.79:(v>0.?2.61:2.86);
    float drop=doorAxis.z+(hall?3.04:2.37)-sunWorld.y;
    vec2 ray=vec2(u-at,abs(v)-x);
    float reach=max(drop,0.);
    float d2=dot(ray,ray);
    float falloff=(1.-smoothstep(.07,.25+reach*.89,d2))*smoothstep(-.04,.43,drop);
    light+=vec3(2.64,1.26,.32)*room*falloff/(.86+reach*reach*.65);
  }
  return light;
}
float skyVisibility(){
  vec3 p=(courseMatrix*vec4(sunWorld,1.)).xyz;
  vec3 q=(horizonMatrix*vec4(sunWorld,1.)).xyz;
  float close=1.-smoothstep(.89,.995,max(abs(p.x),abs(p.y)));
  float distant=1.-smoothstep(.87,.996,max(abs(q.x),abs(q.y)));
  vec3 dir=solar;
  vec3 n=normalize(cross(dFdx(sunWorld),dFdy(sunWorld)));
  float slope=1.-abs(dot(n,dir));
  float f=texture(horizonShade,q*.5+vec3(.5,.5,.5-.00015-.00055*slope*slope));
  // Use the moving high resolution map in the foreground.
  float range=distance(sunWorld,cameraPosition);
  float bias=.000062+.00031*slope*slope+.00018*smoothstep(105.,620.,range);
  float m=texture(courseShade,p*.5+vec3(.5,.5,.5-bias));
  return mix(1.,mix(mix(1.,f,distant),m,close),smoothstep(8.,13.,range));
}
`

// At sunset the course runs nearly parallel to the beam. The
// horizontal axis of the depth image now spans most of the map.
export function shadowBounds(line,late){
  if(late)return {
    center:line?new T.Vector3(-25,67,-418):new T.Vector3(-105,122,227),
    halfWidth:line?443:497,halfHeight:line?147:192
  }
  return {
    center:line?new T.Vector3(-26,57,-398):new T.Vector3(-86,128,252),
    halfWidth:line?316:267,halfHeight:line?439:548
  }
}
export function bakeSun(renderer,scene,quality='high',rider,line=0,shade,lamps) {
  const materials=new Set()
  const casters=new Map()
  const world=new T.Scene()
  // Freeze the original, complete set of caster indices. Changing quality
  // after a run must not bake the camera's current LOD and culling choices.
  // Shadows reuse the uploaded buffers. No second copy of the hillside.
  scene.updateMatrixWorld(true)
  function caster(map=null){
    if(!casters.has(map))casters.set(map,new T.MeshDepthMaterial({
      side:T.DoubleSide,colorWrite:false,map,alphaTest:map?.25:0
    }))
    return casters.get(map)
  }
  scene.traverse(obj=>{
    const mat=obj.material
    if(!obj.isMesh||mat.isShaderMaterial||mat.transparent)return
    if(mat.isMeshLambertMaterial||mat.isMeshPhongMaterial)materials.add(mat)
    if(!obj.visible||!obj.castShadow||obj.isInstancedMesh)return
    const g=new T.BufferGeometry()
    g.setIndex(obj.geometry.index)
    for(const name of ['position','uv']){
      const attr=obj.geometry.attributes[name]
      if(attr)g.setAttribute(name,attr)
    }
    const clone=new T.Mesh(g,caster(mat.alphaTest>.1?mat.map:null))
    clone.matrixAutoUpdate=false
    clone.matrix.copy(obj.matrixWorld)
    world.add(clone)
  })
  const people=shade&&new T.Mesh(shade(sunDirection),caster())
  if(people)world.add(people)
  const home=COURSES[line].house
  const a=point(line,home?.s||0),b=point(line,home?.end||1)
  const length=Math.hypot(b.x-a.x,b.z-a.z)
  const uniforms={lampGrid:{value:lamps.map},courseShade:{},courseMatrix:{},horizonShade:{},horizonMatrix:{},
    doorAxis:{value:new T.Vector4((b.x-a.x)/length,(b.z-a.z)/length,a.y,home?length:-30)},
    doorOrigin:{value:new T.Vector2(a.x,a.z)}}
  let face,mountains,res,late=skyLight.dusk.value
  function detail(setting){
    const size=Math.min(setting==='high'?4096:2048,renderer.capabilities.maxTextureSize)
    if(late!==skyLight.dusk.value){
      res=0
      late=skyLight.dusk.value
      if(people){
        people.geometry.dispose()
        people.geometry=shade(sunDirection)
      }
    }
    if(res===size)return
    res=size
    face?.target.dispose()
    mountains?.target.dispose()
    renderer.shadowMap.enabled=false
    try{
      mountains=depthPass(renderer,world,new T.Vector3(-98,127,4),1330,1240,2200,res*.75)
      const {center,halfWidth,halfHeight}=shadowBounds(line,late)
      face=depthPass(renderer,world,center,halfWidth,halfHeight,840,late?res:res/2,late?res/2:res)
      uniforms.horizonShade.value=mountains.target.depthTexture
      uniforms.horizonMatrix.value=mountains.matrix
      uniforms.courseShade.value=face.target.depthTexture
      uniforms.courseMatrix.value=face.matrix
    }finally{
      renderer.shadowMap.enabled=true
      renderer.setRenderTarget(null)
    }
  }
  detail(quality)
  function release(){
    face?.target.dispose()
    mountains?.target.dispose()
    face=mountains=undefined
    res=0
    lamps.map.dispose()
    for(const mesh of world.children)mesh.geometry.dispose()
    for(const mat of casters.values())mat.dispose()
  }
  // The rider receives hill shadows, but is absent from both
  // static depth passes. A third moving map handles self-shadow.
  rider?.traverse(obj=>{
    if(obj.isMesh&&obj.material.isMeshStandardMaterial)materials.add(obj.material)
  })
  for(const mat of materials) {
    const apply=mat.onBeforeCompile.bind(mat)
    const key=mat.customProgramCacheKey()+'-sun'
    mat.customProgramCacheKey=()=>key
    mat.onBeforeCompile=(shader,renderer)=>{
      apply(shader,renderer)
      Object.assign(shader.uniforms,uniforms,skyLight)
      shader.vertexShader=lightGLSL+'varying vec3 sunWorld;\n'+shader.vertexShader
        .replace('#include <project_vertex>','#include <project_vertex>\nsunWorld=cameraPosition+mvPosition.xyz*mat3(viewMatrix);')
      shader.fragmentShader=lightGLSL+lampShader+farLight+shader.fragmentShader
        .replace('#include <fog_fragment>',`
          #ifdef USE_FOG
            float radius=distance(cameraPosition,sunWorld);
            float depth=max(radius-18.,0.)*.000235;
            float attenuate=1.-exp(-depth*(.35+depth*.92));
            vec3 seaHaze=mix(mix(vec3(.205,.306,.425),vec3(.22,.146,.20),dusk),fogColor,smoothstep(.12,1.13,depth));
            gl_FragColor.rgb=mix(gl_FragColor.rgb,seaHaze,attenuate);
          #endif
        `)
        .replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          float exposure=skyVisibility();
          reflectedLight.directDiffuse*=exposure;
          reflectedLight.directSpecular*=exposure;
          if(dusk>.5)reflectedLight.indirectDiffuse+=diffuseColor.rgb*streetLamp(sunWorld,normal*mat3(viewMatrix));
          reflectedLight.indirectDiffuse*=homeLight();`)
    }
  }
  return {
    dispose(){release();world.clear()},
    detail,release,get resolution(){return res}
  }
}
