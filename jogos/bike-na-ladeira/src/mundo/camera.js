import {visualLean} from './bike.js'
import * as T from 'three'
import {clamp,smooth,wrap,mix} from './math.js'
import {COURSES,height,point,bounds,grade,angle} from './route.js'
import {chassisYaw} from './dynamics.js'
import {occlusion,depthShade} from './occlusion.js'
import {lensMask} from './lensMask.js'

const target=new T.Vector3(), anchor=new T.Vector3()
const rad=180/Math.PI
export const optics={y:1.567,z:-.168,pitch:.486,warp:.344,fov:106,lean:-.062,boost:3,turn:.157,gaze:1,visor:1,ao:1}
const vibration={concrete:.69,asphalt:.6,wood:1.22,dirt:1.58,cobble:2.5,roof:1.3,stairs:5.1}

// Track the open side before the eye reaches a parked vehicle or a post.
// A narrow jamb needs an earlier, two-sided correction. Interpolate in
// course space rather than easing last frame's camera so replay seeks agree.
export function followOffset(b,d){
  const {s,line,x}=b
  let lateral=x*.79
  for(const o of COURSES[line].obstacles){
    if(o.s>s+3.5)break
    if(s>o.end+d+3)continue
    const weight=smooth(o.s-3.5,o.s+.19,s)*smooth(o.end+d+3,o.end+d-.12,s)
    if(o.side&&x*o.side<0)continue
    const oppose=o.side?.46:1.26
    let shift=clamp(x*oppose,-1.22,1.22)
    if(!o.side){
      const atDoor=smooth(o.s-2.5,o.s-.37,s-d)*smooth(o.end+1.56,o.end+.4,s-d)
      shift*=1-.94*atDoor
    }
    lateral=mix(lateral,-shift,weight)
  }
  const {left,right}=bounds(line,s-d)
  return clamp(lateral,left+.28,right-.28)
}

// Camera headroom over the rear wheel. Sills, projecting balconies,
// overhead gates and the gallery roof are fixed in course space.
// Ramp continuously into a low pass before each obstruction. Keeping
// the envelope independent of steering avoids dollying on a swerve.
const ceilings=[
  [[0,14],[108,141],[267,276,0.55],[290,300,0.34],[308,317,0.12],[498,518,0.36],[1035,1047,0.4],[1144,1154,0.53],[1195,1205,0.39],[1262,1275,0.36],[1304,1318,0.24],[1462,1473,0.53],[1652,1676,0.24]],
  [[0,14],[176,188,0.53],[305,316,0.38],[345,378],[396,410,0.3],[436,504,0],[570,585,0.26],[692,703,0.37],[821,836,0.51]]
]
function chaseHeight({line,s}){
  let m=1
  for(const [a,z,low=0] of ceilings[line]){
    if(a>s+18)break
    if(z+18<s)continue
    m=Math.min(m,mix(low,1,smooth(0,18,Math.max(a-s,s-z))))
  }
  return 1.04*m
}

