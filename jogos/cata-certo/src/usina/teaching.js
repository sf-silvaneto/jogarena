import * as T from 'three';
import {V,clamp,mix,smooth,mesh} from './kit.js';
import {CY,CZ0,CZ1} from './carts.js';
import {firstDrag} from './first-drag.js';
import {guidePath} from './guide-path.js';
import {BELT_Y} from './line.js';
import {ENTER,EXIT} from './pick-zone.js';

const centerZ=(CZ0+CZ1)*.5;
const tones={
 can:0xd2e4ed,plastic:0x47acff,paper:0xffbd29,trash:0x574f50,battery:0xff5135
};
const quad=new T.PlaneGeometry(1,1);
const overlay={transparent:true,depthWrite:false,toneMapped:false};
function material(cat,part){
 return new T.ShaderMaterial({
  ...overlay,
  uniforms:{ink:{value:new T.Color(tones[cat])},alpha:{value:1}},
  vertexShader:`
    varying vec2 point;
    void main(){
     point=uv*2.-1.;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
   varying vec2 point;uniform vec3 ink;uniform float alpha;
   void main(){
    ${part}
    gl_FragColor=vec4(color,opacity*alpha);
    #include <colorspace_fragment>
   }`
 });
}

export function newHint(scene,it){
 const m=material(it.cat,`
    float r=length(point)-.735;
    float w=max(.024,fwidth(r)*.68);
    float stroke=1.-smoothstep(.054-w,.054+w,abs(r));
    float ash=1.-smoothstep(.119,.179,max(ink.r,ink.b));
    float fog=exp(-76.*r*r);
    float opacity=.77*stroke+.385*fog;
    vec3 color=mix(ink,vec3(1.,.98,.874),.32*exp(-743.*(r-.02)*(r-.02)));
    // Keep the dark ring visibly distinct from the silver can cue.
    // One ivory keyline separates its charcoal center from the rubber.
    float edge=1.-smoothstep(.016,.029+w*.53,abs(r-.081));
    float band=1.-smoothstep(.086-w,.086+w,abs(r+.008));
    vec3 graphite=ink*mix(.328,.872,smoothstep(-.08,.032,r));
    color=mix(color,mix(graphite,vec3(.963,.821,.625),.778*edge),ash);
    opacity=clamp(mix(opacity,.982*band+.217*fog+.886*edge,ash),0.,1.);
 `);
 const o=mesh(scene,quad,m);
 o.rotation.order='YXZ';o.rotation.x=-Math.PI/2;
 o.receiveShadow=false;o.renderOrder=1;
 const wide=it.size.y<.191||it.type==='bowling'||it.type==='box';
 o.scale.set(Math.max(.64,1.28*it.size.x+(wide?.394:.241)),Math.max(.72,1.25*it.size.z+(it.type==='box'?.569:wide?.436:.32)),1);
 o.userData={w:o.scale.x,h:o.scale.y,sx:1,sy:1,fitX:1,fitY:1};
 it.hint=o;return o;
}
export function placeHint(it,mastery,running,guide,held,hover){
 const hint=it.hint;
 hint.visible=running&&(mastery<3||!!it.reteach)&&(it.state==='belt'||it.state==='drop'||it.state==='held'||it.state==='settle');
 if(!hint.visible)return;
 const o=it.obj;
 const floor=it.state==='held'?o.position.y-it.size.y*o.scale.y*.5:BELT_Y;
 hint.position.set(o.position.x,floor+.021,o.position.z);
 hint.rotation.y=o.rotation.y;
 const ground=it.state==='held'?1-smooth((o.position.z-.583)/.319):1;
 // Keep the teaching color, but let it recede beyond either reach line.
 const outside=Math.max(ENTER-o.position.x,o.position.x-EXIT,0);
 let clarity=ground*(it.state==='belt'?1-.68*smooth(outside/.26):1);
 if(held&&held!==it){
  const p=held.obj.position;
  clarity*=mix(.073,1,smooth((Math.hypot(p.x-o.position.x,p.z-o.position.z)-.406)/.518));
 }
 hint.material.uniforms.alpha.value=clarity*(it.reteach||guide.item===it||held===it||hover===it?1:.842-.238*mastery);
}

