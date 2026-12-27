import {sample,height,clamp,smooth} from './terrain.js';
import {stream,noise} from './noise.js';
import {features,lines,lineX} from './course.js';

// The visible surface and collision queries share one packed set of faces.
// Index the upward facets in 4 m bins so most ski ticks only check one key.
let layout;
const index=(x,d)=>(Math.floor(x/4)+128)+256*Math.floor(d/4);

// Cut the sharp corners off the broader shoulders. Each angular column
// runs from the buried foot through the exposed wall to the snowy cap.
function weather(ring,tip,size){
  if(size<.92)return ring;
  const mix=(a,b,t)=>({
    x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,
    top:a.top+(b.top-a.top)*t
  });
  const large=size>=2;
  // Erode an isolated tooth into a short ridge. The convex cap below
  // approaches its high point nearly horizontally, instead of forming
  // a pyramid with a single exposed vertex.
  const centre=ring.reduce((p,r,i)=>mix(p,r[2],1/(i+1)),tip);
  tip.x+=(centre.x-tip.x)*.55;
  tip.z+=(centre.z-tip.z)*.55;
  tip.y=centre.y+clamp((tip.y-centre.y)*.71,.19*size,.6*size);
  for(let pass=0;pass<(large?2:1);pass++){
    const cut=[];
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      for(const t of [.19,.81])cut.push(a.map((v,j)=>mix(v,b[j],t)));
    }
    ring=cut;
  }
  // Break the outline along the local bedding. Use spatial samples so
  // adjoining rocks share veins without sharing a polygonal silhouette.
  const amount=Math.min(1.24,.55*size);
  function chip(p){
    const {x,y,z}=p;
    const scale=amount*smooth(.16,.63,p.top);
    const side=noise(x*1.32+y*.27,z*1.11);
    const flake=noise(z*1.7-y*.53,x*1.95);
    const bed=noise(x*.56+z*.19,y*.27+z*.65);
    p.x+=scale*(.17*side+.06*bed);
    p.z+=scale*(.12*flake+.05*bed);
    p.y+=scale*(.35*bed+.17*flake+.12*side);
    return p;
  }
  const rounded=ring.map(([foot,side,rim])=>{
    const cap=t=>{
      const p=mix(rim,tip,t);
      p.y+=.76*(tip.y-rim.y)*t*(1-t);
      return p;
    };
    const profile=[foot,side,mix(side,rim,.71),cap(.15)];
    if(large)profile.push(cap(.48),cap(.76));
    return profile.map(chip);
  });
  chip(tip);
  return rounded;
}

function settle(N,vertices){
  // Snow rounds upward facets but leaves distinct planes on the walls.
  let j=N.length-vertices.length*3;
  for(const v of vertices){
    const f=.91*smooth(.37,.88,v.top)*smooth(-.11,.4,N[j+1]);
    if(f>0){
      const w=f/(Math.hypot(v.nx,v.ny,v.nz)||1);
      const x=N[j]*(1-f)+v.nx*w;
      const y=N[j+1]*(1-f)+v.ny*w;
      const z=N[j+2]*(1-f)+v.nz*w;
      const l=Math.hypot(x,y,z)||1;
      N[j]=x/l;N[j+1]=y/l;N[j+2]=z/l;
    }
    j+=3;
  }
}

// A submillimetre shift can change the height of a nearly vertical face
// by centimetres. Project the same vertices the GPU receives into the bins.
function pack(v){
  v.x=Math.fround(v.x);
  v.y=Math.fround(v.y);
  v.z=Math.fround(v.z);
}

