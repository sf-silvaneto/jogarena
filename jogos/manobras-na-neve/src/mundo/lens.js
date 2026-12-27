import * as T from 'three';

// The scene is rendered in linear light. The last pass simulates the wide
// curved projection of a small lens, then grades in display space.
export function createLens(renderer){
  const rt=new T.WebGLRenderTarget(8,8,{samples:4,depthBuffer:true});
  const pass=new T.Scene(), screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={
    source:{value:rt.texture},strength:{value:0},ratio:{value:1},
    tint:{value:0},grain:{value:0},shade:{value:0},snow:{value:0},
    impact:{value:new T.Vector3()}, clarity:{value:1}
  };
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 vUv;
      uniform sampler2D source;
      uniform float strength,ratio,tint,grain,shade,snow,clarity;
      uniform vec3 impact;
      float dust(vec2 p) {
        return fract(52.9822*fract(dot(p,vec2(.06711056,.00583715))));
      }
      // A few grains adhere to the curved glass after a burst. Large
      // deposits bend light locally, then break up and slide away.
      vec3 lensSnow(vec2 q,float cells,float seed){
        float t=impact.x;
        vec2 p=q*cells+vec2(seed,seed*.76);
        vec2 id=floor(p);
        vec3 n=fract(id.xyx*vec3(.1031,.1030,.0973));
        n+=dot(n,n.yzx+33.33);
        vec3 h=fract((n.xxy+n.yzz)*n.zyx);
        vec2 d=fract(p)-.5-(h.xy-.5)*.51;
        d.y+=.07*t*t*(.7+h.x);
        float scale=.091+.17*h.x*h.x;
        vec2 a=d/scale;
        float u=length(a)+.13*sin(a.y*4.+17.*h.y)*sin(a.x*6.+8.*h.z);
        float mask=1.-smoothstep(.24,1.,u);
        float fade=1.-smoothstep(.19+h.x*.15,.42+.87*h.y,t);
        float show=step(.62,h.z)*smoothstep(.014,.10+h.x*.16,t)*fade*mask;
        return vec3(a*show*scale/cells,show);
      }
      void main(){
        vec2 ndc=vUv*2.-1.;
        vec2 q=ndc*vec2(ratio,1.);
        float r2=dot(q,q)/(1.+ratio*ratio);
        vec2 dir=ndc/(1.+strength*.248*(1.-r2));
        vec2 uv=.5+.5*dir;
        vec3 stuck=vec3(0.);
        if(impact.x<1.31&&impact.y>.32&&clarity>.0){
          vec2 lens=q*.5;
          float k=clarity*smoothstep(.32,.86,impact.y)*smoothstep(.05,.55,.58*r2+.45-vUv.y*.5);
          stuck=k*(lensSnow(lens,4.1,impact.z)+.87*lensSnow(lens,12.,impact.z*1.12));
          uv-=1.23*stuck.xy/vec2(ratio,1.);
        }
        vec2 fringe=dir*r2*.00063*strength;
        vec3 rgb=texture2D(source,uv).rgb;
        if(strength>.01){
          rgb.r=texture2D(source,uv+fringe).r;
          rgb.b=texture2D(source,uv-fringe).b;
        }
        vec3 c=sRGBTransferOETF(vec4(rgb,1.)).rgb;
        float l=dot(c,vec3(.26,.65,.09));
        c=mix(vec3(l),c,1.025);
        c=(c-.49)*1.039+.492;
        c+=vec3(.008,.015,.022)*(1.-smoothstep(.05,.52,l));
        c=mix(c,c*vec3(1.106,.954,.781)+vec3(.026,.012,.04),tint*.83);
        c*=1.-(.085+strength*.053)*r2*r2;
        c=mix(c,vec3(.921,.963,1.),min(.72,.64*stuck.z));
        c=mix(c,vec3(.916,.956,1.),snow);
        c+=.012*(dust(gl_FragCoord.xy+grain)-.5);
        c*=1.-shade;
        gl_FragColor=vec4(c,1.);
      }
    `});
  pass.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  renderer.info.autoReset=false;
  function render(scene,camera,mode,opts,s){
    const width=renderer.domElement.width,h=renderer.domElement.height;
    const samples=Math.min(opts.amostras,renderer.capabilities.maxSamples);
    if(rt.samples!==samples){rt.samples=samples;rt.dispose();}
    rt.setSize(width,h);
    uniforms.ratio.value=camera.aspect;
    uniforms.strength.value=opts.distortion*(mode==='helmet'?1:mode==='pole'?.65:0);
    uniforms.tint.value=opts.goggles?1:0;
    uniforms.clarity.value=opts.quality==='low'?0:opts.motion;
    uniforms.grain.value=Math.floor(s.t*24)%240;
    renderer.info.reset();
    renderer.setRenderTarget(rt);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(pass,screen);
  }
  return {render,uniforms};
}
