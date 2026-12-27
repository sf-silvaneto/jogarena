import * as T from 'three';
import { Kit } from './alpine-kit.js';
import { height, FINISH, clamp, smooth } from './terrain.js';
import { stream } from './noise.js';

const black=0x0b131e, coal=0x263348, grey=0x8692a5;
const white=0xe8f4fa, orange=0xff4926, lemon=0xecff4b, yellow=0xffaf26;
const jackets=[0x1f4660,0x20c2cb,0x2a386a,0x796099,0xe72c45,0xb43f22,
  0xaac729,0x155047,0x136bbb,0x259baf,0xb21f52,0x142332,white,yellow,orange];
const V=(x,y,z)=>new T.Vector3(x,y,z);
const matrix=new T.Matrix4();

function boot(kit,side,skis,trim) {
  const x=side*.156;
  kit.loft(black,[[.02,.068,.14,-.041,x],[.056,.072,.15,-.044,x],
    [.106,.072,.14,-.037,x],[.132,.068,.089,0,x],[.21,.066,.083,0,x]],8,0,.6);
  if(!skis)return;
  // Radiused tips, camber and an exposed edge on the queue's skis.
  const k=kit.p.length/3;
  kit.loft(coal,[
    [-1.021,.017,.008,-.099,x,trim],[-1.0,.063,.009,-.087,x,trim],
    [-.927,.076,.009,-.047,x,trim],[-.822,.073,.011,-.022,x,trim],
    [-.787,.072,.011,-.018,x,white],[-.754,.07,.011,-.014,x],
    [-.472,.064,.011,-.013,x],[0,.053,.013,-.018,x],
    [.653,.066,.012,-.014,x],[.731,.068,.011,-.018,x,trim],
    [.835,.065,.009,-.056,x,trim],[.866,.038,.009,-.068,x,trim]
  ],8,0,.46).transform(k,new T.Matrix4().makeRotationX(Math.PI*.5));
  kit.bar(grey,x,.049,-.179,.1,.051,.095)
    .bar(trim,x,.083,-.204,.086,.036,.044)
    .bar(black,x,.056,.135,.112,.079,.123)
    .bar(trim,x,.102,.124,.086,.039,.079)
    .bar(white,x,.123,-.113,.134,.022,.022)
    .bar(grey,x,.154,-.091,.129,.018,.021)
    .bar(trim,x,.181,-.079,.139,.023,.028)
    .bar(trim,x,.026,-.588,.034,.004,.218)
    .bar(trim,x,.026,.38,.063,.004,.039);
}

function racePack(kit,trim,number) {
  kit.loft(black,[[.903,.125,.078,.181],[.978,.164,.092,.19],
    [1.245,.188,.113,.182],[1.401,.158,.094,.145],[1.449,.092,.066,.142]],10,.039,.63)
    .bar(trim,0,1.19,.286,.298,.358,.049,.08)
    .bar(coal,0,1.193,.313,.266,.226,.009,.08);
  // Seven-segment number panels printed on the back of each pack.
  const digits=[63,6,91,79,102,109,125,7,127,111];
  const segments=[[0,1],[1,.5],[1,-.5],[0,-1],[-1,-.5],[-1,.5],[0,0]];
  for(let i=0;i<2;i++){
    const code=digits[i?number%10:Math.floor(number/10)];
    segments.forEach(([a,b],j)=>{
      if(code&(1<<j))kit.bar(white,(i-.5)*.103+.034*a,1.193+.075*b,.318+.006*b,
        a?.017:.076,a?.075:.016,.006,.08);
    });
  }
  for(const side of [-1,1]){
    kit.tube(coal,[side*.143,1.044,.292],[side*.14,1.349,.294],.019)
      .bar(black,side*.159,1.13,.293,.044,.045,.045);
  }
}

function radio(kit,x,y,z,tilt=0) {
  kit.bar(black,x,y,z,.068,.17,.051,.12)
    .bar(grey,x,y+.018,z-.024,.04,.038,.011,.12)
    .tube(black,[x+.017,y+.076,z],[x+.018+tilt,y+.268,z+.012],.006);
  for(let j=0;j<3;j++)kit.bar(grey,x,y-.015*j,z-.028,.041,.004,.005);
}

function camera(kit,x,y,z) {
  kit.bar(black,x,y,z,.23,.134,.123)
    .bar(coal,x,y+.078,z,.126,.04,.127)
    .tube(black,[x,y,z],[x,y,z-.25],.062,.072,14)
    .tube(grey,[x,y,z-.16],[x,y,z-.24],.074,.079,14)
    .tube(orange,[x,y,z-.221],[x,y,z-.229],.08,.08,14)
    .tube(black,[x,y,z-.24],[x,y,z-.336],.08,.091,14)
    .tube(0x204164,[x,y,z-.33],[x,y,z-.339],.077,.077,14)
    .tube(black,[x,y,z-.33],[x,y,z-.341],.06,.06,14)
    .tube(0x16273e,[x,y,z-.333],[x,y,z-.343],.044,.044,14)
    .oval(0x93d7ef,x+.024,y+.028,z-.344,.01,.008,.003)
    .oval(white,x+.037,y+.012,z-.344,.004,.004,.002);
}

