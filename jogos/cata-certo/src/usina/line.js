import * as T from 'three';
import {V,mesh,mat,flat,paint,gradient,block,plane,cyl,ring,ball,rod,group,rng,clamp,batch,blob,rounded} from './kit.js';
import {title} from './lettering.js';

export const BELT_Y=.90,BELT_X0=-16,BELT_X1=4.40;
// A larger light source softens the silhouettes cast by small objects.
// Keep this local to the rubber. Faces, labels and hands need sharp detail.
// A fixed screen-space rotation breaks up the taps without temporal noise.
const beltShadow=T.ShaderChunk.shadowmap_pars_fragment.replace(
 /#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)[\s\S]*?#elif defined\( SHADOWMAP_TYPE_VSM \)/,
 `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
    float a=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 ray=vec2(cos(a),sin(a))*.00524;
    mat2 stepDir=mat2(-.73737,.67549,-.67549,-.73737);
    shadow=0.;
    for(int k=0;k<13;k++){
      float spread=(float(k)+.5)/13.;
      shadow+=texture2DCompare(shadowMap,shadowCoord.xy+ray*pow(spread,.647),shadowCoord.z);
      ray=stepDir*ray;
    }
    shadow*=1./13.;
  #elif defined( SHADOWMAP_TYPE_VSM )`
);

