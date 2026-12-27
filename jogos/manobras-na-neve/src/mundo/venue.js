import * as T from 'three';
import { Kit, clothFinish } from './alpine-kit.js';
import { Banners, venuePrint } from './venue-print.js';
import { summitCrew, finishCrew, spectators, schoolCrew } from './venue-crew.js';
import { footShadows, corralLight, haze } from './venue-light.js';
import { height, FINISH } from './terrain.js';
import { airframePaint, gateDrone, helicopter } from './aircraft.js';

const navy=0x102039, carbon=0x0e1622, grey=0x50627b, steel=0xaab6be;
const white=0xf6fffe, red=0xff4926, lime=0xdcff40, gold=0xffac26;
const layer=parent=>{const g=new T.Group();parent.add(g);return g;};

function feather(kit,flags,id,x,d,h,yaw) {
  const y=height(x,d);
  kit.contacts?.push([x,d,.29,.32,.42]);
  kit.tube(carbon,[x,y-.15,-d],[x,y+h-.5,-d],.023,.015)
    .tube(steel,[x,y-.1,-d],[x,y+.32,-d],.034)
    .tube(red,[x,y+.34,-d],[x,y+.55,-d],.028);
  flags.flag(id,x,y+1,-d,h-1,(h-1)*.193,yaw);
}

function fence(kit,signs,x1,d1,x2,d2,count,low=false) {
  let last;
  const h=low?.715:.96;
  for(let j=0;j<=count;j++){
    const u=j/count,x=x1+u*(x2-x1),d=d1+u*(d2-d1),y=height(x,d)+(low?.18:.132);
    kit.contacts?.push([x,d,.21,.23,.57]);
    kit.tube(steel,[x,y-.39,-d],[x,y+h+.19,-d],.0185)
      .tube(carbon,[x,y+h+.12,-d],[x,y+h+.211,-d],.026);
    if(last){
      const [a,b,c]=last;
      // Skylight blocked by the cloth, strongest just below the hem.
      if(kit.contacts)for(let v=.025;v<1;v+=.05){
        kit.contacts.push([a+(x-a)*v,-c+(d+c)*v,.39,.42,.227]);
      }
      kit.tube(carbon,[a,b+h,c],[x,y+h,-d],.013);
      signs.span((j+count)%4,last,[x,y,-d],h,.045+Math.sin(d)*.013);
    }
    last=[x,y,-d];
  }
}