// Project the elliptical rims onto the axis between their centers.
// Leave a sliver of rubber between adjacent colors, even where the phone
// layout enlarges the props. This doesn't move objects or shrink hit areas.
function spanAlong(o,nx,nz){
 const u=o.userData,c=Math.cos(o.rotation.y),s=Math.sin(o.rotation.y);
 u.cos=Math.abs(c*nx-s*nz);
 return .415*Math.hypot(u.w*u.cos,u.h*(s*nx+c*nz));
}
function compress(u,f){
 u.sx=Math.min(u.sx,1-f*smooth((u.cos-.276)/.424));
 u.sy=Math.min(u.sy,1-f*smooth((.962-u.cos)/.264));
}
function separateHints(items,zScale,size,dt){
 for(const {hint} of items)if(hint?.visible)hint.userData.sx=hint.userData.sy=1;
 for(let i=0;i<items.length;i++){
  const a=items[i].hint;
  if(!a?.visible)continue;
  for(let j=i+1;j<items.length;j++){
   const b=items[j].hint;
   if(!b?.visible)continue;
   const x=b.position.x-a.position.x,z=(b.position.z-a.position.z)*zScale;
   if(Math.abs(x)>2||Math.abs(z)>2)continue;
   const d=Math.max(.0001,Math.hypot(x,z)),nx=x/d,nz=z/d;
   const radius=spanAlong(a,nx,nz)+spanAlong(b,nx,nz);
   const f=clamp(1-(d-.061)/(radius*size),0,.212);
   compress(a.userData,f);compress(b.userData,f);
  }
 }
 const rate=1-Math.exp(-dt*21);
 for(const {hint} of items)if(hint?.visible){
  const u=hint.userData;
  u.fitX=mix(u.fitX,u.sx,rate);u.fitY=mix(u.fitY,u.sy,rate);
  hint.scale.set(u.w*u.fitX,u.h*u.fitY,1);
 }
}

function cartGlow(c){
 const m=material(c.cat,`
    vec2 uv=point*vec2(.865,1.291);
    vec2 d=abs(uv)-vec2(.6126,1.038);
    float r=abs(min(max(d.x,d.y),0.)+length(max(d,0.))-.067);
    float line=1.-smoothstep(.012,.031+fwidth(r),r);
    float opacity=exp(-262.*r*r)*.645+exp(-68.*r*r)*.205+line*.33;
    vec3 color=mix(ink,vec3(1.,.94,.74),.493*line);
 `);
 const o=mesh(c.root,quad,m,0,CY+.015,0);
 o.scale.set(1.73,2.582,1);o.rotation.x=-Math.PI/2;
 o.renderOrder=2;o.visible=false;o.receiveShadow=false;
 return o;
}
// A single draw call for the flowing dots. The alpha ramp, outline
// and soft halo survive both shadow on the belt and sunlight on a lid.
function dotStrip(scene){
 const n=39;
 const g=new T.PlaneGeometry(1,1);
 const dot=new T.InstancedBufferAttribute(new Float32Array(n*4),4);
 const power=new T.InstancedBufferAttribute(new Float32Array(n),1);
 g.setAttribute('dot',dot);g.setAttribute('power',power);
 const uniforms={ink:{value:new T.Color()}};
 const m=new T.ShaderMaterial({
  ...overlay,depthTest:false,uniforms,
  // The gold outline pass marks the selected prop's silhouette. Start
  // the visible dots at its edge so its printed label stays readable.
  stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc,
  vertexShader:`
   attribute vec4 dot;
   attribute float power;
   varying vec2 coords;varying float opacity;
   void main(){
    opacity=power;coords=2.*uv-1.;
    vec4 p=viewMatrix*vec4(dot.xyz,1.);
    p.xy+=position.xy*dot.w;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec2 coords;varying float opacity;
   uniform vec3 ink;
   void main(){
    float d=length(coords);
    float w=.62*fwidth(d);
    float fill=1.-smoothstep(.47-w,.47+w,d);
    float dark=1.-smoothstep(.579-w,.579+w,d);
    float mist=exp(-2.46*d*d);
    float edge=1.-smoothstep(.307,.462,d);
    vec3 core=mix(ink,vec3(1.,.95,.817),edge*.534);
    float ash=1.-smoothstep(.119,.179,max(ink.r,ink.b));
    core=mix(core,mix(ink,vec3(1.,.954,.851),smoothstep(.194,.396,d)),ash);
    vec3 c=mix(ink,mix(vec3(.115,.065,.031),core,fill),dark);
    gl_FragColor=vec4(c,opacity*min(1.,dark+.27*mist));
    #include <colorspace_fragment>
   }`
 });
 const o=new T.InstancedMesh(g,m,n);o.visible=false;o.frustumCulled=false;
 o.renderOrder=8;scene.add(o);
 const path=guidePath(),pos=V();
 function draw(a,b,time,cat,alpha,phone,crossed,cam,it,items,depth,size,dt){
  const dx=b.x-a.x,dz=b.z-a.z;
  const dist=Math.hypot(dx,dz*.678);
  const count=clamp(Math.ceil((6.05-1.04*phone)*dist),8,n);
  // Once the player has crossed the near edge, keep the dots over
  // the carts and clear of the next objects coming down the belt.
  const height=mix(Math.min(.794,.299+.102*dist)+.276*phone,.043,crossed);
  o.count=count;o.visible=dist>.25;
  uniforms.ink.value.set(tones[cat]);
  const cycle=time*(.496+1.18/(1+dist));
  path.aim(a,b,height,cam,it,items,depth,size,dt);
  path.measure(a,b,cam);
  for(let i=0;i<count;i++){
   const f=(i/count+cycle)%1;
   path.point(a,b,path.progress(f),pos);
   const crest=Math.sin(Math.PI*f);
   const radius=(.149+.087*phone)*(.768+.18*crest+.079*Math.cos(6.28*(f-time*1.41)));
   dot.setXYZW(i,pos.x,pos.y,pos.z,radius);
   power.setX(i,alpha*path.visibility(pos)*smooth(f/.078)*smooth((1-f)/.074)*(.78+.22*crest));
  }
  dot.needsUpdate=power.needsUpdate=true;
 }
 return {o,draw,path};
}

