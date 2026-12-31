// Surface helpers shared by the face rig, safety gear and clothing.
import * as T from 'three';
import {V,mesh,geo,clamp,mix,mat} from '../kit.js';
export const TAU=2*Math.PI;
export const gauss=(a,b)=>Math.exp(-a*a-b*b);
export const sq=a=>a*a;
export const spow=(v,e)=>Math.sign(v)*Math.abs(v)**e;
export function profile(points,y){
 if(y<=points[0][0])return points[0].slice(1);
 if(y>=points.at(-1)[0])return points.at(-1).slice(1);
 let j=1;while(points[j][0]<y)j++;
 const v=points[j-1],w=points[j],p=points[Math.max(0,j-2)],q=points[Math.min(points.length-1,j+1)];
 const d=w[0]-v[0],t=(y-v[0])/d,t2=t*t,t3=t2*t,values=[];
 for(let k=1;k<v.length;k++){
  const b=(w[k]-p[k])/(w[0]-p[0])*d,c=(q[k]-v[k])/(q[0]-v[0])*d;
  values.push((2*t3-3*t2+1)*v[k]+(t3-2*t2+t)*b+(-2*t3+3*t2)*w[k]+(t3-t2)*c);
 }
 return values;
}
// Parameterized grid. Columns run across from left to right and rows up.
// Reusing buffers lets eyelids, lips and brows deform without allocations.
export function patch(parent,m,nx,ny,sample,reverse=false){
 const idx=[],uv=[],count=(1+nx)*(1+ny);
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  uv.push(i/nx,j/ny);
  if(i<nx&&j<ny){
   const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;
   if(reverse)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c);
  }
 }
 const g=geo(new Float32Array(count*3),idx,uv);
 const o=mesh(parent,g,m);
 o.frustumCulled=false;
 const pos=g.attributes.position;
 let colors=m.vertexColors?new T.Float32BufferAttribute(new Float32Array(count*3),3):null;
 if(colors)g.setAttribute('color',colors);
 function set(fn,updateNormals=true){
  let k=0;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++,k++){
   const p=fn(i/nx,j/ny,i,j);
   pos.setXYZ(k,p[0],p[1],p[2]);
   if(colors&&p.length>=6)colors.setXYZ(k,p[3],p[4],p[5]);
  }
  pos.needsUpdate=true;
  if(colors)colors.needsUpdate=true;
  if(updateNormals)g.computeVertexNormals();
 }
 if(sample)set(sample);
 return {obj:o,g,set};
}
// Tubes along a line on the face, with a custom width and depth at every sample.
export function stroke(parent,material,steps=17,sides=7){
 const skin=patch(parent,material,sides,steps);
 const points=new Array(steps+1),pos=skin.g.attributes.position;
 const outline=Array.from({length:sides+1},(_,i)=>({x:Math.cos(i/sides*TAU),z:Math.sin(i/sides*TAU)}));
 function set(fn){
  for(let j=0;j<=steps;j++)points[j]=fn(j/steps,j);
  let index=0;
  for(let j=0;j<=steps;j++){
   const p=points[j],a=points[Math.max(0,j-1)],b=points[Math.min(steps,j+1)];
   const dx=b[0]-a[0],dy=b[1]-a[1],len=1/Math.max(.00001,Math.hypot(dx,dy));
   const z=p[4]??p[3];
   for(const edge of outline){
    const r=edge.x*p[3];
    pos.setXYZ(index++,p[0]-dy*len*r,p[1]+dx*len*r,p[2]+edge.z*z);
   }
  }
  pos.needsUpdate=true;
  skin.g.computeVertexNormals();
 }
 return {...skin,set};
}
export function fixedStroke(p,material,fn,steps=18,sides=7){
 const curve=stroke(p,material,steps,sides);curve.set(fn);return curve.obj;
}
export function gradientColor(c1,c2,t){
 return [mix(c1.r,c2.r,t),mix(c1.g,c2.g,t),mix(c1.b,c2.b,t)];
}
export function makePalette(lupe){
 const complexion=lupe?0xd98f50:0xdc9150;
 const skin=mat(complexion,.6,0,{emissive:0x6d1b11,emissiveIntensity:.10});
 const face=mat(0xffffff,.459,0,{vertexColors:true,emissive:0x9a4613,emissiveIntensity:.071});
 // Forward-scattered light at the nose and cheek silhouette.
 face.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 facePt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfacePt=position;');
  s.fragmentShader='varying vec3 facePt;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float edge=pow(1.-max(0.,dot(normal, normalize(vViewPosition))),3.);
   float hot=dot(normal,normalize(vec3(-.31,.38,1.)));
   vec2 ft=facePt.xy*vec2(-1.,1.);
   float soft=smoothstep(.76,.985,hot);
   float nose=exp(-22.*dot(ft-vec2(.06,-.29),ft-vec2(.06,-.29)));
   float cheek=exp(-14.*dot(vec2(abs(ft.x)-.516,ft.y+.328),vec2(abs(ft.x)-.516,ft.y+.328)));
   float grain=fract(sin(dot(floor(facePt.xy*272.),vec2(12.9898,78.233)))*43758.5453);
   outgoingLight=outgoingLight*(.788+soft*.154+.092*grain+.123*nose) + edge*vec3(.16,.038,.005)
     +vec3(1.,.72,.405)*(.141*nose+.051*cheek)*pow(max(hot,0.),25.);
   #include <opaque_fragment>
  `);
 };
 // The lower part of each glove turns away from the light at the guard.
 function knit(color,roughness,vertexColors=false){
  const m=mat(color,roughness,.06,{vertexColors});
  m.onBeforeCompile=s=>{
   s.vertexShader='varying float vCuff;\n'+s.vertexShader.replace('#include <project_vertex>',`
    vCuff=smoothstep(1.043,1.204,(modelMatrix*vec4(transformed,1.)).y);
    #include <project_vertex>
   `);
   s.fragmentShader='varying float vCuff;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight*=.384+.691*vCuff;
    #include <opaque_fragment>
   `);
  };
  return m;
 }
 const lipBase=lupe?0xc87149:0xd97d4d;
 return {
  complexion:new T.Color(complexion),skin,face,
  lip:mat(lipBase,.42),topLip:mat(lupe?0xa64d32:0xb45b33,.55),
  darkLip:mat(0x87371f,.66),inside:mat(0x592513,.75),tooth:mat(0xfff6db,.4),
  tongue:mat(0xe77668,.56),crease:mat(lupe?0x864125:0xa0502e,.68),
  hair:mat(lupe?0x271513:0x392017,.58),lock:mat(lupe?0x3b231c:0x4b2a1c,.56),
  brow:mat(lupe?0x432110:0x512b14,.74),lash:mat(0x381707,.73),nostril:mat(0x732b18,.71),
  hood:mat(0x152e45,.85),cloth:mat(0x224463,.81),rim:mat(0x365677,.82),
  reflective:mat(0xc1bc9d,.52,.16),vest:mat(0xbccd15,.65,.02),binding:mat(0xdbe13b,.66),
  gloves:knit(0x515353,.72),digits:knit(0x595b59,.698,true),palm:mat(0x3a3c39,.83),thread:mat(0x797871,.68),zip:mat(0x282d28,.64,.1)
 };
}