function startGate(group,colour,ink) {
  const D=1.4, z=-D,y=height(0,D);
  const kit=new Kit(),signs=new Banners(),flags=new Banners();
  // Braced start hut with padded inner stiles. The forward face is visible
  // from the judging station and the reverse is visible to the competitor.
  for(const side of [-1,1]) {
    const x=side*1.878;
    kit.bar(navy,x,y+1.25,z,1.10,2.812,.375)
      .bar(red,1.346*side,y+1.263,z,.094,2.76,.409)
      .bar(lime,1.427*side,y+1.263,z,.036,2.76,.382)
      .bar(carbon,2.449*side,y+1.367,z,.083,3.133,.421)
      .bar(carbon,x,y+.064,z,1.175,.186,.47)
      .bar(red,1.931*side,y+.176,z,.952,.047,.407)
      .bar(white,1.931*side,y+.216,z,.953,.015,.408);
    for(const facing of [-1,1]) {
      const yaw=facing>0?0:Math.PI;
      for(let j=0;j<7;j++){
        signs.sign([3,1,2,0,1,3,4][j],side*1.925,y+.423+j*.306,z+.193*facing,.827,.226,yaw);
        for(const edge of [-1,1]) {
          kit.oval(steel,x+edge*.421+side*.045,y+.423+j*.306,z+.196*facing,.012,.012,.005,6,3);
        }
      }
      if(side===1)signs.sign(0,0,y+3.041,z+.224*facing,2.886,.736,yaw);
      signs.sign(6,x,y+3.009,z+.224*facing,.852,.236,yaw);
    }
    const guyd=side<0?-3.62:-3.35;
    const ground=height(side*5.96,guyd);
    kit.tube(red,[x,y+2.945,z],[side*5.96,ground,-guyd],.008)
      .tube(steel,[side*5.96,ground-.15,-guyd],[side*6.08,ground+.24,-guyd],.026)
      .tube(grey,[x,y+2.81,z],[side*2.64,height(side*2.64,-.714),.714],.037)
      .tube(carbon,[side*1.224,y-.09,z-.31],[side*1.224,y+.826,z-.31],.026)
      .bar(carbon,side*1.224,y+.837,z-.31,.136,.19,.144)
      .bar(grey,side*1.224,y+.856,z-.235,.106,.107,.008)
      .bar(carbon,side*1.224,y+.856,z-.228,.094,.094,.007)
      .bar(white,side*1.224,y+.776,z-.235,.078,.012,.007)
      .tube(carbon,[side*1.22,y+.812,z-.317],[side*1.121,y+.812,z-.317],.039)
      .tube(0x243764,[side*1.122,y+.812,z-.317],[side*1.118,y+.812,z-.317],.024);
    feather(kit,flags,side<0?4:2,side*4.59,4.122,4.18,side<0?2.94:.19);
    feather(kit,flags,0,side*4.45,-.41,4.84,side<0?3.24:-.14);
    fence(kit,flags,side*2.407,1.591,side*4.717,1.653,1,true);
    fence(kit,flags,side*4.717,1.653,side*4.311,-3.88,2,true);
  }
  kit.bar(navy,0,y+3.024,z,4.948,.851,.442)
    .bar(red,0,y+3.47,z,4.949,.064,.459)
    .bar(carbon,0,y+3.548,z,4.96,.091,.498)
    .bar(lime,0,y+2.61,z,4.961,.039,.454)
    .bar(red,0,y+2.559,z,4.961,.062,.456);
  // Summit marker and kit cases.
  const rock=height(-5.5,-1);
  kit.bar(0x67472e,-5.5,rock+1.323,1,.152,3,.14)
    .bar(0x67472e,-5.5,rock+2.222,1,1.364,.13,.115)
    .bar(steel,-5.5,rock+.321,1,.18,.489,.157);
  for(let i=0;i<3;i++) {
    const x=3.727-i*.712,ground=height(x,-1.708);
    kit.bar(i===1?gold:carbon,x,ground+.179,1.708,.635,.354,.464)
      .bar(carbon,x,ground+.261,1.708,.65,.025,.478)
      .bar(grey,x,ground+.357,1.708,.254,.019,.073);
    for(const side of [-1,1])kit.bar(steel,x+side*.176,ground+.246,1.466,.043,.102,.02);
  }
  // Keep the timing cells in the gate mesh so a pole-camera cutaway
  // removes the LEDs with the housing. Only their vertex colours change.
  const first=kit.p.length/3;
  for(const side of [-1,1])for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    kit.oval(white,1.224*side+i*.027,y+.856+j*.027,-1.621,.012,.012,.006,6,3);
  }
  const lamp=new T.Color();
  const lights=kit.mesh(group,colour).geometry.attributes.color;
  lights.setUsage(T.DynamicDrawUsage);
  function signal(s,t){
    if(s.t>0)lamp.setHex(s.d<1.7?lime:red);
    else lamp.setHex(gold).multiplyScalar(.91+.188*Math.sin(t*4.24));
    lamp.multiplyScalar(3.7);
    for(let i=first;i<lights.count;i++)lights.setXYZ(i,lamp.r,lamp.g,lamp.b);
    lights.clearUpdateRanges();
    lights.addUpdateRange(first*3,(lights.count-first)*3);
    lights.needsUpdate=true;
  }
  signs.mesh(group,ink);
  return {wind:flags.mesh(group,ink),signal};
}