// Crew and waiting riders are close to the lens, so use several layers,
// folds, glove cuffs, radio leads, backpack straps and separate goggle lenses.
function actor(kit,x,d,yaw,coat,role='rider',scale=1,y=height(x,d),number=0) {
  const start=kit.p.length/3;
  let wave,stop,secondLeg;
  const rider=role==='rider',media=role==='camera',starter=role==='starter',host=role==='host';
  const trim=[lemon,orange,0x38cacc,yellow][number%4];
  const pants=media?0xa88a54:rider?[coal,0x112839,0x705047][number%3]:0x182642;
  const steps=starter||media&&d<18?[V(),V(),V()]:null;
  if(y<height(x,d)+.15){
    kit.contacts.push([x,d,.58,.48,.17,steps?.[0]]);
    for(const side of [-1,1]) {
      kit.contacts.push([x+side*.155*Math.cos(yaw),d+side*.155*Math.sin(yaw),.209,.223,.46,steps?.[side<0?1:2]]);
    }
  }
  for(const side of [-1,1]) {
    if(side===1)secondLeg=kit.p.length/3;
    const a=side*.16;
    boot(kit,side,rider,trim);
    kit.loft(pants,[
      [.123,.097,.098,.006,a],[.186,.094,.109,.008,a],
      [.26,.091,.093,0,a],[.366,.088,.091,-.029,a],
      [.434,.084,.091,-.059,a],[.47,.096,.095,-.062,a],
      [.55,.096,.098,-.07,a],[.629,.091,.095,-.041,a*.9],
      [.79,.119,.116,.012,a*.79],[.99,.112,.122,.032,a*.6],
    ],10,.093,.77);
    kit.bar(black,a,.674,-.138,.119,.103,.014,.12);
    kit.bar(black,a,.713,-.15,.135,.021,.013);
    kit.bar(orange,a,.713,-.156,.044,.008,.007);
  }
  const waist=kit.p.length/3;
  kit.loft(coat,[
    [.816,.243,.166,.043],[.884,.252,.168,.029],[.947,.229,.163,.022],
    [1.018,.221,.148,.016],[1.105,.243,.155,-.004],[1.212,.226,.163,-.013],
    [1.292,.23,.169,-.017],[1.393,.239,.149,-.024],
    [1.435,.156,.134,-.026],[1.46,.127,.128,-.035],
  ],14,.049,.8);
  kit.loft(black,[[1.36,.154,.152,-.032],[1.436,.171,.151,-.021],
    [1.48,.137,.148,-.049],[1.519,.099,.114,-.064]],13,.046);
  kit.loft(black,[[.855,.256,.172,.033],[.876,.256,.178,.033]],14,.034,.78);
  kit.tube(black,[0,.88,-.139],[0,1.397,-.189],.013)
    .tube(grey,[0,1.332,-.188],[0,1.388,-.208],.007)
    .bar(black,.123,1.279,-.17,.117,.048,.013)
    .bar(lemon,.123,1.277,-.179,.088,.014,.008);
  if(rider) {
    racePack(kit,trim,number);
  }else{
    const bib=media?yellow:white;
    kit.loft(bib,[[1.07,.267,.169],[1.098,.263,.169]],14,.01,.7);
    kit.bar(bib,-.114,1.287,-.174,.098,.104,.018);
    kit.bar(black,-.114,1.307,-.187,.076,.036,.006);
    kit.bar(grey,-.114,1.267,-.187,.056,.008,.006);
    if(!starter&&!media)radio(kit,.125,1.225,-.19);
  }
  for(const side of [-1,1]){
    if(rider) {
      const sx=.161*side;
      kit.tube(black,[sx,1.406,.126],[sx,1.414,-.151],.041)
        .tube(black,[sx,1.403,-.146],[sx,1.005,-.105],.035)
        .bar(lemon,sx,1.292,-.177,.048,.076,.016);
    }
    let elbow=[side*.337,1.121,-.058],hand=[side*.334,.868,-.179];
    if(rider){
      const reach=side*Math.sin(number*1.877);
      hand=[side*(.377+.054*reach),1.031+.115*reach,-.336-.062*reach];
      elbow=[side*.358,1.11+.049*reach,-.087-.064*reach];
    }
    if(media) {
      elbow=[side*.312,1.228,-.201];
      hand=[side*.108,1.506,-.308];
    }else if(starter&&side===1){
      hand=[.237,1.433,-.238]; elbow=[.377,1.197,-.217];
      radio(kit,.211,1.429,-.231,.132);
    }else if((starter||host)&&side===-1) {
      elbow=[-.476,1.282,-.103];hand=[-.706,1.317,-.247];
    }
    if((starter||host)&&side===-1) wave=kit.p.length/3;
    const [a,b,c]=hand;
    const lerp=(t)=>[elbow[0]+(a-elbow[0])*t,elbow[1]+(b-elbow[1])*t,elbow[2]+(c-elbow[2])*t];
    kit.oval(coat,side*.226,1.344,-.022,.114,.109,.116)
      .tube(coat,[side*.22,1.356,-.022],elbow,.11,.087,11)
      .oval(coat,...elbow,.093,.091,.093)
      .tube(coat,elbow,hand,.084,.066,10)
      .tube(coat,lerp(.25),lerp(.43),.088,.081,10)
      .tube(black,lerp(.68),lerp(.87),.077,.072,10)
      .tube(grey,lerp(.68),lerp(.72),.08,.079,10)
      .oval(black,a,b,c,.074,.076,.078,11)
      .oval(coal,a-side*.06,b+.029,c-.016,.032,.053,.029);
    const arm=[.22*side,1.356,-.022];
    const seam=t=>arm.map((p,i)=>p+(elbow[i]-p)*t);
    kit.tube(black,seam(.327),seam(.509),.11,.104,11)
      .tube(rider?lemon:white,seam(.37),seam(.415),.111,.108,11);
    if(media) {
      kit.tube(black,[.082*side,1.513,-.261],[.143*side,1.276,-.218],.009);
      kit.tube(black,[.143*side,1.276,-.218],[.163*side,1.432,-.079],.009);
    }
    if((starter||host)&&side===-1) {
      kit.oval(black,a-.036,b+.018,c-.021,.069,.084,.049,9)
        .tube(white,lerp(.742),lerp(.783),.081,.078);
      stop=kit.p.length/3;
    }
    if(rider) {
      const point=[a*1.08,-.036,c-.128+.186*Math.cos(number+side)];
      const grip=t=>hand.map((v,i)=>v+t*(point[i]-v));
      kit.tube(trim,hand,point,.009,.007)
        .tube(black,grip(-.094),grip(.108),.023)
        .tube(coal,grip(.125),grip(.24),.012)
        .oval(black,...grip(.936),.048,.012,.048,8,4);
    }
  }
  if(media)camera(kit,0,1.567,-.281);
  // Helmet, balaclava and amber or blue mirrored goggle lens.
  const head=kit.p.length/3;
  kit.oval(black,0,1.565,-.061,.117,.147,.129,16,9)
    .loft(rider?[white,black,0x263b62,orange][number%4]:black,[[1.555,.126,.146,-.053],
      [1.624,.144,.163,-.058],[1.673,.128,.141,-.049],
      [1.722,.082,.092,-.041],[1.742,.026,.028,-.044]],16,0,.86)
    .loft(coal,[[1.561,.135,.151,-.058],[1.608,.142,.159,-.061]],16,0,.8)
    .loft(lemon,[[1.623,.146,.167,-.062],[1.632,.146,.165,-.062]],16,0,.85);
  for(const side of [-1,1]){
    kit.oval(black,.104*side,1.551,-.026,.031,.059,.063)
      .bar(white,.145*side,1.581,-.074,.004,.019,.04);
  }
  const lens=rider?[0x2d4563,0xa4e8ff,0x168cba,0x154e84]:[0xa83420,0xffbf48,0xff873b,0xb72025];
  for(let j=0;j<6;j++)for(let i=0;i<=14;i++) {
    const u=(i-7)/7;
    const k=kit.point(.134*Math.sin(u*1.316),1.526+[0,.008,.047,.057,.093,.101][j]
      +Math.max(0,1-3*Math.abs(u))*Math.max(0,2-j)*.012,
      -.102-.133*Math.cos(u*1.316),lens[j-1]||black,j>0&&j<5?1.33:1);
    if(i&&j)kit.quad(k-16,k-1,k,k-15);
  }
  matrix.makeRotationY(yaw).scale(V(scale,scale,scale)).setPosition(x,y,-d);
  kit.transform(start,matrix);
  // Beds slope gently downhill even on the staging pad. Conform soles,
  // skis and pole baskets to that surface without tilting the entire body.
  if(y<height(x,d)+.15)for(let i=start*3;i<kit.p.length;i+=3){
    const h=kit.p[i+1]-y;
    if(h<.38)kit.p[i+1]+=(1-smooth(.04,.38,h))*(height(kit.p[i],-kit.p[i+2])-y);
  }
  return {
    start,secondLeg,waist,wave,stop,head,end:kit.p.length/3,steps,rider,
    centre:V(x,y,-d),neck:V(0,1.44,-.028).applyMatrix4(matrix),
    hip:V(0,.9,.02).applyMatrix4(matrix),
    shoulder:V(-.225,1.345,-.025).applyMatrix4(matrix),
    axis:V(Math.sin(yaw),0,Math.cos(yaw)),yaw,
    tilt:V(Math.cos(yaw),0,-Math.sin(yaw))
  };
}

