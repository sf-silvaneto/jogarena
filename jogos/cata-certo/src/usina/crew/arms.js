import * as T from 'three';
import {V,mesh,group,mat,ball,ring,cyl,rod,pipe,block,mix,clamp,smooth,batch,blob} from '../kit.js';
import {TAU,patch,gauss,spow} from './surfaces.js';

// Articulated gloves. Fingers bend through the knuckle and two joints
// with a shared continuous contour instead of disconnected primitives.
function digit(palm,p,side,index){
 const thumb=index===4;
 const x=side*(thumb?-.078:(index-1.5)*.0512);
 const z=thumb?.038:[.11,.12,.114,.098][index];
 const root=group(palm,x,thumb?-.018:.004,z);
 const len=[.144,.153,.138,.115,.122][index],r=[.030,.03,.029,.027,.032][index];
 const surface=patch(root,p.digits,9,13);
 const sections=[[0,.39],[.069,.818],[.179,1.02],[.321,.978],[.409,1.016],[.49,.905],[.539,.896],[.652,.95],[.749,.884],[.804,.867],[.881,.785],[.952,.613],[.991,.313],[1,0]];
 const {position,color}=surface.g.attributes;
 const joints=sections.map(([t,w],i)=>{
  const arc=.134+1.278*smooth((t-.173)/.369)+.888*smooth((t-.581)/.344);
  const span=i?len*(t-sections[i-1][0]):0;
  const circle=[];
  for(let j=0;j<=9;j++){
   const a=TAU*(j/9),top=Math.sin(a);
   circle.push([Math.cos(a)*r*w,top*r*w]);
   // A knit crown with darker grip pads under the fingers.
   const pad=.18*(1-smooth((top+.673)/.615));
   const shade=.428+.411*smooth(t/.39)+top*.231-pad-.183*gauss((t-.5)/.077,0)
    -.21*smooth((t-.636)/.324);
   color.setXYZ(i*10+j,shade*1.034,shade,shade*.953);
  }
  return {arc,span,circle};
 });
 let last=-1;
 function curl(k){
  if(Math.abs(k-last)<.012)return;
  last=k;
  let y=0,s=0,n=0;
  for(const joint of joints){
   const angle=k*joint.arc,c=Math.cos(angle),d=Math.sin(angle);
   s+=joint.span*c;y-=joint.span*d;
   for(const [x,h] of joint.circle)position.setXYZ(n++,x,y+h*c,s+h*d);
  }
  position.needsUpdate=true;
  surface.g.computeVertexNormals();
 }
 return {root,curl};
}
function glove(parent,L,p,side){
 const hand=group(parent);
 const solid=group(hand);
 const size=L?1.093:1.165;
 hand.rotation.order='YXZ';
 hand.scale.set(size,size*.974,size*.887);
 const colors=p.gloves.clone();colors.onBeforeCompile=p.gloves.onBeforeCompile;
 colors.vertexColors=true;
 const section=[[-.038,.057,.052],[-.016,.069,.061],[.008,.073,.057],[.043,.093,.057],[.081,.105,.063],[.118,.104,.054],[.145,.092,.039],[.159,.061,.019],[.167,.01,.006]];
 const palm=patch(solid,colors,21,section.length-1,(u,v,i,j)=>{
  const [z,w,d]=section[j],a=u*TAU;
  const b=Math.sin(a),x=w*spow(Math.cos(a),.78);
  const seam=.006*gauss((b-.017)/.092,0);
  const shade=.651+.262*b+.122*Math.cos(v*4.8)-seam*31-.15*gauss((v-.765)/.067,0)*Math.cos(x*123);
  return [x,d*spow(b,.824)+.0035*Math.sin(x*118)*v*v,z,shade,shade,shade];
 });
 palm.obj.castShadow=true;
 ball(solid,.057,.054,.074,p.palm,-side*.051,-.017,.068,13).rotation.y=-side*.279;
 const band=cyl(solid,.077,.081,.065,p.gloves,0,0,-.028,17);
 band.rotation.x=Math.PI/2;
 ring(solid,.077,.009,p.thread,0,0,-.056,19,6);
 ring(solid,.074,.007,p.palm,0,0,-.003,19,6);
 for(const k of [-1,0,1]){
  const x=k*.052;
  pipe(solid,[[x*.51,.055,.037],[x*.78,.062,.063],[x,.06,.091],[x,.056,.111]],.0025,p.thread,5,6);
 }
 batch(solid);
 const fingers=Array.from({length:5},(_,i)=>digit(hand,p,side,i));
 function pose(curl,point,spread=0,signal=0,count=0){
  for(const [i,f] of fingers.entries()){
   // The upraised glove counts from index to pinky, then thumb.
   // Rotate each closed finger into the palm at the existing joints.
   const raised=i<count;
   const isIndex=i===0;
   f.root.scale.z=1+(isIndex?point*.206:0)+(raised?.33:0)*signal;
   let v=mix(curl*(.892+.069*i),isIndex?.028:1.084,point);
   if(i===4){
    const pitch=mix(.116+.151*curl+.549*point,raised?.024:.879,signal);
    const yaw=mix(-side*(.634-.973*point),side*(raised?-1.045:.681),signal);
    f.root.rotation.set(pitch,yaw,-side*(1.04+.203*point),'YXZ');
    f.curl(mix(.315+.141*curl+.171*point,raised?.051:.607,signal));
   }else{
    const pitch=mix(.085+.167*curl,isIndex?-.028:.481,point);
    const splay=.015+spread*.18-.051*point;
    f.root.rotation.set(mix(pitch,raised?-.025:.566,signal),side*(i-1.5)*mix(splay,raised?.255:.015,signal),0,'YXZ');
    f.curl(mix(v,raised?.018:1.072,signal));
   }
  }
 }
 pose(.44,0);
 return {hand,pose,fingers};
}

