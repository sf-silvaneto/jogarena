import * as T from 'three';
import {group,mesh,mat,shell,block,ball,cyl,pipe,paint,rod,plane,ring} from '../kit.js';
import {turn,wheel,white,ink,metal,gap,brand,ribbed,shape,sticker,tau} from './common.js';
import {printWrap,badge,bolt,top,star} from './graphics.js';

const blue=mat(0x0969bf,.29),orange=mat(0xff6c12,.34),coral=mat(0xde2a2e,.352);
const yellow=mat(0xffc333,.3),aqua=mat(0x16aa9f,.32),mint=mat(0x88cd6c,.36);
const pearl=mat(0xe9e4d7,.32,.028);
function resin(hex,opacity){
 const m=mat(hex,.185,.08,{transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float f=1.0-abs(dot(normal,normalize(vViewPosition)));
   vec3 ray=reflect(-normalize(vViewPosition),normal);
   float gleam=exp(-62.*pow(abs(ray.y-.54),2.))*smoothstep(-.74,.33,-ray.x);
   outgoingLight+=vec3(.33,.29,.19)*(f*f*.79+gleam);
   diffuseColor.a=min(.94,diffuseColor.a+.55*f*f+.33*gleam);
   #include <opaque_fragment>
  `);
 };
 return m;
}
const clear=resin(0xd1ebff,.264);

function bottle(style){
 const o=group(),b=group(o),big=style===0,gym=style===1;
 const silver=!gym&&!big;
 const r=big?.186:gym?.174:.147,h=big?.728:gym?.477:.47;
 const body=big?resin(0x60bd77,.426):gym?resin(0xc9f3ef,.439):mat(0xb3c4cf,.254,.172);
 const cap=gym?orange:big?coral:mat(0x075fea,.27);
 const band=gym?printWrap('GO!','S P O R T','#fd9c1f','#cd4132','#fff5da',.045):
  big?printWrap('RIO','S O D A','#d51a39','#eb6258','#fff7d4',.07):
   printWrap('MIST','W A T E R','#95e5ff','#008dc4','#1555ad',.079);
 const neck=gym?.084:big?.069:.063;
 const shoulder=gym?.864:.812;
 const lines=[[0,.076],[.37,.043],[.58,.006],[.81,.016],[.97,.075],[1,.153],[.962,.179],
  [.973,.213],[gym?.794:.89,.288],[gym?.836:.906,.348],[.97,.409],[1,.47],[1,.631],[.973,.69],[.95,.717],
  [.975,.737],[.99,.783],[.956,shoulder],[.76,.905],[.56,.954],[neck/r,.984],[neck/r,1.032]];
 if(silver)lines.splice(16,6,[1,.765],[.94,.808],[.65,.898],[.44,.953],[.43,1.142]);
 turn(b,lines.map(([x,y])=>[x*r,y*h]),body,40,(p,j,t)=>{
  if(j<7){const f=Math.cos(5*tau*t);const k=1+(silver?.126:.077)*f;p.x*=k;p.z*=k;p.y+=.014*(1-f)}
 });
 for(const [f,y] of [[.99,.151],[.962,.219],[1,.449],[.982,.731],[.99,.769]]){
  wheel(b,f*r,gym?.007:.004,body,y*h,30,5);
 }
 turn(b,[[r*1.035,h*.413],[r*1.035,h*.715]],band,40);
 wheel(b,neck,.008,pearl,h*1.013);
 if(silver)wheel(b,.079,.013,blue,h*1.089);
 ribbed(b,0,h*(silver?1.131:1.027),0,neck+(silver?.027:.013),gym?.062:silver?.105:.069,cap,30);
 if(gym){
  cyl(b,.045,.061,.037,blue,0,h+.087,0,20);
  cyl(b,.047,.044,.024,orange,0,h+.115,0,20);
  wheel(b,.041,.006,orange,h+.12);
 }else{
  b.rotation.z=big?Math.PI/2:-Math.PI/2;b.rotation.y=big?.283:-.086;
 }
 return o;
}
export function soda(){return bottle(0)}
export function sport(){return bottle(1)}
export function silver(){return bottle(2)}
export function spray(){
 const o=group();
 const g=shell([[.001,.001,.003,.001],[.141,.106,.002,.064],[.17,.113,.027,.069],
  [.176,.118,.104,.077],[.141,.109,.29,.077],[.092,.082,.362,.069],[.074,.069,.39,.049],
  [.058,.052,.472,.05],[.052,.052,.49,.051],[.001,.001,.502,.001]],6);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const y=p.getY(i);
  p.setX(i,p.getX(i)+.048*Math.sin(y*3.28)**4);
 }
 g.computeVertexNormals();mesh(o,g,aqua);
 ribbed(o,.047,.472,0,.077,.063,white,20);
 const head=group(o,.04,.56,0);
 block(head,.273,.082,.115,.032,white,.023,0,0,3).rotation.z=-.135;
 block(head,.106,.052,.123,.018,blue,.129,-.018,0).rotation.z=-.19;
 block(head,.071,.094,.11,.017,blue,-.13,.017,0);
 block(head,.018,.055,.055,.007,white,-.17,.018,0);
 pipe(head,[[-.074,-.014,0],[-.078,-.082,0],[-.144,-.173,0]],.022,blue,10,10);
 const l=sticker(o,.243,.129,badge('SHINE','#fcf7d8','#137c91'),.005,.162,.118);
 l.rotation.x=-.054;
 return o;
}
export function detergent(){
 const o=group();
 const q=new T.Shape();
 q.moveTo(-.22,.045);q.quadraticCurveTo(-.23,.006,-.153,.006);
 q.lineTo(.166,.006);q.quadraticCurveTo(.237,.006,.227,.095);
 q.bezierCurveTo(.219,.348,.261,.523,.026,.517);
 q.lineTo(-.11,.524);q.quadraticCurveTo(-.176,.487,-.202,.381);
 q.quadraticCurveTo(-.225,.234,-.22,.045);
 const hole=new T.Path();
 hole.moveTo(.067,.251);hole.bezierCurveTo(.088,.203,.15,.208,.15,.271);
 hole.quadraticCurveTo(.176,.435,.085,.439);hole.quadraticCurveTo(.03,.438,.067,.251);
 q.holes.push(hole);
 shape(o,q,.293,.022,orange,0,0,0,9);
 cyl(o,.083,.106,.051,coral,-.094,.54,0,23);
 ribbed(o,-.094,.558,0,.093,.097,blue,24);
 wheel(o,.093,.007,white,.571).position.x=-.094;
 const map=paint(300,230,c=>{
  c.save();c.translate(150,115);c.scale(1.27,1);c.fillStyle='#fff6cc';
  c.beginPath();c.arc(0,0,108,0,tau);c.fill();
  star(c,0,0,88,'#fdb82b',12,.69);
  brand(c,'WAVE',0,0,67,'#163f80',188);
  brand(c,'LAUNDRY',0,54,21,'#223d71',136);c.restore();
 });
 sticker(o,.31,.229,map,-.054,.155,.1475);
 return o;
}
function tray(clearTop){
 const o=group(),w=clearTop?.337:.295,d=clearTop?.211:.201,h=clearTop?.113:.134;
 const side=clearTop?mat(0x1f3654,.31):clear;
 const rib=clearTop?mat(0x2b5774,.32):mat(0x54c4cc,.3,.085);
 mesh(o,shell([[.001,.001,.029,.001],[w*.776,d*.78,.024,.038],[w*.849,d*.814,.003,.036],
  [w*.866,d*.857,.008,.036],[w*.969,d*.96,h-.013,.044],[w,d,h,.044],[w,d,h+.018,.045],
  [w-.026,d-.022,h+.021,.038],[w*.823,d*.774,.028,.033],[.001,.001,.03,.001]],5),side);
 for(const s of [-1,1]){
  for(let j=-3;j<=3;j++){
   const x=j*w*.213;
   rod(o,[x,.022,s*d*.855],[x,h,s*d*.96],clearTop?.0088:.012,rib,7);
  }
 }
 const l=clearTop?.175:.216;
 mesh(o,shell([[w,d,h+.023,.046],[w+.006,d+.006,h+.033,.048],[w-.016,d-.011,h+.044,.047],
  [w-.025,d-.027,l-.008,.046],[w-.052,d-.046,l,.036],[.001,.001,l,.001]],5),clear);
 for(const side of [-1,1]){
  block(o,2*w-.057,clearTop?.012:.025,.021,.005,rib,0,h+.016,side*d);
  block(o,.021,clearTop?.011:.025,2*d-.048,.005,rib,side*w,h+.016,0);
 }
 for(let i=-2;i<=2;i++)block(o,.011,.008,d*1.448,.004,clear,i*w*.32,l,0);
 if(!clearTop){
  top(o,.305,.22,badge('RIO','#722aa9','#fff3d8','M O R A N G O'),.032,l+.008,0,-.13);
  for(const side of [-1,1])for(const z of [-.074,0,.074]){
   block(o,.066,.007,.024,.003,rib,side*.22,l+.002,z);
  }
  block(o,.169,.011,.081,.005,clear,0,h+.022,d+.019);
 }
 return o;
}
export function clamshell(){return tray(false)}
export function takeaway(){return tray(true)}
export function cupLid(){
 const o=group();
 turn(o,[[0,.002],[.211,.003],[.221,.017],[.218,.031],[.204,.036],[.201,.054],[.189,.068],
  [.176,.07],[.147,.039],[.114,.032],[.096,.022],[0,.022]],white,40,(p,j)=>{
  if(j>3&&j<9)p.y+=.079*Math.max(0,p.z/.21)**2;
 });
 wheel(o,.214,.018,aqua,.019,38);
 block(o,.2,.061,.096,.027,white,0,.144,.151,4);
 block(o,.146,.022,.057,.011,ink,0,.168,.151,3);
 wheel(o,.089,.005,pearl,.025);
 for(const x of [-1,1])block(o,.082,.008,.007,.003,pearl,0,.028,0).rotation.y=x*.766;
 o.scale.setScalar(1.085);
 return o;
}
export function coldCup(){
 const o=group();
 const shell=mat(0x3ed8ff,.14,.08,{transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide});
 // Thin PET. Bend the studio window bands through the wall without a
 // scene-color copy. Grazing edges reflect the warm skylights.
 shell.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 ray=normalize(vViewPosition);
   vec3 through=refract(-ray,normal,1./1.48);
   float edge=1.-abs(dot(ray,normal));
   float light=1.35*pow(max(0.,1.-abs(through.x+.235)*5.),2.)
              +.78*pow(max(0.,1.-abs(through.x-.385)*10.),2.);
   outgoingLight+=vec3(.50,.86,.93)*(light+.82*edge*edge);
   diffuseColor.a=min(.96,.39+.38*light+.56*edge*edge);
   #include <opaque_fragment>
  `);
 };
 const lip=mat(0x13bddd,.193,.12),gloss=mat(0xb1f8ff,.15,.19);
 const shape=[[0,.029],[.095,.03],[.127,.005],[.142,.018],[.144,.063]];
 for(let i=0;i<4;i++){
  const r=.149+i*.005,y=.075+.032*i;
  shape.push([r-.004,y],[r+.004,y+.006],[r+.004,y+.016],[r-.002,y+.022]);
 }
 shape.push([.192,.34],[.201,.344],[.204,.368],[.194,.376],
  [.207,.455],[.214,.462],[.211,.48],[.198,.482]);
 turn(o,shape,shell,40);
 wheel(o,.206,.015,lip,.479,40);
 wheel(o,.206,.006,gloss,.491,40);
 wheel(o,.2,.007,lip,.353,40);
 wheel(o,.131,.009,lip,.018,36);
 for(const y of [.09,.155])wheel(o,.141+y*.143,.004,gloss,y,36,5);
 return o;
}
export function pot(){
 const o=group(),clay=mat(0xb04422,.46),lip=mat(0xe56637,.32);
 turn(o,[[0,.01],[.151,0],[.167,.012],[.211,.284],[.21,.323],[.193,.329],
  [.189,.302],[.151,.025],[.001,.027]],clay);
 turn(o,[[.199,.252],[.227,.252],[.228,.316],[.218,.331],[.192,.33]],lip);
 wheel(o,.22,.009,lip,.32);wheel(o,.161,.006,lip,.014);
 for(let i=0;i<5;i++)cyl(o,.021,.021,.003,gap,.091*Math.sin(i*1.257),.027,.091*Math.cos(i*1.257),10);
 return o;
}
export function bucket(){
 const o=group();
 turn(o,[[0,.008],[.165,.004],[.188,.023],[.222,.377],[.232,.413],
  [.214,.415],[.2,.384],[.165,.024],[0,.024]],yellow);
 wheel(o,.226,.014,aqua,.413);
 for(const y of [.337,.373])wheel(o,.223,.008,yellow,y);
 for(const side of [-1,1]){
  cyl(o,.031,.035,.023,aqua,side*.222,.322,0,16).rotation.z=Math.PI/2;
 }
 pipe(o,Array.from({length:19},(_,i)=>{
  const angle=i*Math.PI/18;
  return [.24*Math.cos(angle),.322+.265*Math.sin(angle),.148*Math.sin(angle)];
 }),.015,aqua,7,24);
 block(o,.161,.047,.044,.02,aqua,0,.582,.146);
 return o;
}
export function utensils(){
 const o=group(),spoon=group(o,0,.034,0);
 spoon.rotation.y=.614;
 block(spoon,.476,.04,.085,.019,blue,-.103,0,0);
 const scoop=ball(spoon,.145,.049,.11,blue,.208,.014,0,20);
 scoop.geometry=scoop.geometry.clone();
 const p=scoop.geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  const y=p.getY(i);
  if(y>0)p.setY(i,-y*.81+.18);
 }
 scoop.geometry.computeVertexNormals();
 const fork=group(o,0,.078,0);fork.rotation.y=-.57;
 block(fork,.512,.039,.081,.018,aqua,-.086,0,0);
 block(fork,.112,.04,.178,.018,aqua,.144,.008,0);
 for(let i=0;i<4;i++){
  block(fork,.172,.028,.031,.012,aqua,.269,.019,(i-1.5)*.05).rotation.z=.175;
 }
 o.scale.setScalar(1.085);
 return o;
}

