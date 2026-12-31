import * as T from 'three';
import {V,mat,flat,mesh,ball,cyl,block,group,ring,pipe,paint,clamp,rng,geo,gradient,rounded,rod,plane,mix,shell,batch} from '../kit.js';
import {turn,wheel,tau,shape,metal,gap,ink,shadowMetal,brass,label,sticker,brand,barcode,oval} from './common.js';

export function duck(){
 const root=group(),o=group(root);
 const sun=mat(0xffb700,.279,.026),wing=mat(0xffc919,.328,.02,{vertexColors:true}),orange=mat(0xff5504,.29,.045);
 const eye=mat(0x1a0b04,.16,.12),glint=flat(0xfffcf7);
 // A lifted tail and low, broad chest. The flattened underside sits on the belt.
 const body=ball(o,.252,.17,.183,sun,0,.159,0,36);
 const {position:p}=body.geometry.attributes;
 // Clone the primitive before sculpting so other spheres stay round.
 body.geometry=body.geometry.clone();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const t=clamp((-x-.47)*1.92)**2;
  body.geometry.attributes.position.setXYZ(i,x-.105*t,Math.max(-.925,y*(1-.25*t)+.79*t+.077*x),z*(1-.26*t));
 }
 body.geometry.computeVertexNormals();
 for(const s of [-1,1]){
  const a=ball(o,.138,.081,.047,wing,-.075,.176,s*.158,26);
  a.rotation.z=-.28;a.rotation.y=-.12*s;
  a.geometry=a.geometry.clone();const pos=a.geometry.attributes.position,shades=[];
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),v=clamp((1+x)*.8);
   pos.setY(i,pos.getY(i)*(.33+.67*v)+.48*(1-v)**2);
   pos.setZ(i,pos.getZ(i)*(.58+.42*v));
   const soft=1-clamp((pos.getY(i)+1.12)*1.29);
   const crease=Math.pow(1-Math.abs(pos.getZ(i)),3);
   shades.push(1-.24*soft-.14*crease,1-.53*soft-.27*crease,1-.73*soft-.29*crease);
  }
  a.geometry.setAttribute("color",new T.Float32BufferAttribute(shades,3));
  a.geometry.computeVertexNormals();
 }
 const head=group(o,.083,.368,0);head.rotation.z=-.064;
 ball(head,.149,.148,.142,sun,0,0,0,36);
 for(const s of [-1,1]){
  const e=ball(head,.025,.0305,.011,eye,.089,.019,s*.112,18);
  e.rotation.y=s*.638;e.rotation.z=.175;
  ball(head,.0068,.0075,.0052,glint,.092,.028,s*.122,12);
 }
 // Two soft surfaces separated by a fine curved smile.
 for(const top of [false,true]){
  const bill=ball(head,.073,top?.035:.023,.081,top?orange:mat(0xe64b0b,.38),.158,top?-.021:-.049,0,24);
  bill.geometry=bill.geometry.clone();const q=bill.geometry.attributes.position;
  for(let i=0;i<q.count;i++){
   const x=q.getX(i),y=q.getY(i),z=q.getZ(i);
   const flare=Math.max(0,x)**2*.47-.14*x;
   q.setXYZ(i,x,y*(top?.91:.85)+flare+(top?.42*Math.max(0,-x):0),z*(1.06+.18*x));
  }
  bill.geometry.computeVertexNormals();
 }
 pipe(head,[[.133,-.032,.074],[.178,-.038,.067],[.221,-.031,.035],[.229,-.029,0],[.221,-.031,-.035],[.178,-.038,-.067],[.133,-.032,-.074]],.0034,mat(0xb9330d),5,21);
 o.rotation.y=-.336;
 return {obj:root,name:'Rubber duck'};
}