// The pole vector keeps the elbow outside the ribs. A parallel frame in
// the plane of the bend carries the sleeve folds between the two bones.
const tailoring=[
 [-.137,.004],[-.117,.045],[-.089,.077],[-.042,.102],[.008,.125],[.082,.127],[.17,.12],
 [.259,.112],[.307,.108],[.357,.117],[.397,.118],[.427,.108],[.451,.112],[.495,.118],[.542,.119],
 [.585,.106],[.609,.105],[.633,.115],[.655,.112],[.664,.107],[.676,.107],[.71,.104],[.715,.098],[.72,.08]
];
const turnUp=[[.631,.108],[.647,.117],[.663,.123],[.681,.121],[.703,.116],[.719,.12],[.744,.117],[.771,.117],[.78,.106],[.779,.082],[.738,.077]];
const forearm=[[.705,.086],[.755,.085],[.777,.084],[.796,.082],[.831,.079],[.872,.073],[.905,.068],[.954,.067],[1.023,.062]];
function sleeves(parent,L,p,side){
 const cloth=p.cloth.clone();cloth.vertexColors=true;cloth.color.setHex(0x304968);
 const fold=p.cloth.clone();fold.vertexColors=true;fold.color.setHex(0x29415c);
 const skin=p.skin.clone();skin.vertexColors=true;
 const across=V(),u=V(),v=V(),out=V(),along=V(),a=V(),b=V(),c=V();
 function piece(m,shape,isCloth,n=16){
  const tube=patch(parent,m,n,shape.length-1);
  // Weave each sleeve once. At pose time only the frame of the elbow
  // and the amount of light along the fold change.
  const data=shape.map(([t,r])=>{
   const section=[];
   for(let i=0;i<=n;i++){
    const du=i/n,cos=Math.cos(TAU*i/n),sin=Math.sin(TAU*i/n);
    const crinkle=isCloth?.041*Math.cos(3*TAU*du+6*t)+.038*Math.sin(TAU*5*du+t*21)+.032*Math.sin(6*du-31*t):.056*Math.sin(TAU*(2*du+t))+.018*Math.cos(TAU*du+t*23);
    const radius=r*(L?.963:1.042)*(1+crinkle);
    const rib=isCloth?.17*gauss((t-.423)/.025,.7*sin)+.187*gauss((t-.589)/.029,.54*cos)+.174*gauss((t-.702)/.016,.21*cos):.549*gauss((t-.772)/.052,0)+.33*gauss((t-.922)/.059,0);
    section.push({across:radius*cos,up:radius*sin,base:(isCloth?.86:.826)+crinkle*1.95-rib});
   }
   return {t,f:smooth((t-.314)/.372),section};
  });
  const mid=V(),y=V(),{position,color}=tube.g.attributes;
  tube.obj.castShadow=true;
  function set(S,E,W){
   let index=0;
   for(const row of data){
    const {t,f,section}=row;
    a.lerpVectors(S,E,t*2);b.lerpVectors(E,W,t*2-1);
    if(t>.295&&t<.705){
     // Quadratic fillet makes a continuous tangent at the elbow.
     const w=(t-.295)/.41;
     mid.lerpVectors(S,E,.59).multiplyScalar((1-w)*(1-w));
     mid.addScaledVector(E,2*w*(1-w)).addScaledVector(c.lerpVectors(E,W,.41),w*w);
    }else mid.copy(t<=.295?a:b);
    along.lerpVectors(u,v,f).normalize();
    y.crossVectors(along,across).normalize();
    for(const pt of section){
     out.copy(mid).addScaledVector(across,pt.across).addScaledVector(y,pt.up);
     const shade=(pt.base-.294*smooth((.015-out.y+mid.y)/.129))*(.65+.35*smooth((out.y-1.008)/.403));
     const wrap=smooth((mid.x-out.x+.069)/.146)*smooth((out.y-mid.y+.132)/.19);
     const spill=smooth((.384-out.x)/.819)*wrap*(isCloth?1:.097);
     position.setXYZ(index,out.x,out.y,out.z);
     color.setXYZ(index++,shade+spill*2.17,shade+spill*1.277,shade+spill*.486);
    }
   }
   position.needsUpdate=color.needsUpdate=true;
   tube.g.computeVertexNormals();
  }
  return set;
 }
 const parts=[piece(cloth,tailoring,true),piece(fold,turnUp,true),piece(skin,forearm,false,18)];
 return function(S,E,W){
  u.subVectors(E,S).normalize();v.subVectors(W,E).normalize();
  across.crossVectors(u,v).normalize();
  for(const fn of parts)fn(S,E,W);
 };
}

