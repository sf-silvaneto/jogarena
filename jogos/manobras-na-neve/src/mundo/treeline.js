import * as T from 'three';
import {airShader} from './atmosphere.js';
import { height, sample, smooth } from './terrain.js';
import { stream } from './noise.js';
import { treeLayout } from './groves.js';
import { pineBrush, pineShadows } from './pinebrush.js';

const V=T.Vector3,UP=new V(0,1,0);
const {sin,cos,PI}=Math;

function groveGeometry() {
  const position=[],uv=[],colour=[],index=[],detail=[];
  function point(p,c,t=1,u=.96,v=.04,flex=0){
    position.push(p.x,p.y,p.z);
    colour.push(c.x*t,c.y*t,c.z*t,flex);
    uv.push(u,v);
  }
  function quad(indices=index){
    const n=position.length/3;
    indices.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  // A tapered, faceted stem. Keep a dull, blue cast on the weathered side.
  function wood(a,b,r,s,c,n=4){
    const axis=new V().subVectors(b,a).normalize();
    const u=new V().crossVectors(axis,Math.abs(axis.y)>.93?new V(0,0,1):UP).normalize();
    const v=new V().crossVectors(axis,u),w=new V();
    const k=position.length/3;
    for(let j=0;j<=n;j++){
      const angle=j*2*PI/n;
      w.copy(u).multiplyScalar(cos(angle)).addScaledVector(v,sin(angle));
      const t=.76+.68*Math.max(0,-w.x*.86+w.y*.49+w.z*.12);
      const tx=.784+.148*j/n;
      point(a.clone().addScaledVector(w,r),c,t,tx,.044);
      point(b.clone().addScaledVector(w,s),c,t*1.07,tx,.219);
      const i=k+j*2;
      if(j<n)index.push(i,i+1,i+2,i+2,i+1,i+3);
    }
  }
  function spray(root,tip,width,c,cell,upper=false) {
    const u=(cell%4)*.25,v=1-(cell>>2)*.25;
    const flex=cell===14?0:root.distanceTo(tip);
    quad(upper?detail:index);
    point(root.clone().addScaledVector(width,-1),c,.66,u,v-.25);
    point(root.clone().addScaledVector(width,1),c,.77,u,v);
    point(tip.clone().addScaledVector(width,-1),c,.92,u+.25,v-.25,flex);
    point(tip.clone().addScaledVector(width,1),c,1.15,u+.25,v,flex);
  }
  function blade(root,bend,tip,c,dx,dz) {
    const i=position.length/3;
    quad();
    const edge=new V(dx,0,dz);
    point(root.clone().sub(edge),c,.54);
    point(root.clone().add(edge),c,.62);
    point(bend.clone().addScaledVector(edge,-.74),c,1,.96,.04,.46);
    point(bend.clone().addScaledVector(edge,.74),c,.92,.96,.04,.46);
    point(tip,c,1.32,.96,.04,1.58);
    index.push(i+2,i+3,i+4);
  }
  function build(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
    geo.setAttribute('colour',new T.Float32BufferAttribute(colour,4));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    // Keep the top fans at the end so a distant grove can draw just its
    // side sprays and wood without another geometry allocation.
    geo.setIndex(index.concat(detail));
    geo.userData.farCount=index.length;
    geo.computeBoundingSphere();
    return geo;
  }
  return {wood,spray,blade,build};
}

function pine(geo,tree,shadow) {
  const {x,y,d,h,seed,snag}=tree;
  const rnd=stream(seed),v=()=>rnd()-.5;
  const age=smooth(.7,4,h);
  const lean=(rnd()*.24-.042)*(1-.4*age);
  const bend=v()*.17;
  const frost=.1+.85*rnd();
  const wind=.19+.24*rnd();
  const bark=snag?new V(.44,.385,.346):new V(.32,.245,.171);
  const trunk=[],steps=snag?8:6;
  // The wood often starts out lying down, then grows upwards on the
  // sheltered side. Offset the fork and the leader separately.
  for(let j=-1;j<=steps;j++) {
    const f=j/steps;
    const r=j>0?(snag?.052:.021):0;
    const root=new V(x+h*(lean*(1-(1-f)**2)+r*v()),y+f*h,-d+h*(bend*f+r*v()));
    if(j>=0){
      const a=trunk[j];
      const radius=(1.08-f)*.021*h+.006;
      geo.wood(a,root,radius,radius*.74,bark,4);
      if(j>0)shadow.mark(a,root,1.8*radius);
    }
    trunk.push(root);
  }
  const onTrunk=f=>{
    const j=Math.floor(f*steps);
    return trunk[j+1].clone().lerp(trunk[j+2],f*steps-j);
  };
  const radius=(.29+.168*rnd())*(1-.23*age)*h;
  const start=.036+.144*rnd()*age;
  const groups=snag?6:Math.floor(7+3*age+rnd()*3);
  let angle=2*PI*rnd();
  for(let j=0;j<groups;j++){
    const f=start+(.956-start)*j/groups;
    const width=radius*(1.1-.92*f)*(1-.18*smooth(.27,0,f));
    const count=snag?2:3+Math.floor(3*rnd());
    angle+=2.38+.51*v();
    for(let k=0;k<count;k++) {
      const t=f+.047*rnd();
      const root=onTrunk(t);
      angle+=2*PI/count+.38*v();
      const reach=(.63+rnd()*.64)*(1+wind*cos(angle));
      const len=width*reach;
      const twist=.34*v();
      const pitch=.07+.49*v()+.73*t**3;
      const axis=new V(cos(angle),pitch,sin(angle)).normalize();
      const tip=root.clone().addScaledVector(axis,len);
      if(snag){
        const fork=root.clone().lerp(tip,.45);
        fork.y-=len*(.1+.16*v());
        const twig=fork.clone().add(new V(cos(angle+.62),.44+.66*v(),sin(angle+.62)).multiplyScalar(len*.4));
        if(rnd()<.23)tip.lerp(fork,.64);
        geo.wood(root,fork,.034*len,.021*len,bark,3);
        geo.wood(fork,tip,.024*len,.004*len,bark,3);
        geo.wood(fork,twig,.017*len,.002*len,bark,3);
        geo.spray(fork,tip,new V(0,len*.19,0),new V(1,1,.96),14);
        shadow.mark(root,fork,.058*len);
        shadow.mark(fork,tip,.033*len);
        continue;
      }
      // An occasional bare spur, wind-packed snow on the upper fans,
      // and a little more daylight at the ends of these than at the trunk.
      const dead=t<.34&&rnd()<.1;
      const snow=rnd()<frost;
      const c=1.03+.25*v()+.16*t-.24*axis.x;
      const tone=new V(c,c*.993,c*.98+.043);
      const across=new V(-sin(angle),0,cos(angle)).applyAxisAngle(axis,twist);
      const upright=new V().crossVectors(across,axis);
      const side=(dead?14:(snow?8:0)+Math.floor(rnd()*4));
      geo.spray(root,tip,upright.multiplyScalar(len*.371),tone,side);
      if(!dead&&t<.86){
        const top=snow?12+Math.floor(rnd()*2):4+Math.floor(rnd()*4);
        geo.spray(root,tip,across.multiplyScalar(len*.44),tone,top,true);
      }
      const a=root.clone().lerp(tip,.22);
      shadow.mark(root,a,len*.041);
      shadow.mark(a,tip,dead?len*.032:len*.157);
      if(!dead&&t<.86&&len>.2*h){
        const edge=root.clone().lerp(tip,.7);
        shadow.mark(a,edge.clone().addScaledVector(across,.49),len*.126);
        shadow.mark(a,edge.clone().addScaledVector(across,-.41),len*.102);
      }
    }
  }
  if(snag)return;
  // The slender leader grows almost vertically.
  for(let i=0;i<4;i++){
    const a=angle+i*2.38;
    const from=onTrunk(i===0?.866:.912);
    const width=h*(i===0?.021:.062);
    const to=new V(x+lean*h+width*cos(a),y+h*(i===0?1.023:.98+v()*.055),-d+bend*h+width*sin(a));
    const side=new V(-sin(a),0,cos(a)).multiplyScalar(.054*h);
    geo.spray(from,to,side,new V(1.25,1.21,1.17),rnd()<frost?9:2);
    shadow.mark(from,to,.031*h);
  }
}

function sedge(geo) {
  const rnd=stream(3324),detail=stream(9632);
  const grass=new V(.636,.49,.309);
  let stands=0;
  for(let i=0;i<5500&&stands<34;i++){
    const x=rnd()*470-235,d=748+rnd()*211;
    if(sample(x,d).surface!=='rock')continue;
    const u=x+rnd()*5-2.5,v=d-rnd()*4.5;
    const {dx,dd,surface}=sample(u,v);
    if(surface==='rock'||dx*dx+dd*dd>1.1)continue;
    stands++;
    for(let cluster=0;cluster<3;cluster++){
      const a=u+rnd()*.85,b=v+rnd()*.66;
      const h=.15+.32*rnd();
      for(let k=0;k<18;k++){
        const r=k<12?rnd:detail;
        const phi=r()*PI*2;
        const span=h*(.19+.74*r());
        const xx=a+.047*cos(phi),z=b+.039*sin(phi);
        const y=height(xx,z)-.043;
        const start=new V(xx,y,-z);
        const tip=new V(xx+cos(phi)*span+.054,y+h*(.45+r()*.72),-z+sin(phi)*span);
        const mid=start.clone().lerp(tip,.37);
        mid.y+=span*(.1+.24*detail());
        const tint=grass.clone().multiplyScalar(.81+.39*detail());
        const width=.004+.004*detail();
        geo.blade(start,mid,tip,tint,width*sin(phi),-width*cos(phi));
      }
    }
  }
}

// Keep woody stems fixed and bend only the distal end of each spray. The
// same gust displaces the branches in the live shadow and colour passes.
const breeze=`
  uniform float gustTime,storm;
  attribute vec4 colour;
  vec3 sway(vec3 p) {
    float phase=dot(p,vec3(.243,.557,-.092));
    float wave=sin(gustTime*2.43-phase)+.41*sin(gustTime*5.06-3.22*phase);
    return p+colour.w*(1.+storm*1.55)*wave*vec3(.012,.005,.003);
  }
`;
const leafShader={
  vertexShader:breeze+`
    varying vec2 uv0;
    varying vec3 tint;
    varying float distanceToEye;
    void main() {
      uv0=uv;
      tint=colour.rgb;
      distanceToEye=length(cameraPosition-position);
      gl_Position=projectionMatrix*viewMatrix*vec4(sway(position),1.);
    }`,
  fragmentShader:`uniform sampler2D brush;
    ${airShader}
    uniform float dawn,storm;
    varying vec2 uv0;
    varying vec3 tint;
    varying float distanceToEye;
    void main() {
      // At a distance the scattered needles average to a lower alpha.
      // Stop before mip levels mix the colours of neighbouring branches.
      vec2 footprint=fwidth(uv0)*1024.;
      float lod=clamp(log2(max(1.,max(footprint.x,footprint.y)))-.72,0.,5.45);
      vec2 tile=floor(uv0*4.)*.25;
      float margin=exp2(lod)*.00076;
      vec2 uv=clamp(uv0,tile+margin,tile+.25-margin);
      vec4 ink=textureLod(brush,uv,lod);
      float coverage=smoothstep(.09,.51,ink.a+.11*smoothstep(2.,5.,lod));
      if(coverage<.16)discard;
      vec3 lit=tint*ink.rgb/max(ink.a,.04);
      lit+=vec3(.014,.026,.046)*(1.-smoothstep(.12,.9,lit.r));
      lit*=mix(vec3(1.),vec3(1.07,.875,.736),dawn);
      lit=mix(lit,lit*vec3(.71,.8,.95)+vec3(.058,.063,.066),storm);
      gl_FragColor=sRGBTransferEOTF(vec4(throughAir(lit,distanceToEye),coverage));
      #include <colorspace_fragment>
    }`
};

// The apron is not flat. Draping a small mesh on the snow and projecting
// in the shader keeps the shadow length tied to the local slope.
function footprints(trees,uniforms){
  const position=[],root=[],index=[],ids=[];
  const nx=8,nz=3;
  trees.forEach(({x,y,d,h},id)=>{
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const u=x+h*(3.52*i/nx-.58);
      const v=d+h*(1.48*j/nz-.67);
      const k=position.length/3;
      position.push(u,height(u,v)+.013,-v);
      root.push(x,y,-d,1/h);
      ids.push(id);
      if(i<nx&&j<nz)index.push(k,k+1,k+nx+1,k+nx+1,k+1,k+nx+2);
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('root',new T.Float32BufferAttribute(root,4));
  geo.setAttribute('id',new T.Float32BufferAttribute(ids,1));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  const material=new T.ShaderMaterial({
    uniforms,
    transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-.8,
    vertexShader:`uniform vec3 sun,rider;
      uniform float dawn,eyeScale;
      attribute vec4 root;
      attribute float id;
      varying vec2 local,lamp,live,slot;
      varying float fog;
      void main(){
        vec3 right=normalize(cross(vec3(0.,1.,0.),sun));
        vec3 up=cross(sun,right);
        vec3 diff=(position-root.xyz)*root.w;
        vec3 delta=position-rider;
        local=diff.xz;
        live=vec2(dot(delta,right),dot(delta,up));
        lamp=vec2(dot(diff,right),dot(diff,up))*40.+vec2(32.,15.);
        slot=vec2(mod(id,32.),floor(id/32.)+dawn*16.)*64.;
        fog=1.-smoothstep(150.,710.,distance(position,cameraPosition)*eyeScale);
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform sampler2D silhouettes;
      uniform float dawn,storm;
      varying vec2 local,lamp,live,slot;
      varying float fog;
      void main(){
        float edge=max(abs(live.x),abs(live.y));
        float fade=smoothstep(13.9,14.08,edge);
        float border=max(abs(lamp.x-32.),abs(lamp.y-32.));
        float mask=texture2D(silhouettes,(slot+lamp)/2048.,-.51).r;
        mask=smoothstep(.035,.87,mask)*(1.-smoothstep(29.,32.,border));
        float contact=.62*pow(1.-smoothstep(.005,.335,length(local)),2.);
        float castMask=.93*mask*fade*(1.-storm);
        vec3 dye=mix(vec3(.062,.148,.314),vec3(.098,.096,.202),dawn);
        dye=mix(dye,vec3(.026,.048,.083),contact);
        gl_FragColor=vec4(dye,fog*(contact+castMask*(1.-contact)));
        #include <colorspace_fragment>
      }`
  });
  return new T.Mesh(geo,material);
}

export function createTreeline(scene,mountainAir) {
  const trees=treeLayout(),shadow=pineShadows();
  const brush=pineBrush();
  const uniforms={
    mountainAir,brush:{value:brush},silhouettes:{value:shadow.texture},
    sun:{value:new V(-.8,.6,.1).normalize()},rider:{value:new V()},
    dawn:{value:0},storm:{value:0},eyeScale:{value:1},gustTime:{value:0}
  };
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,alphaToCoverage:true,...leafShader
  });
  // Expose the brush on the material for the live cutout shadow pass.
  material.map=brush;
  material.alphaTest=.35;
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  depth.onBeforeCompile=shader=>{
    shader.uniforms.gustTime=uniforms.gustTime;
    shader.uniforms.storm=uniforms.storm;
    shader.vertexShader=breeze+shader.vertexShader.replace('#include <begin_vertex>',
      'vec3 transformed=sway(position);');
  };
  function group(geo) {
    const mesh=new T.Mesh(geo.build(),material);
    mesh.castShadow=true;
    mesh.customDepthMaterial=depth;
    scene.add(mesh);
    return mesh;
  }
  const groups=new Map();
  trees.forEach((tree,i)=>{
    const key=Math.floor(tree.x/112)*16+Math.floor(tree.d/100);
    if(!groups.has(key))groups.set(key,groveGeometry());
    shadow.start(tree,i);
    pine(groups.get(key),tree,shadow);
  });
  const stands=Array.from(groups.values(),group);
  groups.clear();
  const grass=groveGeometry();
  sedge(grass);
  const tufts=group(grass);
  const masks=footprints(trees,uniforms);
  scene.add(masks);
  function update(s,time,weather,quality,sunDir,camera) {
    uniforms.dawn.value=+(weather==='dawn');
    uniforms.storm.value=+(weather==='storm');
    uniforms.rider.value.set(s.x,s.y,-s.d);
    uniforms.gustTime.value=time||0;
    if(sunDir)uniforms.sun.value.copy(sunDir);
    const scale=camera?Math.min(1,camera.fov/62):1;
    uniforms.eyeScale.value=scale;
    const far=quality==='low'?106:275;
    for(const mesh of stands){
      const geo=mesh.geometry;
      const distance=camera?geo.boundingSphere.distanceToPoint(camera.position)*scale:0;
      geo.setDrawRange(0,distance>far?geo.userData.farCount:geo.index.count);
    }
    masks.visible=!camera||masks.geometry.boundingSphere.distanceToPoint(camera.position)*scale<710;
    tufts.visible=quality!=='low'&&(!camera||tufts.geometry.boundingSphere.distanceToPoint(camera.position)*scale<125);
  }
  return {update};
}