export function pose(camera,bike,b,view,distortion=1,shakeOn=true) {
  const helmet=view==='helmet'&&!b.crash
  const settled=smooth(0,.18,b.crashTime)
  const {line:l,s,x}=b
  const pitch=settled?b.pitch+wrap(Math.atan(grade(l,s,x,b.heading))-b.pitch)*settled:b.pitch
  const yaw=chassisYaw(b)
  const roll=visualLean(b)*(1-settled)
  const p=point(l,s,x)
  anchor.set(p.x,b.y+.017,p.z)
  bike.root.position.copy(anchor)
  bike.root.rotation.set(pitch,-yaw,-roll,'YXZ')
  if(!b.grounded){
    const h=.86*smooth(.01,.18,b.airTime)*smooth(.02,.52,b.airHeight)
    bike.root.position.y+=h
    bike.root.position.sub(target.set(0,h,0).applyQuaternion(bike.root.quaternion))
  }
  bike.update(roll===b.lean?b:{...b,lean:roll},helmet)
  const v=clamp(b.speed/25)
  const shakeLevel=b.grounded?v*(vibration[b.surface]||.9)*(1-.48*b.light)+b.scrape*3:.018
  const t=b.time, shake=Number(shakeOn)*shakeLevel*(.005*Math.sin(t*71)+.002*Math.sin(t*154)+.0028*Math.cos(t*98))
  let fov,warp
  if(helmet){
    const steep=smooth(.08,.75,-Math.sin(b.bodyPitch))
    const gaze=optics.gaze*b.gaze
    const load=b.crouch||0
    // Brace shortly before touchdown. On a hard landing the fork can
    // use its full travel a frame before compression reaches the rider.
    const brace=b.grounded?
      (b.touchdown?smooth(.135,0,t-b.touchdown.time)*smooth(1.5,6.5,b.touchdown.impact):0):
      smooth(.16,.005,b.airHeight/Math.max(1,-b.vy))*smooth(.22,.6,b.airTime)*smooth(2,6,-b.vy)
    const squat=Math.min(.204,.098*b.preload+.056*b.compression+.194*load+.074*brace)
    // The head comes forward over the crown in a straight sprint. Sit
    // back as the bike leans so the inside hand stays in the lens.
    camera.position.set(.012*Math.sin(t*4.7)*v+optics.lean*roll,optics.y-squat+shake,optics.z+.071*steep-.064*b.shift+.44*gaze+.067*load+.066*brace+optics.turn*Math.abs(roll))
    camera.position.applyQuaternion(bike.root.quaternion).add(bike.root.position)
    const {left,right}=bounds(l,s),sn=Math.sin(p.angle),cs=Math.cos(p.angle)
    const off=(camera.position.x-p.x)*cs+(camera.position.z-p.z)*sn
    const slide=clamp(x+off,left+.17,right-.17)-x-off
    camera.position.x+=slide*cs
    camera.position.z+=slide*sn
    camera.rotation.set(pitch,-yaw+shake*.36,-roll*(shakeOn?.48:.28)+shake*.63,'YXZ')
    const nod=shakeOn?b.compression*.021-.089*load:0
    camera.rotateX(-optics.pitch-Math.sin(pitch)*.38+gaze+shake*.77+nod)
    fov=optics.fov+v*6+optics.boost*Math.abs(roll)
    warp=optics.warp*distortion
  }else if(b.crash){
    fov=bike.crashView(camera,b)
    warp=.16*distortion
  }else if(view==='chase'){
    const d=4.1
    const h=COURSES[l].house
    const room=h?smooth(h.s-3,h.s,s-d)*smooth(h.end+3,h.end,s-d):0
    const a=point(l,s-d,followOffset(b,d))
    const curve=Math.abs(angle(l,s+2.5)-angle(l,s-d))
    const look=point(l,s+2.52-smooth(.49,1.61,curve)*1.29,x*.75)
    const rise=chaseHeight(b)
    camera.position.set(a.x,mix(Math.max(b.y+2.62+rise,a.y+2.12+rise),a.y+1.97,room),a.z)
    const inside=smooth(.46,1.16,x*(p.angle-a.angle))
    camera.lookAt(target.set(look.x,b.y+.89+look.y-p.y-inside*.47,look.z))
    camera.rotateZ(-roll*.22)
    fov=67+v*6
    warp=.21*distortion
  }else{
    const track=view==='track'
    // The survey cameras are available for photographs at any station.
    // Track faces uphill, drone follows the course over the roofline.
    if(track){
      const span=angle(l,s+6)-angle(l,s)
      const d=7.37-smooth(.48,1.14,Math.abs(span))*3.36
      const edge=bounds(l,s+d)
      const gap=COURSES[l].house
      const inside=gap&&s>gap.s-d-6&&s<gap.end+1
      const lean=inside?0:clamp(-.97-span*1.71,-1.47,1.47)
      const a=point(l,s+d,clamp(lean,edge.left+Math.min(-edge.left,.58),edge.right-Math.min(edge.right,.58)))
      // Follow steep ground under projecting balconies. On the other
      // side of a gap keep the lens high enough to see over the ramp.
      const y=inside?Math.max(a.y+1.5,b.y+1.44):Math.max(a.y+1.72,b.y+1.04)
      camera.position.set(a.x,b.surface==='stairs'?Math.min(y,a.y+2.48):y,a.z)
      fov=clamp(203/d,30,62)
    }else{
      const a=point(l,s-13,1.9)
      camera.position.set(a.x,Math.max(b.y+23,a.y+19),a.z)
      fov=51
    }
    camera.lookAt(target.set(p.x,b.y+.89,p.z))
    warp=0
  }
  const portrait=clamp((helmet?.76:.7)/camera.aspect,1,1.58)
  camera.fov=2*rad*Math.atan(Math.tan(fov/(2*rad))*portrait*(1-warp*.48)/(1-warp))
  camera.updateProjectionMatrix()
  return warp
}
export function createLens(renderer) {
  const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
  const type=hdr?T.HalfFloatType:T.UnsignedByteType
  const buffer=new T.WebGLRenderTarget(1,1,{type,samples:0,depthBuffer:true})
  const scene=new T.Scene()
  const camera=new T.Camera()
  const uniforms={shadeBuffer:{value:null},distances:{value:null},shelter:{value:0},
    rayScale:{value:new T.Vector4()},clipRange:{value:new T.Vector2()},frame:{value:buffer.texture},warp:{value:.35},speed:{value:0},tone:{value:1},visor:{value:0}}
  const mask=lensMask(uniforms.warp)
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 screen;
      void main() {
        screen = position.xy;
        gl_Position = vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D frame;
      uniform float warp,speed,tone,visor;
      varying vec2 screen;
      float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
      ${occlusion}
      void main(){
        float r=dot(screen,screen)*.5;
        vec2 pixel=1./vec2(textureSize(frame,0));
        float aspect=pixel.y/pixel.x;
        float k=.14*smoothstep(1.,1.7,aspect);
        float radial=r+k*(screen.x*screen.x-screen.y*screen.y);
        vec2 dir=.5*screen*(1.-warp)/(1.-warp*radial);
        vec2 uv=vec2(.5)+dir;
        vec3 c=texture2D(frame,uv).rgb;
        vec3 a=texture2D(frame,uv+pixel*vec2(1.,0.)).rgb;
        vec3 b=texture2D(frame,uv-pixel*vec2(1.,0.)).rgb;
        vec3 e=texture2D(frame,uv+pixel*vec2(0.,1.)).rgb;
        vec3 f=texture2D(frame,uv-pixel*vec2(0.,1.)).rgb;
        vec3 average=.25*(a+b+e+f);
        c+=clamp((c-average)*.46,-.29*c,.26*c);
        // Movement is most visible in the periphery near the ground.
        float blur=speed*smoothstep(.23,.93,r)*(1.-smoothstep(-.2,.9,screen.y));
        if(blur>.01){
          vec2 stepUV=dir*blur*.015;
          c= (c*2.+texture2D(frame,uv-stepUV).rgb+texture2D(frame,uv+stepUV).rgb+
              texture2D(frame,uv-2.*stepUV).rgb+texture2D(frame,uv+2.*stepUV).rgb)/6.;
        }
        if(shelter>0.)c*=contact(uv);
        c*=tone*(1.-.29*r*r);
        c=(c*(1.31*c+.094))/(c*(1.055*c+.408)+.078)+vec3(.0032,.004,.006);
        c=mix(vec3(dot(c,vec3(.24,.65,.11))),c,.97);
        float luma=dot(c,vec3(.24,.65,.11));
        float contrast=mix(.65,1.13,smoothstep(.009,.17,luma));
        c*=mix(contrast,1.,smoothstep(.52,.98,luma));
        // Shallow, out-of-focus edge of the visor, just in the corners.
        float x=abs(screen.x+.035);
        float rim=screen.y-1.046+x*x*.159+.011*smoothstep(.64,.665,x);
        if (visor>0. && rim>-.04) {
          float trim=.008*smoothstep(-.006,.006,rim)*(1.-smoothstep(.004,.016,rim));
          vec3 cap=vec3(.003,.007,.014)*(1.83-x*.73)+trim;
          c=mix(c,cap,visor*smoothstep(-.016,.011,rim));
        }
        gl_FragColor=vec4(max(c,vec3(0.)),1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(noise(gl_FragCoord.xy)-.5)*.009;
      }`
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const ambient=depthShade(renderer,geometry,material.vertexShader,uniforms)
  const screen=new T.Mesh(geometry,material)
  screen.frustumCulled=false
  scene.add(screen)
  return {
    release(){buffer.dispose();ambient.release();geometry.dispose();material.dispose()},
    warm(world,eye){
      // Compile in linear colour, as in the actual offscreen pass. This
      // includes the late timing display and all the facade textures.
      renderer.setRenderTarget(buffer)
      try{
        const materials=renderer.compile(world,eye)
        for(const m of materials)if(m.map)renderer.initTexture(m.map)
      }finally{renderer.setRenderTarget(null)}
    },
    resize(w,h,samples=4){
      samples=Math.min(samples,renderer.capabilities.maxSamples)
      if(samples!==buffer.samples){
        buffer.dispose()
        ambient.dispose()
        buffer.depthTexture=samples>2&&hdr?new T.DepthTexture(1,1,T.UnsignedIntType):null
        uniforms.distances.value=buffer.depthTexture
        buffer.samples=samples
      }
      buffer.setSize(Math.round(w),Math.round(h))
      if(buffer.depthTexture)ambient.resize(w,h)
    },
    render(world,eye,b,warp,helmet){
      const a=eye.projectionMatrix.elements
      uniforms.shelter.value=buffer.depthTexture?optics.ao:0
      uniforms.rayScale.value.set(1/a[0],1/a[5],a[8],a[9])
      uniforms.clipRange.value.set(eye.near,1-eye.near/eye.far)
      uniforms.visor.value=helmet&&!b.crash?optics.visor:0
      uniforms.warp.value=warp
      mask(world,buffer)
      // Adapt late in the passage. On exit the restored sky briefly
      // overexposes the image, then the iris closes over the next 7 m.
      const house=COURSES[b.line].house
      let iris=0
      if(house){
        const a=point(b.line,house.s),z=point(b.line,house.end)
        const s=((eye.position.x-a.x)*(z.x-a.x)+(eye.position.z-a.z)*(z.z-a.z))/(house.end-house.s)
        const cross=Math.abs((eye.position.x-a.x)*(z.z-a.z)-(eye.position.z-a.z)*(z.x-a.x))/(house.end-house.s)
        if(Math.abs(eye.position.y-a.y-1.48)<1.7&&cross<3.76)
          iris=smooth(-.32,8.8,s)*smooth(house.end-house.s+6.76,house.end-house.s,s)
      }
      uniforms.tone.value=1+2.76*iris
      uniforms.speed.value=clamp((b.speed-7)/18)
      renderer.setRenderTarget(buffer)
      renderer.render(world,eye)
      if(uniforms.shelter.value>0)ambient.render()
      renderer.setRenderTarget(null)
      renderer.render(scene,camera)
    }
  }
}