function finishArch(group,colour,ink) {
  const y=height(0,FINISH),z=-FINISH;
  const kit=new Kit(),signs=new Banners();
  // A fabric-covered air beam over a 27 m clear span. A low octagonal
  // silhouette remains legible in perspective all the way up the bowl.
  for(const side of [-1,1]) {
    const x=14.694*side;
    kit.loft(navy,[
      [y-.46,1.208,1.204,z,x,carbon],[y+.12,1.208,1.204,z,x,carbon],
      [y+.27,1.201,1.201,z,x,red],[y+.66,1.194,1.194,z,x,red],
      [y+.689,1.188,1.188,z,x],[y+4.31,1.166,1.166,z,x],
      [y+4.533,1.14,1.14,z,x,lime],[y+4.761,1.115,1.115,z,x,lime],
      [y+4.805,1.105,1.105,z,x],[y+5.3,1.04,1.04,z,x],
    ],20,0,.67);
    kit.oval(navy,x,y+5.071,z,1.079,1.062,1.099,18,12);
    kit.tube(navy,[x,y+5.078,z],[10.934*side,y+8.704,z],1.071,1.119,24)
      .tube(red,[x-.708*side,y+5.762,z],[x-1.11*side,y+6.152,z],1.095,1.1,24)
      .oval(navy,10.934*side,y+8.704,z,1.127,1.137,1.125,20,10);
    for(const face of [-1,1]) {
      const yaw=face===1?0:Math.PI;
      for(let j=0;j<5;j++)signs.sign([0,3,2,1,0][j],x,y+1.123+j*.653,z+1.199*face,1.791,.508,yaw);
      signs.sign(4,8.42*side,y+8.728,z+1.148*face,4.45,1.12,yaw);
      const d=FINISH+(face>0?5.496:-4.9);
      const ax=side*(face>0?17.548:20.937);
      const anchor=height(ax,d);
      kit.tube(red,[x,y+5.11,z],[ax,anchor,-d],.014)
        .tube(steel,[ax,anchor-.23,-d],[ax+side*.08,anchor+.29,-d],.038);
    }
    kit.bar(carbon,side*13.464,y+.507,z,.184,1.22,.189)
      .bar(red,side*13.464,y+1.056,z,.205,.311,.207);
  }
  kit.tube(navy,[-10.984,y+8.704,z],[10.984,y+8.704,z],1.115,1.115,24)
    .bar(navy,0,y+8.704,z,21.518,1.463,2.28)
    .bar(red,0,y+8.704,z,9.357,2.019,2.308);
  for(const side of [-1,1]){
    signs.sign(5,0,y+8.704,z+1.16*side,8.273,1.941,side===1?0:Math.PI);
    kit.bar(lime,side*4.651,y+8.704,z,.135,2.053,2.319);
  }
  kit.mesh(group,colour);
  signs.mesh(group,ink);
}

function stand(kit,signs) {
  const x=15.62,d=FINISH+24,y=height(x,d),z=-d;
  for(const a of [-1,1]) {
    const s=x+a*3.94;
    for(const b of [-1,1]) {
      const u=z+b*1.964;
      kit.tube(steel,[s,y-.382,u],[s,y+4.711,u],.08);
      kit.tube(grey,[s,y+.196,u],[s,y+2.063,z-b*1.964],.038);
      kit.tube(steel,[s,y+.098,u],[x-a*3.94,y+2.026,u],.039);
      kit.tube(grey,[s,y+3.047,u],[s,y+3.047,z-b*1.964],.04);
    }
    kit.tube(grey,[x+3.94,y+3.047,z+a*1.964],[x-3.94,y+3.047,z+a*1.964],.04);
  }
  kit.bar(grey,x,y+2.054,z,8.051,.229,4.19)
    .bar(navy,x,y+2.935,z+1.618,7.587,.123,.794)
    .bar(carbon,x,y+4.466,z,8.592,.148,4.671)
    .bar(red,x,y+4.715,z,8.661,.479,4.759)
    .loft(navy,[[y+4.92,4.33,2.4,z,x],[y+5.728,3.139,.196,z,x]],12,0,.086);
  signs.sign(0,x,y+1.113,z+2.091,7.93,1.911)
    .sign(1,x,y+2.644,z+2.013,3.149,.762)
    .sign(7,x-3.987,y+2.602,z,3.93,.957,-Math.PI*.5)
    .sign(2,x-4.337,y+4.713,z,2.03,.441,-Math.PI*.5);
  for(let i=0;i<4;i++){
    kit.bar(carbon,x+1.77*(i-1.5),y+3.239,z+1.552,.625,.446,.068,.2);
  }
  for(let i=0;i<8;i++){
    kit.bar(grey,x+4.192+i*.315,y+1.942-i*.262,z,.356,.15,1.884);
  }
}

function tent(kit,signs,x,d,paint,index) {
  const y=height(x,d),z=-d;
  for(const side of [-1,1]) {
    for(const c of [-1,1])kit.tube(steel,[x+side*2.549,y-.385,z+c*2.511],[x+side*2.549,y+2.573,z+c*2.511],.053);
    kit.tube(grey,[x+side*2.549,y+2.02,z+2.511],[x+side*2.549,y+2.586,z+1.76],.027);
    kit.bar(navy,x+side*1.166,y+.47,z,.073,.952,2.383);
    signs.sign(index,x+side*2.723,y+2.452,z,2.03,.464,side*Math.PI*.5);
  }
  kit.loft(paint,[[y+2.616,2.717,2.717,z,x],[y+3.875,.143,.143,z,x]],12,0,.087)
    .bar(paint,x,y+2.466,z,5.419,.434,5.419)
    .bar(white,x,y+.993,z,3.33,.119,2.426)
    .bar(navy,x,y+1.188,z-2.513,5.11,2.424,.046);
  signs.sign(index,x,y+2.459,z+2.721,2.07,.433);
}

