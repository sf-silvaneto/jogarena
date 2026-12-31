import * as T from 'three';
import {TYPES,makeItem} from './items.js';
import {compareByType,tells} from './comparisons.js';
import {readProgress,saveProgress} from './progress.js';

// A second camera draws one shared stock model. Its target stays on the
// GPU. The small textured quad is composited after the conveyor, so this
// view never changes the game's camera, pointer ray or drop coordinates.
const resolution=240;
const modeKey='cata-certo.loupe';
const modes=['auto','always','off'];
const planeShader=`
 varying vec2 st;
 void main(){
  st=uv;
  gl_Position=vec4(position.xy,0.,1.);
 }
`;
function studio(renderer,source){
 const target=new T.WebGLRenderTarget(resolution,resolution,{samples:2});
 target.texture.colorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-.5,.5,.5,-.5,.1,8);
 camera.position.z=4;
 scene.environment=source.environment;scene.environmentIntensity=.48;
 scene.add(new T.HemisphereLight(0xfff7ef,0xf5d5b8,1.04));
 for(const [color,power,x,y,z] of [[0xfff1d6,1.79,-4,5,3],[0xd5f8ff,1.4,3,3,-3],[0xddf6ff,.5,4,0,2]]){
  const light=new T.DirectionalLight(color,power);
  light.position.set(x,y,z);scene.add(light);
 }
 const plane=new T.PlaneGeometry(2,2);
 const ground={value:.1};
 const sweep=new T.Mesh(plane,new T.ShaderMaterial({
  uniforms:{ground},depthWrite:false,depthTest:false,toneMapped:false,
  vertexShader:planeShader,
  fragmentShader:`
   varying vec2 st;
   uniform float ground;
   void main(){
    vec2 uv=st-vec2(.44,.42);
    vec3 col=mix(vec3(.016,.045,.052),vec3(.155,.287,.289),exp(-3.7*dot(uv,uv)));
    col+=vec3(.071,.072,.037)*exp(-11.*st.y);
    vec2 p=(st-vec2(.535,ground))*vec2(4.6,29.);
    col*=1.-.60*exp(-dot(p,p));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 }));
 sweep.frustumCulled=false;sweep.renderOrder=-10;scene.add(sweep);
 const layer=new T.Scene(),rect=new T.Vector4();
 const quad=new T.Mesh(plane,new T.ShaderMaterial({
  uniforms:{picture:{value:target.texture},rect:{value:rect}},
  depthWrite:false,depthTest:false,toneMapped:false,
  vertexShader:`
   varying vec2 st;
   uniform vec4 rect;
   void main(){
    st=uv;
    gl_Position=vec4(rect.xy+position.xy*rect.zw,0.,1.);
   }`,
  fragmentShader:`
   varying vec2 st;
   uniform sampler2D picture;
   void main(){
    vec2 p=max(abs(st-.5)-.32,vec2(0.));
    if(dot(p,p)>.0324) discard;
    gl_FragColor=vec4(texture2D(picture,st).rgb,1.);
    #include <colorspace_fragment>
   }`
 }));
 quad.frustumCulled=false;layer.add(quad);

 const cache=new Map();
 let model;
 function frame(it){
  model?.group.removeFromParent();
  const key=it.type+'-'+it.variant;
  if(!cache.has(key)){
   const {obj}=makeItem(it.type,it.variant);
   const group=new T.Group();group.add(obj);
   group.rotation.x=TYPES[it.type].flat||it.type==='film'?.725:.356;
   // Fit the entire arc once. An asymmetric handle should not cause a
   // breathing zoom as it turns past the viewer.
   const box=new T.Box3();
   for(const a of [-.74,-.39,-.04,.31,.66]){
    obj.rotation.y=a;group.updateMatrixWorld(true);
    box.expandByObject(group,true);
   }
   const d=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
   cache.set(key,{obj,group,center,height:d.y,fit:.824/Math.max(d.x,d.y)});
  }
  model=cache.get(key);scene.add(model.group);
 }
 // Fit the whole turn only when someone opens this particular model.
 // Reuse the same texture, lights and mesh for the larger view.
 function spinFit(){
  const {obj,group}=model,box=new T.Box3();
  group.position.set(0,0,0);group.scale.setScalar(1);
  for(let i=0;i<16;i++){
   obj.rotation.y=i*Math.PI/8;group.updateMatrixWorld(true);
   box.expandByObject(group,true);
  }
  const d=box.getSize(new T.Vector3());
  return {center:box.getCenter(new T.Vector3()),height:d.y,fit:.80/Math.max(d.x,d.y)};
 }
 function paint(angle,zoom,full){
  const {obj,group}=model;
  const {center,height,fit}=full?(model.spin??=spinFit()):model,s=fit*zoom;
  obj.rotation.y=angle;
  group.scale.setScalar(s);
  group.position.copy(center).multiplyScalar(-s);
  group.position.y+=.019;
  ground.value=.506-height*s*.5;
  scene.environment=source.environment;
  const prev=renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  try{renderer.render(scene,camera)}
  finally{renderer.setRenderTarget(prev)}
  const {calls,triangles}=renderer.info.render;
  return {calls,tris:triangles};
 }
 function position(bounds){
  const {left,top,width,height}=bounds,screen=renderer.domElement.getBoundingClientRect();
  rect.set(2*(left-screen.left+width/2)/screen.width-1,1-2*(top-screen.top+height/2)/screen.height,
   width/screen.width,height/screen.height);
 }
 function composite(){
  const clear=renderer.autoClear;
  renderer.autoClear=false;
  try{renderer.render(layer,camera)}finally{renderer.autoClear=clear}
 }
 return {frame,position,paint,composite};
}

export function inspection(renderer,source,refresh){
 const panel=document.getElementById('loupe'),buttons=document.querySelectorAll('[data-loupe]');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const saved=readProgress(modeKey);
 let mode=modes.includes(saved)?saved:'auto';
 function pressed(){for(const el of buttons)el.setAttribute('aria-pressed',String(el.dataset.loupe===mode))}
 for(const el of buttons)el.onclick=()=>{
  mode=el.dataset.loupe;saveProgress(modeKey,mode);pressed();refresh();
 };
 pressed();
 let view,item,appeared,last,updates=0,angle=0,zoom=1,rectChanged=true,cost={calls:0,tris:0};
 let toggle,expanded=false,turn=null;
 function expand(on){
  if(!toggle||expanded===on||on&&!item)return;
  expanded=on;turn=null;
  document.body.classList.toggle('examining',on);
  toggle.setAttribute('aria-expanded',String(on));
  toggle.setAttribute('aria-label',on?'Voltar para a esteira':'Ver de perto o item aceso');
  if(on){
   const [name,clue]=tells[item.type]||[item.name,''];
   panel.dataset.name=name;
   panel.dataset.clue=clue;
  }
  invalidate();refresh();
 }
 function enableTouch(canOpen,change){
  toggle=document.createElement('button');
  toggle.type='button';toggle.id='inspect';
  toggle.setAttribute('aria-label','Ver de perto o item aceso');
  toggle.setAttribute('aria-expanded','false');
  panel.setAttribute('role','group');
  panel.append(toggle);
  let drag=null;
  toggle.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||!canOpen(item))return;
   drag={item,id:e.pointerId,start:e.clientX,angle,turning:false};
   toggle.setPointerCapture(e.pointerId);
  });
  toggle.addEventListener('pointermove',e=>{
   if(!expanded||!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.start;
   if(!drag.turning&&Math.abs(dx)<6)return;
   drag.turning=true;
   turn=drag.angle+dx*2*Math.PI/panel.clientWidth;
   last=-Infinity;refresh();
  });
  toggle.addEventListener('pointerup',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(!drag.turning&&drag.item===item&&canOpen(item))change(!expanded);
   drag=null;
  });
  for(const name of ['pointercancel','lostpointercapture']){
   toggle.addEventListener(name,e=>{if(e.pointerId===drag?.id)drag=null});
  }
  toggle.addEventListener('click',e=>{if(!e.detail&&canOpen(item))change(!expanded)});
 }
 function update(pick,time,selected=false){
  if(expanded&&item!==pick)expand(false);
  const show=pick&&mode!=='off'&&(mode==='always'||selected||pick.taught||TYPES[pick.type].cap||compareByType.has(pick.type));
  if(!show){
   if(item){
    panel.hidden=true;document.body.classList.remove('inspecting');
    item=null;
   }
   return false;
  }
  if(item!==pick){
   if(!item){
    panel.hidden=false;document.body.classList.add('inspecting');
    rectChanged=true;
   }
   view??=studio(renderer,source);
   view.frame(pick);item=pick;appeared=time;last=-Infinity;
  }
  if(rectChanged){view.position(panel.getBoundingClientRect());rectChanged=false}
  return true;
 }
 function draw(time){
  if(!item)return;
  // No readback or second WebGL context. Rotate at up to 24 Hz while
  // reusing the target on every intervening full-speed conveyor frame.
  if(!Number.isFinite(last)||!reduced.matches&&time-last>=1/24-1e-6){
   const t=reduced.matches?0:time-appeared;
   angle=turn??(-.045+.697*Math.sin(.93*t-.432));
   zoom=expanded||reduced.matches?1:1-.32*Math.max(0,1-t/.172)**3;
   cost=view.paint(angle,zoom,expanded);
   last=time;updates++;
  }
  view.composite();
 }
 function resize(){rectChanged=true}
 function invalidate(){last=-Infinity;resize()}
 reduced.addEventListener('change',()=>{invalidate();refresh()});
 function state(){
  return {mode,expanded,visible:!!item,id:item?.id??null,type:item?.type??null,variant:item?.variant??null,
   updates,angle,zoom,resolution,calls:item?cost.calls:0,tris:item?cost.tris:0};
 }
 return {update,draw,resize,invalidate,state,enableTouch,expand,get expanded(){return expanded}};
}
