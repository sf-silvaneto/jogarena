import * as T from 'three'

const nearPlane=`
  uniform highp sampler2D distances;
  uniform vec2 clipRange;
  float distanceTo(vec2 uv){
    float depth=textureLod(distances,uv,0.).x;
    return clipRange.x/(1.-depth*clipRange.y);
  }
`

// Contact shading for the high preset. Reconstruct the surface tangent
// from the nearer depth difference on each axis. This keeps a spoke,
// handrail or wheel in front of the road from tilting the road normal.
const gather=nearPlane+`
  varying vec2 screen;
  uniform vec4 rayScale;
  float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
  vec3 eyePoint(vec2 uv){
    float z=distanceTo(uv);
    return vec3((uv*2.-1.+rayScale.zw)*rayScale.xy,-1.)*z;
  }
  void main(){
    vec2 pixel=1./vec2(textureSize(distances,0));
    vec2 uv=(floor((.5+.5*screen)/pixel)+.5)*pixel;
    vec3 p=eyePoint(uv);
    gl_FragColor=vec4(0.,-p.z,0.,1.);
    if(p.z< -89.||p.z>-.1)return;
    vec2 u=vec2(pixel.x,0.),v=vec2(0.,pixel.y);
    vec3 l=p-eyePoint(uv-u),r=eyePoint(uv+u)-p;
    vec3 b=p-eyePoint(uv-v),t=eyePoint(uv+v)-p;
    vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
    float radius=min(.88,.055-p.z*.093);
    float span=clamp(radius/(-2.*p.z*rayScale.y*pixel.y),3.,46.);
    float angle=noise(gl_FragCoord.xy)*6.283185;
    vec2 dir=vec2(cos(angle),sin(angle));
    float sum=0.;
    for(int i=0;i<18;i++){
      float tap=(float(i)+.48)/18.;
      vec2 offset=round(dir*(1.12+tap*tap*span))*pixel;
      vec3 d=eyePoint(uv+offset)-p;
      float d2=dot(d,d);
      float elevation=max(0.,dot(n,d)*inversesqrt(d2+.0000001)-.082);
      sum+=elevation*(1.-smoothstep(0.,radius*radius,d2));
      dir=mat2(-.7373689,.6754903,-.6754903,-.7373689)*dir;
    }
    float shade=min(.52,sum*(2.22/18.));
    gl_FragColor.r=shade*(1.-smoothstep(45.,89.,-p.z));
  }
`
// Use linear filtering across a patch of floor. Reject foreground values
// when the sample crosses onto the rider or a thin piece of street furniture.
export const occlusion=nearPlane+`
  uniform sampler2D shadeBuffer;
  uniform float shelter;
  float contact(vec2 uv){
    float z=distanceTo(uv);
    if(z>89.)return 1.;
    vec2 pixel=1./vec2(textureSize(shadeBuffer,0));
    float inv=1./(.021+.051*z);
    float sum=0.,weight=.33;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 q=vec2(float(i),float(j));
      vec2 tap=textureLod(shadeBuffer,uv+q*pixel*.869,0.).rg;
      float w=(1.-.286*dot(q,q))/(1.+abs(z-tap.g)*inv);
      sum+=w*tap.r;
      weight+=w;
    }
    return 1.-shelter*sum/weight;
  }
`

export function depthShade(renderer,geometry,vertexShader,uniforms){
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.HalfFloatType,format:T.RGFormat})
  const world=new T.Scene(),eye=new T.Camera()
  const {rayScale,clipRange,distances}=uniforms
  const quad=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{rayScale,clipRange,distances},vertexShader,fragmentShader:gather,
    depthTest:false,depthWrite:false
  }))
  quad.frustumCulled=false
  world.add(quad)
  uniforms.shadeBuffer.value=target.texture
  return {
    release(){target.dispose();quad.material.dispose()},
    dispose(){target.dispose()},
    resize(w,h){target.setSize(Math.round(w*.74),Math.round(h*.74))},
    render(){
      renderer.setRenderTarget(target)
      renderer.render(world,eye)
    }
  }
}