export function arm(parent,L,p,side,root){
 const rig=group(parent);
 const {hand,pose,fingers}=glove(rig,L,p,side);
 const cloth=sleeves(rig,L,p,side);
 const shoulder=V(side*(L?.357:.422),L?1.463:1.468,.019);
 const elbow=V(),dir=V(),pole=V();
 const upper=L?.386:.422,lower=L?.353:.381;
 const contact=blob(root,.466,.105,0,1.071,.604,.726,0x040507);
 contact.material.fog=false;
 const grip=V();
 const last=[0,0,0,0,0];
 function solve({x,y,z,pitch=.004,yaw=-side*.359,roll=0,curl=.347,point=0,spread=0,signal=0,count=0,lift=0,outward=0}){
  const wrist=hand.position;
  wrist.set(x,y,z);
  const S=shoulder;S.y=(L?1.463:1.468)+lift;
  dir.subVectors(wrist,S);
  const distance=Math.min(dir.length(),upper+lower-.001);
  dir.normalize();wrist.copy(S).addScaledVector(dir,distance);
  const proj=(upper*upper+distance*distance-lower*lower)/(2*distance);
  pole.set(side*(.769+outward),-.826,-.371);pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  elbow.copy(S).addScaledVector(dir,proj).addScaledVector(pole,Math.sqrt(Math.max(.00003,upper*upper-proj*proj)));
  const values=[wrist.x,wrist.y,wrist.z,lift,outward];
  if(values.some((v,i)=>Math.abs(v-last[i])>.00021)){
   for(let i=0;i<values.length;i++)last[i]=values[i];
   cloth(S,elbow,wrist);
  }
  hand.rotation.set(pitch,yaw,roll);
  const size=(L?1.093:1.165)*(1+.132*point+.264*signal);
  hand.scale.set(size,size*.974,size*.887);
  pose(curl,point,spread,signal,Math.round(count));
  // The rail is fixed in the station, even when the torso turns.
  grip.set(0,-.051,.177).applyQuaternion(hand.quaternion).add(wrist)
    .add(parent.position).applyQuaternion(parent.parent.quaternion).add(parent.parent.position);
  contact.position.x=grip.x;
  contact.material.opacity=clamp((1.244-grip.y)*5.64)*clamp((.19-Math.abs(.604-grip.z))*7.9)*.954;
  contact.visible=contact.material.opacity>.01;
 }
 return {solve,rig,hand,elbow,shoulder,side,fingers};
}