function corral(group,colour,ink,contacts) {
  const kit=new Kit(),signs=new Banners(),flags=new Banners(),d=FINISH;
  kit.contacts=contacts;
  for(const side of [-1,1]) {
    fence(kit,flags,side*27.5,d-24,side*15.77,d-.68,7);
    fence(kit,flags,side*14.664,d+.26,side*9.731,d+21,6);
    fence(kit,flags,side*9.731,d+21,side*9.71,d+39,5);
    fence(kit,flags,side*9.71,d+39,side*6.214,d+41.141,1);
    for(const s of [-32,-16,-5,5,21,36]){
      const x=s<0?17-s*.49:Math.max(10.75,15.739-s*.24);
      feather(kit,flags,s<-16||s>30?4:s<0?0:2,side*x,d+s,5.9,side<0?2.51:.713);
    }
    feather(kit,flags,0,side*7.28,d+41.495,6.17,side<0?3.46:-.26);
  }
  const z=-d-41.069,y=height(0,-z);
  kit.bar(navy,0,y+1.518,z,12.761,3.464,.185)
    .bar(red,0,y+3.241,z,12.79,.097,.202);
  signs.sign(0,0,y+1.617,z+.104,8.285,2.068);
  for(let i=0;i<6;i++)for(let j=0;j<6;j++) {
    if(i>0&&i<5&&j>0&&j<5)continue;
    signs.sign((i+j)%4,(i-2.5)*2.094,y+.274+j*.537,z+.104,2.048,.514);
  }
  stand(kit,signs);
  tent(kit,signs,-15.52,d+19,navy,1);
  tent(kit,signs,-15.31,d+25.373,red,2);
  kit.mesh(group,colour); signs.mesh(group,ink);
  return flags.mesh(group,ink);
}

// A meeting point off to the side of the sheltered teaching slope. The
// short wands mark its two banks, leaving the centre entirely open.
function lessonBowl(group,colour,ink){
  const kit=new Kit(),signs=new Banners(),contacts=[];
  const coach=schoolCrew(group,colour,contacts);
  feather(kit,signs,8,226.99,4.38,4.54,.12);
  feather(kit,signs,4,217.41,3.19,4.16,2.96);
  const x=218.52,d=3.63;
  const y=height(x,d);
  const left=[217.36,y+.699,-3.34],right=[219.66,y+.699,-3.92];
  for(const [a,b,c] of [left,right]){
    kit.tube(steel,[a,b-1.32,c],[a,b+.77,c],.039)
      .tube(lime,[a,b+.74,c],[a,b+.787,c],.046);
    contacts.push([a,-c,.269,.255,.42]);
  }
  signs.span(8,left,right,.6,.022);
  // Planted twin tips and poles leaning against a ski rack.
  kit.tube(carbon,left,right,.048);
  const px=220.54,pd=2.82;
  for(const side of [-1,1]){
    const a=px+side*.118,b=height(a,pd),z=-pd;
    kit.loft(side>0?red:lime,[[b-.26,.056,.009,z,a],
      [b+.35,.047,.01,z-.094,a,navy],[b+.53,.046,.009,z-.115,a],
      [b+.56,.048,.009,z-.121,a],[b+1.22,.064,.009,z-.199,a],
      [b+1.36,.066,.009,z-.18,a],[b+1.46,.05,.009,z-.125,a],
      [b+1.48,.035,.009,z-.101,a]],8,0,.13);
    for(const h of [.41,.73])kit.bar(carbon,a,b+h,z-.087,.124,.102,.129);
    const u=a+.43;
    kit.tube(steel,[u,b-.11,z],[u-side*.16,b+1.079,z-.12],.009)
      .tube(navy,[u-side*.16,b+1.079,z-.12],[u-side*.182,b+1.24,z-.14],.023)
      .oval(carbon,u,b+.04,z,.064,.01,.064);
  }
  contacts.push([px,pd,.72,.22,.36]);
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const a=222+34*side,k=11+26*i+(side<0?0:10);
    const b=height(a,k);
    kit.tube(carbon,[a,b-.23,-k],[a,b+1.27,-k],.023)
      .tube(lime,[a,b+.87,-k],[a,b+1.29,-k],.035);
  }
  kit.mesh(group,colour);
  footShadows(group,contacts,[
    [223.86,2.591,-.45,.28],[224.03,2.122,-.47,.25],[223.74,1.77,-.62,.29],
    [218.99,2.21,.47,.31],[219.48,1.96,.65,.26]
  ]);
  const animate=signs.mesh(group,ink);
  return (s,t,wind)=>{animate(t,wind);if(s.d<36)coach(s,t);};
}