export function bowling(){
 const o=group(),size=.291;
 const lacquer=mat(0x793c9e,.235,.24);
 // Cut real sightlines through the shell, with separate beveled, recessed bores.
 const holes=[[-.28,.717,.68],[.29,.73,.63],[.012,.284,.94]].map(v=>V(...v).normalize());
 lacquer.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 localBall;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalBall=normalize(position);');
  const masks=holes.map((v,i)=>'if(dot(direction,vec3('+v.toArray().map(v=>v.toFixed(6)).join(',')+'))>'+(i===2?'.9785':'.9844')+')discard;').join('\n');
  s.fragmentShader='varying vec3 localBall;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 direction=normalize(localBall);
   ${masks}
   float line=sin(21.*direction.y+4.*sin(direction.x*5.+direction.z*4.)+direction.z*7.);
   diffuseColor.rgb+=vec3(.016,.005,.022)*line;
   diffuseColor.rgb+=vec3(.014,.007,.012)*pow(abs(line),7.);
  `);
 };
 ball(o,size,size,size,lacquer,0,0,0,48);
 const holeMat=mat(0x291634,.62),bevel=mat(0x824e97,.28,.12);
 holes.forEach((dir,i)=>{
  const axis=group(o),r=i===2?.0599:.051;
  axis.quaternion.setFromUnitVectors(V(0,1,0),dir);
  const rim=Math.sqrt(size**2-r*r);
  turn(axis,[[r,rim],[r-.003,rim-.004],[r-.004,rim-.072],[0,rim-.077]],holeMat,24);
  wheel(axis,r,.0035,bevel,rim-.0013,24,5);
  cyl(axis,r-.004,r-.004,.004,gap,0,rim-.062,0,24);
 });
 return {obj:o,name:'Bowling ball'};
}
const china=mat(0xf6ebd8,.30),cream=mat(0xd9cab5,.39),gold=mat(0xf7b43b,.272,.67);
export function juicer(){
 const o=group(),orange=mat(0xf5600b,.26,.07);
 turn(o,[[0,.003],[.112,.003],[.132,.011],[.14,.027],[.15,.29],[.156,.31],[.15,.315],[0,.316]],china,32);
 wheel(o,.15,.012,orange,.294);
 turn(o,[[.143,.305],[.165,.309],[.17,.317],[.169,.346],[.167,.352],[.158,.355],[.15,.345],[.148,.336],[.084,.323],[0,.32]],cream,36);
 turn(o,[[0,.315],[.136,.316],[.138,.346],[.131,.384],[.108,.438],[.071,.494],[.042,.512],[.036,.515],[0,.51]],orange,56,(v,j,t)=>{
  const factor=1+.13*Math.cos(t*14*tau);v.x*=factor;v.z*=factor;
 });
 const spout=new T.Shape();
 spout.moveTo(-.129,.346);spout.lineTo(-.241,.362);spout.lineTo(-.157,.298);spout.closePath();
 shape(o,spout,.097,.006,orange);
 pipe(o,[[.132,.292,0],[.215,.292,0],[.238,.26,0],[.239,.137,0],[.224,.10,0],[.14,.10,0]],.029,china,12,27);
 const wave=mat(0x423b35,.47);
 for(let i=0;i<3;i++){
  const r=.041+.027*i;
  const pts=Array.from({length:16},(_,k)=>{
   const a=mix(-.79,.79,k/15),x=r*Math.sin(a),y=.11+r*Math.cos(a);
   return [x,y,Math.sqrt((.139+.034*y)**2-x*x)+.002];
  });
  pipe(o,pts,.0087,wave,7,17);
 }
 ball(o,.015,.015,.006,wave,0,.117,.145,14);
 return {obj:o,name:'$400 Wi-Fi juicer'};
}
export function trophy(){
 const root=group(),o=group(root);
 turn(o,[[0,0],[.134,0],[.142,.012],[.142,.067],[.136,.075],[0,.075]],ink,32);
 wheel(o,.138,.004,gold,.012);
 turn(o,[[0,.076],[.123,.076],[.127,.085],[.126,.096],[.115,.103],[.106,.121],[.07,.134],[.049,.152],[.037,.18],[.037,.199],[.052,.213],[.053,.223],[.035,.227],[.08,.238],[.119,.268],[.141,.304],[.151,.35],[.155,.435],[.15,.437],[.145,.43],[.14,.353],[.12,.301],[.084,.267],[.029,.248],[0,.247]],gold,40);
 wheel(o,.153,.008,gold,.431,40);wheel(o,.049,.007,brass,.218,24);
 for(const s of [-1,1]){
  pipe(o,[[.138*s,.384,0],[.187*s,.418,0],[.236*s,.402,0],[.232*s,.346,0],[.196*s,.308,0],[.116*s,.279,0]],.015,gold,10,26);
  ball(o,.019,.02,.018,gold,.145*s,.384,0);
 }
 const plaque=label(paint(480,116,(c,w,h)=>{
  c.fillStyle=gradient(c,0,0,400,90,'#c1882f','#fada84','#cb9437');c.fillRect(0,0,w,h);
  brand(c,"WORLD’S OKAYEST",240,31,50,'#452813',428);brand(c,'MAIS OU MENOS',240,83,49,'#452813',388);
 }),.43);
 const base=new T.CylinderGeometry(.143,.143,.041,28,1,true,-.66,1.32);mesh(o,base,plaque,0,.045,0);
 return {obj:root,name:'World’s Okayest Founder'};
}
export function keyboard(){
 const root=group(),o=group(root);
 const caseColor=mat(0x282a2b,.44,.32),cream=mat(0xe2d7c1,.38),charcoal=mat(0x424043,.41),red=mat(0xd54b37,.38);
 block(o,.901,.085,.359,.018,caseColor,0,.014,0,3);
 block(o,.867,.02,.316,.008,gap,0,.05,0,2);
 block(o,.886,.019,.344,.009,ink,0,-.026,0,2);
 const keys=[
  ['esc','1','2','3','4','5','6','7','8','9','0','-','=','⌫','⌂'],
  ['tab','Q','W','E','R','T','Y','U','I','O','P','[',']','|','↑'],
  ['caps','A','S','D','F','G','H','J','K','L',';',"'","enter",'↓'],
  ['shift','Z','X','C','V','B','N','M',',','.','/','shift','↑','end'],
  ['ctrl','alt','opt','space','alt','fn','←','↓','→']
 ];
 const atlas=paint(1024,320,c=>{
  keys.forEach((row,y)=>row.forEach((k,x)=>{
   const isLight=y>0&&y<4&&x>0&&x<(y===1?12:y===2?11:10);
   if(k!=='space')brand(c,k,x*64+32,y*64+32,k.length<2?40:24,isLight?'#352f29':'#f0e7d7',60);
  }));
 });
 const pos=[],uv=[],ids=[];
 keys.forEach((row,j)=>{
  let x=-.426;
  row.forEach((key,i)=>{
   const w=.852/15*({caps:1.45,enter:1.55,shift:1.5,space:7}[key]||1);
   const palette=((i===0&&!j)||key==='enter'||key==='end')?red:
    (j>0&&j<4&&i>0&&i<(j===1?12:j===2?11:10))||key==='space'?cream:charcoal;
   const z=(j-2)*.06;
   block(o,w-.003,.034,.056,.0043,palette,x+w/2,.072,z,1);
   if(key!=='space'){
    const b=pos.length/3,scale=Math.min(w-.014,.062),cx=x+w/2;
    pos.push(cx-scale*.5,.0893,z-.019,cx+scale*.5,.0893,z-.019,cx+scale*.5,.0893,z+.019,cx-scale*.5,.0893,z+.019);
    uv.push(i/16,1-j/5,(i+1)/16,1-j/5,(i+1)/16,1-(j+1)/5,i/16,1-(j+1)/5);
    ids.push(b,b+2,b+1,b,b+3,b+2);
   }
   x+=w;
  });
 });
 mesh(o,geo(pos,ids,uv),label(atlas,.5,.02,{alphaTest:.46,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 o.rotation.x=.14;o.rotation.y=.18;
 return {obj:root,name:'Mechanical keyboard'};
}
export function lanyards(){
 const o=group(),fabric=mat(0x1c5199,.54,.06,{side:T.DoubleSide});
 const trim=mat(0x2f70bb,.48,.08);
 const clasp=(p,x,y,z,angle)=>{
  const g=group(p,x,y,z);g.rotation.y=angle;
  block(g,.048,.023,.052,.004,metal,0,0,0);
  ring(g,.026,.006,metal,0,0,.048,20,6).rotation.x=Math.PI/2;
  block(g,.016,.015,.045,.003,metal,0,0,.085);
  const clip=ring(g,.033,.006,metal,0,0,.128,18,6);clip.scale.y=1.25;clip.rotation.x=Math.PI/2;
 };
 for(let k=0;k<2;k++){
  const points=k===0?
   [[-.182,.039,.022],[-.247,.076,-.096],[-.187,.098,-.258],[.006,.085,-.309],[.189,.025,-.258],[.238,.021,-.163],[.095,.052,-.066],[-.066,.048,-.03]]:
   [[.175,.022,.041],[.294,.029,-.092],[.238,.125,-.227],[.04,.163,-.23],[-.077,.111,-.18],[-.095,.061,-.088],[-.071,.047,-.028]];
  const path=new T.CatmullRomCurve3(points.map(a=>V(...a)));
  const p=[],idx=[],edge=[];
  for(let i=0;i<=52;i++){
   const t=i/52,u=path.getPoint(t),a=path.getTangent(t);
   const b=V(-a.z,0,a.x).normalize().applyAxisAngle(a,Math.sin(t*Math.PI*2.41)*1.15).multiplyScalar(.033);
   p.push(...u.clone().sub(b).toArray(),...u.clone().add(b).toArray());
   edge.push(u.clone().add(b).toArray());
   if(i){const q=i*2;idx.push(q-2,q,q+1,q-2,q+1,q-1)}
  }
  mesh(o,geo(p,idx),fabric);
  pipe(o,edge,.0018,trim,4,51);
 }
 clasp(o,-.183,.04,.018,-.13);clasp(o,.173,.027,.033,-.17);clasp(o,-.066,.048,-.03,.47);
 const card=group(o,-.212,.053,.229);
 card.rotation.y=.07;card.rotation.x=.075;
 block(card,.23,.014,.299,.006,trim);
 const badge=paint(300,400,c=>{
  rounded(c,0,0,300,400,22,'#235894');
  rounded(c,14,38,272,234,16,'#fff2d9');
  c.fillStyle='#22518f';c.beginPath();c.moveTo(48,207);c.lineTo(118,81);c.lineTo(191,207);c.fill();
  c.fillStyle='#eab54a';c.beginPath();c.arc(189,140,37,0,tau);c.fill();
  c.fillStyle='#218b90';c.beginPath();c.moveTo(95,207);c.lineTo(205,147);c.lineTo(239,207);c.fill();
  brand(c,'FEIRÃO',150,240,24,'#21588b',205);
  brand(c,'CRACHÁ',150,326,44,'#f5ecdb',247);
 });
 sticker(card,.222,.284,badge,0,.008,0).rotation.x=-Math.PI/2;
 block(card,.06,.022,.038,.005,metal,0,.009,-.136);
 return {obj:o,name:'Conference lanyards'};
}