// The close crew share a single vertex buffer. Rotate contiguous pieces
// around their joints from a rest pose so scrubbing replays is deterministic.
function rig(mesh) {
  const pos=mesh.geometry.attributes.position,norm=mesh.geometry.attributes.normal;
  const start=pos.array.slice(),original=norm.array.slice();
  pos.setUsage(T.DynamicDrawUsage);norm.setUsage(T.DynamicDrawUsage);
  const point=V(),r=new T.Matrix4(),yaw=new T.Matrix4(),shift=V();
  const orientation=new T.Matrix3();
  function swing(a,b,origin,axis,angle,turn=0){
    r.makeRotationAxis(axis,angle);
    if(turn)r.premultiply(yaw.makeRotationY(turn));
    shift.copy(origin).applyMatrix4(r).negate().add(origin);
    r.setPosition(shift);
    orientation.setFromMatrix4(r);
    for(let j=a*3;j<b*3;j+=3){
      point.fromArray(start,j).applyMatrix4(r).toArray(pos.array,j);
      point.fromArray(original,j).applyMatrix3(orientation).toArray(norm.array,j);
    }
  }
  function watch(person,s,t,limit=1.03) {
    const a=person.centre;
    const look=Math.atan2(a.x-s.x,s.d+a.z)-person.yaw;
    const delta=Math.atan2(Math.sin(look),Math.cos(look));
    const turn=clamp(delta,-limit,limit)+.037*Math.sin(t*1.66+a.x);
    const pitch=.084*Math.sin(t*1.14+a.z)+.048*Math.sin(t*2.65+a.x);
    swing(person.head,person.end,person.neck,person.tilt,pitch,turn);
    if(person.rider){
      // Weight transfers between the waiting skier's boots. The knees
      // bend, the pack and helmet rise together, both pole tips stay put.
      const breath=Math.sin(t*2.77+a.x);
      const settle=.5+.5*Math.sin(t*1.183+a.z*.48+a.x*2.19);
      const reach=.046*settle+.013*breath;
      const side=.048*Math.sin(t*1.46+a.z*1.74);
      const sink=.039*settle-.009*breath;
      const {axis,tilt}=person,v=pos.array;
      const dx=tilt.x*side-axis.x*reach,dz=tilt.z*side-axis.z*reach;
      for(let j=person.start*3;j<person.end*3;j+=3){
        const h=start[j+1]-a.y;
        const weight=smooth(.19,1.18,h);
        const knee=smooth(.242,.54,h)*(1-smooth(.537,.937,h))*.034*settle;
        const src=j>=person.head*3?v:start;
        v[j]=src[j]+weight*dx-axis.x*knee;
        v[j+1]=src[j+1]-weight*sink;
        v[j+2]=src[j+2]+weight*dz-axis.z*knee;
      }
    }
  }
  function photograph(person,s,t) {
    const a=person.centre;
    const x=a.x-s.x+(person.steps?.[0].x||0),z=s.d+a.z+(person.steps?.[0].z||0);
    const look=Math.atan2(x,z)-person.yaw;
    const turn=Math.atan2(Math.sin(look),Math.cos(look));
    // Swing the camera on the hips, stepping around only after the
    // athlete passes the lens. Pitch down towards the moving bib.
    const range=Math.hypot(x,z);
    const pitch=clamp(Math.atan2(s.y-a.y-.076-.33*smooth(1.48,3.28,range),range),-.316,.184);
    swing(person.start,person.waist,person.hip,person.tilt,0,turn*.69);
    swing(person.waist,person.end,person.hip,person.tilt,pitch+.01*Math.sin(t*5.38),turn);
  }
  function prepare(person,d,side){
    // Give even a skier launching hard across the fall line room to pass.
    // The trailing boot stays planted until the first one is on its way down.
    const a=person.centre,steps=person.steps;
    const leading=smooth(.135,1.327,d),trailing=smooth(.632,2.201,d);
    for(let i=0;i<3;i++){
      const outer=(i===1)===(side>0);
      const u=i===0?.5*(leading+trailing):outer?leading:trailing;
      const x=side*(side>0?.613:.536)*u,z=(side>0?.401:.34)*u;
      steps[i].set(x,height(a.x+x,-a.z-z)-a.y,z);
      steps[i].lift=.053*(1-Math.cos(2*Math.PI*u));
    }
    pos.array.set(start.subarray(person.start*3,person.end*3),person.start*3);
  }
  function sidestep(person){
    const {steps,centre,secondLeg,waist}=person;
    const body=steps[0],v=pos.array;
    const crouch=.257*(steps[1].lift+steps[2].lift);
    for(let j=person.start*3;j<person.end*3;j+=3){
      const planted=j<secondLeg*3?steps[1]:steps[2];
      const weight=j<waist*3?1-smooth(.18,.908,start[j+1]-centre.y):0;
      v[j]+=body.x+(planted.x-body.x)*weight;
      v[j+1]+=body.y+(planted.y-body.y+planted.lift)*weight-crouch*(1-weight);
      v[j+2]+=body.z+(planted.z-body.z)*weight;
    }
  }
  function upload(){
    for(const attr of [pos,norm]){
      attr.needsUpdate=true;
    }
  }
  return {swing,watch,photograph,prepare,sidestep,upload};
}

