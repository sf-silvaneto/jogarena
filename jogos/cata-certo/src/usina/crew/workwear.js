import * as T from 'three';
import {V,mix,smooth,clamp,mat,group,block,ball,pipe,ring,rod,paint,rng,batch,rounded} from '../kit.js';
import {emblem,wordmark} from '../hauler.js';
import {patch,TAU,profile,spow,gauss} from './surfaces.js';
let weave,frontPatch,backPatch;
function embroidery(rear){
 const map=paint(rear?512:192,rear?128:192,(c,w,h)=>{
  rounded(c,1,1,w-2,h-2,22,'#fff9dd','#234e42',6);
  c.setLineDash([5,4]);
  rounded(c,10,10,w-20,h-20,14,null,'#b1ab86',2);
  if(rear)wordmark(c,51,60,414);
  else emblem(c,24,19,155);
 });
 map.name='Colete '+(rear?'back':'chest');
 return mat(0xffffff,.93,0,{map,alphaTest:.39,emissive:0x585858,emissiveMap:map});
}
function fabric(m){
 weave??=paint(128,128,(c,w,h)=>{
  const random=rng(1341);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const b=Math.round(214+random()*25+4*Math.sin((j*3+i)*Math.PI/4));
   c.fillStyle='rgb('+b+','+b+','+b+')';c.fillRect(i,j,1,1);
  }
 },true);
 const fabric=m.clone();
 fabric.map=weave;fabric.color.multiplyScalar(1.055);
 return fabric;
}