export function rockLayout(){
  if(layout)return layout;
  const rnd=stream(638914),slots=new Map(),bins=new Map();
  const ground={};
  let count=0;
  function indexFace(a,b,c,area){
    const x0=Math.floor(Math.min(a.x,b.x,c.x)/4),x1=Math.floor(Math.max(a.x,b.x,c.x)/4);
    const d0=Math.floor(-Math.max(a.z,b.z,c.z)/4),d1=Math.floor(-Math.min(a.z,b.z,c.z)/4);
    const face=[a.x,-a.z,a.y,(b.x-a.x)/area,(a.z-b.z)/area,b.y-a.y,
      (c.x-a.x)/area,(a.z-c.z)/area,c.y-a.y,Math.max(a.y,b.y,c.y)];
    for(let x=x0;x<=x1;x++)for(let d=d0;d<=d1;d++){
      const k=x+128+d*256;
      let cell=bins.get(k);
      if(!cell)bins.set(k,cell=[]);
      cell.push(...face);
    }
  }
  function deposit(x,d,scale,special=0){
    const g=sample(x,d,ground);
    if(g.surface!=='rock')return;
    const slope=Math.hypot(g.dx,g.dd);
    if(slope<1.23||d>1002||d<0)return;
    const space=Math.min(...lines.map(line=>Math.abs(x-lineX(line,d))));
    if(space<(special?2.6:6.3))return;
    // Shape a rock from its own seed. Smoothing an unrelated ridge may
    // now reject a candidate without moving rocks on the rest of the face.
    const rnd=stream(Math.imul(x*256,73687)^Math.imul(d*256,263323));
    const key=Math.floor((x+480)/152)+Math.floor(d/142)*11;
    if(!slots.has(key))slots.set(key,{P:[],N:[],H:[]});
    const {P,N,H}=slots.get(key);
    const nx=-g.dx/slope,nz=g.dd/slope;
    const base=g.y;
    const slip=noise(.034*x,.031*d);
    // Deflation exposes much more on a vertical face than on a rounded
    // rib, where only small shards break through the snow coating.
    const sheer=smooth(1.78,2.75,slope);
    const size=scale*clamp((space-2)*.16,.28,1)*(.28+.64*sheer);
    const bedding=.18+.34*slip;
    const jagged=.72+1.3*rnd();
    const number=2+Math.floor(rnd()*3);
    for(let m=0;m<number;m++){
      const ledge=m===0;
      const w=size*(ledge?1.34:.23+.61*rnd());
      const high=w*(.42+.54*rnd())*jagged;
      const rad=w*(.32+.4*rnd());
      const along=ledge?0:(rnd()-.5)*size*2.8;
      const shift=ledge?-rad*.35:(rnd()-.43)*size*.64;
      const cx=x+along*nz+shift*nx,cz=-d-along*nx+shift*nz;
      const groundY=height(cx,-cz);
      const cy=(ledge?base:clamp(base+bedding*along+(rnd()-.57)*high,groundY-high*.82,groundY+high*.25))-.24*(1-sheer);
      const angle=.73*(rnd()-.5);
      const fx=nx*Math.cos(angle)+nz*Math.sin(angle);
      const fz=nz*Math.cos(angle)-nx*Math.sin(angle);
      const shear=.38*(rnd()-.5)+.26*slip;
      const lean=rnd()*.53-.36;
      const n=5+(rnd()>.54?1:0);
      const ring=[];
      const at=(u,v,z,h)=>{
        u+=z*shear;v+=z*lean;
        return {x:cx+u*fz+v*fx,y:cy+z+u*bedding-v*.17,z:cz-u*fx+v*fz,top:h};
      };
      for(let k=0;k<n;k++){
        const a=(k+rnd()*.49)*Math.PI*2/n;
        const sx=Math.cos(a),sz=Math.sin(a);
        const skew=.86+.34*rnd();
        const u=w*Math.sign(sx)*Math.pow(Math.abs(sx),.69)*skew;
        const v=rad*Math.sign(sz)*Math.pow(Math.abs(sz),.69)*skew;
        const z=high*(.6+rnd()*.4);
        const taper=.58+rnd()*.35;
        ring.push([at(1.14*u,1.08*v,-high*(1.27+rnd()*.5)-.39,0),
          at(u,v,z*(.22+rnd()*.42),.51),at(taper*u,taper*v,z,.92)]);
      }
      const tip=at((rnd()-.5)*w*.77,(rnd()-.5)*rad*.57,high*(.97+rnd()*.38),1);
      const shape=weather(ring,tip,Math.max(w,.72*high));
      for(const profile of shape)for(const v of profile)pack(v);
      pack(tip);
      const vertices=shape!==ring?[]:null;
      function tri(a,b,c){
        const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z;
        const vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z;
        const dx=uy*vz-uz*vy,dy=uz*vx-ux*vz,dz=ux*vy-uy*vx;
        const len=Math.hypot(dx,dy,dz)||1;
        if(dy>1e-8)indexFace(a,b,c,dy);
        for(const v of [a,b,c]){
          P.push(v.x,v.y,v.z);H.push(v.top);
          N.push(dx/len,dy/len,dz/len);
          if(vertices){
            const w=1/Math.sqrt(len);
            v.nx=(v.nx||0)+dx*w;
            v.ny=(v.ny||0)+dy*w;
            v.nz=(v.nz||0)+dz*w;
            vertices.push(v);
          }
        }
      }
      const last=shape[0].length-1;
      for(let i=0;i<shape.length;i++){
        const a=shape[i],b=shape[(i+1)%shape.length];
        for(let j=0;j<last;j++){
          tri(a[j],a[j+1],b[j]);
          tri(b[j],a[j+1],b[j+1]);
        }
        tri(a[last],tip,b[last]);
      }
      if(vertices)settle(N,vertices);
      count++;
    }
  }
  // Stratified sampling over the whole face keeps clusters coherent. The
  // handful of very steep scarps get more fractures per horizontal metre.
  for(let i=0;i<23800;i++){
    const x=(rnd()-.5)*865,d=24+933*rnd();
    const size=.31+Math.pow(rnd(),1.85)*2.84;
    deposit(x,d,size);
  }
  for(const f of features){
    if(f.kind==='cliff'){
      for(let i=0;i<f.width*1.42;i++){
        const x=f.x+(rnd()-.5)*(f.width+12);
        deposit(x,f.d+.46+rnd()*4.3+(x-f.x)*f.slope*.55,.64+rnd()*1.97,1);
      }
    }else if(f.kind==='couloir'||f.kind==='chute'){
      for(let i=0;i<164;i++){
        const d=f.d+(rnd()-.5)*101;
        const x=lineX(lines[f.route],d)+(rnd()>.5?1:-1)*(.45*f.width+rnd()*9.5);
        deposit(x,d,.46+rnd()*2.2);
      }
    }
  }
  for(const [k,cell] of bins)bins.set(k,new Float32Array(cell));
  const chunks=[];
  for(const {P,N,H} of slots.values())if(P.length)
    chunks.push({P:new Float32Array(P),N:new Float32Array(N),H:new Float32Array(H)});
  return layout={count,bins,chunks};
}

export function stoneHeight(x,d,minimum=-Infinity) {
  const cell=rockLayout().bins.get(index(x,d));
  if(!cell)return minimum;
  let top=minimum;
  for(let i=0;i<cell.length;i+=10){
    if(cell[i+9]<=top)continue;
    const u=x-cell[i],v=d-cell[i+1];
    const a=u*cell[i+7]-v*cell[i+6];
    if(a<0||a>1)continue;
    const b=v*cell[i+3]-u*cell[i+4];
    if(b<0||a+b>1)continue;
    top=Math.max(top,cell[i+2]+a*cell[i+5]+b*cell[i+8]);
  }
  return top;
}