function arrival(scene){
 const m=material('can',`
    float d=max(abs(point.y+.45-.885*abs(point.x))-.206,abs(point.x)-.731);
    float s=fwidth(d);
    float edge=1.-smoothstep(-s,.024+s,d);
    float opacity=(1.-smoothstep(.022,.144+s,d))*.947;
    vec3 color=mix(vec3(.091,.047,.023),mix(ink,vec3(1.,.973,.852),.409),edge);
    if(max(ink.r,ink.b)<.15)color=mix(vec3(1.,.956,.853),ink,smoothstep(.048,.184,-d));
 `);
 const o=mesh(scene,quad,m);
 m.depthTest=false;o.receiveShadow=false;o.visible=false;o.renderOrder=9;
 o.scale.set(.367,.292,1);
 return o;
}

export function aids(scene,bins){
 const curve=dotStrip(scene),chevron=arrival(scene),sample=firstDrag(scene);
 const a=V(),b=V();
 let zScale=1,size=1,phone=0;
 function layout(z,s){zScale=z;size=s;phone=clamp((z-1)*1.087);}
 for(const c of bins){
  c.glow=cartGlow(c);
  c.rim.emissive.set(tones[c.cat]);
 }
 function reset(){
  chevron.visible=curve.o.visible=false;sample.update(false,{t:0});
  for(const c of bins){
   c.errorT=c.hitT=c.highlight=0;
   c.glow.visible=false;c.rim.emissiveIntensity=0;c.rim.color.copy(c.baseColor);
   c.lift=0;c.root.scale.y=1;
  }
 }
 function update(dt,t,guide,held,over,running,camera,showDemo,items,touch){
  guide.t+=dt;
  if(running)separateHints(items,zScale,size,dt);
  // Keep a new lesson waiting while the player handles something else.
  // Mastered items have no hint. A returning mistake may cue once more.
  const it=held?(held.hint?.visible?held:null):guide.item;
  const active=it&&running&&(['belt','held','drop','settle'].includes(it.state)||it.state==='fly'&&it.reteach);
  const destination=active?bins.find(c=>c.cat===it.cat):null;
  if(!destination){
   curve.o.visible=chevron.visible=false;
  }else{
   a.copy(it.obj.position);a.z*=zScale;
   a.y+=it.size.y*(size-1)*.5;
   b.set(destination.x,CY+.103,(centerZ-.041)*zScale);
   const wave=.5+.5*Math.sin(guide.t*8.1);
   // Once the hand is over the right cart, let the lit rim be the cue.
   // Leave the same space free for a point award rising out of the bin.
   const clear=held&&over===destination?0:1-smooth(destination.hitT/.148);
   const opacity=clear*smooth(a.distanceTo(b)/.988);
   curve.draw(a,b,guide.t,it.cat,it.state==='fly'&&!it.fly.back?0:.979*opacity,phone,it===held?smooth((it.obj.position.z-.56)/.922):0,camera,it,items,zScale,size,dt);
   chevron.material.uniforms.ink.value.set(tones[it.cat]);
   chevron.material.uniforms.alpha.value=opacity;
   chevron.scale.set(.367*size,.292*size,1).multiplyScalar(1+.14*phone);chevron.position.copy(b);chevron.position.y-=.089+.063*wave;
   chevron.visible=opacity>.01;chevron.quaternion.copy(camera.quaternion);
  }
  sample.update(!!(showDemo&&destination&&!held),guide,a,b,phone,curve.path,touch);
  for(const c of bins){
   c.hitT=Math.max(0,c.hitT-dt);
   const pulse=.5+.5*Math.sin(t*7.43);
   const selected=held&&over===c;
   const target=c===destination?.69+.31*pulse:0;
   // When two quick decisions follow one another, the old score still
   // floats up. Only the current lesson should light a cart underneath it.
   if(!over&&destination&&c!==destination){c.hitT=0;c.highlight=0}
   // A guide can still show the way to another bin. Only the bin
   // that will accept this release can have the raised, bright rim.
   c.lift=mix(c.lift,selected?1:0,1-Math.exp(-dt*26));
   c.root.scale.y=1+.058*c.lift;
   c.highlight=over?(selected?1:0):mix(c.highlight,target,1-Math.exp(-dt*18));
   const success=c.hitT>0?smooth(c.hitT/.402):0;
   const strength=over?c.highlight:Math.max(c.highlight,success);
   c.rim.emissiveIntensity=strength*(c.cat==='trash'?1.67:1.27)+(selected?1.37:over?0:.88*success);
   c.glow.visible=strength>.012;
   c.glow.material.uniforms.alpha.value=selected?1.33:strength;
  }
 }
 reset();return {layout,reset,update,sample};
}
