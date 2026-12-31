import {clamp,mix,V} from './kit.js';

// Keep the guide for one item from looking as if it belongs to its neighbor.
// Test a handful of arcs against the silhouettes on the current camera's
// image plane. Position, hit areas, and sorting rules are unchanged.
const choices=[
 [0,1],[0,.57],[0,1.38],
 [-.365,1],[.365,1],[-.69,.87],[.69,.87],
 [-.546,1.26],[.546,1.26],[-.74,.406],[.74,.406],
 [-1.036,.811],[1.036,.811],
 // On a long crossing, rise clear of a tall nearby object first.
 // The extra tangent fades out over the arc, preserving the landing.
 [0,.61,1,.91],[0,.884,1,.638],
 [0,.728,1.23,.836],[0,.857,.831,.489],
 [-.369,.612,.843,1.12],[.369,.612,.843,1.12]
];
export function guidePath(){
 const p=V(),v=V(),nearby=[];
 let owner=null,aspect=0,side=0,lift=0,reach=0,crest=0,choice=0;
 let length=0,count=0,view;
 function point(a,b,t,out){
  out.lerpVectors(a,b,t);
  const bend=t*(1-t)*4;
  out.x+=(side+reach*(1-t))*bend;out.y+=(lift+crest*(1-t))*bend;
  return out;
 }
 function aim(a,b,high,cam,focus,items,depth,scale,dt){
  const reset=owner!==focus.id||cam.aspect!==aspect;
  if(reset)choice=0;
  owner=focus.id;aspect=cam.aspect;
  view=cam.matrixWorldInverse;
  const pitch=Math.abs(view.elements[9]);
  const bound=1/cam.projectionMatrix.elements[0];
  count=0;
  const held=focus.state==='held';
  const origin=focus.fromBelt;
  const moved=held&&origin?Math.hypot(a.x-origin.x,a.z/depth-origin.z):0;
  // A stationary pickup should not change the side of the arc. Shorten
  // the curve smoothly as the hand moves away from the conveyor.
  if(focus.state==='belt'||held&&moved<.607){
   for(const it of items){
    if(it===focus||it.state!=='belt')continue;
    p.copy(it.obj.position);
    if(p.x<Math.min(a.x,b.x)-1.64||p.x>Math.max(a.x,b.x)+1.64)continue;
    p.y+=it.size.y*(scale-1)*.5;p.z*=depth;
    p.applyMatrix4(view);const k=-1/p.z;
    if(k<=0)continue;
    const obstacle=nearby[count]??={};count++;
    obstacle.x=p.x*k;obstacle.y=p.y*k;
    obstacle.advance=.724*k;
    obstacle.sx=1/((it.rx+.136)*k*scale);
    obstacle.sy=1/((it.size.y*.5+pitch*it.rz*.89+.083)*k*scale);
   }
  }
  // A deeper mobile belt adds a large downward component in the
  // camera plane. Recover the same clearance above the near neighbors.
  const rise=high*(1+Math.max(0,depth-1)*1.364);
  const tangent=(a.x-b.x)*.25,ratio=cam.projectionMatrix.elements[5];
  let best=Infinity,pick=0;
  for(let i=0;i<(count?choices.length:1);i++){
   const [s,h,retract=0,up=0]=choices[i],height=Math.min(.98,high*h),extra=height-high;
   const start=tangent*retract,raise=rise*up;
   let cost=.17*(start*start+raise*raise)+.57*s*s+1.08*extra*extra+(i===choice?0:.143)+(reset?0:.33*(s-side)**2+.112*(reach-start)**2);
   if(cost>best)continue;
   for(let j=1;j<16;j++){
    const t=j/16,k=4*t*(1-t);
    p.lerpVectors(a,b,t);
    p.x+=(s+start*(1-t))*k;p.y+=(height+raise*(1-t))*k;
    p.applyMatrix4(view);
    const zoom=-1/p.z,x=p.x*zoom,y=p.y*zoom;
    const over=Math.max(0,Math.abs(x/bound)-.967);
    cost+=58*over*over;
    if(Math.abs(x/bound)<.245)cost+=212*Math.max(0,y*ratio-.342)**2;
    for(let n=0;n<count;n++){
     const ob=nearby[n],dx=(x-ob.x)*ob.sx,dy=(y-ob.y)*ob.sy;
     // The source rides alongside its neighbors. The destination stays
     // fixed. Prefer the side which stays clear as they travel together.
     const ahead=dx-t*ob.advance*ob.sx;
     const hit=Math.max(0,1.266-dx*dx-dy*dy);
     const soon=Math.max(0,1.132-ahead*ahead-dy*dy);
     cost+=hit*hit*4+soon*soon*1.56;
    }
    if(cost>best)break;
   }
   if(cost<best){best=cost;pick=i}
   if(!i&&cost<.08)break;
  }
  choice=pick;
  const rate=reset||held&&a.z>depth*1.037?1:1-Math.exp(-dt*(held?21:17));
  side=mix(side,choices[pick][0],rate);
  lift=mix(lift,Math.min(.98,high*choices[pick][1]),rate);
  reach=mix(reach,tangent*(choices[pick][2]||0),rate);
  crest=mix(crest,rise*(choices[pick][3]||0),rate);
 }
 // Arc length on the image plane gives even spacing around tight bends,
 // especially on a tall phone with its steeper view of the belt.
 const steps=24;
 const lengths=new Float32Array(steps+1);
 function measure(a,b,cam){
  let x=0,y=0;
  length=0;
  for(let i=0;i<=steps;i++){
   point(a,b,i/steps,v).applyMatrix4(cam.matrixWorldInverse);
   const nx=-v.x/v.z,ny=-v.y/v.z;
   if(i>0)length+=Math.hypot(nx-x,ny-y);
   x=nx;y=ny;
   lengths[i]=length;
  }

 }
 function progress(f){
  const d=f*length;
  let j=1;
  while(lengths[j]<d&&j<steps)j++;
  return clamp((j-1+(d-lengths[j-1])/Math.max(1e-7,lengths[j]-lengths[j-1]))/steps);
 }
 // If the belt is packed, give priority to seeing the object itself.
 function visibility(pos){
  if(!count)return 1;
  p.copy(pos).applyMatrix4(view);
  const x=-p.x/p.z,y=-p.y/p.z;
  let visible=1;
  for(let i=0;i<count;i++){
   const ob=nearby[i],d=((x-ob.x)*ob.sx)**2+((y-ob.y)*ob.sy)**2;
   visible=Math.min(visible,clamp((d-.542)*2.18));
  }
  return visible;
 }
 return {point,aim,measure,progress,visibility};
}