// The flags are visible even from the opposite end of the course. When an
// animation leaves its detailed range, pose it once at rest so a replay
// seek cannot leave the previous gust or the finish salute frozen in view.
function nearbyMotion(move,...rest){
  let active=true;
  return (near,a,b)=>{
    if(near)move(a,b);
    else if(active)move(...rest);
    active=near;
  };
}

export function createVenue(scene,renderer,uniforms) {
  const colour=new T.MeshPhongMaterial({vertexColors:true,specular:0x10131c,shininess:18});
  clothFinish(colour);
  const ink=venuePrint();
  const paint=airframePaint();
  const atmosphere=haze([colour,ink,paint],uniforms.mountainAir);
  const summit=layer(scene),startStaff=layer(summit);
  const base=layer(scene),baseStaff=layer(base);
  const topContacts=[[-1.852,1.38,1.21,.53,.5],[1.852,1.38,1.21,.53,.5]];
  const endContacts=[
    [-14.696,FINISH,2.92,2.37,.5],[14.696,FINISH,2.92,2.37,.5],
    [0,FINISH+41.185,8.006,1.188,.37],
    [-15.52,FINISH+19,4.192,3.919,.48],
    [-15.31,FINISH+25.37,4.192,3.919,.48],
    [15.62,FINISH+24,6.342,3.768,.48]
  ];
  const gate=startGate(summit,colour,ink);
  const marshal=summitCrew(startStaff,colour,topContacts);
  const feet=footShadows(startStaff,topContacts,[
    [-.716,1.568,-.68,.241],[-1.16,1.804,-.84,.324],
    [-1.31,2.248,-.497,.229],[-1.764,2.531,-.785,.312],
    [1.146,2.496,1.412,.284],[1.567,2.396,.95,.313]
  ]);
  const flyDrone=gateDrone(summit,paint);
  finishArch(base,colour,ink);
  const finishWind=corral(base,colour,ink,endContacts);
  const cheer=spectators(baseStaff,colour,endContacts);
  const welcome=finishCrew(baseStaff,colour,endContacts);
  footShadows(baseStaff,endContacts,[],true);
  const cast=corralLight(base,baseStaff,renderer,uniforms);
  // Draw gates after the people, ridges and sky they reveal during cutaways.
  for(const site of [summit,base])site.traverse(o=>{
    if(o.material===colour||o.material===ink)o.renderOrder=o.parent===site?51:50;
  });
  const aircraft=helicopter(scene,paint);
  const school=layer(scene);
  const topWind=nearbyMotion(gate.wind,0,1),baseWind=nearbyMotion(finishWind,0,1);
  const startTeam=nearbyMotion((s,t)=>{
    marshal(s,t);gate.signal(s,t);feet();
  },{x:0,d:28,y:height(0,28),t:3},3);
  const finishTeam=nearbyMotion(welcome,{x:0,d:FINISH-82,y:height(0,FINISH-82)},0);
  let train;
  function update(s,time,weather,quality,sunDir,camera,lesson) {
    atmosphere(s,camera);
    cast(s,sunDir,weather);
    flyDrone(s,time);
    startTeam(s.d<28,s,time);
    const wind=weather==='storm'?1.7:1;
    school.visible=!!lesson;
    if(lesson){
      train??=lessonBowl(school,colour,ink);
      train(s,time,wind);
    }
    const low=quality==='low';
    const near=low?128:215;
    startStaff.visible=s.d<near;
    baseStaff.visible=s.d>FINISH-near;
    topWind(startStaff.visible,time,wind);
    baseWind(baseStaff.visible,time,wind);
    finishTeam(s.d>FINISH-82,s,time);
    if(baseStaff.visible)cheer(time,s,wind,low);
    aircraft.fly(s,time,weather,camera,sunDir);
  }
  return {update,helicopter:aircraft.body};
}
