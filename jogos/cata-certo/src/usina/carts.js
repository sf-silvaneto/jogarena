import {mesh,shell,group,plane,mat,flat,paint,rng,blob} from './kit.js';
import {cartLabel} from './lettering.js';

export const CW=1.43,CZ0=1.10,CZ1=3.40,CY=.965,BIN_D=.865;
const mid=(CZ0+CZ1)/2;
const bins=[
 ['can',0x958f8b,0xd1cbbe,0x575247],
 ['plastic',0x4577a6,0x7093b2,0x226395],
 ['paper',0xe6ae0d,0xf9c139,0xbb950b],
 ['trash',0x635f59,0x826f61,0x4c5146],
 ['battery',0xdc631c,0xff662f,0xd44706],
];
function cartBody(){
 const g=shell([
 [.63,1.07,.005,.10,.19],[.66,1.09,.017,.10,.36],[.68,1.11,.045,.095,.75],[.686,1.116,.08,.086,.91],
 [.697,1.126,.76,.073,.94],[.697,1.126,.82,.073,.62],[.697,1.126,.87,.073,.24],[.697,1.126,.94,.073,.18]
 ],5,(x,y,z,i,b,t,k)=>{
  // Paint contact in the vertical grooves between adjacent carts.
  return b*(.46+.54*(k%2?t/5:1-t/5));
 });
 return g;
}
function liner(){
 const layers=[
 [.66,1.10,.956,.055,1],[.656,1.094,.892,.053,.8],[.655,1.093,.86,.052,.82],
 [.64,1.085,.20,.058,.50],[.63,1.075,.154,.066,.40],[.61,1.055,.12,.067,.48],
 [.586,1.031,.101,.069,.42],[.54,.99,.1,.055,.48],[.42,.88,.1,.042,.65],[.26,.71,.1,.024,.7],[.0002,.0002,.1,.0001,.7]
 ];
 return shell(layers,6,(x,y,z,j,b,t,k)=>j>=7?b:b*(.48+.52*Math.abs((k%2===0?6-t:t)/6))*(x>0?1.12:.86));
}
function lip(){
 return shell([
 [.688,1.119,.884,.061,.37],[.706,1.139,.889,.08,.70],[.715,1.148,.900,.089,.89],
 [.716,1.15,.912,.09,.96],[.716,1.15,.955,.09,1],[.712,1.146,.964,.086,1],
 [.701,1.135,.97,.075,1],[.667,1.101,.97,.041,1],[.656,1.09,.965,.03,.95],
 [.652,1.086,.955,.026,.92],[.652,1.086,.91,.026,.86],[.656,1.09,.9,.03,.64],[.666,1.10,.895,.04,.38]
 ],6);
}
export function buildCarts(scene,CATS){
 const body=cartBody().scale(1.024,1,1),lining=liner(),rim=lip(),rand=rng(24);
 const grain=paint(192,192,(g,w,h)=>{
  g.fillStyle='#fafafa';g.fillRect(0,0,w,h);
  for(let i=0;i<15500;i++){g.fillStyle=i%3?'#dcdcdc55':'#ffffffaa';g.fillRect(rand()*w,rand()*h,rand()*1.7,rand()*1.6)}
 },true);
 const surface=(color,rough=.48)=>mat(color,rough,.04,{vertexColors:true,map:grain});
 return bins.map(([cat,outer,edge,inside],index)=>{
  const x=.55+1.45*(index-2),root=group(scene,x,0,mid);
  // Keep the original inspection fields for existing capture tools.
  const c={cat,label:CATS[cat].label,x,pile:[],unlocked:true,lid:{visible:false},root};
  const hull=surface(outer);
  hull.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 vCart;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCart=position;');
   shader.fragmentShader='varying vec3 vCart;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float occlusion = smoothstep(0.,.15,.725-abs(vCart.x))*smoothstep(0.,.094,.88-vCart.y);
    outgoingLight *= vec3(1.16,1.05,.99)*(.45+.55*occlusion)*(1.-.18*vCart.x);
    #include <opaque_fragment>
   `);
  };
  mesh(root,body,hull);
  // Soft shadow thrown by the two sides of the opening, with light
  // bouncing from the warmer wall. Model space keeps this on the liner
  // during mobile layout changes without casting more shadow maps.
  const inner=surface(inside,.71);
  inner.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 vBucket;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBucket=position;');
   shader.fragmentShader='varying vec3 vBucket;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float x=vBucket.x, y=vBucket.y, z=vBucket.z;
    float edge=smoothstep(0.,.079,.671-abs(x));
    float bottom=1.-smoothstep(.105,.171,y);
    float lip=smoothstep(.0,.114,.983-y);
    float shaft=smoothstep(.339,.482,x+y*1.058-.198*(z+1.05));
    float farWall=1.-smoothstep(-1.079,-.95,z);
    float right=smoothstep(.47,.644,x);
    float well=.26+.292*smoothstep(-.22,.58,x+.17*z);
    float occlusion=mix(.71,1.,edge)*mix(.64,1.,lip);
    float backShade=mix(.53,1.,shaft)*mix(.86,1.,smoothstep(.105,.31,y));
    float falloff=mix(mix(.53,1.,right),backShade,farWall);
    falloff=mix(falloff,well,bottom);
    outgoingLight*=occlusion*falloff*vec3(1.022,1.,.919);
    // Broad, warm indirect light at the foot of each cart. Leave the
    // curved seam shaded and let the loose items occlude this bounce.
    float bounce=bottom*smoothstep(.008,.267,.66-abs(x))*smoothstep(.021,.338,1.095-abs(z));
    outgoingLight+=bounce*(vec3(.0091,.00721,.00538)+.047*diffuseColor.rgb);
    #include <opaque_fragment>
   `);
  };
  mesh(root,lining,inner,0,0,0,true);
  c.rim=surface(edge,.30);c.baseColor=c.rim.color.clone();c.rim.emissive.set(CATS[cat].col);c.rim.emissiveIntensity=0;
  mesh(root,rim,c.rim);
  const sign=plane(root,1.175,.404,flat(0xe9d3ba,{map:cartLabel(cat,CATS[cat]),alphaTest:.45}),index===0?.105:index===4?-.105:0,.642,1.129);
  sign.rotation.x=.016;sign.receiveShadow=false;
  c.lab=sign;
  const wide=sign.material.map,offset=sign.position.x;
  let narrow;
  c.compact=on=>{
   if(!narrow&&on)narrow=cartLabel(cat,CATS[cat],true);
   sign.material.map=on?narrow:wide;
   sign.scale.y=on?1.761:1;
   sign.position.y=on?.471:.642;
   sign.position.x=on?0:offset;
  };
  blob(root,2.19,3.7,0,.001,0,.73);
  return c;
 });
}