export function summitCrew(parent,mat,contacts=[]) {
  const kit=new Kit();
  kit.contacts=contacts;
  const starter=actor(kit,-2.03,3.03,-1.96,orange,'starter',1.035);
  const camera=actor(kit,2.064,3.118,2.51,0xf9b929,'camera',1.009);
  const queue=[
    actor(kit,3.15,-.11,1.137,0x127492,'marshal',.98),
    actor(kit,-3.56,-.16,-1.047,0x3477a3,'rider',1,undefined,18),
    actor(kit,-2.741,-1.55,-.711,0xd53475,'rider',.961,undefined,21),
    actor(kit,1.754,-2.576,.424,0x0abcd0,'rider',1.04,undefined,19),
    actor(kit,3.284,-3.005,.926,0x772d89,'rider',.969,undefined,24),
    actor(kit,-2.17,-2.949,.12,0x357e68,'rider',.92,undefined,28)
  ];
  const {swing,watch,photograph,prepare,sidestep,upload}=rig(kit.mesh(parent,mat));
  return (s,t)=>{
    prepare(starter,s.d-.19,-1);
    prepare(camera,s.d,1);
    // Hand up to hold the start, a sharp sweep towards the fall line,
    // then a relaxed arm and the official looking after the competitor.
    const ready=.5+.5*Math.cos(1.46*t);
    const raise=smooth(0,.14,s.t);
    const drop=smooth(.144,.535,s.t);
    const release=smooth(.493,.927,s.t);
    const signal=(-.278-.416*ready)*(1-raise)-1.256*raise+1.38*drop+.971*release;
    swing(starter.wave,starter.stop,starter.shoulder,starter.axis,
      signal+.052*Math.sin(t*7.58),.23*(1-drop)-.81*drop+.773*release);
    const nod=.056*Math.sin(t*3.48)-.173*(drop-release);
    const track=smooth(.325,4.45,s.d);
    swing(starter.head,starter.end,starter.neck,starter.tilt,
      nod-.067*track,-.425+.078*Math.sin(t*1.82)+1.486*track);
    photograph(camera,s,t);
    sidestep(starter);
    sidestep(camera);
    for(const skier of queue)watch(skier,s,t,.69);
    upload();
  };
}

export function schoolCrew(parent,mat,contacts) {
  const kit=new Kit();
  kit.contacts=contacts;
  const coach=actor(kit,224.12,3.21,2.16,0x04b4ba,'host',1.052);
  const classmate=actor(kit,225.43,2.91,1.7,0xffae25,'rider',.957,undefined,14);
  const partner=actor(kit,226.58,2.86,1.42,0xe64b26,'rider',.973,undefined,13);
  const {swing,watch,upload}=rig(kit.mesh(parent,mat));
  return (s,t)=>{
    const release=smooth(.05,1.08,s.t);
    swing(coach.wave,coach.stop,coach.shoulder,coach.axis,
      (-1.12+.27*Math.sin(t*6.46))*(1-release)+.16*release,-.93*release);
    watch(coach,s,t,1.18);
    watch(classmate,s,t,.68);watch(partner,s,t,.72);upload();
  };
}

