import * as T from 'three';
import {V,group,mat,mesh,ball,clamp,smooth,mix,pipe,rng} from '../kit.js';
import {TAU,gauss,profile,patch,fixedStroke} from './surfaces.js';

// Head sections, measured from the eye line. Each holds height,
// half-width, frontmost depth and depth at the back of the skull.
const lupeProfile=[
 [-1.137,.007,.54,.53],[-1.103,.225,.694,.27],[-1.01,.427,.821,-.014],[-.86,.621,.858,-.343],
 [-.63,.826,.864,-.618],[-.392,.937,.898,-.764],[-.21,.956,.901,-.84],[.012,.932,.888,-.907],
 [.285,.948,.913,-.949],[.52,.936,.89,-.957],[.78,.872,.796,-.862],[1,.691,.61,-.671],
 [1.17,.392,.32,-.41],[1.245,.009,-.031,-.041]
];
const marcoProfile=[
 [-1.213,.007,.48,.475],[-1.175,.24,.708,.237],[-1.086,.439,.839,-.06],[-.92,.586,.870,-.363],
 [-.674,.77,.855,-.633],[-.42,.912,.889,-.789],[-.201,.952,.918,-.855],[.012,.947,.912,-.926],
 [.273,.967,.937,-.979],[.565,.965,.906,-.966],[.815,.895,.78,-.888],[1.034,.697,.595,-.677],
 [1.195,.399,.303,-.421],[1.26,.008,-.044,-.05]
];
export function sculptHead(p,lupe,palette){
 const section=lupe?lupeProfile:marcoProfile;
 const jaw=section[0][0],crown=section.at(-1)[0];
 const samples=400;
 const dims=Array.from({length:samples+1},(_,i)=>profile(section,mix(jaw,crown,i/samples)));
 const lookup=y=>{
  const yy=clamp((y-jaw)/(crown-jaw))*(samples-.0001),floor=Math.floor(yy),f=yy-floor;
  const a=dims[floor],b=dims[floor+1];
  return [mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f)];
 };
 let relax=0;
 function relief(x,y,weight){
  const a=Math.abs(x);
  const bulb=(dx,dy)=>Math.sqrt(Math.max(.00005,1-dx*dx-dy*dy))*smooth((1-dx*dx-dy*dy)*1.9);
  const nose=.081*gauss(a/.132,(y+.092)/.289)+
   (lupe?.135:.156)*gauss(a/.204,(y+.284)/.16)+
   (lupe?.118:.135)*bulb(a/.179,(y+.294)/.152)+
   .098*gauss((a-.152)/.069,(y+.321)/.066)+
   .027*bulb((a-.151)/.081,(y+.334)/.075)-.022*gauss((a-.226)/.031,(y+.34)/.066);
  const brow=.047*gauss((a-.412)/.35,(y-.27)/.122);
  const eye=-.067*gauss((a-.425)/.23,(y-.02)/.174);
  const cheek=(lupe?.12:.122)*gauss((a-.565)/.252,(y+.356)/.212);
  const lips=.064*gauss(a/.376,(y+.605)/.168);
  const dimple=-.049*gauss((a-.444)/.069,(y+.501)/.081);
  const upperLip=.03*gauss((a-.097)/.082,(y+.548)/.057);
  const fold=-.024*gauss((a-.4+.7*(y+.49))/.043,(y+.46)/.097);
  const groove=-.021*gauss(a/.22,(y+.768)/.046);
  const chin=.083*gauss(a/.322,(y+.939)/.139);
  return nose+brow+eye+cheek*(1-.319*weight)+lips+(dimple+fold+groove)*(1-weight)+upperLip+chin;
 }
 function depth(x,y,weight=relax){
  const [w,front,back]=lookup(y);
  const c=Math.max(0,1-x*x/(w*w));
  return (front+back)*.5+(front-back)*.5*Math.pow(c,.428)+relief(x,y,weight);
 }
 // The lids, brows and lips slide over the same contours at every
 // frame. Sample only the parts of the face they visit. The sculpt
 // is symmetric, and both endpoint depths blend exactly like the jaw.
 const rate=192,stride=1+rate*.75;
 const smiling=new Float32Array(stride*(1+rate*1.75));
 const movement=new Float32Array(smiling.length);
 function sample(i,x,y){
  if(!smiling[i]){
   const u=x/rate,v=y/rate-1,z=depth(u,v,0);
   smiling[i]=z;
   movement[i]=depth(u,v,1)-z;
  }
  return smiling[i]+relax*movement[i];
 }
 function contour(x,y){
  const u=Math.abs(x)*rate,v=(1+y)*rate;
  if(u>=stride-1||v<0||v>=rate*1.75)return depth(x,y);
  const a=Math.floor(u),b=Math.floor(v),i=b*stride+a,f=u-a;
  const lo=mix(sample(i,a,b),sample(i+1,a+1,b),f);
  const hi=mix(sample(i+stride,a,b+1),sample(i+stride+1,a+1,b+1),f);
  return mix(lo,hi,v-b);
 }
 const blush=new T.Color(lupe?0xee6134:0xea6045),rose=new T.Color(0xc25427);
 const under=new T.Color(0x64311d),color=new T.Color(),noseTint=new T.Color(0xf68049);
 function shape(u,v){
  const a=(u*2-1),b=Math.PI*a*(.5+.5*Math.pow(Math.abs(a),1.48));
  const y=mix(jaw,crown,v),[w,front,back]=lookup(y);
  const x=w*Math.sin(b),c=Math.cos(b),dx=Math.abs(x);
  const z=c>0?depth(x,y):(front+back)*.5+(front-back)*.5*c;
  color.copy(palette.complexion);
  const facing=smooth(c*2.2);
  if(facing>0){
   color.lerp(blush,(lupe?.51:.424)*gauss((dx-.584)/.273,(y+.334)/.182)*facing);
   color.lerp(rose,.33*gauss((dx-.33)/.248,(y+.064)/.218));
   color.lerp(noseTint,.54*gauss(dx/.223,(y+.307)/.144));
   color.lerp(under,.46*gauss(dx/.193,(y+.41)/.039));
   color.lerp(under,.469*gauss((dx-.145)/.055,(y+.383)/.024));
   color.lerp(under,.29*gauss((dx-.157)/.054,(y+.382)/.041));
   color.lerp(under,.36*gauss((dx-.212)/.034,(y+.343)/.065));
   color.lerp(under,.086*gauss((dx-.145)/.069,(y+.15)/.155));
   color.lerp(under,.24*(1-relax)*gauss((dx-.4+.7*(y+.49))/.048,(y+.46)/.097));
   color.lerp(under,.162*(1-relax)*gauss((dx-.46)/.09,(y+.607)/.129));
   color.lerp(under,.21*gauss((dx-.477)/.193,(y+.162)/.029));
   color.lerp(under,.41*gauss((dx-.38)/.307,(y-.208)/.101));
   color.multiplyScalar(1+.25*gauss((x+.029)/.084,(y+.234)/.155)+.10*gauss((x+.021)/.163,(y+.064)/.218)+.09*gauss((dx-.549)/.174,(y+.245)/.09));
   color.lerp(under,.26*gauss((dx-.15)/.045,(y+.369)/.039));
   color.lerp(under,.513*(1-relax)*gauss((dx-.433)/.067,(y+.49)/.06));
   color.lerp(rose,.24*gauss(dx/.36,(y+.625)/.093));
   color.lerp(under,.41*(1-relax)*gauss(dx/.223,(y+.735)/.051));
   const occ=gauss((dx-.407)/.267,(y-.116)/.163);
   color.multiplyScalar(1-.32*occ-.16*gauss((dx-.48)/.29,(y-.29)/.081));
  }
  color.multiplyScalar((1-.25*smooth((y-.268)/.38))*(1-.36*smooth((-y-.97)/.21))*(.645+.355*facing));
  if(!lupe)color.multiplyScalar(1-.13*smooth((-y-.472)/.42));
  return [x,y-.115*relax*smooth((-y-.783)/.358),z,color.r,color.g,color.b];
 }
 const face=patch(p,palette.face,136,98,shape);
 face.obj.castShadow=true;
 // A second sculpt removes the smile folds, flattens the cheek pads,
 // and lets the chin lower with an open mouth. The GPU blends shape,
 // normals, and baked-in crease color with one weight.
 const g=face.g,smile=g.clone();
 relax=1;face.set(shape);relax=0;
 for(const attr of ['position','normal','color']){
  const relaxed=g.getAttribute(attr);
  g.setAttribute(attr,smile.getAttribute(attr));
  g.morphAttributes[attr]=[relaxed];
 }
 face.obj.updateMorphTargets();
 // Keep the original sculpt and smoothed normals at both resolutions.
 // At the station only the vertices forming the silhouette and facial
 // landmarks need the full sampling rate. Close-ups use the entire grid.
 const high=g.index.array,low=[];
 const rows=[],cols=[];
 for(let i=0;i<=136;i++)if(!(i%2)||(i>=56&&i<=80))cols.push(i);
 for(let j=0;j<=98;j++)if(!(j%2)||(j>=30&&j<=38))rows.push(j);
 for(let j=1;j<rows.length;j++)for(let i=1;i<cols.length;i++){
  const a=rows[j-1]*137+cols[i-1],b=rows[j-1]*137+cols[i],c=rows[j]*137+cols[i-1],d=rows[j]*137+cols[i];
  low.push(a,b,c,b,d,c);
 }
 const both=new Uint16Array(high.length+low.length);
 both.set(high);both.set(low,high.length);g.setIndex(new T.BufferAttribute(both,1));
 function detail(close){g.setDrawRange(close?0:high.length,close?high.length:low.length)}
 detail(true);
 function mouthShape(pose){
  relax=clamp(pose.round+pose.wince*.913);
  face.obj.morphTargetInfluences[0]=relax;
 }
 // The paired crescents tuck under the wings of the nose.
 for(const s of [-1,1]){
  fixedStroke(p,palette.nostril,t=>{
   const x=s*(.079+.098*t),y=-.377+.015*Math.sin(Math.PI*t)-.006*t;
   return [x,y,depth(x,y)+.002,.01*Math.pow(Math.sin(t*Math.PI),.61),.008];
  },9,5);
 }
 const ears=[],innerRim=mat(lupe?0xb35e36:0xc46c3b,.78);
 for(const s of [-1,1]){
  const ear=group(p,s*.946,-.195,.071);
  ear.rotation.order='YXZ';ear.rotation.y=s*.923;ear.rotation.z=-s*.25;
  const pct=new T.Color();
  patch(ear,palette.face,32,15,(u,v)=>{
   const a=u*TAU,dr=Math.sin(v*Math.PI*.5),w=.19+.037*Math.sin(a);
   const x=dr*w*Math.cos(a),y=.294*dr*Math.sin(a);
   const z=.038+.076*Math.exp(-((dr-.786)**2)/.031)-.053*Math.exp(-((dr-.19)**2)/.093);
   pct.copy(rose).lerp(palette.complexion,.38+.48*dr);
   pct.multiplyScalar(.311+.546*dr);
   return [x,y,z,pct.r,pct.g,pct.b];
  },true);
  ball(ear,.186,.292,.089,palette.skin,0,0,-.052,22);
  ball(ear,.051,.076,.039,innerRim,-s*.052,-.035,.04,14);
  fixedStroke(ear,innerRim,t=>{
   const a=mix(-1.09,1.97,t);
   return [s*.078*Math.cos(a),.14*Math.sin(a),.036,.023*Math.sin(t*Math.PI),.018];
  },13,6);
  ears.push(ear);
 }
 return {depth,contour,mouthShape,face:face.obj,ears,detail};
}