function rubber(){
 const r=rng(8384);
 const tex=paint(768,768,(g,w,h)=>{
  const n=5;
  g.fillStyle='#302b29';g.fillRect(0,0,w,h);
  for(let i=0;i<n;i++){
   const x=i*w/n;
   const fade=g.createLinearGradient(x,0,x+w/n,0);
   fade.addColorStop(0,'#100d0b');fade.addColorStop(.015,'#1b1716');fade.addColorStop(.038,'#423c38');
   fade.addColorStop(.062,'#36302d');fade.addColorStop(.63,'#332f2d');fade.addColorStop(.975,'#322d29');
   fade.addColorStop(1,'#1d1915');g.fillStyle=fade;g.fillRect(x,0,w/n+.1,h);
   g.fillStyle='#8f7a5b21';g.fillRect(x+4,0,1.7,h);
   for(let j=0;j<100;j++){
    g.fillStyle=r()>.5?'#130e0b19':'#b5a18c10';g.fillRect(x+r()*w/n,0,1,768);
   }
  }
  const pixels=g.getImageData(0,0,w,h),data=pixels.data;
  for(let p=0;p<data.length;p+=4){
   const y=(p/4/w)|0,x=p/4%w;
   const grain=r()*64-33+Math.sin((x*2+y%4)*2.15)*3.5;
   for(let k=0;k<3;k++)data[p+k]+=grain;
  }
  g.putImageData(pixels,0,0);
 },true,true);
 tex.repeat.set((BELT_X1-BELT_X0)/2,1);
 const rubberMat=mat(0xffffff,.72,.03,{map:tex,bumpMap:tex,bumpScale:.018});
 // Static window light on the moving belt. Use undeformed local coordinates,
 // so ribbing moves into the highlight and out into shadow by the screen.
 rubberMat.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 vLine;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLine=position.xz;');
  s.fragmentShader='varying vec2 vLine;\n'+s.fragmentShader
    .replace('#include <shadowmap_pars_fragment>',beltShadow)
    .replace('#include <opaque_fragment>',`
   float x = vLine.x-5.8;
   float pool = exp(-.328*pow(abs(x+2.341-vLine.y*.31),2.));
   float side = smoothstep(.0,.16,1.-abs(vLine.y));
   float top = smoothstep(-1.,-.57,vLine.y);
   vec3 glint = vec3(1.,.501,.287)*(.005+diffuseColor.g*.47+reflectedLight.directDiffuse.r*2.351)*pool;
   outgoingLight=(outgoingLight*(.35+.295*top)+glint)*(.37+.63*side);
   #include <opaque_fragment>
  `);
 };
 return {tex,rubberMat};
}
function discUnit(scene,steel,blue,black){
 const groupD=group(scene);
 const shaftsD=[];
 const teeth=new T.Shape(),length=8;
 for(let i=0;i<length;i++){
  for(let j=0;j<4;j++){
   const r=[.087,.125,.125,.087][j],a=(i+[0,.22,.57,.78][j])*2*Math.PI/length;
   if(!i&&!j)teeth.moveTo(r*Math.cos(a),r*Math.sin(a));else teeth.lineTo(r*Math.cos(a),r*Math.sin(a));
  }
 }
 teeth.closePath();
 const star=new T.ExtrudeGeometry(teeth,{depth:.052,bevelThickness:.008,bevelSize:.006,bevelSegments:1,curveSegments:1});
 const disc=mat(0x322c29,.35,.66),hub=mat(0x806047,.43,.67);
 for(let i=0;i<8;i++){
  const sh=group(groupD,4.542+i*.255,BELT_Y-.053+i*.032,0);
  cyl(sh,.052,.052,2.14,steel,0,0,0,14).rotation.x=Math.PI/2;
  for(let j=0;j<8;j++){
   const z=-.925+j*.244+(i%2)*.119;
   const o=mesh(sh,star,disc,0,0,z-.027);
   o.rotation.z=(j%2)*.17;
   cyl(sh,.074,.074,.089,hub,0,0,z,12).rotation.x=Math.PI/2;
  }
  batch(sh);shaftsD.push(sh);
 }
 block(scene,2.4,1.04,.17,.036,blue,5.535,1.122,-1.10,3);
 block(scene,2.37,.78,.16,.029,blue,5.59,.663,1.079,3);
 block(scene,2.5,.42,2.28,.014,black,5.57,.533,0);
 const face=paint(768,166,(g,w,h)=>{
  rounded(g,0,0,w,h,9,gradient(g,0,0,0,h,'#fbd24a','#eca919'));
  g.fillStyle='#211f14';
  for(let x=-42;x<w+40;x+=96){
   g.beginPath();g.moveTo(x,0);g.lineTo(x+40,0);g.lineTo(x+19,33);g.lineTo(x-21,33);g.fill();
  }
  g.translate(0,0);g.transform(1,0,-.11,1,10,0);
  title(g,'PARA O ATERRO',w*.5,101,553,73,'#241d10');
 });
 const plate=plane(scene,1.216,.285,flat(0xffffff,{map:face,alphaTest:.5,fog:false}),5.068,1.502,-1.008);
 plate.rotation.x=-.012;
 let compactLabel;
 plate.compact=on=>{
  if(on&&!compactLabel){
   compactLabel=paint(432,190,(g,w,h)=>{
    rounded(g,0,0,w,h,9,gradient(g,0,0,0,h,'#ffdb52','#ffb31d'));
    const ink='#1a1a12';
    g.fillStyle=ink;
    for(const x of [-24,37,98,305,366,427]){
     g.beginPath();g.moveTo(x,0);g.lineTo(x+32,0);g.lineTo(x+7,56);g.lineTo(x-25,56);g.fill();
    }
    title(g,'PARA O',w/2,48,200,72,ink);
    title(g,'ATERRO',w/2,134,w-44,95,ink);
   });
  }
  plate.material.map=on?compactLabel:face;
 };
 const post=group(scene,5.061,1.6,-1.084);
 cyl(post,.042,.054,.38,black,0,.18,0,16);
 cyl(post,.126,.094,.052,black,0,.385,0,20);
 cyl(post,.116,.12,.031,steel,0,.419,0,24);
 const shade=mat(0xdd1d0d,.21,.27,{emissive:0xff2408,emissiveIntensity:.26});
 const beaconM=cyl(post,.095,.113,.133,shade,0,.495,0,32);
 ball(post,.095,.021,.095,shade,0,.56,0,24);
 const amber=mat(0xe52918,.22,.5);
 for(let j=0;j<3;j++)cyl(post,.11-.005*j,.11-.005*j,.0045,amber,0,.45+j*.028,0,24);
 const beacon=new T.PointLight(0xff3610,0,2.5,1.7);
 beacon.position.set(5,2.14,-.91);scene.add(beacon);
 const glow=paint(96,96,c=>{
  const g=c.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'#fff9dcfa');g.addColorStop(.26,'#ff280c91');g.addColorStop(1,'#ef3a1000');c.fillStyle=g;c.fillRect(0,0,96,96);
 });
 const halo=new T.Sprite(new T.SpriteMaterial({map:glow,opacity:.18,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
 halo.position.set(0,.514,.127);halo.scale.set(.72,.72,1);post.add(halo);
 return {beacon,beaconM,halo,shaftsD,plate,post};
}
// A brushed stainless cap against the windows. Long broken reflections
// on its horizontal surface pick up the warm bays and cool roof.
function railing(upper){
 const map=paint(1536,48,(g,w,h)=>{
  const gradient=g.createLinearGradient(.56*w,0,w,0);
  const colors=upper?
    ['#64849a','#c9cad7','#909cb3','#476685','#38445f','#617797','#496580','#35506a','#224662']:
    ['#1b3941','#316170','#265266','#265466','#1a424c','#295961','#244e61','#1b414a','#132f47'];
  colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c));
  g.fillStyle=gradient;g.fillRect(0,0,w,h);
  const r=rng(118);
  for(let j=0;j<2300;j++){
    g.fillStyle=r()>.5?'#ffffff06':'#10112a08';g.fillRect(r()*w,r()*h,15+r()*75,.3+r()*.54);
  }
  const roll=g.createLinearGradient(0,0,0,h);
  roll.addColorStop(0,upper?'#ffebd68b':'#ffebd648');roll.addColorStop(.095,'#f9d7a411');
  roll.addColorStop(.52,'#1a211f00');roll.addColorStop(.89,'#0a0c1828');
  roll.addColorStop(1,upper?'#ecf6ffc1':'#07091296');
  g.fillStyle=roll;g.fillRect(0,0,w,h);
 });
 return upper?flat(0xffffff,{map}):mat(0xffffff,.458,.416,{map});
}
export function line(scene){
 const {tex:beltTex,rubberMat}=rubber(),L=BELT_X1-BELT_X0,X=(BELT_X0+BELT_X1)*.5;
 const steel=mat(0xbfbfce,.35,.68),gunmetal=mat(0x766556,.48,.71),blue=mat(0x254955,.45,.36),black=mat(0x26272a,.56,.45);
 block(scene,L,.08,2,0,rubberMat,X,BELT_Y-.04,0);
 const frame=group(scene);
 const cap=railing(true);
 block(frame,L,.27,.116,.013,railing(false),X,.926,-1.052,2,true);
 block(frame,L,.018,.101,.006,cap,X,1.057,-1.055);
 block(frame,L+2.5,.279,.11,.011,mat(0x535459,.47,.57),X+.9,.767,-2.203);
 block(frame,L+2.5,.034,.126,.009,cap,X+.9,.921,-2.205);
 block(frame,L+2.5,.82,.099,.01,blue,X+.9,.384,-2.218);
 block(frame,L,.31,.38,.019,black,X,.854,-1.23);
 block(frame,L,.26,.09,.016,blue,X,.776,1.048);
 block(frame,L,.04,.12,.013,steel,X,.894,1.054);
 block(frame,L,.56,2.1,.03,black,X,.579,0);
 block(frame,.11,1.23,2.4,.019,blue,-5.22,1.527,0);
 block(frame,.124,.08,2.34,.013,steel,-5.176,2.059,0);
 block(frame,.124,.057,2.331,.011,steel,-5.176,1.046,0);
 block(frame,.138,.074,2.319,.011,gunmetal,-5.179,1.977,0);
 block(frame,1.62,.14,2.4,.021,blue,-5.9,2.16,0);
 for(let i=0;i<13;i++){
  const z=(i-6)*.177;
  block(frame,.053,.87,.147,.011,i%2?gunmetal:steel,-5.155,1.543,z);
  block(frame,.056,.034,.101,.009,black,-5.136,1.133,z,1);
 }
 for(let x=BELT_X0;x<4.3;x+=2.2){
  for(let s of [-1,1])block(frame,.12,.829,.13,.013,blue,x,.414,s*1.06);
 }
 batch(frame);
 return {beltTex,...discUnit(scene,steel,blue,black)};
}