export function finishCrew(parent,mat,contacts=[]) {
  const kit=new Kit();
  kit.contacts=contacts;
  const camera=actor(kit,-6.04,FINISH+34,-2.47,0x297eba,'camera',1.065);
  const marshal=actor(kit,5.476,FINISH+35,3.32,orange,'host');
  const rail=actor(kit,-10.632,FINISH+14,-1.83,0x218d91,'camera',1.01);
  const crew=[
    actor(kit,6.874,FINISH+35,2.34,0x118ecb,'rider',.981,undefined,15),
    actor(kit,8.12,FINISH+36,2.061,0xcf277d,'rider',1,undefined,16)
  ];
  for(let i=0;i<5;i++){
    const x=15.62+(i-2)*1.137;
    crew.push(actor(kit,x,FINISH+24,Math.PI-.05*(i-2),jackets[i],
      i%2?'camera':'marshal',.984,height(15.62,FINISH+24)+2.18));
  }
  const {swing,watch,photograph,upload}=rig(kit.mesh(parent,mat));
  return (s,t)=>{
    const welcome=smooth(FINISH-12,FINISH+1,s.d);
    swing(marshal.wave,marshal.stop,marshal.shoulder,marshal.axis,
      1.19-welcome*(2.47+.444*Math.sin(t*8.64)));
    watch(marshal,s,t);
    photograph(camera,s,t);
    photograph(rail,s,t);
    for(let i=0;i<crew.length;i++){
      if(i===3||i===5)photograph(crew[i],s,t);
      else watch(crew[i],s,t);
    }
    upload();
  };
}

