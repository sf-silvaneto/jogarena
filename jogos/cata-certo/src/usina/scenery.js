import * as T from 'three';
import {V,block,flat,mat,mesh,plane,paint,rng,gradient,group,blob} from './kit.js';
import {addBay} from './bay.js';

// Cache the softly focused background for as long as the camera stays put.
// The moving line and people render at full resolution on every frame.
export function createScenery(scene,lights){
 const far=new T.Scene();
 far.background=new T.Color(0x83b7ec);far.environment=scene.environment;
 far.environmentIntensity=.4;
 far.fog=new T.FogExp2(0xffcf96,.009);
 for(const light of Object.values(lights)){
  const l=light.clone();l.castShadow=false;l.intensity*=.69;far.add(l);
 }
 addBay(far);
 const deck=mat(0xae8d79,.85),beam=mat(0x374353,.46,.27),dark=mat(0x212d36,.56),trim=mat(0x948572,.62,.23);
 block(far,50,.45,22,.025,deck,0,-.225,5.65);
 block(far,28,.45,5,.01,deck,10.46,-.225,-7.8);
 block(far,50,.074,.064,.009,trim,0,-.035,-5.28);
 for(const x of [-13.7,-8.8,-3.34,2.097,5.42,9.8,14.7]){
  const z=x<-3.3?-5.48:-9.2;
  block(far,.35,6,.31,.028,beam,x,3,z);
  block(far,.12,6,.29,.01,trim,x-.22,3,z);
  block(far,.26,6,.09,.012,dark,x+.1,3,z+.135);
  block(far,.55,.15,.52,.023,beam,x,.075,z);
 }
 // Warehouse returns around the right-hand bay. Ribbed wainscot and clerestory.
 const rail=mat(0xd39630,.45,.3),steel=mat(0x365361,.54,.28),shade=mat(0x244054,.6,.29);
 block(far,22,9,.34,.035,shade,20.96,4.3,-10.02);
 for(let k=0;k<26;k++)block(far,.054,8.1,.18,.01,steel,9.96+.54*k,3.98,-9.82);
 for(let i=0;i<8;i++){
  const x=9.82+i*2.96;
  block(far,.24,7,.33,.015,beam,x,3.52,-9.37);
  block(far,2.66,3.02,.09,.035,flat(0xbcdff6),x+1.47,4.2,-9.57);
  block(far,2.7,.042,.11,.003,beam,x+1.47,4.2,-9.44);
  block(far,.054,1,.054,.004,rail,x,2.48,-8.87);
 }
 block(far,22,.24,1.47,.03,beam,20.83,1.99,-9.26);
 for(const y of [2.46,2.91])block(far,22,.044,.044,.011,rail,20.83,y,-8.88);
 for(const y of [5.97,6.62])block(far,48,.28,.39,.008,beam,0,y,-5.47);
 block(far,56,.3,47,0,mat(0xbb8a64,.72),0,6.94,0);
 for(let i=-5;i<6;i++){
  block(far,.18,.32,32,.01,beam,i*3.3,6.45,0);
  block(far,.38,.076,32,.01,beam,i*3.3,6.26,0);
 }
 const buffer=new T.WebGLRenderTarget(1,1,{depthBuffer:true,samples:0});
 buffer.texture.colorSpace=T.SRGBColorSpace;
 buffer.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
 const overlay=new T.Scene(), ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const shader=new T.ShaderMaterial({
  uniforms:{image:{value:buffer.texture},zbuffer:{value:buffer.depthTexture},frustum:{value:new T.Vector2()},pixel:{value:new T.Vector2()}},
  vertexShader:'varying vec2 coord; void main(){ coord=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader:`uniform sampler2D image,zbuffer;uniform vec2 pixel,frustum; varying vec2 coord;
  void main(){
   float z=texture2D(zbuffer,coord).r;
   float dist=frustum.x*frustum.y / mix(frustum.y,frustum.x,z);
   vec2 d=pixel * (.73+.49*coord.y)*mix(.807,1.486,smoothstep(12.,26.,dist));
   vec3 c=texture2D(image,coord).rgb*.23;
   c+=.14*(texture2D(image,coord+d*vec2(1.,.42)).rgb+texture2D(image,coord+d*vec2(-.42,1.)).rgb+
          texture2D(image,coord+d*vec2(-1.,-.42)).rgb+texture2D(image,coord+d*vec2(.42,-1.)).rgb);
   c+=.0525*(texture2D(image,coord+d*vec2(-1.5,.82)).rgb+texture2D(image,coord+d*vec2(1.5,-.82)).rgb+
          texture2D(image,coord+d*vec2(-.82,-1.5)).rgb+texture2D(image,coord+d*vec2(.82,1.5)).rgb);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`,depthWrite:false,depthTest:false
 });
 const card=plane(overlay,2,2,shader,0,0,0);
 // The blur and tone transfer have already been applied on the default
 // framebuffer. A stationary camera can reuse those exact display colors.
 const reuse=new T.ShaderMaterial({
  uniforms:{image:{value:null}},vertexShader:shader.vertexShader,
  fragmentShader:'uniform sampler2D image; varying vec2 coord; void main(){gl_FragColor=texture2D(image,coord);}',
  depthTest:false,depthWrite:false
 });
 let saved=null,valid=false;
 let last='';
 const size=new T.Vector2();
 function draw(renderer,camera,farCam=camera,phone=false){
  renderer.getDrawingBufferSize(size);
  const key=[...farCam.position,...farCam.quaternion,...farCam.projectionMatrix.elements,size.x,size.y,phone].join(',');
  const changed=last!==key;
  if(changed){
   valid=false;
   last=key;
   const scale=Math.min(phone?.68:.82,1450/size.x);
   buffer.setSize(Math.round(size.x*scale),Math.round(size.y*scale));
   shader.uniforms.frustum.value.set(farCam.near,farCam.far);
   shader.uniforms.pixel.value.set(.947/buffer.width,.947/buffer.height);
   renderer.setRenderTarget(buffer);renderer.render(far,farCam);renderer.setRenderTarget(null);
  }
  card.material=valid?reuse:shader;
  renderer.render(overlay,ortho);
  if(!valid&&!changed){
   if(!saved||saved.image.width!==size.x||saved.image.height!==size.y){
    saved?.dispose();
    saved=new T.FramebufferTexture(size.x,size.y);
    reuse.uniforms.image.value=saved;
   }
   renderer.copyFramebufferToTexture(saved);valid=true;
  }
  renderer.autoClear=false;
  renderer.render(scene,camera);
  renderer.autoClear=true;
 }
 scene.background=null;
 function prepare(renderer,cam,parallel){
  const prior=renderer.getRenderTarget();
  // Match the color transfer for the actual background pass.
  renderer.setRenderTarget(buffer);
  try{return parallel?renderer.compileAsync(far,cam):renderer.compile(far,cam)}
  finally{renderer.setRenderTarget(prior)}
 }
 function invalidate(){
  // The glass, stacks and reflections are stored on the GPU.
  // After a device reset even an unchanged camera needs a fresh draw.
  last='';valid=false;
  far.environment=scene.environment;
 }
 return {far,draw,prepare,invalidate};
}