// Cut the vest from the same chest profile as the shirt. Ribbon edges
// share the pattern, so the fabric and reflective tape fold together.
export function workwear(parent,L,p){
 const o=group(parent);
 const navy=fabric(p.cloth),lime=fabric(p.vest),silver=fabric(p.reflective);
 const dark=mat(0x0e1a24,.89),thread=mat(0x607d88,.85),metal=mat(0x948a71,.48,.55);
 const cut=[
  [.77,.315,.181,-.023],[.86,.326,.195,-.02],[.935,.312,.178,-.018],[1.033,.31,.189,.006],
  [1.18,.321,.203,.014],[1.32,.354,.221,.017],[1.42,.359,.204,.026],
  [1.488,.34,.182,.024],[1.531,.312,.151,.017],[1.57,.252,.114,.013],[1.588,.142,.083,.01],[1.594,.09,.063,.006]
 ];
 const size=L?1.034:1.209,yTop=1.561;
 function point(y,a,gap=0){
  let [w,d,z]=profile(cut,y);
  const b=Math.abs(a),k=Math.sin(a),f=Math.cos(a);
  const ripple=.0046*Math.sin(12*a+y*6)*Math.sin(3*a+y*8)+.004*Math.sin(18*a+4*y)
    -.009*gauss((a-.57+.295*(y-1.35))/.128,(y-1.28)/.17)
    -.008*gauss((a+.38+.25*(y-1.35))/.117,(y-1.413)/.156);
  const tuck=-.009*gauss((y-1.124+Math.abs(k)*.044)/.029,(b-1.08)/.37)+.006*gauss((y-1.384)/.11,(b-.83)/.18);
  return [(w*size+gap+tuck+ripple)*spow(k,.89),y,z+(d*(L?1:1.076)+gap+tuck+ripple)*spow(f,.955)];
 }
 const base=patch(o,navy,52,28,(u,v)=>{
  const [x,y,z]=point(mix(.773,1.594,v),TAU*u);
  const cut=smooth((y-1.42)/.116)*smooth((.229-Math.abs(x))/.115)*smooth(z/.081);
  return [x,y,z-.123*cut];
 });
 base.obj.castShadow=true;
 const opening=y=>.017+.475*smooth((y-1.245)/.354)+.091*clamp((y-1.28)/.3);
 const tapeAngle=y=>.628+.103*smooth((y-1.346)/.147)+.122*smooth((y-1.478)/.102);
 const tapeWidth=.244;
 const borderAngle=y=>1.541-.482*smooth((y-1.134)/.241)+.294*smooth((y-1.424)/.171);
 const param=(n,fn)=>Array.from({length:n},(_,j)=>fn(j/(n-1)));
 const yHem=.809;
 for(const s of [-1,1]){
  const front=patch(o,lime,18,34,(u,v)=>{
   const y=mix(yHem,yTop,v);
   return point(y,s*mix(opening(y),borderAngle(y),u),.01);
  },s<0);
  front.obj.castShadow=true;
  patch(o,lime,16,15,(u,v)=>{
   const y=mix(yHem,yTop,v);
   return point(y,s*mix(Math.PI-borderAngle(y),Math.PI,u),.01);
  },s<0);
  for(const rear of [false,true]) {
   patch(o,silver,5,23,(u,v)=>{
    const y=mix(1.122,1.561,v),a=tapeAngle(y)+(u-.5)*tapeWidth;
    return point(y,s*(rear?Math.PI-a:a),.014);
   },(s<0)!==rear);
   const trim=param(24,t=>{
    const y=mix(yHem,1.551,t);
    return point(y,s*(rear?Math.PI-borderAngle(y):borderAngle(y)),.014);
   });
   pipe(o,trim,.012,p.zip,6,22);
   pipe(o,trim.map(([x,y,z])=>[x-.011*s,y,z+.004*(rear?-1:1)]),.004,p.binding,6,22);
  }
  // Shoulder straps continue over the shoulder to the back.
  const topStrap=(u,v,gap)=>{
   const a=mix(opening(1.561),borderAngle(1.561),u);
   const [x,y,z]=point(1.561,a,gap),b=(v-.5)*Math.PI;
   return [s*x,1.561+(.026-.016*u)*Math.cos(b),.014+(z-.014)*Math.sin(b)];
  };
  patch(o,lime,8,12,(u,v)=>topStrap(u,v,.014),s>0);
  patch(o,silver,5,12,(u,v)=>{
   const u0=(tapeAngle(yTop)+(u-.5)*tapeWidth-opening(yTop))/(borderAngle(yTop)-opening(yTop));
   const [x,y,z]=topStrap(u0,v,.017);
   return [x,y+.004,z];
  },s>0);
  const openingEdge=param(20,t=>{
   const y=mix(1.254,1.561,t);
   return point(y,s*opening(y),.018);
  });
  pipe(o,openingEdge,.009,p.zip,7,22);
  pipe(o,openingEdge.map(([x,y,z])=>[x+.008*s,y,z+.003]),.004,p.binding,6,17);
 }
 // Company patches follow the cloth on both sides, in the space
 // between the reflective tapes and clear of the zip and hood.
 frontPatch??=embroidery(false);backPatch??=embroidery(true);
 patch(o,frontPatch,9,8,(u,v)=>point(1.209+.118*v,.125+.306*u,.022));
 patch(o,backPatch,22,5,(u,v)=>point(1.209+.09*v,Math.PI+(u-.5)*.907,.024));
 patch(o,silver,46,5,(u,v)=>point(1.103+.076*v,TAU*u,.015));
 for(const y of [1.103,1.179])pipe(o,param(49,t=>point(y,t*TAU,.016)),.0034,p.binding,5,47);
 pipe(o,param(55,t=>point(yHem+.005,t*TAU,.013)),.011,p.binding,6,50);
 pipe(o,param(21,t=>point(mix(.817,1.273,t),0,.022)),.014,p.zip,7,18);
 const [x,y,z]=point(1.262,0,.031);
 block(o,.028,.041,.017,.004,p.zip,x,y,z);
 block(o,.016,.051,.009,.003,metal,x,y-.016,z+.01).rotation.z=-.105;
 block(o,.007,.021,.003,.001,dark,x,y-.025,z+.015).rotation.z=-.105;
 // Placket, neck, collar and inner facing.
 const collar=patch(o,navy,4,7,(u,v)=>point(mix(1.301,1.457,v),mix(-.059,.059,u),.005));
 pipe(o,param(11,u=>point(1.346+.107*u,-.06,.009)),.003,dark,5,12);
 for(const y of [1.327,1.418]) {
  const b=point(y,0,.012);
  ball(o,.012,.013,.006,metal,...b,12);
  ball(o,.006,.006,.004,dark,b[0],b[1],b[2]+.003,11);
 }
 const neckSkin=p.skin.clone();neckSkin.vertexColors=true;
 const neckline=(a,v)=>{
  const r=neckRadius(v);
  const shade=(.86-.618*smooth((v-.115)/.513))*(.722+.223*Math.cos(a));
  return [r*Math.sin(a),mix(1.425,1.805,v),.037+.025*v+r*.924*Math.cos(a),shade*1.17,shade*.869,shade*.733];
 };
 function neckRadius(v){
  return (L?.119:.142)+.021*(1-smooth(v/.41))+.017*smooth((v-.58)/.39);
 }
 patch(o,neckSkin,33,14,(u,v)=>neckline(TAU*u,v));
 // Blend the little V above the collar into the curved throat, including
 // the shadow from the chin. Its far edge tucks just inside the neck.
 patch(o,neckSkin,14,14,(u,v)=>{
  const y=mix(1.445,1.596,v),w=.006+.103*smooth(v/.86),x=(2*u-1)*w;
  const t=(y-1.425)/.38,a=Math.asin(x/neckRadius(t));
  const cap=neckline(a,t);
  const [,,z]=point(Math.min(y,1.58),3*x,.011);
  const f=smooth((v-.347)/.624);
  return [x,y,mix(z+.002,cap[2]-.003,f),mix(.859,cap[3],f),mix(.642,cap[4],f),mix(.51,cap[5],f)];
 });
 if(L){
  for(const s of [-1,1]){
   // Broad turned-down shirt collar with a stitched outer edge.
   const inner=[[0,.022,1.456,.257],[.095,.068,1.502,.228],[.25,.114,1.566,.139],[.46,.137,1.619,.052],[.75,.099,1.626,-.058],[1,0,1.624,-.094]];
   const outer=[[0,.091,1.497,.263],[.171,.204,1.419,.244],[.282,.211,1.476,.214],[.53,.193,1.567,.047],[.789,.131,1.563,-.11],[1,0,1.566,-.143]];
   const P=(u,v)=>{
    const [ix,iy,iz]=profile(inner,u),[ox,oy,oz]=profile(outer,u);
    const curve=.017*Math.sin(v*Math.PI);
    const turn=.041*smooth((u-.04)/.174)*(1-smooth((u-.301)/.196));
    return [s*mix(ix,ox,v),mix(iy,oy,v)+curve,mix(iz,oz,v)+curve*(1-u)+turn];
   };
   const coll=patch(o,navy.clone(),32,7,P,s>0);
   coll.obj.material.side=T.DoubleSide;coll.obj.castShadow=true;
   pipe(o,param(36,u=>P(u,1)),.006,p.hood,6,35);
   pipe(o,param(33,u=>P(u,0)),.009,p.cloth,6,31);
   pipe(o,param(14,v=>P(0,v)),.005,p.hood,6,14);
  }
 }else{
  ball(o,.299,.197,.215,p.hood,0,1.448,-.096,23);
  const hood=(u,v)=>{
   const a=(u*2-1)*Math.PI,b=v*TAU,f=Math.max(0,Math.cos(a)),width=.063+.034*(1-f);
   const r=(.257+.025*(1-f))+width*Math.cos(b);
   const y=1.578-.151*f**3+.003*(1-f);
   return [r*Math.sin(a),y+width*.982*Math.sin(b),.013+r*.911*Math.cos(a)];
  };
  const hoodie=patch(o,navy,46,16,hood);
  hoodie.obj.castShadow=true;
  pipe(o,param(46,t=>hood(t,.369)),.008,p.rim,7,46);
  pipe(o,param(46,t=>hood(t,.293)),.014,p.hood,7,46);
  for(const s of [-1,1]){
   const x=.069*s;
   const hole=ring(o,.014,.004,metal,x,1.466,.3,13,6);
   const cord=[[x,1.466,.302],[x+s*.004,1.438,.313],[x-s*.008,1.388,.285],[x-s*.021,1.358-(s+1)*.012,.283]];
   pipe(o,cord,.006,p.rim,7,12);
   const tip=cord.at(-1);
   rod(o,tip,[tip[0],tip[1]-.024,tip[2]],.007,p.hood);
  }
 }
 // Dark denim and work boots complete the silhouettes from wider angles.
 ball(o,.304*size,.151,.182,navy,0,.79,-.024,17);
 for(const side of [-1,1]){
  const x=side*.166*size;
  patch(o,navy,17,15,(u,v)=>{
   const y=mix(.094,.82,v),b=TAU*u;
   const r=.104+.061*v+.01*Math.sin(y*27)+.009*Math.cos(b*4);
   return [x+side*.057*(1-v)+r*Math.sin(b),y,-.012+(r+.016)*Math.cos(b)-.016*Math.cos(v*TAU)];
  });
  block(o,.233,.17,.358,.065,mat(0x523624,.78),x+.063*side,.109,.027,2);
  block(o,.246,.069,.382,.034,p.zip,x+.063*side,.038,.027,2);
 }
 batch(o);
 // Bake soft self-occlusion into the webbing and a warmer edge on the
 // shoulder that faces the bay windows. The whole outfit moves as one.
 const inv=o.matrixWorld.clone().invert(),M=new T.Matrix4(),pos=V();
 o.updateWorldMatrix(true,true);
 o.traverse(m=>{
  if(!m.isMesh||m.material.vertexColors)return;
  const g=m.geometry=m.geometry.clone();
  const points=g.attributes.position,colors=new T.Float32BufferAttribute(new Float32Array(3*points.count),3);
  M.multiplyMatrices(inv,m.matrixWorld);
  for(let i=0;i<points.count;i++){
   pos.fromBufferAttribute(points,i).applyMatrix4(M);
   const {x,y,z}=pos;
   const beneath=.49*gauss((x-.023)/.232,(y-1.53)/.109);
   const underarm=.534*gauss((Math.abs(x)-.301*size)/.069,(y-1.241)/.254)
    +.167*gauss((Math.abs(x)-.314*size)/.147,(y-1.315)/.174);
   const zipper=.161*gauss(x/.041,(y-1.064)/.191);
   const shade=(.255+.713*smooth((y-.972)/.422))*Math.max(.16,1-beneath-underarm-zipper);
   const warm=smooth((-x+.118)/.456)*smooth((y-1.257)/.285);
   const direct=.16*smooth((.28-x)/.59);
   colors.setXYZ(i,shade+warm*1.291+direct,shade+warm*.795,shade+warm*.29);
  }
  m.material=m.material.clone();m.material.vertexColors=true;
  g.setAttribute('color',colors);
 });
 return o;
}