// Coats and heads are mixed independently. The same two sleeve parts fit all
// the shoulders. Their fixed lengths keep the pole and phone in the mitten.
function fan() {
  // Open ends only where the next garment covers them. Keep the side
  // triangles in a loft and omit the two hidden end caps.
  function covered(kit,colour,rings,sides,fold=0,shape=1) {
    const first=kit.i.length;
    kit.loft(colour,rings,sides,fold,shape);
    kit.i.length=first+(rings.length-1)*sides*6;
  }
  const coats=[
    // Shell, shoulder panel, trousers, sleeve.
    [0x28496a,0x183249,0x705f50,0x28496a],
    [0x14b4c7,0x1a6779,0x342d43,0x14b4c7],
    [0xdd9155,0xdd9155,0x18414b,0xddd5b9],
    [0x865d9f,0xc686ac,0x332849,0xc686ac],
    [0xe72e48,0xe72e48,0x344259,0xe72e48],
    [yellow,0xf59721,0x202631,yellow],
    [0x227362,0x144238,0x584846,0x227362],
    [0x1169b4,0x1663ad,0x273044,0x1169b4],
    [0xe5e8ec,0x258690,0x162c41,0x258690]
  ];
  function parka([shell,yoke,pants,sleeve],i) {
    const kit=new Kit();
    const shift=[-.032,.023,0,-.028,.03,.018,-.029,0,.023][i];
    for(const side of [-1,1]){
      const x=(.109+.017*(i%4))*side;
      const z=side*shift*2;
      covered(kit,black,[[-.052,.092,.164,z-.041,x],[.056,.092,.162,z-.04,x],
        [.162,.088,.103,z,x,coal]],6,0,.67);
      covered(kit,pants,[[.106,.096,.112,z,x,black],[.22,.091,.096,z,x],
        [.498,.092,.106,z*.58-.047,x+shift],[.875,.083,.096,.012,side*.082+shift]],6,.048,.86);
    }
    const hem=i===3||i===0?.662:i%2?.786:.839;
    const w=i%3===0?.229:i%3===1?.213:.197;
    const quilt=i===1||i===4||i===6;
    const rings=[[hem,w+.005,.164,.004,shift,shell,.64],[hem+.038,w+.01,.166,.006,shift]];
    for(let y=hem+.156;y<1.171;y+=quilt?.115:.22) {
      const bend=1.32-y;
      rings.push([y,w,.157,.052*bend-.026,shift*bend*2.1]);
      if(quilt)rings.push([y+.014,w-.011,.139,.052*bend-.026,shift*bend*2.1,shell,.71]);
    }
    rings.push([1.206,.231,.165,-.024],[1.221,.232,.167,-.026,0,yoke],
      [1.345,.226,.146,-.031,0,yoke],[1.413,.144,.126,-.039,0,yoke,.72]);
    const centre=kit.p.length/3+4;
    kit.loft(shell,rings,8,.033,.79);
    kit.loft(i===2?white:yoke,[[1.227,.115,.08,.098],[1.36,.174,.148,.087],
      [1.444,.14,.136,.056,0,coal]],7,.033);
    kit.silhouette=kit.i.length;
    // Sew the zip to the actual front seam so it follows the quilt folds.
    const tape=i===7||i===0?lemon:i===3?white:coal;
    for(let j=0;j<rings.length;j++){
      const v=(centre+8*j)*3;
      const x=kit.p[v],y=kit.p[v+1],z=kit.p[v+2]-.005;
      const k=kit.point(x-.007,y,z,tape);
      kit.point(x+.007,y,z,tape);
      if(j)kit.quad(k-2,k,k+1,k-1);
    }
    if(i%3===1)kit.tube(black,[.077,1.32,-.185],[.125,1.193,-.173],.005,.006,4);
    if(i%3===2)kit.tube(coal,[.133,1.359,-.152],[0,1.214,-.203],.018,.019,4)
      .tube(coal,[0,1.214,-.203],[-.07,1.14,-.192],.019,.019,4)
      .bar(0x283a46,-.066,1.097,-.175,.169,.099,.068);
    else if(i%3===0)kit.bar(white,.101,1.283,-.175,.062,.024,.012);
    return {kit,sleeve};
  }
  const hats=[
    // Knit or helmet, band, face, mirrored glass.
    [0x283951,0xff7440,0xd58d68,0x6fc3f1],
    [white,coal,0x986343,0xff963a],
    [0xf3a222,0x81294a,0x774331,0x68dad1],
    [0x404b54,0x34363c,0xc37a56,0x668aaa],
    [0xa8ccbd,white,0xf2b48d,0x9784ff],
    [0xd62755,0xe4cdac,0xce8667,0x95d7ff]
  ];
  function headgear([cap,band,skin,glass],i) {
    const kit=new Kit(),helmet=i===1,mask=helmet||i===5,visor=mask||i===4;
    // Origin at the neck. Keep the collar overlapping when looking uphill.
    if(mask)covered(kit,coal,[[-.062,.129,.132,.008],[.035,.116,.125],
      [.098,.102,.117,-.006,0,black],[.186,.106,.121,0,0,black]],8,.027);
    else{
      covered(kit,black,[[-.053,.128,.126,.015],[.02,.123,.121],
        [.042,.094,.103,-.004,0,coal]],6,.031);
      covered(kit,skin,[[.018,.066,.074,-.025,0,i===3?0x482c21:skin],
        [.058,.086,.097,-.011,0,i===3?0x482c21:skin],
        [.096,.1,.108,-.005],[.192,.1,.11]],8);
    }
    if(i===2||i===4)for(const side of [-1,1]){
      const hair=i===2?0x261b27:0x9a522a;
      kit.loft(hair,[[-.089,.019,.035,.06,side*.119],[.022,.045,.09,.025,side*.104],
        [.17,.028,.085,.013,side*.081]],5,.072);
    }
    if(i===3)kit.bar(band,0,.17,-.134,.165,.014,.126,.12);
    const base=helmet?.143:.159;
    kit.loft(cap,[[base,.117,.126,0,0,band],[base+.031,.119,.13,0,0,band],
      [base+.035,.119,.129],[.258,.105,.117,.009],
      [i===2?.347:.302,.053,.062,.022,i===2?-.043:.002]],8,helmet?0:.024);
    if(i===0||i===5)kit.loft(i===0?band:white,[[.285,.026,.026,.02],
      [.332,.057,.055,.02],[.374,.022,.022,.02]],6,.073);
    kit.silhouette=kit.i.length;
    // Curved lenses show a thin horizon, a blue sky and pale snow below.
    function lens(profile){
      for(let j=0;j<profile.length;j++) {
        const [x,z,bottom,top]=profile[j];
        const k=kit.point(x,bottom,z,glass,.42);
        kit.point(x,bottom+(top-bottom)*.41,z-.004,black);
        kit.point(x,top-.006,z,glass,1.24);
        kit.point(x,top,z,coal);
        if(j)for(let r=k;r<k+3;r++)kit.quad(r-4,r-3,r+1,r);
      }
    }
    if(visor){
      covered(kit,black,[[.106,.112,.119,-.004],[.157,.116,.128,-.004]],8);
      lens([[-.112,-.051,.102,.151],[-.089,-.119,.087,.158],
        [-.046,-.139,.086,.163],[0,-.147,.104,.163],
        [.046,-.139,.086,.163],[.089,-.119,.087,.158],[.112,-.051,.102,.151]]);
    }else{
      for(const side of [-1,1]) {
        const shape=[[.008*side,-.128,.116,.144],[.036*side,-.126,.099,.148],
          [.068*side,-.107,.102,.145],[.097*side,-.06,.117,.14]];
        lens(side<0?shape.reverse():shape);
        kit.tube(coal,[side*.094,.135,-.068],[side*.099,.129,.024],.008,.007,3);
      }
      kit.bar(black,0,.136,-.125,.026,.012,.008);
    }
    if(!mask){
      const nose=kit.point(-.017,.089,-.115,skin,.8);
      kit.point(0,.13,-.116,skin);
      kit.point(.017,.089,-.115,skin,.8);
      kit.point(0,.091,-.135,skin,1.1);
      kit.quad(nose,nose+1,nose+2,nose+3);
      // Lift both corners of the mouth.
      for(let j=-2;j<=2;j++){
        const z=.0014*j*j-.116;
        const k=kit.point(j*.014,.056+.003*j*j,z,0x692e28);
        kit.point(j*.014,.067+.0015*j*j,z,Math.abs(j)>1?0x77302d:0xf0d6b5);
        if(j>-2)kit.quad(k-2,k-1,k+1,k);
      }
    }
    return kit;
  }
  const upper=new Kit(),lower=new Kit(),phone=new Kit();
  upper.loft(white,[[-.337,.052,.065],[-.268,.077,.081],[-.12,.081,.082],
    [-.014,.093,.094],[.057,.056,.051]],5,.043);
  lower.loft(white,[[-.37,.033,.04,0,0,black],[-.326,.052,.064,0,0,coal],
    [-.257,.049,.057,0,0,black],[-.204,.067,.069,0,0,coal],
    [-.198,.07,.071],[-.072,.081,.082],[.031,.069,.067]],6,.034);
  lower.silhouette=lower.i.length;
  lower.loft(coal,[[-.342,.018,.016,.068],[-.305,.028,.027,.062],
    [-.258,.021,.025,.036]],4,0,.7);
  // Phones sit just inside the grip, screen towards the person filming.
  phone.bar(coal,0,.072,-.043,.091,.177,.022)
    .bar(0x34728b,0,.072,-.03,.077,.161,.007)
    .bar(black,.021,.128,-.058,.039,.052,.007)
    .bar(0x9addf1,.019,.138,-.063,.012,.012,.003);
  return {coats:coats.map(parka),heads:hats.map(headgear),upper,lower,phone};
}

