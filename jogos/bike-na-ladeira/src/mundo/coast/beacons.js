import * as T from 'three'
import {random} from '../math.js'
import {skyLight} from '../light.js'

// Most distant windows are subpixel. Keep the average on the facades,
// then place a smaller number of intense sources using a soft point spread.
// The lamps, crane obstruction lights and channel beacon share this draw.
export function beacons(scene,clock){
  const common=[],detail=[]
  const color=new T.Color()
  const r=random(3860)
  function add(p,hue,strength=1,size=1,period=0,secondary=false){
    const queue=secondary?detail:common
    queue.push([p,hue,strength,size,period,r()])
  }
  function finish(){
    // In low detail the outer neighbourhoods keep only part of each
    // sector. Trim the matching windows without a second draw call.
    const positions=[],colors=[],bulbs=[]
    for(const [p,hue,strength,size,period,phase] of common.concat(detail)){
      positions.push(...p)
      color.setHex(hue).multiplyScalar(strength).toArray(colors,colors.length)
      bulbs.push(size,period,phase)
    }
    const low=common.length,all=low+detail.length
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('bulb',new T.Float32BufferAttribute(bulbs,3))
    const mat=new T.ShaderMaterial({
      uniforms:{time:clock,pixelScale:{value:1}},vertexColors:true,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      vertexShader:`
        attribute vec3 bulb;
        uniform float time,pixelScale;
        varying vec3 rgb;
        void main(){
          vec4 eye=modelViewMatrix*vec4(position,1.);
          float scale=projectionMatrix[1][1]/max(120.,-eye.z);
          float pulse=1.;
          if(bulb.y>0.){
            float lap=fract(bulb.z+time/bulb.y);
            float tick=min(lap,1.-lap);
            pulse=.137+.863*exp(-tick*tick*186.);
          }
          float bright=exp(-length(eye.xyz)*.000256);
          rgb=color*(bright*pulse);
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(bulb.x*(3.16+1740.*scale)*pixelScale,3.47,29.);
        }`,
      fragmentShader:`
        varying vec3 rgb;
        void main(){
          vec2 uv=gl_PointCoord-.5;
          float d=dot(uv,uv);
          float k=exp(-51.*d)+.139*exp(-15.*d);
          gl_FragColor=vec4(rgb,k*(1.-smoothstep(.15,.25,d)));
        }`
    })
    const lights=new T.Points(g,mat)
    lights.name='Hillside windows and harbour beacons'
    lights.renderOrder=907
    lights.visible=!!skyLight.dusk.value
    lights.onBeforeRender=renderer=>{
      const height=renderer.getRenderTarget()?.height||renderer.domElement.height
      mat.uniforms.pixelScale.value=T.MathUtils.clamp(Math.sqrt(height/568),.88,1.55)
    }
    scene.add(lights)
    return quality=>{
      lights.visible=!!skyLight.dusk.value
      g.setDrawRange(0,quality==='low'?low:all)
    }
  }
  return {add,finish}
}
