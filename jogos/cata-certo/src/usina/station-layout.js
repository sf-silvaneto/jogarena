import * as T from 'three';
import {V,clamp,mix,smooth} from './kit.js';
import {CY} from './carts.js';
import {BELT_Y} from './line.js';

// The phone workstation has a deeper conveyor, taller carts and a raised
// overhead rack. Items retain their proportions. Positions used by the
// shift simulation and tests are always in the original station units.
export function stationLayout({scene,camera,conveyor,bank,crew,titleMode,carts,lesson,ring,plate,post}){
 const farCam=new T.PerspectiveCamera(43,1,.05,180);
 const view={z:1,y:1,size:1,ratio:16/9,amount:0,far:camera};
 const sign=titleMode.rack;
 let preview=false;
 function placeSign(on=preview){
  preview=on;
  titleMode(preview);
  const t=view.amount;
  sign.position.set(mix(sign.position.x,.55,t),mix(sign.position.y,5.052,t),mix(sign.position.z,-4.716,t));
  sign.scale.lerp(V(1.573,preview?2.69:1.703,1.44),t);
  sign.rotation.x=-.458*t;
  if(t>0){
   const ratio=view.ratio, lift=clamp(t*2);
   const y=preview?.117:.123;
   const aim=mix(y,.146,lift)+.005*t;
   const ndc=sign.position.clone().project(camera);
   ndc.y=1-aim*2;
   sign.position.copy(ndc.unproject(camera));
   // Leave the same space between the helmets and the button at every aspect ratio.
   const width=mix(preview?.344:.410,.768,t);
   const size=width*2*camera.position.distanceTo(sign.position)*ratio*Math.tan(camera.fov*Math.PI/360);
   sign.scale.x=size/4.49;
   sign.scale.y=Math.min(sign.scale.y, .174/(width*ratio)*size/.95);
  }
 }
 function resize(w,h){
  const ratio=w/h,space=Math.max(0,1/ratio-9/16);
  const t=clamp(space/1.37);
  const depth=1+1.052*t,vertical=1+1.142*t;
  view.ratio=ratio;view.amount=t;
  view.z=depth;view.y=vertical;view.size=1+.219*t;
  document.body.style.setProperty('--station',Math.min(w,h*16/9)+'px');
  document.body.style.setProperty('--layout',t);
  document.body.classList.toggle('tall',ratio<.905);
  camera.aspect=ratio;
  const originalDist=Math.hypot(4.081,10.1);
  const dist=mix(originalDist,28.37,t);
  // Keep the air between the player and the station constant on tall screens.
  scene.fog.density=.016*originalDist/dist;
  const pitch=mix(Math.atan2(4.081,10.1),.647,t);
  const eyeY=.799+clamp(t*1.92)*.546/(ratio*Math.cos(pitch));
  view.look=[.55,eyeY,0];
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(mix(.25044*originalDist*Math.max(1,16/9/ratio),4.477/ratio,t)/dist));
  camera.position.set(.55,eyeY+Math.sin(pitch)*dist,Math.cos(pitch)*dist);
  camera.lookAt(.55,eyeY,0);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  conveyor.scale.z=depth;
  const compact=clamp(t*1.59);
  // Keep the warning plate clear of the steel backing and use all
  // the width above the screen on a narrow display.
  const stack=ratio<.905;
  plate.compact(stack);
  plate.position.set(mix(5.068,4.821,compact),mix(1.502,1.456,compact),mix(-1.008,-.935,compact));
  plate.scale.set(1-.249*compact,stack?1.452:1+.122*compact,1);
  plate.rotation.x=-.012-.241*t;
  post.position.x=mix(5.061,4.821,compact);
  post.scale.z=1/depth;
  bank.scale.set(1,vertical,depth);
  bank.position.y=CY*(1-vertical);
  // Retain the view through the west windows as the belt camera rises.
  farCam.position.set(.55,4.88,10.1);
  farCam.lookAt(.55,.799,0);
  const zoom=1+.514*t;
  farCam.fov=T.MathUtils.radToDeg(2*Math.atan(.25044*16/9/ratio/zoom));
  farCam.aspect=ratio;farCam.updateProjectionMatrix();farCam.updateMatrixWorld();
  farCam.projectionMatrix.elements[8]=1-zoom-.118*t;
  const referenceHeight=ratio*zoom*9/16;
  farCam.projectionMatrix.elements[9]=2*(mix(.398,.433,t)+referenceHeight*.102-.5);
  farCam.projectionMatrixInverse.copy(farCam.projectionMatrix).invert();
  view.far=t>.0001?farCam:camera;
  const scale=1+.904*t;
  for(const actor of [crew.lupe,crew.marco]){
   const c=actor.root;
   c.scale.setScalar(scale);
   c.position.y=1.071*(1-scale);c.position.z=-1.055*depth-.604*scale;
   c.position.x=actor.lupe?mix(-1.745,-1.435,t):mix(3.07,2.645,t);
   actor.station={eye:camera.position.clone(),depth};
   actor.viewTilt=.284*t;actor.dirty=true;
  }
  for(const c of carts)c.compact(w<510||ratio<.86);
  placeSign();
  lesson.layout(depth,view.size);
  return view;
 }
 const touched=[];
 function shift(o,scale=1){
  const y=o.position.y,z=o.position.z;
  touched.push({o,x:o.scale.x,y:o.scale.y,z:o.scale.z,py:y,pz:z});
  o.position.z*=view.z;
  o.scale.multiplyScalar(scale);
 }
 function prepare(items){
  if(view.amount<.0001)return;
  for(const it of items){
   const o=it.obj;
   const scale=it.state==='fly'?mix(view.size,1,smooth(it.fly.t)):view.size;
   shift(o,scale);
   if(o.position.y>=BELT_Y){
    o.position.y+=(scale-1)*it.size.y*.5;
   }else{
    o.position.y=CY+(o.position.y-CY)*(1+(view.y-1)*smooth((CY-o.position.y)/.76));
   }
   if(it.hint&&it.hint.visible)shift(it.hint,scale);
   if(it.ao&&it.ao.visible)shift(it.ao,scale);
  }
  for(const c of carts){
   for(const pile of c.pile){
    if(!pile)continue;
    shift(pile);
    pile.position.y+=.863*(1-view.y);
   }
   for(const shadow of c.shades||[]){
    if(!shadow)continue;
    shift(shadow);
    shadow.position.y+=.863*(1-view.y);
   }
  }
  if(ring.visible)shift(ring,view.size);
 }
 function restore(){
  for(const {o,x,y,z,py,pz} of touched){
   o.position.y=py;o.position.z=pz;o.scale.set(x,y,z);
  }
  touched.length=0;
 }
 function screenPoint(v){
  if(v.z>1&&v.y<CY)v.y=CY+view.y*(v.y-CY);
  if(v.z<1&&v.y>BELT_Y)v.y+=(view.size-1)*Math.min(.29,v.y-BELT_Y);
  v.z*=view.z;
  return v.project(camera);
 }
 return {resize,view,placeSign,prepare,restore,screenPoint};
}