// A small swallowtail pennant. The shaft and both sides of the cloth are
// one instanced mesh. Its origin is inside the spectator's glove.
function pennants(parent,material,count) {
  const kit=new Kit(),columns=13;
  kit.tube(black,[0,-.183,0],[0,1.261,0],.019,.014)
    .oval(white,0,1.262,0,.028,.031,.028,6,4);
  const first=kit.p.length/3;
  for(const back of [false,true]){
    for(let j=0;j<=6;j++)for(let i=0;i<=columns;i++) {
      const v=j/6;
      const seam=.197+.235*(1-Math.abs(2*v-1));
      const u=i<=4?seam*i*.25:i<=6?seam+.007+.178*(i-5):seam+.192+(1-seam-.192)*(i-7)/6;
      const cut=(1-Math.abs(2*v-1))*smooth(.6,1,u);
      const x=1.184*u-.244*cut;
      const y=1.236-(1-v)*.704-.066*u*u;
      const stripe=i===5||i===6;
      const k=kit.point(x,y,0,stripe?0x243451:0xffffff,j===0||j===6?.83:1.16);
      if(i&&j){
        if(back)kit.quad(k-columns-2,k-1,k,k-columns-1);
        else kit.quad(k-columns-2,k-columns-1,k,k-1);
      }
    }
  }
  const geo=kit.geometry();
  const mesh=new T.InstancedMesh(geo,material,count);
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const dye=[orange,0x35d6f5,lemon,white,0xd83767,orange];
  for(let i=0;i<count;i++)mesh.setColorAt(i,new T.Color(dye[i%dye.length]));
  parent.add(mesh);
  const pos=geo.attributes.position;
  pos.setUsage(T.DynamicDrawUsage);
  function ripple(time,wind){
    for(let i=first;i<pos.count;i++){
      const x=kit.p[i*3],h=kit.p[i*3+1],phase=x*6.66+h*1.61-time*10;
      pos.setXYZ(i,x,h+x*.047*Math.sin(phase*.56),
        x*wind*(.113*Math.sin(phase)+.033*Math.sin(phase*2.34)));
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {mesh,ripple};
}

// The placement stream is independent of outfit and movement. Only the last
// ranks are culled on low quality, including their phones, heads and sleeves.
export function spectators(parent,mat,contacts=[]) {
  const r=stream(8322),variation=stream(85939),fans=[];
  const {coats,heads,upper,lower,phone}=fan();
  let nFlags=0;
  function place(x,d,yaw,flag=false,backRow=false) {
    const y=height(x,d);
    contacts.push([x,d,.658,.659,.35]);
    const size=.84+.27*r();
    const previous=fans[fans.length-1],before=fans[fans.length-2];
    let coat=Math.floor(r()*coats.length),hat=Math.floor(variation()*heads.length);
    while(coat===previous?.coat||coat===before?.coat)coat=(coat+4)%coats.length;
    while(hat===previous?.hat||hat===before?.hat)hat=(hat+1)%heads.length;
    const action=variation(),right=variation()>.45;
    const activity=flag?'flag':action<.171?'film':action<.377?'clap':
      action<.517?'call':action<.784?'wave':'pump';
    const shade=new T.Color().setRGB(.61+.56*variation(),.61+.56*variation(),.61+.56*variation());
    const arms=[-1,1].map(side=>({
      side,phase:29*variation(),rate:3+4*variation(),
      lead:flag?side>0:(side>0)===right
    }));
    fans.push({x,d,y,coat,hat,shade,arms,activity,backRow,
      scale:V(size,size,size),yaw:yaw+r()*.59-.295,flag:flag?nFlags++:-1,
      phase:variation()*18,energy:variation(),tempo:1.21+.81*variation()});
  }
  for(const side of [-1,1]) {
    for(let i=0;i<103;i++){
      const q=(i%52)*.735+r()*.14;
      if(side===1&&q>18&&q<30)continue;
      const x=side*(Math.max(10.13,15.4-q*.24)+.39+r()*.37+(i>=52?.78:0));
      const flag=i<52&&(side>0?[3,12,21,42,49]:[1,9,17,27,38,47]).includes(i);
      place(x,FINISH+2+q,side*1.81,flag,i>=52);
    }
    for(let i=0;i<21;i++){
      const back=3+i*.992;
      // Parallel the slanted approach barrier with enough space to keep
      // leaning fans and their boots on the outside of the course.
      const rail=15.77+(back-.68)*(27.5-15.77)/(24-.68);
      place(side*(rail+.537+r()*.23),FINISH-back,side*1.95,i%8===3);
    }
  }
  for(let i=0;i<31;i++){
    const x=(i-15)*.781;
    place(x,FINISH+43+r()*.48,Math.PI,false,Math.abs(x)<6.55);
  }

  const sections=[];
  function instances(kit,group,perBody=1) {
    const total=group.length*perBody,front=group.filter(p=>!p.backRow).length*perBody;
    const mesh=new T.InstancedMesh(kit.geometry(),mat,total);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    sections.push({mesh,total,front,silhouette:kit.silhouette??kit.i.length});
    parent.add(mesh);
    return mesh;
  }
  fans.sort((a,b)=>a.backRow-b.backRow);
  coats.forEach(({kit},k)=>{
    const group=fans.filter(p=>p.coat===k);
    const coat=instances(kit,group);
    group.forEach((p,i)=>{
      coat.setColorAt(i,p.shade);
      p.jacket=coat;p.coatIndex=i;
    });
  });
  heads.forEach((kit,k)=>{
    const group=fans.filter(p=>p.hat===k);
    const head=instances(kit,group);
    group.forEach((p,i)=>{p.head=head;p.headIndex=i;});
  });
  const biceps=instances(upper,fans,2),gloves=instances(lower,fans,2);
  const filming=fans.filter(p=>p.activity==='film'),phones=instances(phone,filming);
  filming.forEach((p,i)=>{p.device=i;});
  fans.forEach((p,i)=>{
    const dye=new T.Color(coats[p.coat].sleeve).multiply(p.shade);
    p.arms.forEach((arm,k)=>{
      arm.idx=i*2+k;
      biceps.setColorAt(arm.idx,dye);
      gloves.setColorAt(arm.idx,dye);
    });
  });
  const flags=pennants(parent,mat,nFlags);
  const rot=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion();
  const pose=new T.Matrix4(),centre=V(),body=new T.Quaternion();

  function cheer(time,s,wind,low) {
    const approach=smooth(FINISH-75,FINISH-8,s.d);
    const finish=smooth(FINISH-4,FINISH+1,s.d);
    for(const person of fans) {
      if(low&&person.backRow)break;
      const {x,d,y,yaw,scale,phase,energy,tempo,flag,activity}=person;
      // Spectators further down the run-out notice the skier a little later.
      const nearby=smooth(d-51,d-5,s.d);
      const excitement=clamp((.4*approach+.34*nearby+.41*finish)*(.702+.358*energy));
      const look=Math.atan2(x-s.x,s.d-d)-yaw;
      const gaze=clamp(Math.atan2(Math.sin(look),Math.cos(look)),-1.4,1.4)*approach;
      const turn=gaze*(activity==='film'?.63:.34+.19*energy);
      const cycle=(time*tempo+phase)%1;
      const jump=activity==='film'?0:Math.max(0,1-((cycle-.5)*3.27)**2)*smooth(.62,.94,energy)*finish;
      const sway=(.023+.047*excitement)*Math.sin(phase+time*tempo*2.52);
      const lean=-.022-.09*nearby*(1-energy)+.027*Math.sin(phase+time*tempo);
      body.setFromEuler(rot.set(lean,yaw+turn,sway));
      pose.makeRotationFromQuaternion(body).scale(scale).setPosition(x,y+.156*jump,-d);
      person.jacket.setMatrixAt(person.coatIndex,pose);

      const nod=Math.sin(time*tempo*3+phase);
      const follow=gaze-turn+.073*Math.cos(phase+time*1.6);
      centre.set(0,1.413,-.059).applyMatrix4(pose);
      rot.set(-lean+.064*nod+.057*(approach-nearby),follow,-sway+.072*Math.sin(phase));
      matrix.compose(centre,q.setFromEuler(rot).premultiply(body),scale);
      person.head.setMatrixAt(person.headIndex,matrix);

      for(const arm of person.arms) {
        const {side,idx,lead}=arm;
        const wave=Math.sin(time*arm.rate+arm.phase);
        // Angles from an arm at rest. Each segment lifts forward separately
        // so a shout, clap and raised fist have different elbow silhouettes.
        const move=lead||activity==='clap'||activity==='call'?activity:
          activity==='pump'&&energy>.37?'pump':'rest';
        let lift=.165+.085*wave,spread=.172,bend=1.28+.21*wave,incline=-.184;
        if(move==='flag'){
          lift=1.87+.37*excitement+.092*wave;
          spread=.14;bend=2.95+.13*wave;incline=.066+.17*wave;
        }else if(move==='film'){
          lift=.81+approach*(.59+.35*energy)+.04*wave;
          spread=.048;bend=2.386+.413*approach;incline=-.319;
        }else if(move==='clap'){
          lift=.708+excitement*(.69+.13*nod);spread=.113;
          bend=2.11+.5*excitement;
          const halfGap=.061+.131*Math.abs(Math.sin(time*tempo*5+phase));
          incline=Math.asin((halfGap-.209-.28*Math.sin(spread))/.298);
        }else if(move==='call'){
          lift=.41+excitement*.66+.038*nod;spread=.076;
          bend=2.14+1.111*excitement;incline=-.56;
        }else if(move==='wave'){
          lift=.327+excitement*(2.07+.19*wave);
          spread=.24+.13*energy;
          bend=1.41+1.66*excitement;incline=-.17+excitement*(.15+.43*wave);
        }else if(move==='pump'){
          lift=.072+excitement*(1.36+.49*wave);spread=.156+.078*wave;
          bend=1.663+excitement*(1.35+.18*wave);incline=-.107+.18*wave;
        }
        centre.set(.209*side,1.324,-.026).applyMatrix4(pose);
        rot.set(lift,0,side*spread);
        matrix.compose(centre,q.setFromEuler(rot).premultiply(body),scale);
        biceps.setMatrixAt(idx,matrix);
        centre.set(0,-.28,0).applyMatrix4(matrix);
        rot.set(bend,0,side*incline);
        matrix.compose(centre,q.setFromEuler(rot).premultiply(body),scale);
        gloves.setMatrixAt(idx,matrix);
        if(move==='flag'){
          centre.set(0,-.298,0).applyMatrix4(matrix);
          rot.set(-.135,.49+.595*Math.sin(time*1.7+phase),wave*(.173+.24*excitement));
          matrix.compose(centre,q.setFromEuler(rot),scale);
          flags.mesh.setMatrixAt(flag,matrix);
        }else if(move==='film'){
          centre.set(0,-.298,0).applyMatrix4(matrix);
          rot.set(-lean+.038*nod,follow,-sway+.029*wave);
          matrix.compose(centre,q.setFromEuler(rot).premultiply(body),scale);
          phones.setMatrixAt(person.device,matrix);
        }
      }
    }
    // Omit zips, lenses and small glove details on the upper approach.
    const distant=s.d<FINISH-(low?39:64);
    for(const {mesh,total,front,silhouette} of sections){
      mesh.count=low?front:total;
      mesh.geometry.setDrawRange(0,distant?silhouette:Infinity);
      mesh.instanceMatrix.needsUpdate=true;
    }
    flags.ripple(time,wind);
  }
  cheer(0,{d:0,x:0},1);
  return cheer;
}