// Two cars from the same mold. One has a tall receiver, flashing lamp
// and a power mark. The other is entirely hard plastic.
function car(power){
 const o=group(),body=power?mat(0x982ebb,.277):blue,glass=mat(0xb4eced,.187,.031);
 block(o,.573,.142,.308,.054,body,0,.169,0,3);
 block(o,.31,.12,.268,.048,glass,-.017,.284,0,4);
 block(o,.234,.044,.234,.02,body,-.027,.341,0);
 block(o,.034,.125,.27,.016,body,-.072,.285,0);
 for(const sign of [-1,1]){
  const a=group(o,0,0,sign*.15);
  for(const x of [-.173,.173]){
   cyl(a,.102,.102,.076,ink,x,.107,0,22).rotation.x=Math.PI/2;
   const hub=group(a,x,.107,sign*.04);
   cyl(hub,.059,.059,.011,power?aqua:yellow,0,0,0,18).rotation.x=Math.PI/2;
   ball(hub,.023,.023,.015,white,0,0,sign*.009,12);
  }
  block(a,.155,.044,.019,.009,power?aqua:yellow,0,.169,0);
  ball(o,.018,.023,.037,white,.277,.188,sign*.079,11);
  block(o,.028,.054,.046,.013,coral,-.282,.177,sign*.075);
 }
 if(power){
  const diode=mat(0xff2f24,.21,.09,{emissive:0xfd1105,emissiveIntensity:1.05});
  rod(o,[-.221,.22,0],[-.335,.572,0],.024,metal);
  cyl(o,.048,.053,.071,ink,-.226,.26,0,16);
  ball(o,.065,.065,.065,diode,-.335,.572,0,16);
  wheel(o,.062,.01,coral,.571,22).position.x=-.335;
  top(o,.228,.208,paint(144,144,c=>bolt(c,72,72,1.55,'#fff332')),-.027,.365,0,-.16);
  cyl(o,.046,.05,.029,diode,.209,.249,0,15);
  for(const sign of [-1,1])block(o,.149,.023,.014,.007,diode,0,.169,sign*.161);
 }else{
  for(const z of [-.047,.047]){
   block(o,.204,.007,.048,.003,yellow,-.028,.365,z);
   block(o,.102,.007,.048,.003,yellow,.194,.241,z);
  }
 }
 return o;
}
export function robot(){return car(true)}
export function toy(){return car(false)}
